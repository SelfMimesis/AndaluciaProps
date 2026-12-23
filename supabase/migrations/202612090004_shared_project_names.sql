-- One warehouse heading per normalized name; ownership stays on the original project.
create view public.warehouse_project_names with (security_invoker = true) as
 select distinct on (name_key) id,name,name_key from public.rental_projects
 where public.is_staff() order by name_key,id;
revoke all on public.warehouse_project_names from public,anon,authenticated;
grant select on public.warehouse_project_names to authenticated;

create or replace function public.rental_project_inbox(staff_view boolean,state_filter text)
returns table(group_id uuid,project_name text,email text,entries jsonb)
language sql stable security invoker set search_path='' as $$
 select coalesce(g.id,r.project_id,r.id),coalesce(g.name,p.name,r.production),
  case when min(c.email)=max(c.email) then min(c.email) end,
  jsonb_agg(jsonb_build_object('id',r.id,'email',c.email,'kind',r.kind,'status',r.status,'pickup',r.pickup,'due',r.due,
   'last',m.last_message,'offer_status',q.status,'valid_until',q.valid_until,'booking_status',b.status) order by r.created_at desc,r.id)
 from public.rental_requests r join public.customers c on c.id=r.customer_id
 left join public.rental_projects p on p.id=r.project_id
 left join public.warehouse_project_names g on staff_view and g.name_key=p.name_key
 left join lateral (select jsonb_build_object('body',body,'staff',staff) last_message from public.request_messages
  where request_id=r.id order by created_at desc,id desc limit 1) m on true
 left join lateral (select id,status,valid_until from public.quotes where request_id=r.id and issued_at is not null
  order by issued_at desc,id desc limit 1) q on true
 left join public.reservations b on b.request_id=r.id
 where ((staff_view and public.is_staff()) or (not staff_view and c.user_id=auth.uid()))
  and (state_filter='' or r.status=state_filter)
 group by coalesce(g.id,r.project_id,r.id),coalesce(g.name,p.name,r.production)
 order by max(r.created_at) desc,coalesce(g.id,r.project_id,r.id)
$$;

create or replace function public.rental_project_agenda(first_day date,last_day date,prop uuid default null)
returns table(group_id uuid,project_name text,email text,entries jsonb)
language sql stable security invoker set search_path='' as $$
 with bookings as (
  select coalesce(g.id,r.project_id,b.id) project,coalesce(g.name,p.name,r.production,'Reserva de almacén') name,c.email,b.id,b.status,b.request_id,
   min(i.pickup) first_pickup,jsonb_agg(jsonb_build_object('product_id',i.product_id,'name',product.name,'quantity',i.quantity,
    'pickup',i.pickup,'due',i.due) order by i.pickup,product.name,i.due,i.product_id) items
  from public.reservation_items i join public.reservations b on b.id=i.reservation_id join public.products product on product.id=i.product_id
  left join public.customers c on c.id=b.customer_id
  left join public.rental_requests r on r.id=b.request_id left join public.rental_projects p on p.id=r.project_id
  left join public.warehouse_project_names g on g.name_key=p.name_key
  where public.is_staff() and i.starts_on<=last_day and i.ends_on>=first_day and (prop is null or prop=i.product_id)
  group by g.id,g.name,r.project_id,b.id,p.name,r.production,c.email,b.request_id
 )
 select project,name,case when min(bookings.email)=max(bookings.email) then min(bookings.email) end,jsonb_agg(jsonb_build_object('id',id,'status',status,'request_id',request_id,'email',bookings.email,'items',items) order by first_pickup,id)
 from bookings group by project,name order by min(first_pickup),project
$$;
