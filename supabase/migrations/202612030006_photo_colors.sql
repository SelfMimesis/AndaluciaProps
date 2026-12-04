create table public.photo_palettes (
  storage_path text primary key,
  colors integer[] not null check (cardinality(colors) <= 4096)
);
alter table public.photo_palettes enable row level security;
revoke all on public.photo_palettes from public, anon, authenticated;
grant select on public.photo_palettes to anon, authenticated;
grant insert on public.photo_palettes to authenticated;
grant select,insert on public.photo_palettes to service_role;
create policy palette_read on public.photo_palettes for select using
  (storage_path in (select storage_path from public.product_images));
create policy palette_staff_insert on public.photo_palettes for insert to authenticated
  with check (public.is_staff());

create function public.photo_color_distance(c integer, t integer) returns integer
language sql immutable parallel safe as $$
  select ((c>>16)-(t>>16))*((c>>16)-(t>>16)) +
    (((c>>8)&255)-((t>>8)&255))*(((c>>8)&255)-((t>>8)&255)) +
    ((c&255)-(t&255))*((c&255)-(t&255))
$$;
grant execute on function public.photo_color_distance(integer,integer) to anon,authenticated;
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
      and (facets = '{}'::jsonb or not exists (
        select from jsonb_each(case when exists(select from visual) then facets - 'Color' else facets end) f where not exists (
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
    select *,row_number() over(order by distance asc nulls last,exact desc nulls last,case when term<>'' then score end desc,
      case when ordering='name' then name end,created_at desc,id) n
    from matches order by n limit greatest(1,least(page_size,60))
    offset ((greatest(1,least(page_no,100000))-1)*greatest(1,least(page_size,60)))
  )
  select jsonb_build_object('total',(select count(*) from matches),'products',
    coalesce((select jsonb_agg(to_jsonb(e) order by page.n) from page join public.catalog_entries e on e.id=page.id),'[]'))
$$;
