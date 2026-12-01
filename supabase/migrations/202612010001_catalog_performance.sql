create index product_images_storage_path on public.product_images(storage_path);

create or replace function public.browse_catalog(term text, category text, facets jsonb, chosen_tags text[],
  ordering text, page_no integer, page_size integer, pickup date default null, due date default null)
returns jsonb language sql stable set search_path=public,extensions as $$
  with recursive selected(id) as (
    select c.id from public.categories c where c.name=category
    union select c.id from public.categories c join selected s on c.parent_id=s.id
  ), q as (select public.fold_text(left(term,150)) needle),
  matches as materialized (
    select p.id,p.name,p.created_at,(lower(p.sku)=q.needle) exact,
      case when q.needle <> '' then ts_rank(to_tsvector('simple',p.search_document),websearch_to_tsquery('simple',q.needle)) +
      word_similarity(q.needle,p.search_document) end score
    from public.products p cross join q where p.status='published'
      and (q.needle='' or lower(p.sku)=q.needle or to_tsvector('simple',p.search_document) @@ websearch_to_tsquery('simple',q.needle) or q.needle <% p.search_document)
      and (category='' or exists(select from public.product_categories pc where pc.product_id=p.id and pc.category_id in (select id from selected)))
      and (coalesce(cardinality(chosen_tags),0)=0 or p.tags && chosen_tags)
      and (facets = '{}'::jsonb or not exists (
        select from jsonb_each(facets) f where not exists (
          select from public.product_attributes pa join public.attribute_values v on v.id=pa.value_id
          join public.attributes a on a.id=v.attribute_id
          where pa.product_id=p.id and (a.name=f.key or (f.key='Material' and a.name='Materiales')) and f.value ? v.value
        )
      ))
      and case when pickup is null and due is null then true
        when pickup >= (now() at time zone 'Europe/Madrid')::date and due >= pickup then
          exists(select from public.catalog_availability(p.slug,pickup,due,1,false) a where a.state='available')
        else false end
  ), page as (
    select *,row_number() over(order by exact desc nulls last,case when term<>'' then score end desc,
      case when ordering='name' then name end,created_at desc,id) n
    from matches order by n limit greatest(1,least(page_size,60))
    offset ((greatest(1,least(page_no,100000))-1)*greatest(1,least(page_size,60)))
  )
  select jsonb_build_object('total',(select count(*) from matches),'products',
    coalesce((select jsonb_agg(to_jsonb(e) order by page.n) from page join public.catalog_entries e on e.id=page.id),'[]'))
$$;
create or replace function public.catalog_facets() returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_object_agg(name, vals), '{}')
  from (
    select case when a.name='Materiales' then 'Material' else a.name end as name,
      jsonb_agg(distinct v.value order by v.value) as vals
    from public.attributes a
    join public.attribute_values v on v.attribute_id=a.id
    join public.product_attributes pa on pa.value_id=v.id
    join public.products p on p.id=pa.product_id
    where p.status='published'
    group by 1
  ) grouped
$$;
