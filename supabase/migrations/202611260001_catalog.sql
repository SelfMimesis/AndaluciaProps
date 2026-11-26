create schema if not exists extensions;
grant usage on schema extensions to anon,authenticated,service_role;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

create type public.publication_state as enum ('draft','published','archived');
create type public.staff_role as enum ('customer','employee','admin');

create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 role public.staff_role not null default 'customer'
);
create function public.is_staff() returns boolean language sql stable security definer
set search_path = '' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','employee'))
$$;

create table public.products (
 id uuid primary key default gen_random_uuid(),
 original_id bigint unique, name text not null check(length(trim(name)) between 1 and 240),
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 sku text, source_url text unique, description text, short_description text,
 dimensions jsonb, tags text[] not null default '{}',
 status public.publication_state not null default 'draft',
 search_document text not null default ''
);
create unique index products_sku on public.products(lower(sku)) where sku is not null;
create table public.categories (
 id uuid primary key default gen_random_uuid(), original_id bigint unique,
 parent_id uuid references public.categories, name text not null, slug text unique not null,
 description text, image_path text, position integer not null default 0, check(parent_id<>id)
);
create table public.product_categories (
 product_id uuid references public.products on delete cascade,
 category_id uuid references public.categories, primary key(product_id,category_id)
);
create table public.attributes (id uuid primary key default gen_random_uuid(),name text unique not null);
create table public.attribute_values (
 id uuid primary key default gen_random_uuid(),attribute_id uuid not null references public.attributes,
 value text not null,unique(attribute_id,value)
);
create table public.product_attributes (
 product_id uuid references public.products on delete cascade,value_id uuid references public.attribute_values,
 primary key(product_id,value_id)
);
create table public.product_images (
 id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products on delete cascade,
 storage_path text not null,alt text,position integer not null default 0,source_url text,sha256 text,
 unique(product_id,storage_path)
);
create table public.inventory (
 product_id uuid primary key references public.products on delete cascade, quantity integer check(quantity>=0),
 verified boolean not null default false,location text,condition text,notes text,
 acquisition_cost numeric(12,2) check(acquisition_cost>=0),repairs text,
 buffer_before integer not null default 0 check(buffer_before between 0 and 365),
 buffer_after integer not null default 0 check(buffer_after between 0 and 365)
);
create table public.customers (
 id uuid primary key default gen_random_uuid(),user_id uuid unique references auth.users,
 email text not null,name text,company text
);
create table public.rental_requests (
 id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.customers,
 submission_id uuid not null, pickup date not null, due date not null check(due>=pickup),
 production text not null,transport boolean not null default false,notes text,
 status text not null default 'received' check(status in ('received','in_review','closed','rejected','cancelled')),
 unique(customer_id,submission_id)
);
create table public.request_items (
 request_id uuid references public.rental_requests,product_id uuid references public.products,
 quantity integer not null check(quantity between 1 and 9999),primary key(request_id,product_id)
);
create table public.quotes (
 id uuid primary key default gen_random_uuid(),request_id uuid not null references public.rental_requests,
 status text not null default 'draft' check(status in ('draft','prepared','sent','accepted','rejected','expired','cancelled')),
 valid_until date,discount numeric(12,2) not null default 0 check(discount>=0),
 transport numeric(12,2) not null default 0 check(transport>=0),tax_rate numeric(5,2) not null default 0 check(tax_rate between 0 and 100),
 notes text,issued_at timestamptz,snapshot jsonb
);
create table public.quote_items (
 id uuid primary key default gen_random_uuid(),quote_id uuid not null references public.quotes,
 product_id uuid references public.products,name text not null,sku text,quantity integer not null check(quantity>0),
 unit_price numeric(12,2) not null check(unit_price>=0)
);
create table public.reservations (
 id uuid primary key default gen_random_uuid(), quote_id uuid unique references public.quotes, customer_id uuid references public.customers,
 pickup date not null,due date not null check(due>=pickup),channel text not null,
 status text not null check(status in ('confirmed','delivered','in_progress','returned','completed','cancelled'))
);
create table public.reservation_items (
 reservation_id uuid references public.reservations,product_id uuid references public.products,
 quantity integer not null check(quantity>0),starts_on date not null,ends_on date not null check(ends_on>=starts_on),
 primary key(reservation_id,product_id)
);
create index booking_periods on public.reservation_items(product_id,starts_on,ends_on);
create table public.inventory_blocks (
 id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products,
 quantity integer not null check(quantity>0),starts_on date not null,ends_on date not null check(ends_on>=starts_on),
 reason text not null,active boolean not null default true
);
create index block_periods on public.inventory_blocks(product_id,starts_on,ends_on);
create table public.projects (
 id uuid primary key default gen_random_uuid(),title text not null,slug text unique not null,
 body text,cover_path text,gallery text[] not null default '{}',published_on date,status public.publication_state not null default 'draft'
);
create table public.news (like public.projects including all);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),actor uuid,entity text not null,entity_id text,action text not null
);
create table public.site_settings (key text primary key,value jsonb not null);
create table public.migration_records (
 id uuid primary key default gen_random_uuid(),source text not null,source_key text not null,
 product_id uuid references public.products,metadata jsonb not null default '{}',unique(source,source_key)
);

