create table public.popups (
  id uuid primary key default gen_random_uuid(),
  title text not null check(length(trim(title)) between 1 and 240),
  body text not null default '' check(length(body)<=20000),
  cover_path text check(cover_path ~ '^(uploads|migration)/[a-f0-9-]+\.webp$'),
  popup_page text not null check(popup_page in ('/','/catalogo','/novedades','/portfolio','/nosotros','/contacto')),
  format text not null default 'corner' check(format in ('modal','corner')),
  theme text not null default 'paper' check(theme in ('paper','white','green')),
  link_url text not null default '' check(link_url='' or link_url ~ '^(https://[^[:space:]\\]+|/([^/\\[:space:]][^\\[:space:]]*)?)$'),
  link_label text not null default '' check(length(link_label)<=70),
  newsletter boolean not null default false,
  status text not null default 'draft' check(status in ('draft','published','archived')),
  updated_at timestamptz not null default now()
);
create unique index popups_one_per_page on public.popups(popup_page) where status='published';
create trigger touch before update on public.popups for each row execute function public.touch_updated();
alter table public.popups enable row level security;
revoke all on public.popups from public,anon,authenticated;
grant select on public.popups to anon,authenticated;
grant insert,update on public.popups to authenticated;
create policy popup_live on public.popups for select using(status='published');
create policy popup_editor on public.popups for all to authenticated using(public.is_staff()) with check(public.is_staff());
insert into public.popups(id,title,body,cover_path,popup_page,status,updated_at)
select id,title,coalesce(body,''),cover_path,popup_page,status::text,updated_at from public.news where homepage_popup;
update public.news set homepage_popup=false,status='archived' where homepage_popup;

create policy popup_image on storage.objects for select using(bucket_id='catalog' and exists(
 select from public.popups where cover_path=storage.objects.name and status='published'));
create or replace function public.visible_catalog_media(object_path text) returns boolean language sql stable security invoker set search_path='' as $$
 select public.is_staff() or exists(select from public.product_images where storage_path=object_path) or exists(select from public.categories where image_path=object_path)
 or exists(select from public.projects where cover_path=object_path or object_path=any(gallery)) or exists(select from public.news where cover_path=object_path or object_path=any(gallery))
 or exists(select from public.popups where cover_path=object_path)
$$;

create table public.popup_subscriptions (
 email text primary key, popup_id uuid not null references public.popups(id),
 consent_at timestamptz not null default now()
);
alter table public.popup_subscriptions enable row level security;
revoke all on public.popup_subscriptions from public,anon,authenticated;
grant select on public.popup_subscriptions to authenticated;
create policy subscribers_staff on public.popup_subscriptions for select to authenticated using(public.is_staff());
create function public.subscribe_popup(campaign uuid, address text, consent boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if consent is not true or address is null or length(address)>254 or trim(address) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 or not exists(select from public.popups where id=campaign and newsletter and status='published')
 then raise exception 'Suscripción no disponible'; end if;
 perform pg_advisory_xact_lock(hashtext(campaign::text));
 if (select count(*) from public.popup_subscriptions where popup_id=campaign and consent_at>now()-interval '1 minute')>=30 then raise exception 'Inténtalo más tarde'; end if;
 insert into public.popup_subscriptions(email,popup_id) values(lower(trim(address)),campaign) on conflict do nothing;
end $$;
revoke all on function public.subscribe_popup(uuid,text,boolean) from public;
grant execute on function public.subscribe_popup(uuid,text,boolean) to anon,authenticated;
