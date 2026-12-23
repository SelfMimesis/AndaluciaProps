"use server";
import { requireStaff } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { popupSchema } from "@/features/editorial/popup";
export async function removePublishedPopup(id: string, version: string) {
  const db = await requireStaff();
  if (!z.uuid().safeParse(id).success || !version) return false;
  const { data, error } = await db.from("popups")
    .update({status: "archived", deleted_at: new Date().toISOString()})
    .eq("id", id).eq("updated_at", version).eq("status", "published")
    .is("deleted_at", null).select("id").maybeSingle();
  if (error || !data) return false;
  revalidatePath("/", "layout");
  return true;
}
export async function savePopup(id: string, version: string, raw: unknown) {
  const db = await requireStaff();
  const input = popupSchema.safeParse(raw);
  if (!input.success || (id && !z.uuid().safeParse(id).success)) return "Revisa los campos y el enlace.";
  const query = id ? db.from("popups").update(input.data).eq("id",id).eq("updated_at",version).is("deleted_at",null)
    : db.from("popups").insert(input.data);
  const {data,error} = await query.select("id").maybeSingle();
  if (error?.code === "23505") return "Esta página ya tiene un anuncio publicado.";
  if (error || !data) return "No se pudo guardar. Recarga si otra persona ha editado esta ventana.";
  revalidatePath("/", "layout");
  redirect("/admin/contenidos?editar="+data.id+"&guardado=1");
}
