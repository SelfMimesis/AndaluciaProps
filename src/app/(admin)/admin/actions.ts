"use server";
import { photoPalette } from "@/lib/photo-palette";
import { encodeCatalogPhoto } from "@/lib/catalog-photo";
import { createHash, randomUUID } from "node:crypto";
import { link, mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";
import { serviceKey, serviceUrl } from "@/lib/connection";
import { productInput } from "@/features/catalog/editor-schema";
export async function saveProduct(raw: unknown) {
  const db = await requireStaff();
  const p = productInput.safeParse(raw);
  if (!p.success)
    return {
      error:
        "Revisa los campos: " +
        p.error.issues.map((i) => i.path.join(".")).join(", "),
    };
  const { data, error } = await db.rpc("save_product_with_availability", {
    payload: p.data,
  });
  if (error)
    return {
      error:
        error.code === "23505"
          ? "Ya existe ese slug o referencia."
          : error.code === "P0001"
            ? error.message
            : "No se pudo guardar la ficha.",
    };
  revalidatePath("/", "layout");
  return { id: String(data) };
}
export async function uploadPhoto(form: FormData) {
  const db = await requireStaff();
  const file = form.get("file");
  if (
    !(file instanceof File) ||
    file.size > 12 * 1024 * 1024 ||
    file.size === 0
  )
    return { error: "Selecciona una imagen de hasta 12 MiB." };
  let bytes: Buffer;
  try {
    bytes = await encodeCatalogPhoto(
      Buffer.from(await file.arrayBuffer()),
      48000000,
    );
  } catch {
    return { error: "No se pudo decodificar la imagen." };
  }
  try {
    const path =
      "uploads/" + createHash("sha256").update(bytes).digest("hex") + ".webp";
    const palette = await photoPalette(bytes);
    const indexed = await db.from("photo_palettes").upsert({storage_path:path,colors:palette},{onConflict:"storage_path",ignoreDuplicates:true});
    if(indexed.error) return {error:"No se pudo indexar el color de la fotografía."};
    if (process.env.AP_LOCAL_MEDIA_ROOT) {
      await mkdir(join(process.env.AP_LOCAL_MEDIA_ROOT, "uploads"), {
        recursive: true,
      });
      const target = join(process.env.AP_LOCAL_MEDIA_ROOT, path);
      const temporary = target + "." + randomUUID() + ".tmp";
      await writeFile(temporary, bytes, { flag: "wx" });
      try {
        await link(temporary, target);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      } finally {
        await unlink(temporary);
      }
      return { path };
    }
    const token = process.env.CATALOG_UPLOAD_TOKEN;
    if (!token || !serviceUrl || !serviceKey)
      return { error: "Falta configurar el servicio privado de fotografías." };
    const storage = createClient(serviceUrl, serviceKey, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    }).storage;
    const { error } = await storage.from("catalog").upload(path, bytes, {
      contentType: "image/webp",
      cacheControl: "31536000",
    });
    if (error && !/already exists/i.test(error.message))
      return { error: "Error al subir la imagen." };
    return { path };
  } catch {
    return { error: "No se pudo guardar la fotografía en el almacén." };
  }
}
export async function bulkStatus(ids: string[], status: string) {
  const db = await requireStaff();
  const input = z
    .object({
      ids: z.array(z.uuid()).min(1).max(100),
      status: z.enum(["draft", "published", "archived"]),
    })
    .safeParse({ ids, status });
  if (!input.success) return "Selección no válida.";
  const { error } = await db
    .from("products")
    .update({ status: input.data.status })
    .in("id", input.data.ids);
  if (error) return "Error al cambiar estado.";
  revalidatePath("/", "layout");
  return "Estado actualizado.";
}
export async function saveCategory(_prev: string, form: FormData) {
  const db = await requireStaff();
  const input = z
    .object({
      id: z.union([z.literal(""), z.uuid()]),
      name: z.string().trim().min(1).max(150),
      slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      parent: z.union([z.literal(""), z.uuid()]),
      position: z.coerce.number().int(),
      description: z.string().max(2000),
      image_path: z.union([
        z.literal(""),
        z.string().regex(/^(uploads|migration)\/[a-f0-9-]+\.webp$/),
      ]),
    })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return "Revisa los campos de la categoría.";
  const { id, name, slug, parent, position, description } = input.data;
  const data = {
    name,
    slug,
    parent_id: parent || null,
    position,
    description,
    image_path: input.data.image_path || null,
  };
  const { error } = id
    ? await db.from("categories").update(data).eq("id", id)
    : await db.from("categories").insert(data);
  if (error) return "No se pudo guardar. Revisa el slug y la jerarquía.";
  revalidatePath("/", "layout");
  return "Categoría guardada.";
}
