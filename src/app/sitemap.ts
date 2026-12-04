import type { MetadataRoute } from "next";
import { configured, publicDatabase } from "@/lib/supabase";
import { sample } from "@/features/catalog/repository";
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
  if (configured) {
    const db = publicDatabase();
    let after = "";
    for (;;) {
      let query = db.from("catalog_entries").select("slug").order("slug").limit(500);
      if (after) query = query.gt("slug", after);
      const { data, error } = await query;
      if (error) throw Error("No se pudo generar el sitemap del catálogo.");
      if (!data?.length) break;
      for (const p of data) if (p.slug) routes.push("/catalogo/" + encodeURIComponent(p.slug));
      const last = data.at(-1)?.slug;
      if (!last || last === after) throw Error("No se pudo paginar el sitemap.");
      after = last;
    }
  } else if (process.env.ENABLE_INDEXING !== "true") {
    routes.push(...(await sample()).products.map(p => "/catalogo/" + encodeURIComponent(p.slug)));
  }
  return routes.map((p) => ({ url: new URL(p, base).href }));
}
