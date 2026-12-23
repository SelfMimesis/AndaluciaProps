create or replace function public.issue_rental_quote_internal(ticket uuid, offer jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare r public.rental_requests; q uuid; c public.discount_codes; line record;
 subtotal numeric(12,2):=0; reduction numeric(12,2):=0; freight numeric(12,2):=(offer->>'transport')::numeric;
 tax numeric(5,2):=(offer->>'tax')::numeric; vat numeric(12,2);
 code text:=nullif(upper(trim(offer->>'code')),''); unit numeric(12,2);
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select * into strict r from public.rental_requests where id=ticket for update;
 if r.status<>'in_review' or exists(select from public.quotes where request_id=ticket and status='accepted') then raise exception 'Acepta primero la solicitud y comprueba su estado';end if;
 if freight is null or freight<0 or tax is null or tax not between 0 and 100 then raise exception 'Revisa el transporte y los impuestos';end if;
 if exists(select from public.quotes where request_id=ticket and status='sent') then raise exception 'Ya hay un presupuesto vigente';end if;
 insert into public.quotes(request_id,transport,tax_rate) values(ticket,freight,tax) returning id into q;
 for line in select * from public.request_items where request_id=ticket loop
  unit:=coalesce(offer->'prices'->>line.line_id::text,offer->'prices'->>line.product_id::text)::numeric;
  if unit is null or unit<0 or unit::text='NaN' then raise exception 'Introduce el precio de todas las piezas';end if;
  insert into public.quote_items(quote_id,product_id,name,sku,quantity,unit_price,pickup,due) values(q,line.product_id,line.item_name,line.item_sku,line.quantity,unit,line.pickup,line.due);
  subtotal:=subtotal+unit*line.quantity;
 end loop;
 if code is not null then
  select * into c from public.discount_codes where discount_codes.code=upper(trim(offer->>'code')) for update;
  if c.id is null or not c.active or c.valid_until<current_date or subtotal<c.minimum then raise exception 'Cupón inactivo, caducado o mínimo no alcanzado';end if;
  if c.usage_limit is not null and (select count(*) from public.quotes where coupon_id=c.id and (status='accepted' or (status='sent')))>=c.usage_limit then raise exception 'El cupón ha agotado sus usos';end if;
  reduction:=least(subtotal,case when c.kind='fixed' then c.amount else round(subtotal*c.amount/100,2) end);
 end if;
 vat:=round((subtotal-reduction+freight)*tax/100,2);
 update public.quotes set status='sent',coupon_id=c.id,discount=reduction,issued_at=now(),
 snapshot=jsonb_build_object('production',r.production,'pickup',r.pickup,'due',r.due,'subtotal',subtotal,'discount',reduction,'code',code,'transport',freight,'tax',tax,'vat',vat,'total',subtotal-reduction+freight+vat,'currency','EUR') where id=q;
 return q;
end $$;
