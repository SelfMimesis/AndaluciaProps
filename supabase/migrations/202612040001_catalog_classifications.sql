-- Keep imported attribute names intact; use the same public headings for reads and filters.
create function public.catalog_facet_name(label text) returns text
language sql stable strict set search_path='' as $$
  select case
    when key in ('estilo', 'epoca', 'epoca/estilo', 'estilo/epoca') then 'Estilo / Época'
    when key = 'generocinematografico' then 'Género cinematográfico'
    when label = 'Materiales' then 'Material'
    else label end
  from (select regexp_replace(public.fold_text(label), '[[:space:]]+', '', 'g') as key) folded
$$;
grant execute on function public.catalog_facet_name(text) to anon, authenticated, service_role;

insert into public.attributes(name) values ('Género cinematográfico') on conflict (name) do nothing;

create or replace function public.catalog_facets() returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('Género cinematográfico', '[]'::jsonb) ||
    coalesce(jsonb_object_agg(name, vals), '{}'::jsonb)
  from (
    select public.catalog_facet_name(a.name) as name, jsonb_agg(distinct v.value order by v.value) as vals
    from public.attributes a
    join public.attribute_values v on v.attribute_id=a.id
    join public.product_attributes pa on pa.value_id=v.id
    join public.products p on p.id=pa.product_id
    where p.status='published'
    group by 1
  ) grouped
$$;

create or replace function public.browse_catalog(term text, category text, facets jsonb, chosen_tags text[],
  ordering text, page_no integer, page_size integer, pickup date default null, due date default null)
returns jsonb language sql stable set search_path=public,extensions as $$
  with recursive selected(id) as (
    select c.id from public.categories c where c.name=category
    union select c.id from public.categories c join selected s on c.parent_id=s.id
  ), q as (select public.fold_text(left(term,150)) needle),
  visual as (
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
      word_similarity(q.needle,p.search_document) end score
    from public.products p left join ranked on ranked.product_id=p.id cross join q where p.status='published'
      and (not exists(select from visual) or ranked.distance <= 121)
      and (q.needle='' or lower(p.sku)=q.needle or to_tsvector('simple',p.search_document) @@ websearch_to_tsquery('simple',q.needle) or q.needle <% p.search_document)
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
