alter table public.rental_requests add column visit_time time;
drop function public.request_visit(date,text,uuid);
create function public.request_visit(visit_day date,visit_time time,details text,submission uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare email_address text; client uuid; ticket uuid;
begin
 select email into email_address from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if email_address is null then raise exception 'Verifica tu cuenta';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 insert into public.customers(user_id,email) values(auth.uid(),email_address) on conflict(user_id) do update set email=excluded.email returning id into client;
 select id into ticket from public.rental_requests where customer_id=client and submission_id=submission;
 if ticket is not null then return ticket;end if;
 if visit_day is null or visit_time is null or visit_time >= time '24:00' or visit_day + visit_time <= (now() at time zone 'Europe/Madrid') or coalesce(length(trim(details)),0) not between 1 and 3000 then raise exception 'Revisa el día, la hora y el motivo de la visita';end if;
 if (select count(*) from public.rental_requests where customer_id=client and created_at>now()-interval '1 hour')>=5 then raise exception 'Límite de solicitudes alcanzado';end if;
 insert into public.rental_requests(customer_id,submission_id,pickup,due,production,notes,kind,visit_time) values(client,submission,visit_day,visit_day,'Visita al almacén',trim(details),'visit',visit_time) returning id into ticket;
 return ticket;
end $$;
revoke all on function public.request_visit(date,time,text,uuid) from public,anon;
grant execute on function public.request_visit(date,time,text,uuid) to authenticated;

create or replace function public.scheduled_calendar_movements(first_day date, until_day date, prop uuid)
returns table (source_id uuid, request_id uuid, project_id uuid, status text, kind text, day date, units bigint, at_time time)
language sql stable security definer set search_path='' as $$
  select m.source_id,m.request_id,m.project_id,m.status,m.kind,m.day,
    coalesce(g.units,m.units),coalesce(r.visit_time,g.at_time,t.at_time)
  from public.team_calendar_movements(first_day,until_day,prop) m
  left join public.rental_requests r on m.kind='evento' and r.id=m.request_id
  left join lateral (
    select sum(i.quantity)::bigint units, case m.kind when 'recogida' then i.pickup_time else i.due_time end at_time
    from public.request_items i
    where i.request_id=m.request_id and i.pickup_time is not null and (prop is null or i.product_id=prop)
      and ((m.kind='recogida' and i.pickup=m.day) or (m.kind='entrega' and i.due=m.day))
    group by 2
  ) g on true
  left join calendar_private.movement_times t
    on (t.rental_id,t.kind,t.day)=(coalesce(m.request_id,m.source_id),m.kind,m.day)
  where public.is_staff()
$$;
