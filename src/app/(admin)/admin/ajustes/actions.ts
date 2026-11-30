"use server";
import { settingsSchema } from "@/features/editorial/settings";
import { requireStaff } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
export async function settingsAction(_prev: string, f: FormData) {
  const db = await requireStaff(),
    v = settingsSchema.safeParse(Object.fromEntries(f));
  if (!v.success)
    return "Revisa el campo " + String(v.error.issues[0].path[0]) + ".";
  const version = String(f.get("version") || ""),
    record = { key: "public_company", value: v.data };
  const result = version
    ? await db
        .from("site_settings")
        .update(record)
        .eq("key", record.key)
        .eq("updated_at", version)
        .select("key")
        .maybeSingle()
    : await db.from("site_settings").insert(record).select("key").single();
  if (result.error || !result.data)
    return "Los ajustes han cambiado o no se pudieron guardar. Recarga para revisarlos.";
  revalidatePath("/", "layout");
  return "Información actualizada.";
}
