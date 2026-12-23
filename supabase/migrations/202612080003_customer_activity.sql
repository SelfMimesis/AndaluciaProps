drop function public.reply_rental_quote(uuid, boolean);

create table public.request_activity (
  request_id uuid primary key references public.rental_requests on delete cascade,
  revision integer not null default 1,
  seen integer not null default 0 check (seen between 0 and revision)
);
alter table public.request_activity enable row level security;
revoke all on public.request_activity from public, anon, authenticated;
grant select on public.request_activity to authenticated;
create policy customer_reads_activity on public.request_activity for select to authenticated
using (exists (select 1 from public.rental_requests r join public.customers c on c.id=r.customer_id
               where r.id=request_id and c.user_id=(select auth.uid())));

insert into public.request_activity(request_id)
select r.id from public.rental_requests r where r.status <> 'received'
or exists (select from public.request_messages m where m.request_id=r.id and m.staff)
or exists (select from public.quotes q where q.request_id=r.id and q.issued_at is not null)
or exists (select from public.reservations b where b.request_id=r.id);

create function public.note_request_activity() returns trigger
language plpgsql security definer set search_path='' as $$
declare ticket uuid;
begin
  if tg_table_name='rental_requests' then ticket:=new.id; else ticket:=new.request_id; end if;
  insert into public.request_activity as a(request_id) values(ticket)
    on conflict(request_id) do update set revision=a.revision+1;
  return new;
end $$;
revoke all on function public.note_request_activity() from public,anon,authenticated;
create trigger notify_message after insert on public.request_messages
for each row when (new.staff) execute function public.note_request_activity();
create trigger notify_review after update of status on public.rental_requests
for each row when (new.status is distinct from old.status) execute function public.note_request_activity();
create trigger notify_quote_update after update on public.quotes for each row
when (new.issued_at is not null and (new.status is distinct from old.status or new.issued_at is distinct from old.issued_at))
execute function public.note_request_activity();
create trigger notify_quote_insert after insert on public.quotes for each row
when (new.issued_at is not null) execute function public.note_request_activity();
create trigger notify_booking_update after update on public.reservations for each row
when (new.request_id is not null and (new.request_id is distinct from old.request_id or new.status is distinct from old.status))
execute function public.note_request_activity();
create trigger notify_booking_insert after insert on public.reservations for each row
when (new.request_id is not null) execute function public.note_request_activity();

create function public.unread_requests() returns uuid[]
language sql stable security invoker set search_path='' as $$
  select coalesce(array_agg(request_id),'{}'::uuid[]) from public.request_activity where seen<revision
$$;
create function public.mark_request_read(ticket uuid, displayed integer) returns void
language sql security definer set search_path='' as $$
  update public.request_activity a set seen=displayed
  from public.rental_requests r join public.customers c on c.id=r.customer_id
  where r.id=ticket and a.request_id=ticket and c.user_id=auth.uid() and displayed between a.seen+1 and a.revision
$$;
revoke all on function public.unread_requests(),public.mark_request_read(uuid,integer) from public,anon,authenticated;
grant execute on function public.unread_requests(),public.mark_request_read(uuid,integer) to authenticated;
notify pgrst,'reload schema';
