create function public.request_availability(ticket uuid) returns table(product_id uuid,units_available integer) language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 return query select i.product_id,case when stock.quantity is null then null else greatest(0,stock.quantity-public.peak_occupation(i.product_id,r.pickup-stock.buffer_before,r.due+stock.buffer_after)) end
 from public.rental_requests r join public.request_items i on i.request_id=r.id left join public.inventory stock on stock.product_id=i.product_id where r.id=ticket;
end $$;
revoke all on function public.request_availability(uuid) from public,anon;
grant execute on function public.request_availability(uuid) to authenticated;
-- An already submitted selection keeps the original coupon and contents, even on a conflicting retry.
create or replace function public.submit_request(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare req uuid; code text:=nullif(upper(trim(payload->>'coupon')),''); lines jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 select r.id into req from public.rental_requests r join public.customers c on c.id=r.customer_id where c.user_id=auth.uid() and r.submission_id=(payload->>'submission')::uuid;
 if req is not null then return req;end if;
 if code is not null and code !~ '^[A-Z0-9_-]{1,40}$' then raise exception 'Código de descuento no válido';end if;
 select jsonb_agg(jsonb_build_object('id',p.id,'quantity',x.quantity)) into lines from jsonb_to_recordset(payload->'items') x(id text,quantity integer)
 left join public.products p on p.id::text=x.id or p.original_id::text=x.id;
 req:=public.insert_rental_request(jsonb_set(payload,'{items}',coalesce(lines,'[]')));
 if code is not null then update public.rental_requests set requested_coupon=code where id=req;end if;
 return req;
end $$;
