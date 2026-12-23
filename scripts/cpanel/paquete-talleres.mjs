import { cpSync, mkdirSync, mkdtempSync, readdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const dir = mkdtempSync(".local/revision-talleres-");
const target = join(dir, "actualizacion");
mkdirSync(target);
for (const file of [
  "talleres.mjs",
  "probar-revision.mjs",
  "instalar-talleres.sh",
  "verificar-online.mjs",
])
  cpSync("scripts/cpanel/" + file, join(target, file));
for (const file of [
  "src/components/public/content-boundary.tsx",
  "src/components/public/catalog-filters.tsx",
  "src/app/(public)/catalogo/(listado)/page.tsx",
])
  cpSync(file, join(target, "cambios", file));
const media = ".local/reservado-talleres/public";
const files = readdirSync(media, {
  recursive: true,
  withFileTypes: true,
}).filter((f) => f.isFile());
assert.equal(files.length, 26);
for (const f of files) assert.match(f.name, /^[a-z0-9-]+\.(webp|mp4|jpg)$/);
cpSync(media, join(target, "cambios/public"), { recursive: true });
console.log(dir);
