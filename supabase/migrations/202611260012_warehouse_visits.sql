alter table public.rental_requests add column kind text not null default 'rental' check(kind in ('rental','visit'));
create function public.request_visit(visit_day date,details text,submission uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare email_address text; client uuid; ticket uuid;
begin
 select email into email_address from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if email_address is null then raise exception 'Verifica tu cuenta';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 insert into public.customers(user_id,email) values(auth.uid(),email_address) on conflict(user_id) do update set email=excluded.email returning id into client;
 select id into ticket from public.rental_requests where customer_id=client and submission_id=submission;
 if ticket is not null then return ticket;end if;
 if visit_day is null or visit_day<current_date or length(trim(details)) not between 1 and 3000 then raise exception 'Revisa el día de visita y el motivo';end if;
 if (select count(*) from public.rental_requests where customer_id=client and created_at>now()-interval '1 hour')>=5 then raise exception 'Límite de solicitudes alcanzado';end if;
 insert into public.rental_requests(customer_id,submission_id,pickup,due,production,notes,kind) values(client,submission,visit_day,visit_day,'Visita al almacén',trim(details),'visit') returning id into ticket;
 return ticket;
end $$;
create or replace function public.review_request(ticket uuid,decision text) returns void language plpgsql security definer set search_path='' as $$
declare r public.rental_requests;
begin
 if not public.is_staff() then raise exception 'Permiso denegado';end if;
 select * into strict r from public.rental_requests where id=ticket for update;
 if decision='accept' and r.status in ('received','in_review') then
 update public.rental_requests set status=case when r.kind='visit' then 'closed' else 'in_review' end where id=ticket;
 elsif decision='reject' and r.status in ('received','in_review') and not exists(select from public.quotes where request_id=ticket and status='accepted') then
 update public.quotes set status='cancelled' where request_id=ticket and status='sent';
 update public.rental_requests set status='rejected' where id=ticket;
 else raise exception 'La solicitud ya cambió de estado';end if;
end $$;
revoke all on function public.request_visit(date,text,uuid) from public,anon;
grant execute on function public.request_visit(date,text,uuid) to authenticated;
