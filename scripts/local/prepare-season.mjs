// Build a standalone design review from a local, approved catalog snapshot.
// Run from the repository root after scripts/cpanel/tarjetas.ts.
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const source = process.argv[2];
if (!source || !Array.isArray(JSON.parse(readFileSync(source, "utf8"))))
  throw Error("Falta la instantánea del catálogo de revisión.");
const node = process.execPath;
const work = execFileSync(node, ["scripts/cpanel/preview.mjs"], {encoding:"utf8"}).trim();
const app = join(work,"previa");
const data = join(work,"revision-2212");
mkdirSync(data);
symlinkSync(resolve("node_modules"), join(app,"node_modules"), "junction");
symlinkSync(resolve(".local/media"), join(data,"fotos"), "junction");
symlinkSync(resolve(".local/fluida/tarjetas"), join(data,"tarjetas"), "junction");
copyFileSync(".local/revision-2212/paletas.json", join(data,"paletas.json"));
copyFileSync(source, join(data,"snapshot.json"));
copyFileSync("scripts/cpanel/revision.cjs", join(data,"revision-v2.cjs"));
writeFileSync(join(data,"consulta.cjs"), 'module.exports = async () => [...require("./snapshot.json")];');
const file = join(app,"src/app/site-document.tsx");
writeFileSync(file, readFileSync(file,"utf8")
  .replace("<head>", '<head><link rel="preload" href="/tipos/SeasonMix-TRIAL-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /><link rel="stylesheet" href="/tipos/season.css" />')
  .replace('variable: "--font-utrera-serif",', 'variable: "--font-utrera-serif", preload: false,'));
execFileSync(node, [resolve("scripts/cpanel/preparar-revision.cjs")], {cwd:app});
const env = { ...process.env, NEXT_PUBLIC_SITE_URL:"http://127.0.0.1:3218",
  NEXT_TELEMETRY_DISABLED:"1", ENABLE_INDEXING:"false" };
if (env.NEXT_PUBLIC_SUPABASE_URL || env.AP_SUPABASE_URL) throw Error("La copia debe estar aislada.");
execFileSync(node, ["node_modules/next/dist/bin/next","build","--webpack"], {cwd:app,env,stdio:"inherit"});
execFileSync(node, [resolve("scripts/cpanel/probar-revision.mjs")], {cwd:app,env,stdio:"inherit"});
writeFileSync(".local/fluida-work.txt", work);
console.log("node scripts/local/season-review.mjs " + app);
