import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules:
      process.env.ENABLE_INDEXING === "true"
        ? {
            userAgent: "*",
            allow: "/",
            disallow: ["/admin", "/cuenta", "/seleccion", "/acceso", "/api/"],
          }
        : { userAgent: "*", disallow: "/" },
    sitemap: new URL(
      "/sitemap.xml",
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    ).href,
  };
}
