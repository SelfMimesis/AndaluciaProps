-- Only the warehouse can mark a physical count as ready for the public calendar.
create function public.save_product_with_availability(payload jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  piece uuid;
  checked boolean := coalesce((payload->>'verified')::boolean, false);
begin
  if not public.is_staff() then raise exception 'Permiso denegado'; end if;
  if checked and (payload->>'quantity') is null then
    raise exception 'Introduce las unidades inventariadas para publicar la disponibilidad.';
  end if;
  piece := public.save_product(payload);
  update public.inventory set verified = checked where product_id = piece and verified <> checked;
  return piece;
end $$;
revoke all on function public.save_product_with_availability(jsonb) from public, anon;
grant execute on function public.save_product_with_availability(jsonb) to authenticated;

-- The only public result is whether the requested number of units fits.
create function public.catalog_availability(
  piece_slug text, first_day date, last_day date, units integer, daily boolean
) returns table(day date, state text)
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Europe/Madrid')::date;
begin
  if units is null or units not between 1 and 9999 or daily is null
    or first_day is null or last_day is null or not isfinite(first_day) or not isfinite(last_day)
    or first_day < date '0001-01-01' or last_day > date '9999-12-31'
    or last_day < first_day or last_day < today or (not daily and first_day < today)
    or (daily and last_day - first_day > 30) then
    raise exception 'Consulta de disponibilidad no válida';
  end if;
  return query
    select slot.start_day,
      case when i.quantity is null or i.verified is not true then 'unknown'
           when i.quantity - public.peak_occupation(p.id, slot.start_day - i.buffer_before,
               (case when daily then slot.start_day else last_day end) + i.buffer_after) >= units then 'available'
           else 'unavailable' end
    from public.products p
    left join public.inventory i on i.product_id = p.id
    cross join generate_series(0, case when daily then last_day - greatest(first_day, today) else 0 end) as offsets(n)
    cross join lateral (select greatest(first_day, today) + offsets.n as start_day) slot
    where p.slug = piece_slug and p.status = 'published'
    order by slot.start_day;
end $$;
revoke all on function public.catalog_availability(text,date,date,integer,boolean) from public;
grant execute on function public.catalog_availability(text,date,date,integer,boolean) to anon, authenticated;
