// Only for the isolated cPanel preview. Passenger calls this entry point.
const { createServer } = process.getBuiltinModule("node:http");
const { timingSafeEqual } = process.getBuiltinModule("node:crypto");

process.chdir(__dirname);
process.env.NODE_ENV = "production";
const password = process.env.AP_PREVIEW_PASSWORD;
const accounts = process.env.AP_PREVIEW_MODE === "review-accounts";
const warehouse = accounts || process.env.AP_PREVIEW_MODE === "warehouse";
const service = process.env.AP_SUPABASE_URL;
const key = process.env.AP_SUPABASE_PUBLISHABLE_KEY;
if (warehouse) {
  if (process.env.NEXT_PUBLIC_SITE_URL !== "https://nueva.andaluciaprops.es" ||
      !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(service || "") ||
      !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key || "") ||
      process.env.AP_REVISION_LIVE === "1") {
    throw new Error("Configuración de almacén incompleta o incompatible.");
  }
} else if (service || key || process.env.AP_PREVIEW_MODE) {
  throw new Error("No se permiten credenciales en el modo de revisión.");
}
if (!password || password.length < 20 || process.env.ENABLE_INDEXING === "true" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.AP_LOCAL_MEDIA_ROOT || process.env.AP_STACK_TEST) {
  throw new Error("Revisa la configuración de la vista previa aislada.");
}
if (warehouse) {
  const { routes } = JSON.parse(process.getBuiltinModule("node:fs").readFileSync(
    ".next/prerender-manifest.json", "utf8",
  ));
  if (Object.hasOwn(routes, "/admin"))
    throw new Error("La compilación del panel no permite comprobar sesiones dinámicas.");
}
const expected = Buffer.from("Basic " + Buffer.from("revision:" + password).toString("base64"));
async function start() {
  const { default: next } = await import("next");
  const app = next({ dev: false, dir: __dirname });
  const handle = app.getRequestHandler();
  await app.prepare();
  createServer((req, res) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "private, no-store");
    const auth = Buffer.from(req.headers.authorization || "");
    if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
      res.writeHead(401, { "WWW-Authenticate": 'Basic realm="Andalucia Props"' });
      return res.end();
    }
    delete req.headers.authorization;
    if (warehouse && req.headers.host !== "nueva.andaluciaprops.es" &&
        req.headers.host !== "127.0.0.1:" + process.env.PORT) {
      res.writeHead(404);
      return res.end();
    }
    return handle(req, res);
  }).listen(Number(process.env.PORT || 3000), "127.0.0.1");
}
start();
