import "server-only";
import { cache } from "react";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { configured as connected, publicDatabase } from "@/lib/supabase";
import { swatch } from "./colors";
import { packColor, distanceSquared } from "./color-space";
import { photoPalette } from "@/lib/photo-palette";
import { searchWords, sampleSearchScore } from "./search-words";
import { filmGenre } from "./classification";
import { todayInMadrid } from "./availability";
import {
  productSchema,
  pieceUrl,
  normalize,
  categoryParts,
  attributeValues,
  type Product,
  type Query,
} from "./model";

const sampleSchema = z.object({
  products: z.array(productSchema),
  hero: z
    .object({ src: z.string(), alt: z.string(), sourceUrl: z.string() })
    .nullable(),
});
// The private review uses the approved draft snapshot even when Auth is online.
const configured = connected && process.env.AP_REVISION_LIVE !== "1";
export const sample = cache(async () =>
  sampleSchema.parse(
    JSON.parse(
      await readFile(path.join(process.cwd(), "data/sample.json"), "utf8"),
    ),
  ),
);
export const pageSize = 24;
const samplePalettes = new Map<string, Promise<number[]>>();
function samplePalette(src: string) {
  if (!/^\/sample\/\d+-\d+\.webp$/.test(src)) return Promise.resolve([]);
  let palette = samplePalettes.get(src);
  if (!palette) {
    palette = photoPalette(path.join(process.cwd(),"data/sample-media",path.basename(src)));
    samplePalettes.set(src,palette);
  }
  return palette;
}
export async function search(
  q: Query,
  size = pageSize,
): Promise<{ products: Product[]; total: number }> {
  const hex = swatch(q.facets.Color?.at(-1) || "");
  const rgb = hex && parseInt(hex.slice(1),16);
  const target = typeof rgb === "number" ? packColor(rgb >> 16, (rgb >> 8) & 255, rgb & 255) : null;
  const groups = searchWords(q.q);
  if (configured) {
    const db = publicDatabase();
    if (!q.q && !q.category && !q.tags.length && !Object.keys(q.facets).length && !q.pickup && !q.due) {
      let list = db.from("catalog_entries").select("*", {count: "exact"});
      if (q.sort === "name") list = list.order("name");
      const start = (q.page - 1) * size;
      const result = await list.order("created_at", {ascending:false}).order("id").range(start, start + size - 1);
      if (result.status === 416) {
        const total = await db.from("products").select("id", {head:true, count:"exact"}).eq("status","published");
        if (total.error) throw Error("No se pudo contar el catálogo.");
        return { products: [], total: total.count ?? 0 };
      }
      if (result.error) throw Error("No se ha podido consultar el catálogo.");
      return { products: z.array(productSchema).parse(result.data), total: result.count ?? 0 };
    }
    const { data, error } = await db.rpc("browse_catalog_words", {
      word_groups: groups,
      term: q.q,
      category: q.category,
      facets: target === null ? q.facets : {...q.facets, Color: target},
      chosen_tags: q.tags,
      pickup: q.pickup || null,
      due: q.due || null,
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
  if (q.pickup && q.pickup < todayInMadrid()) return { products: [], total: 0 };
  const products = (await sample()).products;
  if (!term && !q.category && !q.tags.length && !Object.keys(q.facets).length && q.sort === "recent") {
    return { products: products.slice((q.page - 1) * size, q.page * size), total: products.length };
  }
  const scores = new Map(term ? products.map(p => [p.id, sampleSearchScore(term, groups,
    [p.sku, p.name, p.short_description, p.description, ...p.categories, ...p.tags,
      ...Object.values(p.attributes)].join(" "))] as const) : []);
  let rows = products.filter(
    (p) =>
      (!q.category ||
        p.categories.some(
          (c) => c === q.category || categoryParts(c).includes(q.category),
        )) &&
      (!q.tags.length || q.tags.some((t) => p.tags.includes(t))) &&
      Object.entries(q.facets).every(([k, values]) =>
        (k === "Color" && target !== null) || values.some((v) => attributeValues(p.attributes[k]).includes(v)),
      ) &&
      (!term || scores.get(p.id)! >= 0),
  );
  const distances = new Map<string, number>();
  if (target !== null) {
    await Promise.all(rows.map(async p => {
      const tones = (await Promise.all(p.images.map(i => samplePalette(i.src)))).flat();
      distances.set(p.id,Math.min(Infinity,...tones.map(t => distanceSquared(t,target))));
    }));
    rows = rows.filter(p => distances.get(p.id)! <= 121);
  }
  rows.sort(
    (a, b) =>
      (distances.get(a.id) || 0) - (distances.get(b.id) || 0) ||
      Number(!!term && normalize(b.sku || "") === term) -
        Number(!!term && normalize(a.sku || "") === term) ||
      (term ? scores.get(b.id)! - scores.get(a.id)! : 0) ||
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
  const { data, error } = await publicDatabase()
    .from("catalog_entries")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw Error("Error al consultar la pieza.");
  return data ? productSchema.parse(data) : undefined;
});
export const filters = cache(async () => {
  if (configured) {
    const db = publicDatabase();
    const { data, error } = await db.rpc("catalog_filter_options");
    if (error) throw Error("No se han podido consultar los filtros.");
    return z
      .object({
        categories: z.array(z.string()),
        tags: z.array(z.string()),
        facets: z.record(z.string(), z.array(z.string())),
      })
      .parse(data);
  }
  const { products } = await sample();
  const facets: Record<string, string[]> = { [filmGenre]: [] };
  for (const p of products)
    for (const [k, val] of Object.entries(p.attributes))
      for (const v of attributeValues(val))
        if (!(facets[k] ??= []).includes(v)) facets[k].push(v);
  return {
    categories: [
      ...new Set(
        products.flatMap((p) =>
          p.categories.flatMap((c) => [...categoryParts(c).slice(0, 1), c]),
        ),
      ),
    ],
    facets,
    tags: [...new Set(products.flatMap((p) => p.tags))].sort((a, b) =>
      a.localeCompare(b, "es"),
    ),
  };
});
export async function neighbors(slug: string, q: Query) {
  // The review already has the full snapshot in memory. PostgreSQL stays paginated.
  const { products, total } = configured ? await search(q)
    : await search({ ...q, page: 1 }, (await sample()).products.length);
  const index = products.findIndex(p => p.slug === slug);
  if (index < 0) return {};
  const offset = configured ? (q.page - 1) * pageSize : 0;
  async function adjacent(i: number) {
    const position = offset + i;
    if (position < 0 || position >= total) return;
    const page = Math.floor(position / pageSize) + 1;
    const item = products[i] ?? (await search({ ...q, page })).products[position % pageSize];
    if (item) return pieceUrl(item.slug, q, page);
  }
  const [before, after] = await Promise.all([adjacent(index - 1), adjacent(index + 1)]);
  return { before, after };
}
export async function editorial(kind: "news" | "projects") {
  if (!configured) return [];
  const { data, error } = await publicDatabase()
    .from(kind)
    .select("id,title,body,cover_path,published_on")
    .eq("status", "published")
    .order("published_on", { ascending: false })
    .limit(24);
  if (error) throw Error("Error al leer contenidos.");
  return data;
}
