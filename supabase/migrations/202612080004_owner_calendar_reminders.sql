create or replace function public.team_calendar_movements(first_day date, until_day date, prop uuid)
returns table (source_id uuid, request_id uuid, project_id uuid, status text, kind text, day date, units bigint)
language sql stable security invoker set search_path='' as $$
  with lines as (
    select r.id as source_id, r.id as request_id, r.project_id, r.status, i.pickup, i.due, i.quantity
    from public.request_items i join public.rental_requests r on r.id=i.request_id
    where public.is_staff() and r.kind='rental' and r.status='in_review'
      and (prop is null or i.product_id=prop)
      and ((i.pickup>=first_day and i.pickup<until_day) or (i.due>=first_day and i.due<until_day))
      and not exists (select from public.reservations b where b.request_id=r.id)
    union all
    select b.id, b.request_id, r.project_id, b.status, i.pickup, i.due, i.quantity
    from public.reservation_items i join public.reservations b on b.id=i.reservation_id
    left join public.rental_requests r on r.id=b.request_id
    where public.is_staff() and b.status<>'cancelled'
      and (prop is null or i.product_id=prop)
      and ((i.pickup>=first_day and i.pickup<until_day) or (i.due>=first_day and i.due<until_day))
  )
  select l.source_id, l.request_id, l.project_id, l.status, m.kind, m.day, sum(l.quantity)
  from lines l cross join lateral (values ('recogida',l.pickup),('entrega',l.due)) m(kind,day)
  where m.day>=first_day and m.day<until_day
  group by l.source_id,l.request_id,l.project_id,l.status,m.kind,m.day
  union all
  select r.id,r.id,r.project_id,r.status,'evento',r.pickup,0::bigint
  from public.rental_requests r
  where public.is_staff() and prop is null and r.kind='visit' and r.status='closed'
    and r.pickup>=first_day and r.pickup<until_day
  order by 6,1,5
$$;

-- Only the restricted mail worker can claim deliveries. Read current business data
-- so a cancellation, a changed date or removal of an owner invalidates the alert.
create schema if not exists calendar_private;
revoke all on schema calendar_private from public, anon, authenticated;
create table calendar_private.owner_deliveries (
  source_id uuid not null, kind text not null, event_day date not null, owner_id uuid not null,
  claim uuid not null, leased_until timestamptz not null, sent_at timestamptz,
  primary key(source_id,kind,event_day,owner_id)
);

create view calendar_private.due_owner_events as
with dates as (select (now() at time zone 'Europe/Madrid')::date as today),
events as (
  select r.id as source_id,'visit' as kind,r.pickup as event_day,'Visita al almacén' as title
  from public.rental_requests r, dates d
  where r.kind='visit' and r.status='closed' and r.pickup between d.today and d.today+1
  union all
  select distinct b.id,m.kind,m.day,
    concat_ws(' · ',case m.kind when 'pickup' then 'Recogida de material' else 'Devolución de material' end, r.production)
  from public.reservations b join public.reservation_items i on i.reservation_id=b.id
  left join public.rental_requests r on r.id=b.request_id
  cross join lateral (values ('pickup',i.pickup),('return',i.due)) m(kind,day)
  cross join dates d
  where m.day between d.today and d.today+1
    and (b.status='confirmed' or (m.kind='return' and b.status in ('delivered','in_progress')))
)
select e.*,p.id as owner_id,u.email from events e
cross join public.profiles p join auth.users u on u.id=p.id
where p.role='admin' and u.email_confirmed_at is not null and u.email is not null
  and now() >= (((e.event_day-1) + time '09:00') at time zone 'Europe/Madrid');

create function public.claim_owner_reminders()
returns table(source_id uuid,kind text,event_day date,owner_id uuid,claim uuid,email text,title text)
language sql security definer set search_path='' as $$
  with candidates as (
    select e.* from calendar_private.due_owner_events e
    left join calendar_private.owner_deliveries d using(source_id,kind,event_day,owner_id)
    where d.claim is null or (d.sent_at is null and d.leased_until<=now())
    order by e.event_day,e.source_id,e.kind,e.owner_id limit 25
  ), leases as (
    insert into calendar_private.owner_deliveries as d
    select c.source_id,c.kind,c.event_day,c.owner_id,gen_random_uuid(),now()+interval '10 minutes',null
    from candidates c
    on conflict(source_id,kind,event_day,owner_id) do update
      set claim=excluded.claim,leased_until=excluded.leased_until
      where d.sent_at is null and d.leased_until<=now()
    returning *
  )
  select c.source_id,c.kind,c.event_day,c.owner_id,l.claim,c.email,c.title
  from candidates c join leases l using(source_id,kind,event_day,owner_id)
$$;
create unique index owner_delivery_claim on calendar_private.owner_deliveries(claim);
create function public.owner_reminder_current(token uuid,recipient text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from calendar_private.owner_deliveries d
    join calendar_private.due_owner_events e using(source_id,kind,event_day,owner_id)
    where d.claim=token and d.sent_at is null and d.leased_until>now() and e.email=recipient)
$$;
create function public.finish_owner_reminder(token uuid) returns void
language sql security definer set search_path='' as $$
  update calendar_private.owner_deliveries set sent_at=now() where claim=token and sent_at is null
$$;
revoke all on function public.claim_owner_reminders(),public.owner_reminder_current(uuid,text),public.finish_owner_reminder(uuid) from public,anon,authenticated;
grant execute on function public.claim_owner_reminders(),public.owner_reminder_current(uuid,text),public.finish_owner_reminder(uuid) to ap_mail_worker;
