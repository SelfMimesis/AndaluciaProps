create table public.category_visits (
  category text not null,
  visit_day date not null default current_date,
  visits bigint not null default 1,
  primary key (category, visit_day)
);
alter table public.category_visits enable row level security;
revoke all on public.category_visits from public, anon, authenticated;

create function public.record_category_visit(root_name text) returns void
language sql security definer set search_path = '' as $$
  insert into public.category_visits(category)
  select root_name where exists (
    select from public.categories c
    join public.product_categories pc on pc.category_id=c.id
    join public.products p on p.id=pc.product_id and p.status='published'
    where trim(split_part(replace(c.name,'>','/'),'/',1))=root_name
  )
  on conflict (category,visit_day) do update set visits=public.category_visits.visits+1
$$;
revoke all on function public.record_category_visit(text) from public, anon, authenticated;
grant execute on function public.record_category_visit(text) to service_role;

create function public.popular_categories() returns table(category text)
language sql stable security definer set search_path = '' as $$
  select v.category from public.category_visits v where v.visit_day >= current_date - 29
  group by v.category order by sum(v.visits) desc, v.category
$$;
revoke all on function public.popular_categories() from public;
grant execute on function public.popular_categories() to anon,authenticated,service_role;
