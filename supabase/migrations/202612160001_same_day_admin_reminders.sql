-- Historical day-before deliveries keep their identity. A movement now has one
-- same-day notice per appointment time and administrator; visits still use ''.
alter table calendar_private.owner_deliveries add column slot text not null default '';
alter table calendar_private.owner_deliveries
  drop constraint owner_deliveries_pkey,
  add primary key (source_id, kind, event_day, owner_id, slot);

-- Use the same appointment groups for the staff calendar and the mail worker.
create function calendar_private.line_slots(rental uuid, movement text, on_day date, prop uuid)
returns table (units bigint, at_time time)
language sql stable set search_path='' as $$
  select sum(i.quantity), case movement when 'recogida' then i.pickup_time else i.due_time end
  from public.request_items i
  where i.request_id=rental and i.pickup_time is not null and (prop is null or i.product_id=prop)
    and ((movement='recogida' and i.pickup=on_day) or (movement='entrega' and i.due=on_day))
  group by 2
$$;
create or replace function public.scheduled_calendar_movements(first_day date, until_day date, prop uuid)
returns table (source_id uuid, request_id uuid, project_id uuid, status text, kind text, day date, units bigint, at_time time)
language sql stable security definer set search_path='' as $$
  select m.source_id,m.request_id,m.project_id,m.status,m.kind,m.day,
    coalesce(g.units,m.units),coalesce(r.visit_time,g.at_time,t.at_time)
  from public.team_calendar_movements(first_day,until_day,prop) m
  left join public.rental_requests r on m.kind='evento' and r.id=m.request_id
  left join lateral calendar_private.line_slots(m.request_id,m.kind,m.day,prop) g on true
  left join calendar_private.movement_times t
    on (t.rental_id,t.kind,t.day)=(coalesce(m.request_id,m.source_id),m.kind,m.day)
  where public.is_staff()
$$;

create function calendar_private.owner_events_due(as_of timestamptz)
returns table(source_id uuid,kind text,event_day date,title text,owner_id uuid,email text,at_time time,slot text)
language sql stable set search_path='' as $$
  with dates as (select (as_of at time zone 'Europe/Madrid')::date as today),
  bookings as (
    select distinct b.id,b.request_id,r.production,m.kind,m.day
    from public.reservations b join public.reservation_items i on i.reservation_id=b.id
    left join public.rental_requests r on r.id=b.request_id
    cross join lateral (values ('recogida',i.pickup),('entrega',i.due)) m(kind,day)
    cross join dates d
    where m.day=d.today and (b.status='confirmed' or (m.kind='entrega' and b.status in ('delivered','in_progress')))
  ), events(id,kind,day,title,starts_at) as (
    select b.id,case b.kind when 'recogida' then 'pickup' else 'return' end,b.day,
      concat_ws(' · ',case b.kind when 'recogida' then 'Recogida de material' else 'Devolución de material' end,b.production),
      (b.day + coalesce(g.at_time,t.at_time)) at time zone 'Europe/Madrid'
    from bookings b
    left join lateral calendar_private.line_slots(b.request_id,b.kind,b.day,null) g on true
    left join calendar_private.movement_times t
      on (t.rental_id,t.kind,t.day)=(coalesce(b.request_id,b.id),b.kind,b.day)
    union all
    select e.id,case e.kind when 'recogida' then 'team-pickup' else 'team-return' end,d.today,
      concat_ws(' · ',case e.kind when 'recogida' then 'Recogida' else 'Devolución' end,e.title),
      case when not e.all_day then e.starts_at end
    from public.team_events e cross join dates d
    where e.kind in ('recogida','entrega') and not e.cancelled
      and e.starts_at >= (d.today::timestamp at time zone 'Europe/Madrid')
      and e.starts_at < ((d.today+1)::timestamp at time zone 'Europe/Madrid')
    union all
    select r.id,'visit',r.pickup,'Visita al almacén',(r.pickup+r.visit_time) at time zone 'Europe/Madrid'
    from public.rental_requests r cross join dates d
    where r.kind='visit' and r.status='closed' and r.pickup between d.today and d.today+1
  )
  select e.id,e.kind,e.day,e.title,p.id,u.email::text,(e.starts_at at time zone 'Europe/Madrid')::time,
    case when e.kind='visit' then '' else coalesce((e.starts_at at time zone 'Europe/Madrid')::time::text,'day') end
  from events e cross join public.profiles p join auth.users u on u.id=p.id
  where p.role='admin' and u.email_confirmed_at is not null and u.email is not null
    and as_of >= case
      when e.kind='visit' then ((e.day-1 + time '09:00') at time zone 'Europe/Madrid')
      when e.starts_at is null then ((e.day + time '09:00') at time zone 'Europe/Madrid')
      else e.starts_at - interval '30 minutes'
    end
$$;
revoke all on function calendar_private.owner_events_due(timestamptz),
  calendar_private.line_slots(uuid,text,date,uuid) from public,anon,authenticated;
drop view calendar_private.due_owner_events;
create view calendar_private.due_owner_events as select * from calendar_private.owner_events_due(now());

drop function public.claim_owner_reminders();
create function public.claim_owner_reminders()
returns table(source_id uuid,kind text,event_day date,owner_id uuid,claim uuid,email text,title text,at_time time)
language sql security definer set search_path='' as $$
  with candidates as (
    select e.* from calendar_private.due_owner_events e
    left join calendar_private.owner_deliveries d using(source_id,kind,event_day,owner_id,slot)
    where d.claim is null or (d.sent_at is null and d.leased_until<=now())
    order by e.event_day,e.at_time nulls last,e.source_id,e.kind,e.owner_id limit 25
  ), leases as (
    insert into calendar_private.owner_deliveries as d
      (source_id,kind,event_day,owner_id,slot,claim,leased_until)
    select c.source_id,c.kind,c.event_day,c.owner_id,c.slot,gen_random_uuid(),now()+interval '10 minutes' from candidates c
    on conflict(source_id,kind,event_day,owner_id,slot) do update
      set claim=excluded.claim,leased_until=excluded.leased_until
      where d.sent_at is null and d.leased_until<=now()
    returning *
  )
  select c.source_id,c.kind,c.event_day,c.owner_id,l.claim,c.email,c.title,c.at_time
  from candidates c join leases l using(source_id,kind,event_day,owner_id,slot)
$$;
create or replace function public.owner_reminder_current(token uuid,recipient text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from calendar_private.owner_deliveries d
    join calendar_private.due_owner_events e using(source_id,kind,event_day,owner_id,slot)
    where d.claim=token and d.sent_at is null and d.leased_until>now() and e.email=recipient)
$$;
revoke all on function public.claim_owner_reminders() from public,anon,authenticated;
grant execute on function public.claim_owner_reminders() to ap_mail_worker;
