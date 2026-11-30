-- A project belongs to one customer. Reusing a reference never joins two accounts.
create table public.rental_projects (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.customers,
 name text not null check (length(trim(name)) between 1 and 240),
 name_key text generated always as (lower(trim(regexp_replace(name,'[[:space:]]+',' ','g')))) stored,
 unique(customer_id,name_key), unique(id,customer_id)
);
alter table public.rental_projects enable row level security;
revoke all on public.rental_projects from public,anon,authenticated;
grant select on public.rental_projects to authenticated;
create policy visible_rental_projects on public.rental_projects for select to authenticated
 using (public.is_staff() or exists (select from public.customers c where c.id=customer_id and c.user_id=auth.uid()));
alter table public.rental_requests add column project_id uuid,
 add foreign key (project_id,customer_id) references public.rental_projects(id,customer_id);
insert into public.rental_projects(customer_id,name)
 select customer_id,trim(regexp_replace(production,'[[:space:]]+',' ','g')) from public.rental_requests
 where kind='rental' order by created_at,id on conflict(customer_id,name_key) do nothing;
update public.rental_requests r set project_id=p.id from public.rental_projects p
 where r.kind='rental' and p.customer_id=r.customer_id and p.name_key=lower(trim(regexp_replace(r.production,'[[:space:]]+',' ','g')));
alter table public.rental_requests add check(kind<>'rental' or project_id is not null);
create index rental_requests_by_project on public.rental_requests(project_id,created_at desc);

alter table public.request_items add column line_id uuid not null default gen_random_uuid(),
 add column pickup date, add column due date;
update public.request_items i set pickup=r.pickup,due=r.due from public.rental_requests r where r.id=i.request_id;
alter table public.request_items drop constraint request_items_pkey, add primary key(line_id),
 alter column pickup set not null, alter column due set not null, add check(due>=pickup),
 add unique(request_id,product_id,pickup,due);

-- Historical issued offers retain their immutable snapshot dates.
alter table public.quote_items add column pickup date, add column due date,
 add check ((pickup is null)=(due is null) and due>=pickup);
alter table public.reservation_items add column pickup date,add column due date;
update public.reservation_items i set pickup=r.pickup,due=r.due from public.reservations r where r.id=i.reservation_id;
alter table public.reservation_items drop constraint reservation_items_pkey,
 add primary key(reservation_id,product_id,pickup,due), add check(due>=pickup);
create function public.default_reservation_period() returns trigger language plpgsql set search_path='' as $$
begin
 if new.pickup is null and new.due is null then
  select r.pickup,r.due into strict new.pickup,new.due from public.reservations r where r.id=new.reservation_id;
 end if;
 return new;
end $$;
create trigger default_reservation_period before insert on public.reservation_items
 for each row execute function public.default_reservation_period();

