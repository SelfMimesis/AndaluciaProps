-- One warehouse movement per source, direction and actual line date.
-- Preparations are forecasts. Booking lines take over as soon as a reservation exists.
create index request_items_calendar_pickup on public.request_items(pickup);
create index request_items_calendar_due on public.request_items(due);
create index reservation_items_calendar_pickup on public.reservation_items(pickup);
create index reservation_items_calendar_due on public.reservation_items(due);

create function public.team_calendar_movements(first_day date, until_day date)
returns table (source_id uuid, request_id uuid, project_id uuid, status text, kind text, day date, units bigint)
language sql stable security invoker set search_path='' as $$
  with lines as (
    select r.id as source_id, r.id as request_id, r.project_id, r.status, i.pickup, i.due, i.quantity
    from public.request_items i join public.rental_requests r on r.id=i.request_id
    where public.is_staff() and r.kind='rental' and r.status='in_review'
      and ((i.pickup>=first_day and i.pickup<until_day) or (i.due>=first_day and i.due<until_day))
      and not exists (select from public.quotes q join public.reservations b on b.quote_id=q.id where q.request_id=r.id)
    union all
    select b.id, q.request_id, r.project_id, b.status, i.pickup, i.due, i.quantity
    from public.reservation_items i join public.reservations b on b.id=i.reservation_id
    left join public.quotes q on q.id=b.quote_id
    left join public.rental_requests r on r.id=q.request_id
    where public.is_staff() and b.status<>'cancelled'
      and ((i.pickup>=first_day and i.pickup<until_day) or (i.due>=first_day and i.due<until_day))
  )
  select l.source_id, l.request_id, l.project_id, l.status, m.kind, m.day, sum(l.quantity)
  from lines l cross join lateral (values ('recogida',l.pickup),('entrega',l.due)) m(kind,day)
  where m.day>=first_day and m.day<until_day
  group by l.source_id,l.request_id,l.project_id,l.status,m.kind,m.day
  order by m.day,l.source_id,m.kind
$$;
revoke all on function public.team_calendar_movements(date,date) from public,anon;
grant execute on function public.team_calendar_movements(date,date) to authenticated;
