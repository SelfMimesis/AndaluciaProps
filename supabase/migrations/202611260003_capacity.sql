-- All stock-changing operations take the same per-product inventory row lock.
create function public.peak_occupation(product uuid, first_day date, last_day date) returns integer
language sql stable set search_path='' as $$
 with periods as (
 select i.starts_on,i.ends_on,i.quantity from public.reservation_items i join public.reservations r on r.id=i.reservation_id where i.product_id=product and r.status in ('confirmed','delivered','in_progress') and i.starts_on<=last_day and i.ends_on>=first_day
 union all select b.starts_on,b.ends_on,b.quantity from public.inventory_blocks b where b.product_id=product and b.active and b.starts_on<=last_day and b.ends_on>=first_day
 ), events as (
 select greatest(starts_on,first_day) d,quantity delta from periods
 union all select ends_on+1,-quantity from periods where ends_on<last_day
 ), occupation as (select sum(sum(delta)) over(order by d) units from events group by d)
 select coalesce(max(units),0)::integer from occupation
$$;
create function public.confirm_reservation(first_day date,last_day date,items jsonb,origin text,client uuid default null,quote uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare line record; stock public.inventory; booking uuid;
begin
 if not public.is_staff() then raise exception 'Permiso denegado'; end if;
 if first_day is null or last_day is null or last_day<first_day or jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 200 then raise exception 'Solicitud no válida'; end if;
 insert into public.reservations(pickup,due,channel,customer_id,quote_id,status) values(first_day,last_day,origin,client,quote,'confirmed') returning id into booking;
 for line in select x.product_id,sum(x.quantity)::int quantity, bool_and(coalesce(x.quantity,0)>0) valid from jsonb_to_recordset(items) as x(product_id uuid,quantity integer) group by x.product_id order by x.product_id loop
 select * into strict stock from public.inventory where product_id=line.product_id for update;
 if not line.valid or stock.quantity is null or stock.quantity-public.peak_occupation(line.product_id,first_day-stock.buffer_before,last_day+stock.buffer_after)<line.quantity then raise exception 'Existencias insuficientes o pendientes de inventariar'; end if;
 insert into public.reservation_items values(booking,line.product_id,line.quantity,first_day-stock.buffer_before,last_day+stock.buffer_after,now(),now());
 end loop;
 return booking;
end $$;
create function public.add_inventory_block(product uuid,first_day date,last_day date,units integer,reason text) returns uuid language plpgsql security definer set search_path='' as $$
declare stock public.inventory; result uuid; begin
 if not public.is_staff() then raise exception 'Permiso denegado'; end if;
 select * into strict stock from public.inventory where product_id=product for update;
 if stock.quantity is null or stock.quantity-public.peak_occupation(product,first_day,last_day)<units then raise exception 'Existencias insuficientes'; end if;
 insert into public.inventory_blocks(product_id,starts_on,ends_on,quantity,reason) values(product,first_day,last_day,units,reason) returning id into result;
 return result;
end $$;
create function public.protect_stock() returns trigger language plpgsql set search_path='' as $$
begin
 if coalesce(new.quantity,0)<public.peak_occupation(new.product_id,current_date,'infinity'::date) then raise exception 'Hay unidades comprometidas'; end if;
 return new;
end $$;
create trigger check_stock before update of quantity on public.inventory for each row execute function public.protect_stock();
revoke delete on public.inventory from authenticated;
revoke execute on function public.confirm_reservation(date,date,jsonb,text,uuid,uuid),public.peak_occupation(uuid,date,date),public.add_inventory_block(uuid,date,date,integer,text) from public,anon;
grant execute on function public.confirm_reservation(date,date,jsonb,text,uuid,uuid),public.peak_occupation(uuid,date,date),public.add_inventory_block(uuid,date,date,integer,text) to authenticated;
