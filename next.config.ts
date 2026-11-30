import type { NextConfig } from "next";
import { existsSync, readFileSync } from "node:fs";
type Source = { sourceUrl?: string | null; slug: string };
const sampleFile = "data/sample.json",
  migrationFile = "data/migration/products.json";
function oldRoutes() {
  const items: Source[] = [
    ...(existsSync(sampleFile)
      ? JSON.parse(readFileSync(sampleFile, "utf8")).products
      : []),
    ...(existsSync(migrationFile)
      ? JSON.parse(readFileSync(migrationFile, "utf8"))
      : []),
  ];
  const entries = new Map<string, string>();
  for (const p of items) {
    if (!p.sourceUrl) continue;
    const url = new URL(p.sourceUrl);
    if (
      url.origin === "https://andaluciaprops.es" &&
      /^\/[a-z0-9_/%-]+\/?$/i.test(url.pathname)
    )
      entries.set(url.pathname.replace(/\/$/, ""), "/catalogo/" + p.slug);
  }
  return [...entries].map(([source, destination]) => ({
    source,
    destination,
    statusCode: 301 as const,
  }));
}
const config: NextConfig = {
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  devIndicators: false,
  agentRules: false,
  images: {
    localPatterns: [
      { pathname: "/sample/**" },
      { pathname: "/editorial/**" },
      { pathname: "/media/**" },
    ],
    qualities: [75, 85],
  },
  experimental: { serverActions: { bodySizeLimit: "14mb" } },
  async redirects() {
    return oldRoutes();
  },
  async headers() {
    return process.env.ENABLE_INDEXING === "true"
      ? []
      : [
          {
            source: "/:path*",
            headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
          },
        ];
  },
};
export default config;
