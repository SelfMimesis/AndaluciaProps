// Only run in a separate, authenticated staging copy outside the document root.
import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";

const server = readFileSync("inicio.cjs", "utf8");
assert.match(server, /timingSafeEqual\(auth, expected\)/);
assert.match(server, /AP_PREVIEW_PASSWORD/);
assert.match(server, /X-Robots-Tag/);
assert.match(server, /return revision\(req, res, handle\)/);
assert(!existsSync(".next"));
const productFile = "src/features/catalog/repository.ts";
const source = readFileSync(productFile, "utf8");
const anchor = "products: JSON.parse(rows),";
assert.equal(source.split(anchor).length, 2);
const excluded = JSON.parse(readFileSync("../revision-2212/exclusiones.json", "utf8"));
assert.ok(Array.isArray(excluded) && excluded.length === 4);
const snapshot = JSON.parse(
  readFileSync("../revision-2212/catalogo.json", "utf8"),
);
assert.equal(snapshot.filter((p) => excluded.includes(p.id)).length, 4);
writeFileSync(
  productFile,
  source.replace(
    anchor,
    "products: JSON.parse(rows).filter((p: { id: string }) => !" +
      JSON.stringify(excluded) +
      ".includes(p.id)),",
  ),
);
for (const name of ["decorados", "vestuario"]) {
  const file = "src/app/(about)/" + name + "/page.tsx";
  const original = readFileSync(
    "src/app/(about)/_" + name + "/page.tsx",
    "utf8",
  );
  mkdirSync("src/app/(about)/" + name);
  writeFileSync(
    file,
    original.replace(
      'export const metadata = departmentMetadata("' + name + '");',
      'export const metadata = { ...departmentMetadata("' +
        name +
        '"), robots: { index: false, follow: false } };',
    ),
  );
  assert.match(readFileSync(file, "utf8"), /index: false/);
}
const bundle = fileURLToPath(new URL("./cambios/", import.meta.url));
cpSync(bundle, ".", { recursive: true });
