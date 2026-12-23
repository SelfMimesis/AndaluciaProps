alter table public.inventory alter column quantity set default 1;

update public.inventory set quantity = 1 where quantity is null;
insert into public.inventory(product_id)
select p.id from public.products p
where not exists (select from public.inventory i where i.product_id = p.id)
on conflict (product_id) do nothing;

-- Older editors and importers send an explicit JSON null for an uncounted piece.
create function public.default_inventory_quantity() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.quantity := 1;
  return new;
end $$;
create trigger default_inventory_quantity before insert or update of quantity on public.inventory
for each row when (new.quantity is null) execute function public.default_inventory_quantity();
alter table public.inventory alter column quantity set not null;
