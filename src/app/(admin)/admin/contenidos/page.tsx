import Link from "next/link";
import { RemovePopup } from "@/components/admin/remove-popup";
import s from "@/components/admin/popup-editor.module.css";
import { ContentForm } from "@/components/admin/content-form";
import { requireStaff } from "@/lib/supabase";
import { canonicalPopupPage, popupPages } from "@/features/editorial/popup-pages";
import type { SavedPopup } from "@/features/editorial/popup";

export default async function Popups({ searchParams }: {searchParams: Promise<{editar?:string;guardado?:string}>}) {
  const params=await searchParams;
  const db=await requireStaff();
  const {data,error}=await db.from("popups").select("*").is("deleted_at",null).order("updated_at",{ascending:false});
  if(error) throw Error("No se pudieron cargar las ventanas emergentes.");
  const items:SavedPopup[]=data ?? [];
  const selected=items.find(item=>item.id===params.editar);
  return <>
    <h1>Ventanas emergentes</h1>
    <div className="desk-tools"><Link href="/admin/contenidos" className="lightbutton">Nueva ventana</Link>
      <a href="/admin/contenidos/suscripciones" className="textlink">Descargar suscripciones</a></div>
    {items.length>0 && <div>Editar ventana
      <nav className="desk-tools" aria-label="Ventanas guardadas">{items.map(item=><span className={s.savedItem} key={item.id}><Link className={selected?.id===item.id?"darkbutton":"lightbutton"} href={"?editar="+item.id}>
        {item.title} · {popupPages.find(([path])=>path===canonicalPopupPage(item.popup_page))?.[1]} · {{draft:"Borrador",published:"Publicado",archived:"Archivado"}[item.status]}
      </Link>{item.status==="published" && <RemovePopup id={item.id} version={item.updated_at} title={item.title}/>}</span>)}</nav></div>}
    {params.guardado && selected && <p role="status">Ventana guardada.</p>}
    <ContentForm key={selected ? selected.id+selected.updated_at : "new"} entry={selected}/>
  </>;
}
