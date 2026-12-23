import type { NextConfig } from "next";
import { measurementConfig, productionOrigin } from "./src/features/measurement/config";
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
  ...(process.platform === "win32" && process.argv.includes("--webpack") && {
    webpack(config, { dev }) {
      // The Windows production launcher already reuses the entire build by signature.
      if (!dev) config.cache = false;
      return config;
    },
  }),
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/admin/identidad/recursos/*": ["./presentacion/Instagram/**/*", "./presentacion/Papeleria/**/*", "./presentacion/Utrera-Serif-1.208.zip"],
  },
  skipTrailingSlashRedirect: true,
  devIndicators: false,
  agentRules: false,
  images: {
    localPatterns: [
      { pathname: "/sample/category-*" },
      { pathname: "/sample/hero.webp" },
      { pathname: "/editorial/**" },
    ],
    qualities: [75, 85],
  },
  experimental: { globalNotFound: true, serverActions: { bodySizeLimit: "14mb" } },
  async rewrites() {
    const frame = measurementConfig(process.env)?.frame;
    return { beforeFiles: frame ? [{
      source: "/((?!medicion/ga$|measurement-ga[.]js$).*)",
      has: [{ type: "host" as const, value: new URL(frame).hostname.split(".").join("[.]") }],
      destination: "/medicion/inactiva",
    }] : [], afterFiles: [], fallback: [] };
  },
  async redirects() {
    return oldRoutes();
  },
  async headers() {
    const headers = [

      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
    ];
    if (!productionOrigin(process.env) || process.env.ENABLE_INDEXING !== "true") headers.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
    return [
      { source: "/:path*", headers },
      { source: "/((?!medicion/ga$).*)", headers: [
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'" },
        { key: "X-Frame-Options", value: "DENY" },
      ] },
      { source: "/:area(admin|cuenta|presupuestos|seleccion|acceso|api|medicion)/:path*", headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ] },
    ];
  },
};
export default config;
