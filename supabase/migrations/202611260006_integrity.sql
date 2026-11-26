create function public.category_tree_check() returns trigger language plpgsql set search_path='' as $$
begin
 if new.parent_id is null then return new; end if;
 perform pg_advisory_xact_lock(718923);
 if exists(with recursive ancestors(id,parent_id) as(select id,parent_id from public.categories where id=new.parent_id union select c.id,c.parent_id from public.categories c join ancestors a on a.parent_id=c.id) select from ancestors where id=new.id) then raise exception 'La categoría formaría un ciclo';end if;return new;
end $$;
create trigger category_tree_guard before insert or update of parent_id on public.categories for each row execute function public.category_tree_check();
create function public.freeze_quote() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' then if old.issued_at is not null then raise exception 'Presupuesto emitido';end if;return old;end if;
 if old.issued_at is not null and (to_jsonb(new)-array['status','updated_at']) is distinct from (to_jsonb(old)-array['status','updated_at']) then raise exception 'Presupuesto emitido'; end if;
 return new;
end $$;
create trigger freeze_quote before update or delete on public.quotes for each row execute function public.freeze_quote();
create function public.freeze_quote_line() returns trigger language plpgsql set search_path='' as $$
declare q uuid; begin
 for q in select distinct v from unnest(array[case when tg_op<>'INSERT' then old.quote_id end,case when tg_op<>'DELETE' then new.quote_id end]) v where v is not null order by v loop
 perform 1 from public.quotes where id=q for update;
 if exists(select from public.quotes where id=q and issued_at is not null) then raise exception 'Presupuesto emitido'; end if;
 end loop;if tg_op='DELETE' then return old;end if;return new;
end $$;
create trigger freeze_quote_items before insert or update or delete on public.quote_items for each row execute function public.freeze_quote_line();
