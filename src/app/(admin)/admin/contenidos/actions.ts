"use server";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
export async function saveContent(_prev: string, form: FormData) {
  const db = await requireStaff(),
    input = z
      .object({
        kind: z.enum(["news", "projects"]),
        id: z.union([z.uuid(), z.literal("")]),
        title: z.string().trim().min(1).max(240),
        slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
        body: z.string().max(20000),
        cover_path: z.union([
          z.literal(""),
          z.string().regex(/^(migration|uploads)\/[a-f0-9-]+\.webp$/),
        ]),
        status: z.enum(["draft", "published", "archived"]),
        version: z.string(),
      })
      .safeParse(Object.fromEntries(form));
  if (!input.success) return "Revisa título, URL y estado.";
  const { kind, id, version, ...v } = input.data;
  const record = {
    ...v,
    cover_path: v.cover_path || null,
    ...(!id && v.status === "published"
      ? { published_on: new Date().toISOString().slice(0, 10) }
      : {}),
  };
  const result = id
    ? await db
        .from(kind)
        .update(record)
        .eq("id", id)
        .eq("updated_at", version)
        .select("id")
        .maybeSingle()
    : await db.from(kind).insert(record).select("id").single();
  if (result.error || !result.data)
    return "No se pudo guardar. Revisa la URL y recarga si ha cambiado la publicación.";
  revalidatePath("/admin/contenidos");
  revalidatePath(kind === "news" ? "/novedades" : "/portfolio");
  return "Publicación guardada.";
}
