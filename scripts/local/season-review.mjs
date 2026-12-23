// Local design review only. No font files inside the application or its build.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import next from "next";
import { seasonFaces } from "../../src/features/rebranding/season-reference.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const appDir = process.argv[2] ? resolve(process.argv[2])
  : resolve(root, (await readFile(join(root,".local/fluida-work.txt"),"utf8")).trim(), "previa");
const fonts = join(root, ".local/identity-reference");
const port = Number(process.env.PORT || 3218);
const host = "127.0.0.1";
const origin = "http://" + host + ":" + port;
const styles = seasonFaces.filter(({weight}) =>
  weight === 400);
const css = styles.map(({file,weight,style}) =>
  `@font-face {font-family:"Season Mix Trial";src:url("/tipos/${file}") format("woff2");font-style:${style};font-weight:${weight};font-display:swap}`
).join("\n") + await readFile(new URL("./season-review.css", import.meta.url), "utf8");
process.chdir(appDir);
process.env.NODE_ENV = "production";
process.env.AP_REVISION_LIVE = "1";
process.env.ENABLE_INDEXING = "false";
process.env.NEXT_PUBLIC_SITE_URL = origin;
if (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.AP_SUPABASE_URL)
  throw Error("La prueba de tipografía necesita una copia aislada.");
const revision = createRequire(import.meta.url)(join(appDir, "../revision-2212/revision-v2.cjs"));
const app = next({dev:false, dir:appDir, hostname:host, port});
const handle = app.getRequestHandler();
await app.prepare();
createServer(async (req,res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  if (req.headers.host !== host + ":" + port || req.headers["sec-fetch-site"] === "cross-site" ||
      (req.headers.origin && req.headers.origin !== origin) || !["GET","HEAD"].includes(req.method)) {
    res.writeHead(403).end();
    return;
  }
  if (req.url === "/tipos/season.css") {
    res.writeHead(200, {"Content-Type":"text/css"}).end(css);
    return;
  }
  const face = styles.find(({file}) => req.url === "/tipos/" + file);
  if (face) {
    const bytes = await readFile(join(fonts,face.file)).catch(() => null);
    if (!bytes) return res.writeHead(404).end();
    res.writeHead(200, {"Content-Type":"font/woff2"}).end(bytes);
    return;
  }
  return revision(req,res,handle);
}).listen(port,host,() => console.log(origin));
