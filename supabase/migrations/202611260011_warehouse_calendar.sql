create function public.agenda_days(first_day date,last_day date,prop uuid default null)
returns table(day date,units bigint) language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 if first_day is null or last_day is null or last_day<first_day or last_day-first_day>62 then raise exception 'Intervalo no válido';end if;
 return query with periods as (
 select i.starts_on,i.ends_on,i.quantity from public.reservation_items i join public.reservations r on r.id=i.reservation_id
 where r.status in ('confirmed','delivered','in_progress') and (prop is null or i.product_id=prop) and i.starts_on<=last_day and i.ends_on>=first_day
 union all select b.starts_on,b.ends_on,b.quantity from public.inventory_blocks b where b.active and (prop is null or b.product_id=prop) and b.starts_on<=last_day and b.ends_on>=first_day
 ), dates as (select first_day+n as d from generate_series(0,last_day-first_day) n)
 select d,coalesce(sum(p.quantity),0)::bigint from dates left join periods p on d between p.starts_on and p.ends_on group by d order by d;
end $$;
revoke all on function public.agenda_days(date,date,uuid) from public,anon;
grant execute on function public.agenda_days(date,date,uuid) to authenticated;
