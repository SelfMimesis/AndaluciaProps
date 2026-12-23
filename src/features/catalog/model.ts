import { z } from "zod";
import { classificationName, filmGenre, groupClassifications, stylePeriod } from "./classification";

function displayAttributes(attributes: Record<string, string>) {
  const display = { ...attributes };
  const classifications: Record<string, string[]> = {};
  for (const [source, value] of Object.entries(attributes)) {
    const name = classificationName(source);
    if (name !== stylePeriod && name !== filmGenre) continue;
    delete display[source];
    classifications[source] = attributeValues(value);
  }
  for (const [name, values] of Object.entries(groupClassifications(classifications))) {
    display[name] = values.join(", ");
  }
  return display;
}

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
  attributes: z.record(z.string(), z.string()).default({}).transform(displayAttributes),
  dimensions: z.record(z.string(), z.unknown()).nullish(),
  tags: z.array(z.string()).default([]),
});
export type Product = z.infer<typeof productSchema>;
export type Query = {
  q: string;
  category: string;
  facets: Record<string, string[]>;
  tags: string[];
  pickup: string;
  due: string;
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
const previousCategoryNames = new Map([
  ["Hosteleria", "Hostelería"],
  ["Ambientación / Niño y Bebe", "Ambientación / Niño y bebé"],
  ["Ambientación / Niño y Bebé", "Ambientación / Niño y bebé"],
  ["Decoración / Paragueros", "Decoración / Paragüeros"],
]);
export function queryFrom(params: Params): Query {
  const one = (key: string) =>
    typeof params[key] === "string" ? params[key].slice(0, 150) : "";
  const many = (key: string) =>
    [
      ...new Set(
        [params[key]].flat().filter((v): v is string => !!v && v.length <= 180),
      ),
    ].slice(0, 40);
  const facets = groupClassifications(Object.fromEntries(
    Object.keys(params)
      .filter(
        (k) =>
          k.startsWith("a.") &&
          k.length > 2 &&
          k.length <= 82 &&
          many(k).length,
      )
      .slice(0, 18)
      .map((k) => [k.slice(2), k === "a.Color" ? many(k).slice(-1) : many(k)]),
  ));
  if (facets[stylePeriod]?.includes("Art Deco")) {
    facets[stylePeriod] = [...new Set(facets[stylePeriod].map(value => value === "Art Deco" ? "Art Déco" : value))];
  }
  const category = one("categoria");
  const pickup = z.iso.date().safeParse(one("recogida")),
    due = z.iso.date().safeParse(one("devolucion"));
  const validDates = pickup.success && due.success && due.data >= pickup.data;
  return {
    q: one("q").trim(),
    category: previousCategoryNames.get(category) ?? category,
    facets,
    tags: many("etiqueta"),
    pickup: validDates ? pickup.data : "",
    due: validDates ? due.data : "",
    sort: one("orden") === "nombre" ? "name" : "recent",
    page: Math.max(1, Math.min(100000, parseInt(one("pagina")) || 1)),
  };
}
export function catalogUrl(query: Query, patch: Partial<Query> = {}) {
  const q = { ...query, ...patch };
  const params = new URLSearchParams();
  if (q.q) params.set("q", q.q);
  if (q.category) params.set("categoria", q.category);
  Object.entries(q.facets).forEach(([k, values]) => {
    values.forEach((v) => params.append("a." + k, v));
  });
  q.tags.forEach((v) => params.append("etiqueta", v));
  if (q.pickup && q.due) {
    params.set("recogida", q.pickup);
    params.set("devolucion", q.due);
  }
  if (q.sort === "name") params.set("orden", "nombre");
  if (q.page > 1) params.set("pagina", String(q.page));
  return "/catalogo" + (params.size ? "?" + params : "");
}
export function pieceUrl(slug: string, query: Query, page = query.page) {
  return catalogUrl(query, { page }).replace("/catalogo", "/catalogo/" + slug);
}
export function categoryParts(category: string) {
  return category.split(/\s*[/>]\s*/).filter(Boolean);
}
export const attributeValues = (value = "") =>
  value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
export function toggleChoice(q: Query, group: string | null, value: string) {
  const values = group === null ? q.tags : q.facets[group] || [];
  const next = values.includes(value)
    ? values.filter((v) => v !== value)
    : group === "Color" ? [value] : [...values, value];
  return catalogUrl(
    q,
    group === null
      ? { tags: next, page: 1 }
      : { facets: { ...q.facets, [group]: next }, page: 1 },
  );
}
export const emptyQuery: Query = {
  q: "",
  category: "",
  facets: {},
  tags: [],
  pickup: "",
  due: "",
  sort: "recent",
  page: 1,
};
