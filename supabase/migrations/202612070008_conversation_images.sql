create table public.request_message_images (
 message_id uuid primary key references public.request_messages(id) on delete cascade,
 image_base64 text not null check (length(image_base64) between 24 and 2796204)
);
alter table public.request_message_images enable row level security;
revoke all on public.request_message_images from public, anon, authenticated;
grant select on public.request_message_images to authenticated;
create policy conversation_image_participants on public.request_message_images for select to authenticated
 using (exists(select 1 from public.request_messages m where m.id = message_id));

create function public.post_image_message(ticket uuid, message text, submission uuid, photo text)
returns void language plpgsql security definer set search_path='' as $$
declare target uuid; raw bytea;
begin
 if auth.uid() is null or not public.can_read_request(ticket) then raise exception 'Solicitud inaccesible'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,3));
 if exists(select from public.request_messages where author_id=auth.uid() and nonce=submission) then return; end if;
 if photo is null or length(photo) not between 24 and 2796204 then raise exception 'Imagen no válida'; end if;
 raw := decode(photo,'base64');
 if substring(raw from 1 for 4) <> 'RIFF'::bytea or substring(raw from 9 for 4) <> 'WEBP'::bytea then raise exception 'Imagen no válida'; end if;
 perform public.post_message(ticket, coalesce(nullif(trim(message),''),'Imagen adjunta'), submission);
 select id into strict target from public.request_messages where author_id=auth.uid() and nonce=submission and request_id=ticket;
 insert into public.request_message_images(message_id,image_base64) values(target,photo);
end $$;
revoke all on function public.post_image_message(uuid,text,uuid,text) from public,anon;
grant execute on function public.post_image_message(uuid,text,uuid,text) to authenticated;
