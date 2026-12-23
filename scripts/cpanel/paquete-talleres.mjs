import {
  cpSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const dir = mkdtempSync(".local/revision-talleres-");
const target = join(dir, "actualizacion");
mkdirSync(target);
for (const file of [
  "talleres.mjs",
  "probar-revision.mjs",
  "verificar-online.mjs",
])
  cpSync("scripts/cpanel/" + file, join(target, file));
// A Windows checkout may use CRLF, which Bash on the host does not accept.
const installer = "instalar-talleres.sh";
writeFileSync(
  join(target, installer),
  readFileSync("scripts/cpanel/" + installer, "utf8").replaceAll("\r\n", "\n"),
);
for (const file of [
  "src/components/public/content-boundary.tsx",
  "src/components/public/catalog-filters.tsx",
  "src/app/(public)/catalogo/(listado)/page.tsx",
])
  cpSync(file, join(target, "cambios", file));
// Only the illustrations, video cuts and posters rendered in the private preview.
const media = realpathSync(".local/reservado-talleres/public");
const manifest = (name) =>
  JSON.parse(readFileSync("data/" + name + ".json", "utf8"));
const files = new Set([
  "/editorial/del-plano-al-rodaje.jpg",
  ...Object.values(manifest("caballe-drawings").plates).map(
    (plate) => plate.src,
  ),
  ...["construction-film", "costume-film"].flatMap((name) => {
    const film = manifest(name);
    return [film.src, film.poster];
  }),
]);
assert.equal(files.size, 17);
for (const src of files) {
  assert.match(
    src,
    /^\/(editorial\/(caballe\/)?[a-z0-9-]+\.(webp|jpg)|video\/(construccion|vestuario)\/[a-z0-9-]+\.mp4)$/,
  );
  const file = join(media, src);
  assert.equal(realpathSync(file), file);
  assert.ok(lstatSync(file).isFile());
  cpSync(file, join(target, "cambios/public", src));
}
console.log(dir);
