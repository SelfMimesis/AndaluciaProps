-- A published piece can be requested before its first physical count.
-- Exact quantities still require a count approved for the public calendar.
create or replace function public.catalog_availability(
  piece_slug text, first_day date, last_day date, units integer, daily boolean
) returns table(day date, state text)
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Europe/Madrid')::date;
  piece record;
  first_slot date;
  has_periods boolean;
  occupied integer;
begin
  if units is null or units not between 1 and 9999 or daily is null
    or first_day is null or last_day is null or not isfinite(first_day) or not isfinite(last_day)
    or first_day < date '0001-01-01' or last_day > date '9999-12-31'
    or last_day < first_day or last_day < today or (not daily and first_day < today)
    or (daily and last_day - first_day > 30) then
    raise exception 'Consulta de disponibilidad no válida';
  end if;

  select p.id, i.quantity, i.verified, coalesce(i.buffer_before, 0) as prep,
    coalesce(i.buffer_after, 0) as turnaround into piece
  from public.products p left join public.inventory i on i.product_id = p.id
  where p.slug = piece_slug and p.status = 'published';
  if not found then return; end if;

  first_slot := greatest(today, first_day);
  -- Most pieces have no movements in the search window. These indexed checks skip
  -- the peak calculation when possible. peak_occupation decides which states count.
  has_periods := exists(select from public.reservation_items ri where ri.product_id = piece.id
      and ri.starts_on <= last_day + piece.turnaround and ri.ends_on >= first_slot - piece.prep)
    or exists(select from public.inventory_blocks b where b.product_id = piece.id and b.active
      and b.starts_on <= last_day + piece.turnaround and b.ends_on >= first_slot - piece.prep);
  for day in select first_slot + n
    from generate_series(0, case when daily then last_day - first_slot else 0 end) as offsets(n)
  loop
    occupied := 0;
    if has_periods then
      occupied := public.peak_occupation(piece.id, day - piece.prep,
        (case when daily then day else last_day end) + piece.turnaround);
    end if;
    state := case
      when piece.quantity = 0 then 'unavailable'
      when piece.verified and piece.quantity is not null then
        case when piece.quantity - occupied >= units then 'available' else 'unavailable' end
      when occupied > 0 then 'unavailable'
      when units = 1 then 'available'
      else 'unknown'
    end;
    return next;
  end loop;
end $$;
