import { photoPalette } from "@/lib/photo-palette";
import { encodeCatalogPhoto } from "@/lib/catalog-photo";
import { createHash, randomUUID } from "node:crypto";
import { link, mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { serviceKey, serviceUrl } from "@/lib/connection";
import type { requireStaff } from "@/lib/supabase";
export async function storePhoto(db: Awaited<ReturnType<typeof requireStaff>>, file: FormDataEntryValue | null, indexColors: boolean) {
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
      !indexColors,
    );
  } catch {
    return { error: "No se pudo decodificar la imagen." };
  }
  try {
    const path =
      "uploads/" + createHash("sha256").update(bytes).digest("hex") + ".webp";
    if (indexColors) {
      // The palette is immutable for this content hash. New uploads do not yet have a readable product_image.
      const { error } = await db.from("photo_palettes").insert({
        storage_path: path, colors: await photoPalette(bytes),
      });
      if (error && error.code !== "23505") return { error: "No se pudo indexar el color de la fotografía." };
    }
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
