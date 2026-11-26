import type { MetadataRoute } from "next";
import { search } from "@/features/catalog/repository";
import { emptyQuery } from "@/features/catalog/model";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const routes = [
    "",
    "/catalogo",
    "/nosotros",
    "/portfolio",
    "/contacto",
    "/novedades",
  ];
  let page = 1,
    total = 0;
  do {
    const r = await search({ ...emptyQuery, page }, 60);
    total = r.total;
    routes.push(...r.products.map((p) => "/catalogo/" + p.slug));
    page++;
  } while ((page - 1) * 60 < total);
  return routes.map((p) => ({ url: new URL(p, base).href }));
}
