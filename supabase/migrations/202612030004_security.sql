-- PostgREST supplies these claims from the verified access token.
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'aal','')='aal2'
 and exists(select from public.profiles where id=auth.uid() and role in ('employee','admin'))
$$;
create function public.is_owner() returns boolean language sql stable security definer set search_path='' as $$
 select public.is_staff() and exists(select from public.profiles where id=auth.uid() and role='admin')
$$;
revoke all on function public.is_owner() from public,anon;
grant execute on function public.is_owner() to authenticated;
drop policy staff_access on public.site_settings;
create policy owner_settings on public.site_settings for all to authenticated
 using (public.is_owner()) with check (public.is_owner());

-- book_request is the only public operation that links a booking to a quote.
revoke execute on function public.confirm_reservation(date,date,jsonb,text,uuid,uuid) from public,anon,authenticated;
alter table public.reservations add column manual_submission uuid unique;
create function public.book_manual(submission uuid, first_day date,last_day date,items jsonb,origin text,client uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare booking uuid;
begin
 if not public.is_staff() then raise exception 'Permiso denegado'; end if;
 if submission is null or nullif(trim(origin),'') is null or length(origin)>100 then raise exception 'Indica la referencia y el canal'; end if;
 perform pg_advisory_xact_lock(hashtextextended(submission::text,2));
 select id into booking from public.reservations where manual_submission=submission;
 if found then return booking; end if;
 booking:=public.confirm_reservation(first_day,last_day,items,origin,client,null);
 update public.reservations set manual_submission=submission where id=booking;
 return booking;
end $$;
revoke all on function public.book_manual(uuid,date,date,jsonb,text,uuid) from public,anon;
grant execute on function public.book_manual(uuid,date,date,jsonb,text,uuid) to authenticated;

create function public.fixed_inventory_identity() returns trigger language plpgsql set search_path='' as $$
begin
 if new.product_id is distinct from old.product_id then raise exception 'La identidad del inventario es inmutable'; end if;
 return new;
end $$;
create trigger inventory_identity before update of product_id on public.inventory
 for each row execute function public.fixed_inventory_identity();

create index message_rate_by_author on public.request_messages(author_id,created_at);
create or replace function public.post_message(ticket uuid,message text,submission uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.can_read_request(ticket) then raise exception 'Solicitud inaccesible'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,3));
 if exists(select from public.request_messages where author_id=auth.uid() and nonce=submission) then return; end if;
 if (select count(*) from public.request_messages where author_id=auth.uid() and created_at>now()-interval '10 minutes')>=30
 or (select count(*) from public.request_messages where author_id=auth.uid() and request_id=ticket and created_at>now()-interval '1 minute')>=6
 then raise exception 'Espera un momento antes de enviar otro mensaje'; end if;
 insert into public.request_messages(request_id,author_id,staff,body,nonce) values(ticket,auth.uid(),public.is_staff(),trim(message),submission);
end $$;

alter table public.audit_logs add column previous_state text, add column next_state text;
create or replace function public.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare before_row jsonb; after_row jsonb; item jsonb; state_key text;
begin
 if tg_op<>'INSERT' then before_row:=to_jsonb(old); end if;
 if tg_op<>'DELETE' then after_row:=to_jsonb(new); end if;
 item:=coalesce(after_row,before_row);
 if tg_table_name='profiles' and (before_row->>'role') is distinct from (after_row->>'role') then
   raise log 'security.profile_role_changed actor=% profile=%',auth.uid(),item->>'id';
 end if;
 state_key:=case tg_table_name when 'profiles' then 'role' when 'team_events' then 'cancelled' else 'status' end;
 insert into public.audit_logs(actor,entity,entity_id,action,previous_state,next_state)
 values(auth.uid(),tg_table_name,coalesce(item->>'id',item->>'product_id',item->>'key'),tg_op,before_row->>state_key,after_row->>state_key);
 return null;
end $$;
create trigger audit after insert or update or delete on public.rental_requests for each row execute function public.audit_change();
create trigger audit after insert or update of title,starts_at,ends_at,cancelled,project_id,assignee,location,notes,email,kind,minutes_before or delete on public.team_events
 for each row execute function public.audit_change();
update storage.buckets set public=false,file_size_limit=12582912,allowed_mime_types=array['image/webp'] where id='catalog';
drop policy staff_upload on storage.objects;
do $$ begin
 if not exists(select from pg_roles where rolname='ap_photo_writer') then create role ap_photo_writer nologin; end if;
 if exists(select from pg_roles where rolname='authenticator') then grant ap_photo_writer to authenticator; end if;
end $$;
grant usage on schema storage to ap_photo_writer;
grant select on storage.buckets to ap_photo_writer;
grant select,insert on storage.objects to ap_photo_writer;
create policy catalog_writer_bucket on storage.buckets for select to ap_photo_writer using(id='catalog');
create policy catalog_writer_insert on storage.objects for insert to ap_photo_writer with check
 (bucket_id='catalog' and name ~ '^uploads/[0-9a-f]{64}[.]webp$');
create policy catalog_writer_read on storage.objects for select to ap_photo_writer using
 (bucket_id='catalog' and name ~ '^uploads/[0-9a-f]{64}[.]webp$');

-- Only trusted server workers may execute the outbox operations.
do $$ begin
 if not exists(select from pg_roles where rolname='ap_mail_worker') then create role ap_mail_worker nologin; end if;
 if exists(select from pg_roles where rolname='authenticator') then grant ap_mail_worker to authenticator; end if;
end $$;
grant usage on schema public to ap_mail_worker;
grant execute on function public.claim_team_reminders(),public.team_reminder_current(uuid,integer),public.finish_team_reminder(uuid,integer) to ap_mail_worker;
alter table public.notification_outbox add column attempts integer not null default 0,
 add column retry_at timestamptz not null default now(), add column claim_id uuid;
create function public.claim_request_mail() returns setof jsonb language sql security definer set search_path='' as $$
 with due as (select id from public.notification_outbox where sent_at is null and attempts<8 and retry_at<=now()
 order by retry_at,created_at limit 25 for update skip locked),
 claimed as (update public.notification_outbox n set attempts=attempts+1,retry_at=now()+interval '10 minutes',claim_id=gen_random_uuid()
 from due where n.id=due.id returning n.*)
 select jsonb_build_object('id',n.id,'claim_id',n.claim_id,'recipient',n.recipient,'rental_requests',jsonb_build_object(
 'id',r.id,'production',r.production,'customers',jsonb_build_object('email',c.email),
 'request_items',(select coalesce(jsonb_agg(jsonb_build_object('item_name',i.item_name,'quantity',i.quantity,'pickup',i.pickup,'due',i.due)),'[]')
 from public.request_items i where i.request_id=r.id)))
 from claimed n join public.rental_requests r on r.id=n.request_id join public.customers c on c.id=r.customer_id
$$;
create function public.finish_request_mail(entry uuid,claim uuid) returns void language sql security definer set search_path='' as $$
 update public.notification_outbox set sent_at=now(),claim_id=null where id=entry and claim_id=claim and sent_at is null
$$;
revoke all on function public.claim_request_mail(),public.finish_request_mail(uuid,uuid) from public,anon,authenticated;
grant execute on function public.claim_request_mail(),public.finish_request_mail(uuid,uuid) to ap_mail_worker;
