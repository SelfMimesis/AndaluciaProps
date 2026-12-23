-- Match the object itself, including titles such as "Juego de cuatro sillas".
create function public.catalog_evidence_tags(title text) returns text[]
language sql stable set search_path='' as $$
  with cleaned as (
    select regexp_replace(public.fold_text(title),
      '^((set|juego|lote|conjunto|pareja|par|coleccion|surtido) de )?((dos|tres|cuatro|cinco|seis|[0-9]+) )?((antigu[oa]s?|vintage) )?', '') as t
  ), labels as (
    select label from cleaned, unnest(array[
      'Lámpara','Mesa','Silla','Caja','Jarrón','Cuadro','Reloj','Cenicero','Encendedor','Funda',
      'Botella','Teléfono','Alfombra','Figura','Maceta','Placa','Escudo','Bandeja','Perchero',
      'Taburete','Flexo','Pantalla','Espejo','Cartera','Jarra','Sillón','Estuche','Bandera',
      'Guirnalda','Plato','Cesta','Aplique','Radio','Carpeta','Raqueta','Frasco','Muñeca','Foco',
      'Jaula','Abanico','Estantería','Monedero','Marco','Tapiz','Mesita','Gafas','Cojín',
      'Candelabro','Sombrero','Grabadora','Baúl','Decantador','Banco','Caballete','Serrucho',
      'Bolso','Mochila','Crucifijo','Proyector','Taza','Manta','Armario','Martillo','Escritorio',
      'Escalera','Plancha','Butaca','Maleta','Sofá','Rama','Árbol','Planta','Florero','Carretilla',
      'Cómoda','Tocador','Grapadora','Copa','Máquina','Surtidor','Carro','Soporte','Carrito','Contenedor',
      'Portafotos','Portarretratos','Caja fuerte','Escultura','Sartén','Cacerola','Olla','Cubierto',
      'Cuchara','Cuchillo','Tenedor','Vaso','Copa','Tetera','Cafetera','Palangana','Lavabo',
      'Papelera','Revista','Libro','Publicación','Carrete','Cámara','Micrófono','Auricular',
      'Bolígrafo','Maletín','Archivador','Aparador','Cama','Cabecero','Campana','Farol','Candil',
      'Llavero','Bastón','Biombo','Candelero','Molinillo','Organizador','Carpeta','Pintura'
    ]) label
    where t ~ ('^' || public.fold_text(label) || '(es|s)?\M')
      and not (label='Escritorio' and public.fold_text(title) ~ '^(set|juego|conjunto) de escritorio\M')
    union all select 'Accesorios de escritorio' where public.fold_text(title) ~ '^(set|juego|conjunto) de escritorio\M'
    union all select 'Ficus' from cleaned where t ~ '^(planta|arbol|rama)(es|s)?( artificial(es)?)?( de)? ficus\M'
    union all select 'Planta artificial' from cleaned where t ~ '^(planta|arbol|rama)(es|s)?\M' and t ~ '\m(artificial(es)?|de plastico)\M'
    union all select 'Plegable' from cleaned where t ~ '\mplegables?\M'
    union all select 'Estampado floral' from cleaned where t ~ '\m(estampado|motivos|patron|decoracion) floral(es)?\M'
    union all select 'Vintage' from cleaned where t ~ '\mvintage\M'
    union all select 'Art déco' from cleaned where t ~ '\mart deco\M'
    union all select 'Art nouveau' from cleaned where t ~ '\mart nouveau\M'
  )
  select array(select distinct label from labels order by label)
$$;

create function public.classify_imported_piece(pid uuid, source_data jsonb) returns void
language plpgsql set search_path='' as $$
declare
  piece public.products;
  suggested text[];
  evidence text;
  materials text[];
  family_id uuid;
