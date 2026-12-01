create table public.team_events (
  id uuid primary key,
  series_id uuid not null,
  is_recurring boolean not null default false,
  title text not null check(length(trim(title)) between 1 and 160),
  kind text not null check(kind in ('turno','reunion','tarea','ausencia')),
  assignee text not null check(length(assignee)<=120),
  location text not null check(length(location)<=240),
  notes text not null check(length(notes)<=4000),
  starts_at timestamptz not null,
  ends_at timestamptz not null check(ends_at>starts_at),
  all_day boolean not null,
  email text check(email is null or (length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')),
  minutes_before integer not null check(minutes_before in (-1,0,10,30,60,1440)),
  version integer not null default 1,
  cancelled boolean not null default false,
  created_by uuid not null references auth.users,
  notify_at timestamptz, sent_at timestamptz, lease_until timestamptz
);
create index team_events_range on public.team_events(starts_at,ends_at) where not cancelled;
create index team_events_series on public.team_events(series_id);
create index team_events_due on public.team_events(notify_at) where email is not null and not cancelled and sent_at is null;
alter table public.team_events enable row level security;
revoke all on public.team_events from public,anon,authenticated;
grant select on public.team_events to authenticated;
create policy team_events_staff on public.team_events for select to authenticated using (public.is_staff());

create function public.save_team_event(payload jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  event_id uuid := (payload->>'id')::uuid;
  previous integer := (payload->>'version')::integer;
  frequency text := payload->>'repeat';
  occurrences integer := (payload->>'count')::integer;
  start_wall timestamp := (payload->>'start')::timestamp;
  end_wall timestamp := (payload->>'end')::timestamp;
  span interval := end_wall-start_wall;
  notice integer := (payload->>'minutes_before')::integer;
  recipient text := nullif(trim(payload->>'email'),'');
  delta interval; local_start timestamp; first_at timestamptz; last_at timestamptz; due_at timestamptz;
  zone constant text := 'Europe/Madrid'; i integer;
begin
  if not public.is_staff() then raise exception 'Permiso denegado'; end if;
  if event_id is null or previous is null or start_wall is null or end_wall is null or
     occurrences is null or occurrences not between 1 and 52 or frequency is null or
     frequency not in ('none','daily','weekdays','weekly','monthly') or
     (frequency='none' and occurrences<>1) or (previous<>0 and occurrences<>1) or
     span<=interval '0' or span>interval '366 days' then raise exception 'Revisa las fechas y la repetición'; end if;
  if (payload->>'all_day')::boolean and (start_wall::time<>'00:00' or end_wall::time<>'00:00') then
    raise exception 'El evento de día completo debe abarcar días enteros'; end if;
  if frequency='weekdays' and extract(isodow from start_wall)>5 then
    raise exception 'Elige un inicio entre lunes y viernes'; end if;
  perform pg_advisory_xact_lock(hashtextextended(event_id::text,0));
  if previous=0 and exists(select from public.team_events where id=event_id) then
    if exists(select from public.team_events where id=event_id and created_by=auth.uid()) then return event_id; end if;
    raise exception 'Identificador en uso';
  end if;
  for i in 0..occurrences-1 loop
    delta := case frequency when 'weekly' then make_interval(days=>7*i)
      when 'weekdays' then make_interval(days=>i+2*((extract(isodow from start_wall)::integer-1+i)/5))
      when 'monthly' then make_interval(months=>i) else make_interval(days=>i) end;
    local_start:=start_wall+delta;
    first_at:=local_start at time zone zone;
    last_at:=(local_start+span) at time zone zone;
    if (first_at at time zone zone)<>local_start or (last_at at time zone zone)<>local_start+span then
      raise exception 'Esa hora no existe en Madrid por el cambio horario'; end if;
    due_at:=case when recipient is null then null when notice=-1 then now() else first_at-make_interval(mins=>notice) end;
    if previous=0 then
      insert into public.team_events(id,series_id,is_recurring,title,kind,assignee,location,notes,starts_at,ends_at,all_day,email,minutes_before,notify_at,created_by)
      values(case when i=0 then event_id else gen_random_uuid() end,event_id,occurrences>1,trim(payload->>'title'),payload->>'kind',payload->>'assignee',payload->>'location',payload->>'notes',
        first_at,last_at,(payload->>'all_day')::boolean,recipient,notice,due_at,auth.uid());
    else
      update public.team_events set title=trim(payload->>'title'),kind=payload->>'kind',assignee=payload->>'assignee',location=payload->>'location',notes=payload->>'notes',
        starts_at=first_at,ends_at=last_at,all_day=(payload->>'all_day')::boolean,email=recipient,minutes_before=notice,
        notify_at=due_at,version=version+1,sent_at=null,lease_until=null
      where id=event_id and version=previous and not cancelled;
      if not found then raise exception 'El evento ha cambiado. Recarga el calendario'; end if;
    end if;
  end loop;
  return event_id;
end $$;
create function public.cancel_team_event(event_id uuid,expected_version integer,include_following boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare anchor public.team_events;
begin
  if not public.is_staff() then raise exception 'Permiso denegado'; end if;
  select * into anchor from public.team_events where id=event_id and version=expected_version and not cancelled for update;
  if not found then raise exception 'El evento ha cambiado. Recarga el calendario'; end if;
  update public.team_events set cancelled=true,version=version+1,notify_at=null
    where not cancelled and (id=event_id or (include_following and series_id=anchor.series_id and starts_at>=anchor.starts_at));
end $$;
create function public.claim_team_reminders() returns setof public.team_events
language sql security definer set search_path='' as $$
  with pending as (
    select id from public.team_events where not cancelled and email is not null and sent_at is null and notify_at<=now()
    and ends_at>now() and (lease_until is null or lease_until<=now()) order by notify_at,id limit 20 for update skip locked
  ) update public.team_events e set lease_until=now()+interval '5 minutes'
    from pending where e.id=pending.id returning e.*
$$;
create function public.finish_team_reminder(event_id uuid,event_version integer) returns void
language sql security definer set search_path='' as $$
  update public.team_events set sent_at=now(),lease_until=null where id=event_id and version=event_version and not cancelled
$$;
create function public.team_reminder_current(event_id uuid,event_version integer) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from public.team_events where id=event_id and version=event_version and not cancelled
    and sent_at is null and lease_until>now() and ends_at>now())
$$;
revoke all on function public.team_reminder_current(uuid,integer) from public,anon,authenticated;
grant execute on function public.team_reminder_current(uuid,integer) to service_role;
revoke all on function public.save_team_event(jsonb),public.cancel_team_event(uuid,integer,boolean),public.claim_team_reminders(),public.finish_team_reminder(uuid,integer) from public,anon,authenticated;
grant execute on function public.save_team_event(jsonb),public.cancel_team_event(uuid,integer,boolean) to authenticated;
grant execute on function public.claim_team_reminders(),public.finish_team_reminder(uuid,integer) to service_role;
