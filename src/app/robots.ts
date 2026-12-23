import type { MetadataRoute } from "next";
import { productionOrigin } from "@/features/measurement/config";
export default function robots(): MetadataRoute.Robots {
  return {
    rules:
      productionOrigin(process.env) && process.env.ENABLE_INDEXING === "true"
        ? {
            userAgent: "*",
            allow: "/",
            disallow: ["/admin", "/cuenta", "/seleccion", "/acceso", "/presupuestos", "/api/", "/medicion/", "/contactar/"],
          }
        : { userAgent: "*", disallow: "/" },
    sitemap: new URL(
      "/sitemap.xml",
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    ).href,
  };
}
