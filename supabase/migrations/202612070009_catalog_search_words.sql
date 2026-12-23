create index product_spanish_search on public.products using gin(to_tsvector('spanish',search_document)) where status='published';

create or replace function public.browse_catalog_words(word_groups jsonb, term text, category text, facets jsonb, chosen_tags text[],
  ordering text, page_no integer, page_size integer, pickup date default null, due date default null)
returns jsonb language sql stable set pg_trgm.strict_word_similarity_threshold = 0.48 set search_path=public,extensions as $$
  with recursive selected(id) as (
    select c.id from public.categories c where c.name=category
    union select c.id from public.categories c join selected s on c.parent_id=s.id
  ), q as (select public.fold_text(left(term,150)) needle),
  terms as materialized (
    select entry.ordinality, alias, plainto_tsquery('spanish',alias) as stem
    from jsonb_array_elements(word_groups) with ordinality as entry(value, ordinality)
    cross join lateral jsonb_array_elements_text(entry.value) as candidate(alias)
  ), word_hits as (
    select candidate.id
    from terms join public.products candidate on candidate.status='published'
      and (to_tsvector('spanish',candidate.search_document) @@ terms.stem
        or (length(alias)>=4 and alias !~ '[0-9]' and alias <<% candidate.search_document))
    group by candidate.id
    having count(distinct ordinality) = (select count(distinct ordinality) from terms)
  ), visual as (
    select (facets->>'Color')::int target where jsonb_typeof(facets->'Color')='number'
      and (facets->>'Color') ~ '^[0-9]{1,8}$'
  ), requested_facets as materialized (
    select array_remove(array_agg(distinct v.id), null) as value_ids
    from jsonb_each(case when exists(select from visual) then facets - 'Color' else facets end) f
    left join public.attributes a on public.catalog_facet_name(a.name) = public.catalog_facet_name(f.key)
    left join public.attribute_values v on v.attribute_id=a.id and f.value ? v.value
    group by public.catalog_facet_name(f.key)
  ), ranked as materialized (
    select i.product_id, min(public.photo_color_distance(tone, visual.target)) as distance
    from visual cross join public.photo_palettes pal
    join public.product_images i on i.storage_path=pal.storage_path
    cross join lateral unnest(pal.colors) tone group by i.product_id
  ), matches as materialized (
    select p.id,p.name,p.created_at,ranked.distance,(lower(p.sku)=q.needle) exact,
      case when q.needle <> '' then ts_rank(to_tsvector('simple',p.search_document),websearch_to_tsquery('simple',q.needle)) +
      word_similarity(q.needle,p.search_document) +
      case when position(q.needle in public.fold_text(p.name)) > 0 then 3
           when exists (select from terms where to_tsvector('spanish',public.fold_text(p.name)) @@ stem) then 1
           else 0 end end score
    from public.products p left join ranked on ranked.product_id=p.id cross join q where p.status='published'
      and (not exists(select from visual) or ranked.distance <= 121)
      and (q.needle='' or lower(p.sku)=q.needle or to_tsvector('simple',p.search_document) @@ websearch_to_tsquery('simple',q.needle) or q.needle <% p.search_document
        or p.id in (select id from word_hits))
      and (category='' or exists(select from public.product_categories pc where pc.product_id=p.id and pc.category_id in (select id from selected)))
      and (coalesce(cardinality(chosen_tags),0)=0 or p.tags && chosen_tags)
      and not exists (
        select from requested_facets f where not exists (
          select from public.product_attributes pa where pa.product_id=p.id and pa.value_id=any(f.value_ids)
        )
      )
      and case when pickup is null and due is null then true
        when pickup >= (now() at time zone 'Europe/Madrid')::date and due >= pickup then
          exists(select from public.catalog_availability(p.slug,pickup,due,1,false) a where a.state='available')
        else false end
  ), page as (
    select *,row_number() over(order by distance asc nulls last,exact desc nulls last,case when term<>'' then score end desc,
      case when ordering='name' then name end,created_at desc,id) n
    from matches order by n limit greatest(1,least(page_size,60))
    offset ((greatest(1,least(page_no,100000))-1)*greatest(1,least(page_size,60)))
  )
  select jsonb_build_object('total',(select count(*) from matches),'products',
    coalesce((select jsonb_agg(to_jsonb(e) order by page.n) from page join public.catalog_entries e on e.id=page.id),'[]'))
$$;

revoke all on function public.browse_catalog_words(jsonb,text,text,jsonb,text[],text,integer,integer,date,date) from public;
grant execute on function public.browse_catalog_words(jsonb,text,text,jsonb,text[],text,integer,integer,date,date) to anon,authenticated,service_role;
