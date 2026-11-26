import "server-only";
import { cache } from "react";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { configured, database } from "@/lib/supabase";
import {
  productSchema,
  normalize,
  categoryParts,
  type Product,
  type Query,
} from "./model";

const sampleSchema = z.object({
  products: z.array(productSchema),
  hero: z
    .object({ src: z.string(), alt: z.string(), sourceUrl: z.string() })
    .nullable(),
});
export const sample = cache(async () =>
  sampleSchema.parse(
    JSON.parse(
      await readFile(path.join(process.cwd(), "data/sample.json"), "utf8"),
    ),
  ),
);
export const pageSize = 24;
export async function search(
  q: Query,
  size = pageSize,
): Promise<{ products: Product[]; total: number }> {
  if (configured) {
    const db = await database();
    const { data, error } = await db.rpc("search_catalog", {
      term: q.q,
      category: q.category,
      facets: q.facets,
      ordering: q.sort,
      page_no: q.page,
      page_size: size,
    });
    if (error) throw Error("No se ha podido consultar el catálogo.");
    return z
      .object({ products: z.array(productSchema), total: z.number() })
      .parse(data);
  }
  const term = normalize(q.q);
  const rows = (await sample()).products.filter(
    (p) =>
      (!q.category ||
        p.categories.some(
          (c) => c === q.category || categoryParts(c).includes(q.category),
        )) &&
      Object.entries(q.facets).every(([k, v]) => p.attributes[k] === v) &&
      normalize(
        [
          p.sku,
          p.name,
          p.description,
          ...p.categories,
          ...p.tags,
          ...Object.values(p.attributes),
        ].join(" "),
      ).includes(term),
  );
  rows.sort(
    (a, b) =>
      Number(normalize(b.sku || "") === term) -
        Number(normalize(a.sku || "") === term) ||
      (q.sort === "name" ? a.name.localeCompare(b.name, "es") : 0),
  );
  return {
    products: rows.slice((q.page - 1) * size, q.page * size),
    total: rows.length,
  };
}
export const getProduct = cache(async (slug: string) => {
  if (!configured)
    return (await sample()).products.find((p) => p.slug === slug);
  const { data, error } = await (
    await database()
  )
    .from("catalog_entries")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw Error("Error al consultar la pieza.");
  return data ? productSchema.parse(data) : undefined;
});
export const filters = cache(async () => {
  if (configured) {
    const db = await database();
    const [c, f] = await Promise.all([
      db.from("categories").select("name").order("position").order("name"),
      db.rpc("catalog_facets"),
    ]);
    if (c.error || f.error)
      throw Error("No se han podido consultar los filtros.");
    return {
      categories: c.data.map((v) => String(v.name)),
      facets: z.record(z.string(), z.array(z.string())).parse(f.data),
    };
  }
  const { products } = await sample();
  const facets: Record<string, string[]> = {};
  for (const p of products)
    for (const [k, v] of Object.entries(p.attributes))
      if (v && !(facets[k] ??= []).includes(v)) facets[k].push(v);
  return {
    categories: [
      ...new Set(
        products.flatMap((p) =>
          p.categories.flatMap((c) => [...categoryParts(c).slice(0, 1), c]),
        ),
      ),
    ],
    facets,
  };
});
export async function neighbors(slug: string) {
  if (!configured) {
    const slugs = (await sample()).products.map((p) => p.slug).sort();
    const i = slugs.indexOf(slug);
    return { before: slugs[i - 1], after: slugs[i + 1] };
  }
  const db = await database();
  const base = () =>
    db.from("products").select("slug").eq("status", "published");
  const [a, b] = await Promise.all([
    base().lt("slug", slug).order("slug", { ascending: false }).limit(1),
    base().gt("slug", slug).order("slug").limit(1),
  ]);
  if (a.error || b.error) throw Error("Error al consultar piezas adyacentes.");
  return { before: a.data[0]?.slug, after: b.data[0]?.slug };
}
export async function editorial(kind: "news" | "projects") {
  if (!configured) return [];
  const { data, error } = await (
    await database()
  )
    .from(kind)
    .select("id,title,body,cover_path,published_on")
    .eq("status", "published")
    .order("published_on", { ascending: false })
    .limit(24);
  if (error) throw Error("Error al leer contenidos.");
  return data;
}
