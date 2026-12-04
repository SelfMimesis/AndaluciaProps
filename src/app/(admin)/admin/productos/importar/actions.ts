"use server";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/supabase";
const row = z.object({
  ID: z.union([z.uuid(), z.literal("")]),
  Versión: z.string(),
  Nombre: z.string().trim().min(1).max(240),
  Slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  SKU: z.string().max(120),
  Descripción: z.string().max(12000),
  Estado: z.enum(["draft", "published", "archived"]),
});
export async function importCsv(_old: string, data: FormData) {
  const db = await requireStaff();
  const file = data.get("csv");
  if (!(file instanceof File) || file.size > 1024 * 1024)
    return "Elige un CSV de hasta 1 MiB.";
  let rows: z.infer<typeof row>[];
  try {
    rows = z
      .array(row)
      .min(1)
      .max(100)
      .parse(
        parse(await file.text(), {
          columns: (columns: string[]) => {
            const expected = Object.keys(row.shape);
            if (columns.length !== expected.length || !expected.every(key => columns.includes(key)))
              throw Error("Cabeceras no válidas");
            return columns;
          },
          bom: true,
          skip_empty_lines: true,
          cast: (v: string) => (/^'[=+@\-\t\r]/.test(v) ? v.slice(1) : v),
        }),
      );
  } catch {
    return "Formato no válido. Usa las columnas del CSV de exportación y hasta 100 filas.";
  }
  let count = 0;
  const errors: string[] = [];
  for (const [i, r] of rows.entries()) {
    const values = {
      name: r.Nombre,
      slug: r.Slug,
      sku: r.SKU || null,
      description: r.Descripción || null,
      status: r.Estado,
    };
    if (r.ID) {
      const { data: updated, error } = await db
        .from("products")
        .update(values)
        .eq("id", r.ID)
        .eq("updated_at", r.Versión)
        .select("id");
      if (error || !updated?.length) {
        errors.push(String(i + 2));
        continue;
      }
    } else {
      const { error } = await db.from("products").insert(values);
      if (error) {
        errors.push(String(i + 2));
        continue;
      }
    }
    count++;
  }
  revalidatePath("/", "layout");
  return (
    count +
    " filas guardadas." +
    (errors.length
      ? " Revisa las filas " +
        errors.join(", ") +
        " por conflictos o cambios posteriores."
      : "")
  );
}
