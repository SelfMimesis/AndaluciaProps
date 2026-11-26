import { z } from "zod";
export const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  sku: z.string().nullable().default(null),
  description: z.string().nullable().default(null),
  short_description: z.string().nullable().optional(),
  categories: z.array(z.string()).default([]),
  images: z
    .array(z.object({ src: z.string(), alt: z.string().nullish() }))
    .default([]),
  attributes: z.record(z.string(), z.string()).default({}),
  dimensions: z.record(z.string(), z.unknown()).nullish(),
  tags: z.array(z.string()).default([]),
});
export type Product = z.infer<typeof productSchema>;
export type Query = {
  q: string;
  category: string;
  facets: Record<string, string>;
  sort: string;
  page: number;
};
export type Params = Record<string, string | string[] | undefined>;
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function queryFrom(params: Params): Query {
  const one = (key: string) =>
    typeof params[key] === "string" ? params[key].slice(0, 150) : "";
  const facets = Object.fromEntries(
    Object.keys(params)
      .filter((k) => k.startsWith("a.") && one(k))
      .slice(0, 18)
      .map((k) => [k.slice(2), one(k)]),
  );
  return {
    q: one("q").trim(),
    category: one("categoria"),
    facets,
    sort: one("orden") === "nombre" ? "name" : "recent",
    page: Math.max(1, Math.min(100000, parseInt(one("pagina")) || 1)),
  };
}
export function catalogUrl(query: Query, patch: Partial<Query> = {}) {
  const q = { ...query, ...patch };
  const params = new URLSearchParams();
  if (q.q) params.set("q", q.q);
  if (q.category) params.set("categoria", q.category);
  Object.entries(q.facets).forEach(([k, v]) => {
    if (v) params.set("a." + k, v);
  });
  if (q.sort === "name") params.set("orden", "nombre");
  if (q.page > 1) params.set("pagina", String(q.page));
  return "/catalogo" + (params.size ? "?" + params : "");
}
export function categoryParts(category: string) {
  return category.split(/\s*[/>]\s*/).filter(Boolean);
}
export const emptyQuery: Query = {
  q: "",
  category: "",
  facets: {},
  sort: "recent",
  page: 1,
};
