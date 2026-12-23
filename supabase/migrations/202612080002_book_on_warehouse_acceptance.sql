alter table public.reservations add column request_id uuid unique references public.rental_requests(id);
update public.reservations b set request_id=q.request_id from public.quotes q where q.id=b.quote_id;

create function public.allocate_reservation(first_day date,last_day date,items jsonb,origin text,client uuid,quote uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare line record; stock public.inventory; booking uuid; period_start date; period_end date;
begin
 -- Owner-only allocator. Public entry points enforce staff MFA.
 if first_day is null or last_day is null or last_day<first_day or jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 200 then raise exception 'Solicitud no válida'; end if;
 insert into public.reservations(pickup,due,channel,customer_id,quote_id,status) values(first_day,last_day,origin,client,quote,'confirmed') returning id into booking;
 for line in
  select product_id,coalesce(pickup,first_day) pickup,coalesce(due,last_day) due,sum(quantity)::int quantity,
   bool_and(coalesce(quantity,0)>0 and ((pickup is null)=(due is null))) valid
  from jsonb_to_recordset(items) x(product_id uuid,quantity integer,pickup date,due date)
  group by product_id,coalesce(pickup,first_day),coalesce(due,last_day) order by 1,2,3
 loop
  if not line.valid or line.due<line.pickup or line.pickup<first_day or line.due>last_day then raise exception 'Revisa las fechas y unidades de cada pieza'; end if;
  select * into strict stock from public.inventory where product_id=line.product_id for update;
  period_start:=line.pickup-stock.buffer_before;
  period_end:=line.due+stock.buffer_after;
  if stock.quantity is null or stock.quantity-public.peak_occupation(line.product_id,period_start,period_end)<line.quantity then raise exception 'Existencias insuficientes o pendientes de inventariar'; end if;
  insert into public.reservation_items(reservation_id,product_id,quantity,starts_on,ends_on,pickup,due)
   values(booking,line.product_id,line.quantity,period_start,period_end,line.pickup,line.due);
 end loop;
 return booking;
end $$;

revoke all on function public.allocate_reservation(date,date,jsonb,text,uuid,uuid) from public,anon,authenticated;

create or replace function public.confirm_reservation(first_day date,last_day date,items jsonb,origin text,client uuid default null,quote uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
begin
 if not public.is_staff() then raise exception 'Permiso denegado'; end if;
 return public.allocate_reservation(first_day,last_day,items,origin,client,quote);
end $$;

create function public.reserve_request_items(r public.rental_requests) returns uuid
language plpgsql set search_path='' as $$
declare booking uuid; items jsonb;
begin
 select id into booking from public.reservations where request_id=r.id;
 if found then return booking; end if;
 if r.due < (now() at time zone 'Europe/Madrid')::date then raise exception 'Las fechas de la solicitud han pasado'; end if;
 select jsonb_agg(jsonb_build_object('product_id',product_id,'quantity',quantity,'pickup',pickup,'due',due))
 into items from public.request_items where request_id=r.id;
 booking:=public.allocate_reservation(r.pickup,r.due,items,'web',r.customer_id,null);
 update public.reservations set request_id=r.id where id=booking;
 return booking;
end $$;
revoke all on function public.reserve_request_items(public.rental_requests) from public,anon,authenticated;

create or replace function public.review_request(ticket uuid,decision text) returns void language plpgsql security definer set search_path='' as $$
declare r public.rental_requests;
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select * into strict r from public.rental_requests where id=ticket for update;
 if decision='accept' and r.status in ('received','in_review') then
 if r.kind='rental' then perform public.reserve_request_items(r); end if;
 update public.rental_requests set status=case when r.kind='visit' then 'closed' else 'in_review' end where id=ticket;
 elsif decision='reject' and r.status in ('received','in_review') and not exists(select from public.reservations where request_id=ticket) and not exists(select from public.quotes where request_id=ticket and status='accepted') then
 update public.quotes set status='cancelled' where request_id=ticket and status='sent';
 update public.rental_requests set status='rejected' where id=ticket;
 else raise exception 'La solicitud ya cambió de estado';end if;
end $$;

create or replace function public.book_request(ticket uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare booking uuid;
begin
 if not public.is_staff() then raise exception 'Permiso denegado'; end if;
 select id into strict booking from public.reservations where request_id=ticket;
 return booking;
end $$;

-- Existing accepted rentals with outstanding dates use the same capacity checks.
do $$
declare r public.rental_requests;
begin
 for r in select * from public.rental_requests where kind='rental' and status='in_review'
   and due >= (now() at time zone 'Europe/Madrid')::date order by created_at,id for update
 loop
   perform public.reserve_request_items(r);
 end loop;
end $$;

create or replace function public.change_booking(booking uuid,step text) returns void language plpgsql security definer set search_path='' as $$
declare s text;
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select status into strict s from public.reservations where id=booking for update;
 if not ((s='confirmed' and step in ('delivered','cancelled')) or (s in ('delivered','in_progress') and step='returned')) then raise exception 'Transición de alquiler no disponible';end if;
 update public.reservations set status=step where id=booking;
 update public.rental_requests set status='closed' where id=(select b.request_id from public.reservations b where b.id=booking) and status='in_review';
end $$;

create or replace function public.rental_project_inbox(staff_view boolean,state_filter text)
returns table(group_id uuid,project_name text,email text,entries jsonb)
language sql stable security invoker set search_path='' as $$
 select coalesce(r.project_id,r.id),coalesce(p.name,r.production),c.email,
  jsonb_agg(jsonb_build_object('id',r.id,'kind',r.kind,'status',r.status,'pickup',r.pickup,'due',r.due,
   'last',m.last_message,'offer_status',q.status,'valid_until',q.valid_until,'booking_status',b.status) order by r.created_at desc,r.id)
 from public.rental_requests r join public.customers c on c.id=r.customer_id
 left join public.rental_projects p on p.id=r.project_id
 left join lateral (select jsonb_build_object('body',body,'staff',staff) last_message from public.request_messages
  where request_id=r.id order by created_at desc,id desc limit 1) m on true
 left join lateral (select id,status,valid_until from public.quotes where request_id=r.id and issued_at is not null
  order by issued_at desc,id desc limit 1) q on true
 left join public.reservations b on b.request_id=r.id
 where ((staff_view and public.is_staff()) or (not staff_view and c.user_id=auth.uid()))
  and (state_filter='' or r.status=state_filter)
 group by coalesce(r.project_id,r.id),coalesce(p.name,r.production),c.email
 order by max(r.created_at) desc,coalesce(r.project_id,r.id)
$$;

create or replace function public.rental_project_agenda(first_day date,last_day date,prop uuid default null)
returns table(group_id uuid,project_name text,email text,entries jsonb)
language sql stable security invoker set search_path='' as $$
 with bookings as (
  select coalesce(r.project_id,b.id) project,coalesce(p.name,r.production,'Reserva de almacén') name,c.email,b.id,b.status,b.request_id,
   min(i.pickup) first_pickup,jsonb_agg(jsonb_build_object('product_id',i.product_id,'name',product.name,'quantity',i.quantity,
    'pickup',i.pickup,'due',i.due) order by i.pickup,product.name,i.due,i.product_id) items
  from public.reservation_items i join public.reservations b on b.id=i.reservation_id join public.products product on product.id=i.product_id
  left join public.customers c on c.id=b.customer_id
  left join public.rental_requests r on r.id=b.request_id left join public.rental_projects p on p.id=r.project_id
  where public.is_staff() and i.starts_on<=last_day and i.ends_on>=first_day and (prop is null or prop=i.product_id)
  group by r.project_id,b.id,p.name,r.production,c.email,b.request_id
 )
 select project,name,bookings.email,jsonb_agg(jsonb_build_object('id',id,'status',status,'request_id',request_id,'items',items) order by first_pickup,id)
 from bookings group by project,name,bookings.email order by min(first_pickup),project
$$;

create or replace function public.team_calendar_movements(first_day date, until_day date, prop uuid)
returns table (source_id uuid, request_id uuid, project_id uuid, status text, kind text, day date, units bigint)
language sql stable security invoker set search_path='' as $$
  with lines as (
    select r.id as source_id, r.id as request_id, r.project_id, r.status, i.pickup, i.due, i.quantity
    from public.request_items i join public.rental_requests r on r.id=i.request_id
    where public.is_staff() and r.kind='rental' and r.status='in_review'
      and (prop is null or i.product_id=prop)
      and ((i.pickup>=first_day and i.pickup<until_day) or (i.due>=first_day and i.due<until_day))
      and not exists (select from public.reservations b where b.request_id=r.id)
    union all
    select b.id, b.request_id, r.project_id, b.status, i.pickup, i.due, i.quantity
    from public.reservation_items i join public.reservations b on b.id=i.reservation_id
    left join public.rental_requests r on r.id=b.request_id
    where public.is_staff() and b.status<>'cancelled'
      and (prop is null or i.product_id=prop)
      and ((i.pickup>=first_day and i.pickup<until_day) or (i.due>=first_day and i.due<until_day))
  )
  select l.source_id, l.request_id, l.project_id, l.status, m.kind, m.day, sum(l.quantity)
  from lines l cross join lateral (values ('recogida',l.pickup),('entrega',l.due)) m(kind,day)
  where m.day>=first_day and m.day<until_day
  group by l.source_id,l.request_id,l.project_id,l.status,m.kind,m.day
  order by m.day,l.source_id,m.kind
$$;
