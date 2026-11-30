create function public.catalog_filter_options() returns jsonb
language sql stable set search_path = '' as $$
  with recursive used(id) as (
    select pc.category_id from public.product_categories pc join public.products p on p.id=pc.product_id where p.status='published'
    union select c.parent_id from public.categories c join used u on u.id=c.id where c.parent_id is not null
  ), tags as (
    select distinct t from public.products p cross join lateral unnest(p.tags) as val(t) where p.status='published' and t<>''
  )
  select jsonb_build_object(
    'categories', coalesce((select jsonb_agg(c.name order by c.position,c.name) from public.categories c join used on used.id=c.id),'[]'),
    'tags', coalesce((select jsonb_agg(t order by t) from tags),'[]'),
    'facets', public.catalog_facets()
  )
$$;

create function public.browse_catalog(term text, category text, facets jsonb, chosen_tags text[],
  ordering text, page_no integer, page_size integer, pickup date default null, due date default null)
returns jsonb language sql stable set search_path=public,extensions as $$
  with recursive selected(id) as (
    select c.id from public.categories c where c.name=category
    union select c.id from public.categories c join selected s on c.parent_id=s.id
  ), q as (select public.fold_text(left(term,150)) needle),
  matches as materialized (
    select p.id,p.name,p.created_at,(lower(p.sku)=q.needle) exact,
      ts_rank(to_tsvector('simple',p.search_document),websearch_to_tsquery('simple',q.needle)) +
      word_similarity(q.needle,p.search_document) score
    from public.products p cross join q where p.status='published'
      and (q.needle='' or lower(p.sku)=q.needle or to_tsvector('simple',p.search_document) @@ websearch_to_tsquery('simple',q.needle) or q.needle <% p.search_document)
      and (category='' or exists(select from public.product_categories pc where pc.product_id=p.id and pc.category_id in (select id from selected)))
      and (coalesce(cardinality(chosen_tags),0)=0 or p.tags && chosen_tags)
      and not exists (
        select from jsonb_each(facets) f where not exists (
          select from public.product_attributes pa join public.attribute_values v on v.id=pa.value_id
          join public.attributes a on a.id=v.attribute_id
          where pa.product_id=p.id and a.name=f.key and f.value ? v.value
        )
      )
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
-- Keep the original single-value callers on the same ranking and pagination.
create or replace function public.search_catalog(term text default '',category text default '',facets jsonb default '{}',
  ordering text default 'recent',page_no integer default 1,page_size integer default 24)
returns jsonb language sql stable set search_path='' as $$
  select public.browse_catalog(term,category,coalesce((select jsonb_object_agg(key,jsonb_build_array(value)) from jsonb_each_text(facets)), '{}'),
    '{}'::text[],ordering,page_no,page_size)
$$;
revoke all on function public.catalog_filter_options(),public.browse_catalog(text,text,jsonb,text[],text,integer,integer,date,date) from public;
grant execute on function public.catalog_filter_options(),public.browse_catalog(text,text,jsonb,text[],text,integer,integer,date,date) to anon,authenticated,service_role;
