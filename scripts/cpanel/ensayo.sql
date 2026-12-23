-- Aplicado únicamente al ensayo privado. Requiere ap_ensayo.pieza con las dos identidades vinculadas.
begin;
alter table ap_ensayo.pieza
 add column fase int not null default 0 check(fase between 0 and 5),
 add column revision int not null default 0,
 add column salida date,add column vuelta date,add column precio numeric(10,2);

create function public.ap_ensayo_alquiler(accion text,version int,inicio date,fin date,base numeric)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r ap_ensayo.pieza; equipo boolean; hoy date:=(now() at time zone 'Europe/Madrid')::date;
begin
 select * into r from ap_ensayo.pieza where referencia='QA-ALQUILER-01'
 and (cliente=auth.uid() or (administrador=auth.uid() and public.is_owner())) for update;
 if not found then raise exception 'Sin acceso' using errcode='42501';end if;
 equipo:=r.administrador=auth.uid();
 if accion is distinct from 'ver' then
  if version is distinct from r.revision then raise exception 'Actualizar';end if;
  if not equipo and accion='solicitar' and r.fase in (0,5) and inicio between hoy and hoy+365 and fin between inicio and inicio+90 then
   r.salida:=inicio;r.vuelta:=fin;r.precio:=null;r.fase:=1;
  elsif equipo and accion='aceptar' and r.fase=1 then r.fase:=2;
  elsif equipo and accion='presupuestar' and r.fase=2 and base between 0.01 and 999999 and base=round(base,2) then r.precio:=base;r.fase:=3;
  elsif equipo and accion='entregar' and r.fase=3 then r.fase:=4;
  elsif equipo and accion='devolver' and r.fase=4 then r.fase:=5;
  else raise exception 'Accion no disponible'; end if;
  update ap_ensayo.pieza set fase=r.fase,revision=r.revision+1,salida=r.salida,vuelta=r.vuelta,precio=r.precio
  where id=r.id returning * into strict r;
 end if;
 return jsonb_build_object('ref',r.referencia,'equipo',equipo,'fase',r.fase,'version',r.revision,
 'inicio',r.salida,'fin',r.vuelta,'base',r.precio,'total',round(r.precio*1.21,2),
 'libres',case when r.fase between 2 and 4 then 0 else r.unidades end,'hoy',hoy);
end $$;
revoke all on function public.ap_ensayo_alquiler(text,int,date,date,numeric) from public,anon,authenticated;
grant execute on function public.ap_ensayo_alquiler(text,int,date,date,numeric) to authenticated;
commit;
