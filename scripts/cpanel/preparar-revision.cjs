const fs = process.getBuiltinModule("node:fs");
const assert = process.getBuiltinModule("node:assert/strict");
// Run only in a separate copy of the isolated cPanel preview.
function patch(file, before, after) {
  const text = fs.readFileSync(file, "utf8");
  assert.equal(text.split(before).length, 2, file);
  fs.writeFileSync(file, text.replace(before, () => after));
}
const repo = "src/features/catalog/repository.ts";
patch(repo, 'export const sample = cache(async () =>', `const revision = process.env.AP_REVISION_LIVE === "1";
const revisionPath = (file: string) => path.resolve(process.cwd(), "../revision-2212", file);
let palettes: Promise<Record<string, number[]>> | undefined;
const paletteData = () => palettes ??= readFile(revisionPath("paletas.json"), "utf8").then(JSON.parse);
let snapshot: { version: string; data: Promise<z.infer<typeof sampleSchema>> } | undefined;
async function reviewSnapshot() {
  const file = revisionPath("catalogo.json");
  // The bridge replaces the file atomically after each authorized refresh.
  const { ino, mtimeMs, size } = await (await import("node:fs/promises")).stat(file);
  const version = [ino, mtimeMs, size].join("-");
  if (snapshot?.version !== version) {
    const data = Promise.all([readFile(file, "utf8"), readFile(path.join(process.cwd(), "data/sample.json"), "utf8")])
      .then(([rows, base]) => sampleSchema.parse({ products: JSON.parse(rows), hero: JSON.parse(base).hero }));
    snapshot = { version, data };
  }
  return snapshot.data;
}
export const sample = cache(async () => revision ? reviewSnapshot() :`);
patch(repo, 'function samplePalette(src: string) {', `function samplePalette(src: string) {
  if (revision) return paletteData().then(data => data[src] ?? []);`);
patch("src/app/(public)/page.tsx", "export const metadata =", 'export const dynamic = "force-dynamic";\nexport const metadata =');
patch("inicio.cjs", "async function start() {", `const revision = warehouse && !accounts
  ? (req, res, handle) => handle(req, res)
  : require("../revision-2212/revision-v2.cjs");
process.env.AP_REVISION_LIVE = warehouse && !accounts ? "0" : "1";
async function start() {`);
patch("inicio.cjs", "return handle(req, res);", `const writeHead = res.writeHead;
    res.writeHead = function (...args) {
      this.setHeader("Cache-Control", "private, no-store");
      return writeHead.apply(this, args);
    };
    return revision(req, res, handle);`);
