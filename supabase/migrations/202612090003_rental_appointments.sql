alter table public.request_items
  add column pickup_time time,
  add column due_time time,
  drop constraint request_items_request_id_product_id_pickup_due_key,
  add check ((pickup_time is null) = (due_time is null)),
  add check (pickup_time < time '24:00' and due_time < time '24:00'
    and (due > pickup or due_time > pickup_time));

create or replace function public.insert_rental_request(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid; verified_email text; req uuid; project uuid; project_name text;
 lines jsonb; first_day date; last_day date; valid boolean;
 code text:=nullif(upper(trim(payload->>'coupon')),'');
begin
 select email into verified_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if verified_email is null then raise exception 'Verifica tu correo antes de enviar la solicitud'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 insert into public.customers(user_id,email) values(auth.uid(),verified_email)
 on conflict(user_id) do update set email=excluded.email returning id into owner_id;
 select id into req from public.rental_requests where customer_id=owner_id and submission_id=(payload->>'submission')::uuid;
 if req is not null then return req; end if;
 if (select count(*) from public.rental_requests where customer_id=owner_id and created_at>now()-interval '1 hour')>=5 then raise exception 'Límite de solicitudes alcanzado'; end if;
 project_name:=trim(regexp_replace(payload->>'production','[[:space:]]+',' ','g'));
 if coalesce(length(project_name),0) not between 1 and 240 then raise exception 'Indica el nombre del proyecto'; end if;
 if code is not null and code !~ '^[A-Z0-9_-]{1,40}$' then raise exception 'Código de descuento no válido'; end if;
 if length(payload->>'notes')>3000 or jsonb_typeof(payload->'items') is distinct from 'array' or jsonb_array_length(payload->'items') not between 1 and 200 then raise exception 'Revisa la selección'; end if;
 with resolved as (
  select p.id,x.quantity,x.pickup_time,x.due_time,
   case when x.pickup is null and x.due is null then (payload->>'pickup')::date else x.pickup end pickup,
   case when x.pickup is null and x.due is null then (payload->>'due')::date else x.due end due
  from jsonb_to_recordset(payload->'items') x(id text,quantity integer,pickup date,due date,pickup_time time,due_time time)
  left join public.products p on (p.id::text=x.id or p.original_id::text=x.id) and p.status='published'
 )
 select jsonb_agg(to_jsonb(resolved)),min(pickup),max(due),
  bool_and(id is not null and quantity is not null and quantity between 1 and 9999
   and pickup_time is not null and due_time is not null and pickup_time < time '24:00' and due_time < time '24:00'
   and (due>pickup or due_time>pickup_time) and pickup is not null and due is not null and isfinite(due) and pickup>=(now() at time zone 'Europe/Madrid')::date and due>=pickup)
 into lines,first_day,last_day,valid from resolved;
 if valid is not true then raise exception 'Revisa las fechas, las horas, las cantidades y las piezas publicadas'; end if;
 insert into public.rental_projects(customer_id,name) values(owner_id,project_name) on conflict(customer_id,name_key) do nothing;
 select id,name into strict project,project_name from public.rental_projects where customer_id=owner_id and name_key=lower(project_name);
 insert into public.rental_requests(customer_id,project_id,submission_id,pickup,due,production,transport,notes,requested_coupon)
 values(owner_id,project,(payload->>'submission')::uuid,first_day,last_day,project_name,false,payload->>'notes',code) returning id into req;
 insert into public.request_items(request_id,product_id,quantity,pickup,due,pickup_time,due_time)
 select req,id,sum(quantity),pickup,due,pickup_time,due_time from jsonb_to_recordset(lines) x(id uuid,quantity integer,pickup date,due date,pickup_time time,due_time time)
 group by id,pickup,due,pickup_time,due_time;
 insert into public.notification_outbox(request_id,recipient) values(req,'customer'),(req,'warehouse');
 return req;
end $$;
create or replace function public.reserve_request_items(r public.rental_requests) returns uuid
language plpgsql set search_path='' as $$
declare booking uuid; items jsonb;
begin
 select id into booking from public.reservations where request_id=r.id;
 if found then return booking; end if;
 if exists(select from public.request_items where request_id=r.id and pickup_time is null) then raise exception 'Indica la hora de recogida y devolución de cada pieza'; end if;
 if r.due < (now() at time zone 'Europe/Madrid')::date then raise exception 'Las fechas de la solicitud han pasado'; end if;
 select jsonb_agg(jsonb_build_object('product_id',product_id,'quantity',quantity,'pickup',pickup,'due',due))
 into items from public.request_items where request_id=r.id;
 booking:=public.allocate_reservation(r.pickup,r.due,items,'web',r.customer_id,null);
 update public.reservations set request_id=r.id where id=booking;
 return booking;
end $$;

-- Both entry points serialize on the same request before allocating inventory.
create or replace function public.review_scheduled_request(ticket uuid,decision text,schedule jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_staff() then raise exception 'Permiso denegado'; end if;
  perform 1 from public.rental_requests where id=ticket and status='received' for update;
  if found and decision='accept' then
    update public.request_items i
      set pickup_time=(schedule->>('pickup_time:'||i.line_id))::time,
          due_time=(schedule->>('due_time:'||i.line_id))::time
      where i.request_id=ticket and i.pickup_time is null;
  end if;
  perform public.review_request(ticket,decision);
end $$;
revoke all on function public.review_scheduled_request(uuid,text,jsonb) from public,anon;
grant execute on function public.review_scheduled_request(uuid,text,jsonb) to authenticated;

create or replace function public.scheduled_calendar_movements(first_day date, until_day date, prop uuid)
returns table (source_id uuid, request_id uuid, project_id uuid, status text, kind text, day date, units bigint, at_time time)
language sql stable security definer set search_path='' as $$
  select m.source_id,m.request_id,m.project_id,m.status,m.kind,m.day,
    coalesce(g.units,m.units),coalesce(g.at_time,t.at_time)
  from public.team_calendar_movements(first_day,until_day,prop) m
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

-- Legacy bookings with only dates continue to use their existing calendar appointments.
create or replace function public.schedule_calendar_movement(source uuid, movement_kind text, on_day date, new_time time, previous_time time)
returns void language plpgsql security definer set search_path='' as $$
declare rental uuid;
begin
  if not public.is_staff() or movement_kind not in ('recogida','entrega') or new_time is null or new_time >= time '24:00' then
    raise exception 'Movimiento no válido';
  end if;
  select coalesce(m.request_id,m.source_id) into strict rental
    from public.team_calendar_movements(on_day,on_day+1,null) m
    where m.source_id=source and m.kind=movement_kind;
  if exists(select from public.request_items where request_id=rental and pickup_time is not null) then
    update public.request_items i set
      pickup_time=case when movement_kind='recogida' then new_time else i.pickup_time end,
      due_time=case when movement_kind='entrega' then new_time else i.due_time end
    where i.request_id=rental and
      ((movement_kind='recogida' and i.pickup=on_day and i.pickup_time=previous_time)
       or (movement_kind='entrega' and i.due=on_day and i.due_time=previous_time));
 elsif previous_time is null then
    insert into calendar_private.movement_times values (rental,movement_kind,on_day,new_time)
      on conflict do nothing;
  else
    update calendar_private.movement_times set at_time=new_time
      where rental_id=rental and kind=movement_kind and day=on_day and at_time=previous_time;
  end if;
  if not found then raise exception 'Horario modificado'; end if;
end $$;

create or replace function public.issue_rental_quote(ticket uuid, offer jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Permiso denegado'; end if;
  if nullif(trim(offer ->> 'code'), '') is not null then
    raise exception 'Los códigos de descuento están desactivados';
  end if;
  return public.issue_rental_quote_internal(ticket, (offer - 'code') || jsonb_build_object('transport',0));
end;
$$;
