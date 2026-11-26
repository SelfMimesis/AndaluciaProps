create table public.notification_outbox(
 id uuid primary key default gen_random_uuid(), request_id uuid not null references public.rental_requests,
 recipient text not null check(recipient in ('customer','warehouse')), sent_at timestamptz,
 created_at timestamptz not null default now(),unique(request_id,recipient)
);
alter table public.notification_outbox enable row level security;
revoke all on public.notification_outbox from anon,authenticated;
create function public.submit_request(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid; verified_email text; req uuid; item record;
begin
 select email into verified_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if verified_email is null then raise exception 'Verifica tu correo antes de enviar la solicitud'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 insert into public.customers(user_id,email) values(auth.uid(),verified_email) on conflict(user_id) do update set email=excluded.email returning id into owner_id;
 select id into req from public.rental_requests where customer_id=owner_id and submission_id=(payload->>'submission')::uuid;
 if req is not null then return req; end if;
 if (select count(*) from public.rental_requests where customer_id=owner_id and created_at>now()-interval '1 hour')>=5 then raise exception 'Límite de solicitudes alcanzado'; end if;
 if (payload->>'pickup')::date<current_date or length(trim(payload->>'production')) not between 1 and 240 or length(payload->>'notes')>3000 or jsonb_array_length(payload->'items') not between 1 and 200 then raise exception 'Comprueba los datos y las fechas'; end if;
 insert into public.rental_requests(customer_id,submission_id,pickup,due,production,transport,notes)
 values(owner_id,(payload->>'submission')::uuid,(payload->>'pickup')::date,(payload->>'due')::date,payload->>'production',(payload->>'transport')::boolean,payload->>'notes') returning id into req;
 for item in select * from jsonb_to_recordset(payload->'items') as x(id uuid,quantity integer) loop
 if not exists(select from public.products p where p.id=item.id and status='published') then raise exception 'Una pieza ya no está publicada'; end if;
 insert into public.request_items(request_id,product_id,quantity) values(req,item.id,item.quantity);
 end loop;
 if not exists(select from public.request_items where request_id=req) then raise exception 'Selección vacía'; end if;
 insert into public.notification_outbox(request_id,recipient) values(req,'customer'),(req,'warehouse');
 return req;
end $$;
revoke all on function public.submit_request(jsonb) from public,anon;
grant execute on function public.submit_request(jsonb) to authenticated;
create policy own_customer on public.customers for select to authenticated using(user_id=auth.uid());
create policy own_requests on public.rental_requests for select to authenticated using(exists(select from public.customers c where c.id=customer_id and c.user_id=auth.uid()));
create policy own_items on public.request_items for select to authenticated using(exists(select from public.rental_requests r join public.customers c on c.id=r.customer_id where r.id=request_id and c.user_id=auth.uid()));
