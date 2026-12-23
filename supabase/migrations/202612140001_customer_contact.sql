alter table public.customers add column mobile text;

create function public.save_my_contact(contact_name text, contact_company text, contact_mobile text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  account_id uuid := auth.uid();
  verified_email text;
begin
  select email into verified_email from auth.users
    where id = account_id and email_confirmed_at is not null;
  if verified_email is null then raise exception 'Se requiere una cuenta verificada'; end if;

  contact_name := btrim(contact_name);
  contact_company := nullif(btrim(contact_company), '');
  contact_mobile := nullif(btrim(contact_mobile), '');
  if contact_name is null or length(contact_name) not between 1 and 120
    or length(contact_company) > 160 or length(contact_mobile) > 32
    or contact_mobile !~ '^[+]?[0-9() .-]+$'
    or length(regexp_replace(contact_mobile, '[^0-9]', '', 'g')) not between 4 and 15
  then raise exception 'Datos de contacto incorrectos'; end if;

  insert into public.customers(user_id, email, name, company, mobile)
    values(account_id, verified_email, contact_name, contact_company, contact_mobile)
    on conflict(user_id) do update set
      email = excluded.email, name = excluded.name, company = excluded.company, mobile = excluded.mobile;
end $$;

revoke all on function public.save_my_contact(text,text,text) from public, anon;
grant execute on function public.save_my_contact(text,text,text) to authenticated;