create function public.touch_updated() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end $$;
do $$ declare t text; begin
 foreach t in array array['products','product_images','categories','product_categories','attributes','attribute_values','product_attributes','inventory','inventory_blocks','profiles','customers','rental_requests','request_items','quotes','quote_items','reservations','reservation_items','news','projects','audit_logs','site_settings','migration_records'] loop
  execute format('alter table public.%I add column created_at timestamptz not null default now(), add column updated_at timestamptz not null default now()',t);
  execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated()',t);
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
 end loop;
 foreach t in array array['products','categories','product_categories','attributes','attribute_values','product_attributes','product_images','inventory','projects','news','site_settings'] loop
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('create policy staff_access on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())',t);
 end loop;
 foreach t in array array['customers','rental_requests','request_items','quotes','quote_items','reservations','reservation_items','inventory_blocks','audit_logs','migration_records'] loop
  execute format('grant select on public.%I to authenticated',t);
  execute format('create policy staff_read on public.%I for select to authenticated using (public.is_staff())',t);
 end loop;
end $$;
grant select on public.profiles to authenticated;
create policy own_profile on public.profiles for select to authenticated using (id=auth.uid());
grant select on public.products, public.product_images,public.categories,public.product_categories,public.attributes,public.attribute_values,public.product_attributes,public.projects,public.news to anon,authenticated;
create policy published_products on public.products for select using(status='published');
create policy published_projects on public.projects for select using(status='published');
create policy published_news on public.news for select using(status='published');
create policy visible_images on public.product_images for select using(exists(select from public.products p where p.id=product_id and p.status='published'));
create policy visible_categories on public.categories for select using(true);
create policy visible_links on public.product_categories for select using(exists(select from public.products p where p.id=product_id and p.status='published'));
create policy visible_attributes on public.attributes for select using(true);
create policy visible_values on public.attribute_values for select using(true);
create policy visible_pa on public.product_attributes for select using(exists(select from public.products p where p.id=product_id and p.status='published'));

create function public.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare rowdata jsonb; begin
 rowdata=case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
 insert into public.audit_logs(actor,entity,entity_id,action) values(auth.uid(),tg_table_name,coalesce(rowdata->>'id',rowdata->>'product_id',rowdata->>'key'),tg_op);
 return null;
end $$;
do $$ declare t text; begin
 foreach t in array array['products','product_images','categories','inventory','inventory_blocks','quotes','reservations','profiles','projects','news','site_settings'] loop
 execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_change()',t);
 end loop;
end $$;
