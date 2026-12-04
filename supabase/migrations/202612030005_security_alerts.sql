create function public.security_alert_counts() returns jsonb language sql stable security definer set search_path='' as $$
 select case when public.is_owner() then jsonb_build_object(
   'mail', (select count(*) from public.notification_outbox where sent_at is null and (attempts>=8 or created_at<now()-interval '1 hour')),
   'privileges', (select count(*) from public.audit_logs where entity='profiles' and created_at>=now()-interval '24 hours'
      and previous_state is distinct from next_state and ('admin' in (previous_state,next_state) or 'employee' in (previous_state,next_state)))
 ) else '{}'::jsonb end
$$;
revoke all on function public.security_alert_counts() from public,anon;
grant execute on function public.security_alert_counts() to authenticated;

alter table public.notification_outbox add column delivery_channel text check(delivery_channel in ('resend','local'));
create function public.finish_request_mail(entry uuid,claim uuid,channel text) returns void language sql security definer set search_path='' as $$
 update public.notification_outbox set sent_at=now(),claim_id=null,delivery_channel=channel
 where id=entry and claim_id=claim and sent_at is null and channel in ('resend','local')
$$;
create or replace function public.finish_request_mail(entry uuid,claim uuid) returns void language sql security definer set search_path='' as $$
 select public.finish_request_mail(entry,claim,'resend')
$$;
revoke all on function public.finish_request_mail(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.finish_request_mail(uuid,uuid,text) to ap_mail_worker;
