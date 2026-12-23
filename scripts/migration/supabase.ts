import { photoPalette } from "../../src/lib/photo-palette";
import { createClient } from "@supabase/supabase-js";
import type { Category, RecordProduct } from "./io";

export function openSupabaseCatalog() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw Error("Faltan URL y clave privada del entorno de destino.");
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname) &&
    !process.argv.includes("--authorized-remote")
  )
    throw Error("El destino remoto requiere autorización explícita.");
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return {
    async store(object: string, webp: Buffer) {
      const { error } = await db.storage.from("catalog").upload(object, webp, {
        contentType: "image/webp",
        upsert: false,
        cacheControl: "31536000",
      });
      if (
        error &&
        !["409", "Duplicate"].includes(
          String("statusCode" in error ? error.statusCode : ""),
        ) &&
        !/already exists/i.test(error.message)
      )
        throw error;
      const indexed=await db.from("photo_palettes").upsert({storage_path:object,colors:await photoPalette(webp)},{ignoreDuplicates:true});
      if(indexed.error) throw indexed.error;
    },
    async category(
      c: Category,
      parent: string | null,
      photo: string | null,
    ): Promise<string> {
      const { data, error } = await db
        .from("categories")
        .upsert(
          {
            ...(c.originalId !== null ? { original_id: c.originalId } : {}),
            name: c.name,
            slug: c.slug,
            parent_id: parent,
            ...(photo ? { image_path: photo } : {}),
          },
          { onConflict: c.originalId !== null ? "original_id" : "slug" },
        )
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    async product(
      p: RecordProduct,
      images: unknown[],
      categories: string[],
      fingerprint: string,
    ) {
      const { error } = await db.rpc("import_catalog_product", {
        p,
        image_rows: images,
        category_ids: categories,
        fingerprint,
      });
      if (error) throw error;
    },
  };
}
