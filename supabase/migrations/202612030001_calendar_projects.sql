-- Calendar projects retain their identity and colour across periods and clients.
create table public.team_calendar_projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check(length(trim(name)) between 1 and 240),
  color_slot integer generated always as identity unique,
  from_rental boolean not null default false
);
create unique index team_calendar_internal_name on public.team_calendar_projects(lower(name)) where not from_rental;
alter table public.team_calendar_projects enable row level security;
revoke all on public.team_calendar_projects from public,anon,authenticated;
grant select on public.team_calendar_projects to authenticated;
create policy team_project_staff on public.team_calendar_projects for select to authenticated using (public.is_staff());

-- Rental projects with the same name can belong to different customers.
create function public.sync_team_rental_project() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.team_calendar_projects(id,name,from_rental) values(new.id,new.name,true)
    on conflict(id) do update set name=excluded.name;
  return new;
end $$;
revoke all on function public.sync_team_rental_project() from public,anon,authenticated;
create trigger sync_team_rental_project after insert or update of name on public.rental_projects
  for each row execute function public.sync_team_rental_project();
insert into public.team_calendar_projects(id,name,from_rental)
  select id,name,true from public.rental_projects order by id;

alter table public.team_events add column project_id uuid references public.team_calendar_projects;
alter table public.team_events drop constraint team_events_kind_check;
alter table public.team_events add constraint team_events_kind_check
  check(kind in ('recogida','entrega','evento','turno','reunion','tarea','ausencia'));

create or replace function public.save_team_event(payload jsonb) returns uuid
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
  project uuid := nullif(payload->>'project_id','')::uuid;
  new_name text := nullif(trim(regexp_replace(payload->>'new_project','[[:space:]]+',' ','g')),'');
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
  if new_name is not null then
    if project is not null then raise exception 'Elige un único proyecto'; end if;
    insert into public.team_calendar_projects(name) values(new_name)
      on conflict (lower(name)) where not from_rental do update set name=team_calendar_projects.name
      returning id into project;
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
      insert into public.team_events(id,series_id,is_recurring,title,kind,project_id,assignee,location,notes,starts_at,ends_at,all_day,email,minutes_before,notify_at,created_by)
      values(case when i=0 then event_id else gen_random_uuid() end,event_id,occurrences>1,trim(payload->>'title'),payload->>'kind',project,payload->>'assignee',payload->>'location',payload->>'notes',
        first_at,last_at,(payload->>'all_day')::boolean,recipient,notice,due_at,auth.uid());
    else
      update public.team_events set title=trim(payload->>'title'),kind=case
          when payload->>'kind'='evento' and kind in ('turno','reunion','tarea','ausencia') then kind
          else payload->>'kind' end,
        project_id=case when payload ? 'project_id' or new_name is not null then project else project_id end,
        assignee=payload->>'assignee',location=payload->>'location',notes=payload->>'notes',
        starts_at=first_at,ends_at=last_at,all_day=(payload->>'all_day')::boolean,email=recipient,minutes_before=notice,
        notify_at=due_at,version=version+1,sent_at=null,lease_until=null
      where id=event_id and version=previous and not cancelled;
      if not found then raise exception 'El evento ha cambiado. Recarga el calendario'; end if;
    end if;
  end loop;
  return event_id;
end $$;
