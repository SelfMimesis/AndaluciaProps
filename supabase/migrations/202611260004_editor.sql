create function public.save_product(payload jsonb) returns uuid language plpgsql set search_path='' as $$
declare pid uuid; current_stamp timestamptz; cat text; attr record; aid uuid; vid uuid; val text; img jsonb; pos int=0;
begin
 if not public.is_staff() then raise exception 'Permiso denegado'; end if;
 pid=nullif(payload->>'id','')::uuid;
 if pid is not null then
 select updated_at into strict current_stamp from public.products where id=pid for update;
 if current_stamp is distinct from (payload->>'updated_at')::timestamptz then raise exception 'La ficha ha cambiado. Recarga antes de guardar.'; end if;
 else pid=gen_random_uuid(); end if;
 insert into public.products(id,name,slug,sku,description,status,tags) values(pid,payload->>'name',payload->>'slug',nullif(payload->>'sku',''),nullif(payload->>'description',''),(payload->>'status')::public.publication_state,array(select jsonb_array_elements_text(payload->'tags')))
 on conflict(id) do update set name=excluded.name,slug=excluded.slug,sku=excluded.sku,description=excluded.description,status=excluded.status,tags=excluded.tags;
 insert into public.inventory(product_id,quantity,location,notes) values(pid,(payload->>'quantity')::int,nullif(payload->>'location',''),nullif(payload->>'notes','')) on conflict(product_id) do update set quantity=excluded.quantity,location=excluded.location,notes=excluded.notes;
 delete from public.product_categories where product_id=pid;
 for cat in select jsonb_array_elements_text(payload->'categories') loop
 insert into public.product_categories(product_id,category_id) values(pid,cat::uuid) on conflict do nothing; end loop;
 delete from public.product_attributes where product_id=pid;
 for attr in select * from jsonb_each(payload->'attributes') loop
 insert into public.attributes(name) values(attr.key) on conflict(name) do update set name=excluded.name returning id into aid;
 for val in select jsonb_array_elements_text(attr.value) loop
 insert into public.attribute_values(attribute_id,value) values(aid,val) on conflict(attribute_id,value) do update set value=excluded.value returning id into vid;
 insert into public.product_attributes(product_id,value_id) values(pid,vid) on conflict do nothing;
 end loop; end loop;
 delete from public.product_images where product_id=pid and storage_path not in (select value->>'path' from jsonb_array_elements(payload->'images'));
 for img in select value from jsonb_array_elements(payload->'images') loop
 insert into public.product_images(product_id,storage_path,alt,position) values(pid,img->>'path',img->>'alt',pos) on conflict(product_id,storage_path) do update set alt=excluded.alt,position=excluded.position;
 pos=pos+1; end loop;
 return pid;
end $$;
revoke all on function public.save_product(jsonb) from public,anon;
grant execute on function public.save_product(jsonb) to authenticated;
create function public.import_catalog_product(p jsonb, image_rows jsonb, category_ids uuid[], fingerprint text)
returns uuid language plpgsql set search_path='' as $$
declare pid uuid; existing public.migration_records; img jsonb; attr record; aid uuid; vid uuid; val text; cat uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended('wc:'||(p->>'key'),0));
 select * into existing from public.migration_records where source='woocommerce' and source_key=p->>'key';
 if existing.id is not null and existing.metadata->>'fingerprint'=fingerprint then return existing.product_id; end if;
 pid=coalesce(existing.product_id,gen_random_uuid());
 insert into public.products(id,original_id,name,slug,sku,source_url,description,short_description,dimensions,tags,status)
 values(pid,(p->>'originalId')::bigint,p->>'name',p->>'slug',p->>'sku',p->>'sourceUrl',p->>'description',p->>'shortDescription',nullif(p->'dimensions','null'::jsonb),array(select jsonb_array_elements_text(p->'tags')),'draft')
 on conflict(id) do update set name=excluded.name,sku=excluded.sku,source_url=excluded.source_url,description=excluded.description,short_description=excluded.short_description,dimensions=excluded.dimensions,tags=excluded.tags;
 insert into public.inventory(product_id,quantity) values(pid,(p->>'quantity')::int) on conflict(product_id) do nothing;
 delete from public.product_categories where product_id=pid;
 foreach cat in array category_ids loop insert into public.product_categories(product_id,category_id) values(pid,cat) on conflict do nothing; end loop;
 delete from public.product_attributes where product_id=pid;
 for attr in select * from jsonb_each(p->'attributes') loop
 insert into public.attributes(name) values(attr.key) on conflict(name) do update set name=excluded.name returning id into aid;
 for val in select jsonb_array_elements_text(attr.value) loop
 insert into public.attribute_values(attribute_id,value) values(aid,val) on conflict(attribute_id,value) do update set value=excluded.value returning id into vid;
 insert into public.product_attributes(product_id,value_id) values(pid,vid) on conflict do nothing; end loop;end loop;
 delete from public.product_images where product_id=pid and source_url is not null;
 for img in select value from jsonb_array_elements(image_rows) loop
 insert into public.product_images(product_id,storage_path,source_url,alt,sha256,position) values(pid,img->>'path',img->>'url',img->>'alt',img->>'sha256',(img->>'position')::int) on conflict(product_id,storage_path) do nothing; end loop;
 insert into public.migration_records(source,source_key,product_id,metadata) values('woocommerce',p->>'key',pid,jsonb_build_object('fingerprint',fingerprint,'source',p))
 on conflict(source,source_key) do update set metadata=excluded.metadata;
 return pid;
end $$;
revoke all on function public.import_catalog_product(jsonb,jsonb,uuid[],text) from public,anon,authenticated;
grant execute on function public.import_catalog_product(jsonb,jsonb,uuid[],text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('catalog','catalog',false,12582912,array['image/jpeg','image/png','image/webp','image/avif']) on conflict(id) do nothing;
create policy catalog_object_read on storage.objects for select using(bucket_id='catalog' and (public.is_staff() or exists(select 1 from public.product_images i join public.products p on p.id=i.product_id where i.storage_path=storage.objects.name and p.status='published') or exists(select 1 from public.categories c where c.image_path=storage.objects.name) or exists(select 1 from public.projects p where p.status='published' and (p.cover_path=storage.objects.name or storage.objects.name=any(p.gallery))) or exists(select 1 from public.news n where n.status='published' and (n.cover_path=storage.objects.name or storage.objects.name=any(n.gallery)))));
create policy staff_upload on storage.objects for insert to authenticated with check(bucket_id='catalog' and public.is_staff());
