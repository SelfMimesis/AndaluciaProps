-- Preserve issued quotes and their snapshots while codes are paused.
revoke select, insert, update on public.discount_codes from authenticated;

create or replace function public.submit_request(payload jsonb) returns uuid
language sql security definer set search_path = '' as $$
  select public.insert_rental_request(payload - 'coupon');
$$;

alter function public.issue_rental_quote(uuid, jsonb) rename to issue_rental_quote_internal;
revoke all on function public.issue_rental_quote_internal(uuid, jsonb) from public, anon, authenticated;

create function public.issue_rental_quote(ticket uuid, offer jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Permiso denegado'; end if;
  if nullif(trim(offer ->> 'code'), '') is not null then
    raise exception 'Los códigos de descuento están desactivados';
  end if;
  return public.issue_rental_quote_internal(ticket, offer - 'code');
end;
$$;
revoke all on function public.issue_rental_quote(uuid, jsonb) from public, anon;
grant execute on function public.issue_rental_quote(uuid, jsonb) to authenticated;
