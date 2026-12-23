create table calendar_private.movement_times (
  rental_id uuid not null,
  kind text not null check (kind in ('recogida','entrega')),
  day date not null,
  at_time time not null,
  primary key (rental_id,kind,day)
);

create function public.scheduled_calendar_movements(first_day date, until_day date, prop uuid)
returns table (source_id uuid, request_id uuid, project_id uuid, status text, kind text, day date, units bigint, at_time time)
language sql stable security definer set search_path='' as $$
  select m.*, t.at_time
  from public.team_calendar_movements(first_day,until_day,prop) m
  left join calendar_private.movement_times t
    on (t.rental_id,t.kind,t.day)=(coalesce(m.request_id,m.source_id),m.kind,m.day)
  where public.is_staff()
$$;

create function public.schedule_calendar_movement(source uuid, movement_kind text, on_day date, new_time time, previous_time time)
returns void language plpgsql security definer set search_path='' as $$
declare rental uuid;
begin
  if not public.is_staff() or movement_kind not in ('recogida','entrega') or new_time is null or new_time >= time '24:00' then
    raise exception 'Movimiento no válido';
  end if;
  select coalesce(m.request_id,m.source_id) into strict rental
    from public.team_calendar_movements(on_day,on_day+1,null) m
    where m.source_id=source and m.kind=movement_kind;
  if previous_time is null then
    insert into calendar_private.movement_times values (rental,movement_kind,on_day,new_time)
      on conflict do nothing;
  else
    update calendar_private.movement_times set at_time=new_time
      where rental_id=rental and kind=movement_kind and day=on_day and at_time=previous_time;
  end if;
  if not found then raise exception 'Horario modificado'; end if;
end $$;
revoke all on function public.scheduled_calendar_movements(date,date,uuid),public.schedule_calendar_movement(uuid,text,date,time,time) from public,anon;
grant execute on function public.scheduled_calendar_movements(date,date,uuid),public.schedule_calendar_movement(uuid,text,date,time,time) to authenticated;
