create function public.fold_text(value text) returns text language sql stable set search_path='' as $$
 select lower(extensions.unaccent(coalesce(value,'')))
$$;
create function public.product_search_document() returns trigger language plpgsql set search_path='' as $$
begin
 select public.fold_text(concat_ws(' ',new.sku,new.name,new.short_description,new.description,new.dimensions::text,
 array_to_string(new.tags,' '),
 (select string_agg(c.name,' ') from public.categories c join public.product_categories pc on pc.category_id=c.id where pc.product_id=new.id),
 (select string_agg(a.name||' '||v.value,' ') from public.attributes a join public.attribute_values v on v.attribute_id=a.id join public.product_attributes pa on pa.value_id=v.id where pa.product_id=new.id))) into new.search_document;
 return new;
end $$;
create trigger build_document before insert or update on public.products for each row execute function public.product_search_document();
create function public.refresh_product_links() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op<>'INSERT' then update public.products set name=name where id=old.product_id; end if;
 if tg_op<>'DELETE' then update public.products set name=name where id=new.product_id; end if;
 return null;
end $$;
create trigger categories_changed after insert or update or delete on public.product_categories for each row execute function public.refresh_product_links();
create trigger attributes_changed after insert or update or delete on public.product_attributes for each row execute function public.refresh_product_links();
create function public.refresh_taxonomy() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_table_name='categories' then
 update public.products set name=name where id in (select product_id from public.product_categories where category_id=new.id);
 else
 update public.products set name=name where id in (select pa.product_id from public.product_attributes pa join public.attribute_values v on v.id=pa.value_id where (tg_table_name='attributes' and v.attribute_id=new.id) or (tg_table_name='attribute_values' and v.id=new.id));
 end if; return null;
end $$;
create trigger refresh_categories after update of name on public.categories for each row execute function public.refresh_taxonomy();
create trigger refresh_attributes after update of name on public.attributes for each row execute function public.refresh_taxonomy();
create trigger refresh_values after update of value on public.attribute_values for each row execute function public.refresh_taxonomy();
create index product_fts on public.products using gin(to_tsvector('simple',search_document)) where status='published';
create index product_trgm on public.products using gin(search_document extensions.gin_trgm_ops) where status='published';
create index product_publication on public.products(status,created_at desc,id);
create view public.catalog_entries with (security_invoker=true) as
 select p.id,p.name,p.slug,p.sku,p.description,p.short_description,p.dimensions,p.tags,p.created_at,
 coalesce((select jsonb_agg(c.name order by c.position,c.name) from public.product_categories pc join public.categories c on c.id=pc.category_id where pc.product_id=p.id),'[]') as categories,
 coalesce((select jsonb_object_agg(k,vals) from (select a.name k,string_agg(v.value,', ' order by v.value) vals from public.product_attributes pa join public.attribute_values v on v.id=pa.value_id join public.attributes a on a.id=v.attribute_id where pa.product_id=p.id group by a.name) s),'{}') as attributes,
 coalesce((select jsonb_agg(jsonb_build_object('src','/media/'||i.storage_path,'alt',coalesce(i.alt,p.name)) order by i.position,i.id) from public.product_images i where i.product_id=p.id),'[]') as images
 from public.products p where p.status='published';
grant select on public.catalog_entries to anon,authenticated;

create function public.search_catalog(term text default '',category text default '', facets jsonb default '{}',ordering text default 'recent',page_no integer default 1,page_size integer default 24)
returns jsonb language sql stable set search_path=public,extensions as $$
 with recursive selected(id) as (
 select id from public.categories c where c.name=category
 union select c.id from public.categories c join selected s on s.id=c.parent_id
 ), q as (select public.fold_text(left(term,150)) needle), matches as materialized (
 select p.id,p.name,p.created_at,(lower(p.sku)=q.needle) exact,
 ts_rank(to_tsvector('simple',p.search_document),websearch_to_tsquery('simple',q.needle))+
 word_similarity(q.needle,p.search_document) score
 from public.products p cross join q where status='published'
 and (q.needle='' or lower(sku)=q.needle or to_tsvector('simple',search_document) @@ websearch_to_tsquery('simple',q.needle) or q.needle <% search_document)
 and (category='' or exists(select from public.product_categories pc where pc.product_id=p.id and pc.category_id in (select id from selected)))
 and not exists(select from jsonb_each_text(facets) f where not exists(select from public.product_attributes pa join public.attribute_values v on pa.value_id=v.id join public.attributes a on a.id=v.attribute_id where pa.product_id=p.id and a.name=f.key and v.value=f.value))
 ), page as (select *,row_number() over(order by exact desc nulls last,case when term<>'' then score end desc,case when ordering='name' then name end,created_at desc,id) n from matches order by n limit greatest(1,least(page_size,60)) offset ((greatest(1,least(page_no,100000))-1)*greatest(1,least(page_size,60))))
 select jsonb_build_object('total',(select count(*) from matches),'products',coalesce((select jsonb_agg(to_jsonb(e) order by page.n) from page join public.catalog_entries e on e.id=page.id),'[]'))
$$;
create function public.catalog_facets() returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_object_agg(name,vals),'{}') from (select a.name,jsonb_agg(distinct v.value) vals from public.attributes a join public.attribute_values v on v.attribute_id=a.id join public.product_attributes pa on pa.value_id=v.id join public.products p on p.id=pa.product_id where p.status='published' group by a.name) f
$$;
