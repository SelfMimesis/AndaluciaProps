-- Only this explicitly public document is readable outside the warehouse panel.
grant select on public.site_settings to anon;
create policy public_company_details on public.site_settings for select to anon,authenticated using(key='public_company');
create function public.withdraw_rental_quote(offer_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare r public.rental_requests; q public.quotes;
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select req.* into strict r from public.rental_requests req join public.quotes offer on offer.request_id=req.id where offer.id=offer_id for update of req;
 select * into strict q from public.quotes where id=offer_id for update;
 if q.status not in ('sent','accepted') or r.status<>'in_review' or exists(select 1 from public.reservations where quote_id=offer_id) then raise exception 'El presupuesto ya no se puede retirar';end if;
 update public.quotes set status='cancelled' where id=offer_id;
end $$;
revoke all on function public.withdraw_rental_quote(uuid) from public,anon;
grant execute on function public.withdraw_rental_quote(uuid) to authenticated;
