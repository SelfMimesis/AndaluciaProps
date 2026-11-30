-- Each request has a private conversation, one current offer and at most one booking.
alter table public.rental_requests add column requested_coupon text;
alter table public.request_items add column item_name text, add column item_sku text;
update public.request_items i set item_name=p.name,item_sku=p.sku from public.products p where p.id=i.product_id;
create function public.snapshot_request_item() returns trigger language plpgsql set search_path='' as $$
begin select name,sku into strict new.item_name,new.item_sku from public.products where id=new.product_id; return new; end $$;
create trigger snapshot_item before insert on public.request_items for each row execute function public.snapshot_request_item();

alter function public.submit_request(jsonb) rename to insert_rental_request;
revoke execute on function public.insert_rental_request(jsonb) from public,anon,authenticated;
create function public.submit_request(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare req uuid; code text:=nullif(upper(trim(payload->>'coupon')),''); lines jsonb;
begin
 if code is not null and code !~ '^[A-Z0-9_-]{1,40}$' then raise exception 'Código de descuento no válido'; end if;
 -- Resolve selections already saved by an earlier version of the public catalogue.
 select jsonb_agg(jsonb_build_object('id',p.id,'quantity',x.quantity)) into lines
 from jsonb_to_recordset(payload->'items') x(id text,quantity integer)
 left join public.products p on p.id::text=x.id or p.original_id::text=x.id;
 req:=public.insert_rental_request(jsonb_set(payload,'{items}',coalesce(lines,'[]')));
 if code is not null then update public.rental_requests set requested_coupon=code where id=req and requested_coupon is null; end if;
 return req;
end $$;
revoke all on function public.submit_request(jsonb) from public,anon;
grant execute on function public.submit_request(jsonb) to authenticated;

create function public.can_read_request(ticket uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.rental_requests r join public.customers c on c.id=r.customer_id where r.id=ticket and (public.is_staff() or c.user_id=auth.uid()))
$$;
create table public.request_messages(
 id uuid primary key default gen_random_uuid(),request_id uuid not null references public.rental_requests,
 author_id uuid not null references auth.users, staff boolean not null,body text not null check(length(trim(body)) between 1 and 3000),
 nonce uuid not null,created_at timestamptz not null default now(),unique(author_id,nonce)
);
create index request_conversation on public.request_messages(request_id,created_at,id);
alter table public.request_messages enable row level security;
revoke all on public.request_messages from public,anon,authenticated;
grant select on public.request_messages to authenticated;
create policy conversation_participants on public.request_messages for select to authenticated using(public.can_read_request(request_id));
create function public.post_message(ticket uuid, message text, submission uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.can_read_request(ticket) then raise exception 'Solicitud inaccesible'; end if;
 insert into public.request_messages(request_id,author_id,staff,body,nonce) values(ticket,auth.uid(),public.is_staff(),trim(message),submission)
 on conflict(author_id,nonce) do nothing;
end $$;
create table public.discount_codes(
 id uuid primary key default gen_random_uuid(),code text unique not null check(code ~ '^[A-Z0-9_-]{1,40}$'),
 kind text not null check(kind in ('percent','fixed')),amount numeric(12,2) not null check(amount>0 and (kind<>'percent' or amount<=100)),
 minimum numeric(12,2) not null default 0 check(minimum>=0),valid_until date,usage_limit integer check(usage_limit>0),
 active boolean not null default true,created_at timestamptz not null default now()
);
alter table public.discount_codes enable row level security;
revoke all on public.discount_codes from public,anon,authenticated;
grant select,insert,update on public.discount_codes to authenticated;
create policy staff_codes on public.discount_codes for all to authenticated using(public.is_staff()) with check(public.is_staff());
alter table public.quotes add column coupon_id uuid references public.discount_codes;
create index quotes_coupon on public.quotes(coupon_id,status);
create policy customer_quotes on public.quotes for select to authenticated using(issued_at is not null and public.can_read_request(request_id));
create policy customer_quote_lines on public.quote_items for select to authenticated using(exists(select from public.quotes q where q.id=quote_id));
create policy customer_bookings on public.reservations for select to authenticated using(exists(select from public.customers c where c.id=customer_id and c.user_id=auth.uid()));
create index request_customer_created on public.rental_requests(customer_id,created_at desc);

create function public.review_request(ticket uuid, decision text) returns void language plpgsql security definer set search_path='' as $$
declare r public.rental_requests;
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select * into strict r from public.rental_requests where id=ticket for update;
 if decision='accept' and r.status in ('received','in_review') then
  update public.rental_requests set status='in_review' where id=ticket;
 elsif decision='reject' and r.status in ('received','in_review') and not exists(select from public.quotes where request_id=ticket and status='accepted') then
  update public.quotes set status='cancelled' where request_id=ticket and status='sent';
  update public.rental_requests set status='rejected' where id=ticket;
 else raise exception 'La solicitud ya cambió de estado'; end if;
end $$;

-- Unit prices cover the entire rental period. All monetary calculations happen in PostgreSQL.
create function public.issue_rental_quote(ticket uuid, offer jsonb) returns uuid language plpgsql security definer set search_path='' as $$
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
  unit:=(offer->'prices'->>line.product_id::text)::numeric;
  if unit is null or unit<0 or unit::text='NaN' then raise exception 'Introduce el precio de todas las piezas';end if;
  insert into public.quote_items(quote_id,product_id,name,sku,quantity,unit_price) values(q,line.product_id,line.item_name,line.item_sku,line.quantity,unit);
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
create function public.reply_rental_quote(offer_id uuid,accepted boolean) returns void language plpgsql security definer set search_path='' as $$
declare q public.quotes;r public.rental_requests;
begin
 select r1.* into strict r from public.rental_requests r1 join public.quotes q1 on q1.request_id=r1.id join public.customers c on c.id=r1.customer_id where c.user_id=auth.uid() and q1.id=offer_id for update of r1;
 select * into strict q from public.quotes where id=offer_id for update;
 if q.status<>'sent' or q.valid_until<current_date or r.status<>'in_review' then raise exception 'El presupuesto ya no está disponible';end if;
 update public.quotes set status=case when accepted then 'accepted' else 'rejected' end where id=offer_id;
end $$;
create function public.book_request(ticket uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare r public.rental_requests;q public.quotes;booking uuid;items jsonb;
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select * into strict r from public.rental_requests where id=ticket for update;
 select * into strict q from public.quotes where request_id=ticket and status='accepted';
 select id into booking from public.reservations where quote_id=q.id;
 if booking is not null then return booking;end if;
 if r.status<>'in_review' or r.due<current_date then raise exception 'La solicitud no se puede reservar';end if;
 select jsonb_agg(jsonb_build_object('product_id',product_id,'quantity',quantity)) into items from public.quote_items where quote_id=q.id;
 booking:=public.confirm_reservation(r.pickup,r.due,items,'web',r.customer_id,q.id);
 update public.rental_requests set status='closed' where id=ticket;
 return booking;
end $$;
create function public.change_booking(booking uuid,step text) returns void language plpgsql security definer set search_path='' as $$
declare s text;
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select status into strict s from public.reservations where id=booking for update;
 if not ((s='confirmed' and step in ('delivered','cancelled')) or (s in ('delivered','in_progress') and step='returned')) then raise exception 'Transición de alquiler no disponible';end if;
 update public.reservations set status=step where id=booking;
end $$;
create function public.visible_catalog_media(object_path text) returns boolean language sql stable security invoker set search_path='' as $$
 select public.is_staff() or exists(select from public.product_images where storage_path=object_path) or exists(select from public.categories where image_path=object_path)
 or exists(select from public.projects where cover_path=object_path or object_path=any(gallery)) or exists(select from public.news where cover_path=object_path or object_path=any(gallery))
$$;
revoke all on function public.can_read_request(uuid),public.post_message(uuid,text,uuid),public.review_request(uuid,text),public.issue_rental_quote(uuid,jsonb),public.reply_rental_quote(uuid,boolean),public.book_request(uuid),public.change_booking(uuid,text) from public,anon;
grant execute on function public.can_read_request(uuid),public.post_message(uuid,text,uuid),public.review_request(uuid,text),public.issue_rental_quote(uuid,jsonb),public.reply_rental_quote(uuid,boolean),public.book_request(uuid),public.change_booking(uuid,text) to authenticated;
revoke all on function public.visible_catalog_media(text) from public;
grant execute on function public.visible_catalog_media(text) to anon,authenticated;