begin
  select * into strict piece from public.products where id=pid for update;
  -- The verified WooCommerce record contains all possible options for each of three attributes.
  -- Remove only links present in that source list, preserving independent editorial annotations.
  -- Compare sets so changes in list order or database encoding have no effect.
  with dictionaries(name, options) as (values
    ('Color', '["Rojo","Azul","Amarillo","Verde","Naranja","Morado","Rosa","Marrón","Gris","Negro","Blanco","Turquesa","Dorado","Plateado","Beige","Burdeos","Mostaza","Lavanda","Salmón","Violeta","Cyan","Magenta","Lima","Oliva","Melocotón","Fucsia","Índigo","Aguamarina","Ciruela","Canela","Terracota","Crema","Gris perla","Azul marino","Verde esmeralda","Rojo ladrillo","Ocre","Arena","Malva","Cobre"]'::jsonb),
    ('Materiales', '["Madera","Piedra","Mármol","Granito","Arcilla","Barro","Porcelana","Cerámica","Vidrio","Cristal","Metal","Hierro","Acero","Acero inoxidable","Aluminio","Cobre","Bronce","Latón","Oro","Plata","Platino","Estaño","Níquel","Titanio","Plástico","Acrílico","Resina","Caucho","Goma","Cuero","Piel","Tela","Lino","Algodón","Seda","Lana","Fieltro","Papel","Cartón","Hueso"]'::jsonb),
    ('Epoca/Estilo', '["Renacimiento","Barroco","Rococó","Neoclasicismo","Romanticismo","Victoriano","Art Nouveau","Art Déco","Bauhaus","Modernismo","Brutalismo","Minimalismo","Expresionismo","Cubismo","Surrealismo","Impresionismo","Pop Art","Op Art","Kitsch","Vintage","Retro","Industrial","Rústico","Provenzal","Shabby Chic","Bohemio","Étnico","Colonial","Oriental","Japonismo","Futurismo","Gótico","Románico","Bizantino","Imperio","Regency","Georgiano","Colonial Americano","Mediterráneo","Escandinavo"]'::jsonb)
  ), invalid as materialized (
    select name,options from dictionaries where source_data->'attributes'->name @> options
      and options @> (source_data->'attributes'->name)
  )
  delete from public.product_attributes pa using invalid,public.attribute_values v,public.attributes a
    where pa.product_id=pid and v.id=pa.value_id and a.id=v.attribute_id
      and a.name=invalid.name and invalid.options ? v.value;
  if piece.original_id=23521 and piece.sku='PLANTAS-0039' then
    -- Green foliage is also visible in the supplied photograph.
    insert into public.product_attributes(product_id,value_id)
      select pid,v.id from public.attribute_values v join public.attributes a on a.id=v.attribute_id
      where a.name='Color' and v.value='Verde' on conflict do nothing;
  end if;

  suggested := public.catalog_evidence_tags(piece.name);
  select array(select tag from unnest(suggested) tag where not exists (
    select from unnest(piece.tags) old where public.fold_text(old)=public.fold_text(tag)
  )) into suggested;
  if cardinality(suggested)>0 then
    update public.products set tags=tags||suggested where id=pid;
  end if;

  evidence := public.fold_text(concat_ws('. ',piece.name,piece.short_description,piece.description));
  -- Never treat imitation, colour names, depictions or intended contents as composition.
  select array(select m from unnest(array[
    'Madera','Plástico','Mármol','Vidrio','Cristal','Metal','Hierro','Latón','Bronce','Acero',
    'Aluminio','Cobre','Cerámica','Porcelana','Mimbre','Ratán','Bambú','Esparto','Corcho',
    'Cartón','Cuero','Tela','Algodón','Lana','Lino','Terciopelo','Resina','Barro','Yeso'
  ]) m where exists (
    select from regexp_split_to_table(evidence,'[.;!?\n]') clause
    where clause ~ ('\m(de|fabricad[oa]s? en|hech[oa]s? en|elaborad[oa]s? en) '|| public.fold_text(m)||'\M')
      and clause !~ ('\m(no|sin|imitacion|imita|simula|simil|efecto|apariencia|parece|posiblemente|probablemente|color|motivo|motivos|representa|dibujo|fotografia de|imagen de|para guardar|para cortar|para trabajar|sobre una?|junto a)\M.*\m'||public.fold_text(m)||'\M')
  )) into materials;
  if cardinality(materials)>0 then
    select id into family_id from public.attributes where name='Material';
    if family_id is null then
      insert into public.attributes(name) values ('Material') on conflict(name) do update set name=excluded.name returning id into family_id;
    end if;
    insert into public.attribute_values(attribute_id,value)
      select family_id,m from unnest(materials) m on conflict do nothing;
    insert into public.product_attributes(product_id,value_id)
      select pid,id from public.attribute_values where attribute_id=family_id and value=any(materials)
      on conflict do nothing;
  end if;
end $$;
revoke all on function public.classify_imported_piece(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.classify_imported_piece(uuid,jsonb) to service_role;

create function public.classify_after_catalog_import() returns trigger
language plpgsql set search_path='' as $$
begin
  perform public.classify_imported_piece(new.product_id,new.metadata->'source');
  return null;
end $$;
create trigger classify_after_catalog_import after insert or update of metadata on public.migration_records
for each row when (new.source='woocommerce' and new.product_id is not null)
execute function public.classify_after_catalog_import();

select public.classify_imported_piece(product_id, metadata->'source')
from public.migration_records where source='woocommerce' and product_id is not null;