create or replace function public.insert_rental_request(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid; verified_email text; req uuid; project uuid; project_name text;
 lines jsonb; first_day date; last_day date; valid boolean;
 code text:=nullif(upper(trim(payload->>'coupon')),'');
begin
 select email into verified_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if verified_email is null then raise exception 'Verifica tu correo antes de enviar la solicitud'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 insert into public.customers(user_id,email) values(auth.uid(),verified_email)
 on conflict(user_id) do update set email=excluded.email returning id into owner_id;
 select id into req from public.rental_requests where customer_id=owner_id and submission_id=(payload->>'submission')::uuid;
 if req is not null then return req; end if;
 if (select count(*) from public.rental_requests where customer_id=owner_id and created_at>now()-interval '1 hour')>=5 then raise exception 'Límite de solicitudes alcanzado'; end if;
 project_name:=trim(regexp_replace(payload->>'production','[[:space:]]+',' ','g'));
 if coalesce(length(project_name),0) not between 1 and 240 then raise exception 'Indica el nombre del proyecto'; end if;
 if code is not null and code !~ '^[A-Z0-9_-]{1,40}$' then raise exception 'Código de descuento no válido'; end if;
 if length(payload->>'notes')>3000 or jsonb_typeof(payload->'items') is distinct from 'array' or jsonb_array_length(payload->'items') not between 1 and 200 then raise exception 'Revisa la selección'; end if;
 with resolved as (
  select p.id,x.quantity,
   case when x.pickup is null and x.due is null then (payload->>'pickup')::date else x.pickup end pickup,
   case when x.pickup is null and x.due is null then (payload->>'due')::date else x.due end due
  from jsonb_to_recordset(payload->'items') x(id text,quantity integer,pickup date,due date)
  left join public.products p on (p.id::text=x.id or p.original_id::text=x.id) and p.status='published'
 )
 select jsonb_agg(to_jsonb(resolved)),min(pickup),max(due),
  bool_and(id is not null and quantity is not null and quantity between 1 and 9999
   and pickup is not null and due is not null and isfinite(due) and pickup>=(now() at time zone 'Europe/Madrid')::date and due>=pickup)
 into lines,first_day,last_day,valid from resolved;
 if valid is not true then raise exception 'Revisa las fechas, las cantidades y las piezas publicadas'; end if;
 insert into public.rental_projects(customer_id,name) values(owner_id,project_name) on conflict(customer_id,name_key) do nothing;
 select id,name into strict project,project_name from public.rental_projects where customer_id=owner_id and name_key=lower(project_name);
 insert into public.rental_requests(customer_id,project_id,submission_id,pickup,due,production,transport,notes,requested_coupon)
 values(owner_id,project,(payload->>'submission')::uuid,first_day,last_day,project_name,(payload->>'transport')::boolean,payload->>'notes',code) returning id into req;
 insert into public.request_items(request_id,product_id,quantity,pickup,due)
 select req,id,sum(quantity),pickup,due from jsonb_to_recordset(lines) x(id uuid,quantity integer,pickup date,due date)
 group by id,pickup,due;
 insert into public.notification_outbox(request_id,recipient) values(req,'customer'),(req,'warehouse');
 return req;
end $$;
create or replace function public.submit_request(payload jsonb) returns uuid language sql security definer set search_path='' as $$
 select public.insert_rental_request(payload);
$$;

create or replace function public.confirm_reservation(first_day date,last_day date,items jsonb,origin text,client uuid default null,quote uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare line record; stock public.inventory; booking uuid; period_start date; period_end date;
begin
 if not public.is_staff() then raise exception 'Permiso denegado'; end if;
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

create or replace function public.issue_rental_quote(ticket uuid, offer jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare r public.rental_requests; q uuid; c public.discount_codes; line record;
 subtotal numeric(12,2):=0; reduction numeric(12,2):=0; freight numeric(12,2):=(offer->>'transport')::numeric;
 tax numeric(5,2):=(offer->>'tax')::numeric; vat numeric(12,2); expiry date:=(offer->>'until')::date;
 code text:=nullif(upper(trim(offer->>'code')),''); unit numeric(12,2);
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select * into strict r from public.rental_requests where id=ticket for update;
 if r.status<>'in_review' or exists(select from public.quotes where request_id=ticket and status='accepted') then raise exception 'Acepta primero la solicitud y comprueba su estado';end if;
 if expiry is null or expiry<current_date or freight is null or freight<0 or tax is null or tax not between 0 and 100 then raise exception 'Revisa la validez, transporte e impuestos';end if;
 if exists(select from public.quotes where request_id=ticket and status='sent' and valid_until>=current_date) then raise exception 'Ya hay un presupuesto vigente';end if;
 update public.quotes set status='expired' where request_id=ticket and status='sent';
 insert into public.quotes(request_id,valid_until,transport,tax_rate) values(ticket,expiry,freight,tax) returning id into q;
 for line in select * from public.request_items where request_id=ticket loop
  unit:=coalesce(offer->'prices'->>line.line_id::text,offer->'prices'->>line.product_id::text)::numeric;
  if unit is null or unit<0 or unit::text='NaN' then raise exception 'Introduce el precio de todas las piezas';end if;
  insert into public.quote_items(quote_id,product_id,name,sku,quantity,unit_price,pickup,due) values(q,line.product_id,line.item_name,line.item_sku,line.quantity,unit,line.pickup,line.due);
  subtotal:=subtotal+unit*line.quantity;
 end loop;
 if code is not null then
  select * into c from public.discount_codes where discount_codes.code=upper(trim(offer->>'code')) for update;
  if c.id is null or not c.active or c.valid_until<current_date or subtotal<c.minimum then raise exception 'Cupón inactivo, caducado o mínimo no alcanzado';end if;
  if c.usage_limit is not null and (select count(*) from public.quotes where coupon_id=c.id and (status='accepted' or (status='sent' and valid_until>=current_date)))>=c.usage_limit then raise exception 'El cupón ha agotado sus usos';end if;
  reduction:=least(subtotal,case when c.kind='fixed' then c.amount else round(subtotal*c.amount/100,2) end);
 end if;
 vat:=round((subtotal-reduction+freight)*tax/100,2);
 update public.quotes set status='sent',coupon_id=c.id,discount=reduction,issued_at=now(),
 snapshot=jsonb_build_object('production',r.production,'pickup',r.pickup,'due',r.due,'subtotal',subtotal,'discount',reduction,'code',code,'transport',freight,'tax',tax,'vat',vat,'total',subtotal-reduction+freight+vat,'currency','EUR') where id=q;
 return q;
end $$;
create or replace function public.book_request(ticket uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare r public.rental_requests;q public.quotes;booking uuid;items jsonb;
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select * into strict r from public.rental_requests where id=ticket for update;
 select * into strict q from public.quotes where request_id=ticket and status='accepted';
 select id into booking from public.reservations where quote_id=q.id;
 if booking is not null then return booking;end if;
 if r.status<>'in_review' or r.due<current_date then raise exception 'La solicitud no se puede reservar';end if;
 select jsonb_agg(jsonb_build_object('product_id',product_id,'quantity',quantity,'pickup',coalesce(pickup,(q.snapshot->>'pickup')::date),'due',coalesce(due,(q.snapshot->>'due')::date))) into items from public.quote_items where quote_id=q.id;
 booking:=public.confirm_reservation(r.pickup,r.due,items,'web',r.customer_id,q.id);
 update public.rental_requests set status='closed' where id=ticket;
 return booking;
end $$;

create function public.request_line_availability(ticket uuid) returns table(line_id uuid,product_id uuid,units_available integer)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 return query select i.line_id,i.product_id,case when s.quantity is not null then greatest(0,s.quantity-public.peak_occupation(i.product_id,i.pickup-s.buffer_before,i.due+s.buffer_after)) end
 from public.request_items i left join public.inventory s on s.product_id=i.product_id where i.request_id=ticket;
end $$;
create or replace function public.request_availability(ticket uuid) returns table(product_id uuid,units_available integer)
language sql stable security invoker set search_path='' as $$
 select a.product_id,a.units_available from public.request_line_availability(ticket) a
$$;

-- Paginate project headings, so a project's requests always appear together.
create function public.rental_project_inbox(staff_view boolean,state_filter text)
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
 left join public.reservations b on b.quote_id=q.id
 where ((staff_view and public.is_staff()) or (not staff_view and c.user_id=auth.uid()))
  and (state_filter='' or r.status=state_filter)
 group by coalesce(r.project_id,r.id),coalesce(p.name,r.production),c.email
 order by max(r.created_at) desc,coalesce(r.project_id,r.id)
$$;

create function public.rental_project_agenda(first_day date,last_day date,prop uuid default null)
returns table(group_id uuid,project_name text,email text,entries jsonb)
language sql stable security invoker set search_path='' as $$
 with bookings as (
  select coalesce(r.project_id,b.id) project,coalesce(p.name,r.production,'Reserva de almacén') name,c.email,b.id,b.status,q.request_id,
   min(i.pickup) first_pickup,jsonb_agg(jsonb_build_object('product_id',i.product_id,'name',product.name,'quantity',i.quantity,
    'pickup',i.pickup,'due',i.due) order by i.pickup,product.name,i.due,i.product_id) items
  from public.reservation_items i join public.reservations b on b.id=i.reservation_id join public.products product on product.id=i.product_id
  left join public.customers c on c.id=b.customer_id left join public.quotes q on q.id=b.quote_id
  left join public.rental_requests r on r.id=q.request_id left join public.rental_projects p on p.id=r.project_id
  where public.is_staff() and i.starts_on<=last_day and i.ends_on>=first_day and (prop is null or prop=i.product_id)
  group by r.project_id,b.id,p.name,r.production,c.email,q.request_id
 )
 select project,name,bookings.email,jsonb_agg(jsonb_build_object('id',id,'status',status,'request_id',request_id,'items',items) order by first_pickup,id)
 from bookings group by project,name,bookings.email order by min(first_pickup),project
$$;
revoke all on function public.request_line_availability(uuid),public.rental_project_inbox(boolean,text),public.rental_project_agenda(date,date,uuid) from public,anon;
grant execute on function public.request_line_availability(uuid),public.rental_project_inbox(boolean,text),public.rental_project_agenda(date,date,uuid) to authenticated;
