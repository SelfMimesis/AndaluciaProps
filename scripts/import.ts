import { readFile } from "node:fs/promises";
import path from "node:path";
import { catalogWebp } from "./migration/webp";
import { openWarehouse } from "./migration/warehouse";
import { openSupabaseCatalog } from "./migration/supabase";
import {
  root,
  read,
  save,
  sha,
  bulkLimit,
  type Manifest,
  type RecordProduct,
  type Category,
} from "./migration/io";
async function main() {
  const limit = bulkLimit(5);
  const warehouse = process.argv.includes("--local-warehouse")
    ? await openWarehouse()
    : null;
  try {
    const importedKeys = await importBatch(warehouse ?? openSupabaseCatalog(), limit);
    await warehouse?.restoreKnownFilters(importedKeys);
  } finally {
    await warehouse?.close();
  }
}

async function importBatch(
  target: ReturnType<typeof openSupabaseCatalog>,
  limit: number,
) {
  const products = await read<RecordProduct[]>(
      path.join(root, "products.json"),
      [],
    ),
    categories = await read<Category[]>(path.join(root, "categories.json"), []),
    manifest = await read<Manifest[]>(
      path.join(root, "image-manifest.json"),
      [],
    );
  const errors: string[] = [],
    ids = new Map<string, string>(),
    uploaded = new Map<string, string>();
  const selected = products.slice(0, limit);
  async function upload(r: Manifest) {
    if (!r?.localPath || !r.sha256 || !["ok", "duplicate"].includes(r.status))
      throw Error("Imagen pendiente: " + r?.url);
    const bytes = await readFile(r.localPath);
    if (sha(bytes) !== r.sha256) throw Error("Hash incorrecto: " + r.localPath);
    const src = uploaded.get(r.sha256);
    if (src) return src;
    const object = "migration/" + r.sha256 + ".webp";
    const webp = await catalogWebp(bytes, r.sha256);
    await target.store(object, webp);
    uploaded.set(r.sha256, object);
    return object;
  }
  const byKey = new Map(categories.map((c) => [c.key, c]));
  async function category(key: string, chain: string[] = []): Promise<string> {
    if (ids.has(key)) return ids.get(key)!;
    const c = byKey.get(key);
    if (!c || chain.includes(key))
      throw Error("Jerarquía incompleta o cíclica: " + key);
    const parent = c.parent ? await category(c.parent, [...chain, key]) : null;
    const row = manifest.find(
      (r) => r.kind === "categories" && r.owner === key,
    );
    const photo = c.image ? await upload(row!) : null;
    const id = await target.category(c, parent, photo);
    if (row) row.imported = true;
    ids.set(key, id);
    return id;
  }
  let imported = 0;
  const importedKeys = new Set<string>();
  for (const p of selected) {
    try {
      const rows = manifest
        .filter((r) => r.kind === "products" && r.owner === p.key)
        .sort((a, b) => a.position - b.position);
      if (
        rows.length !== p.images.length ||
        rows.some((r, i) => r.url !== p.images[i].url)
      )
        throw Error("Asociaciones incompletas");
      const images = [];
      for (const r of rows)
        images.push({
          path: await upload(r),
          alt: r.alt,
          url: r.url,
          sha256: r.sha256,
          position: r.position,
        });
      const categoryIds = [];
      for (const k of p.categories) categoryIds.push(await category(k));
      const fingerprint = sha(JSON.stringify([p, images, categoryIds]));
      await target.product(p, images, categoryIds, fingerprint);
      for (const r of rows) r.imported = true;
      imported++;
      importedKeys.add(p.key);
    } catch (e) {
      errors.push(
        p.key + ": " + (e instanceof Error ? e.message : JSON.stringify(e)),
      );
    }
    if ((imported + errors.length) % 40 === 0) {
      await save(path.join(root, "image-manifest.json"), manifest);
      console.log(imported, "fichas importadas,", errors.length, "incidencias");
    }
  }
  if (!Number.isFinite(limit)) {
    for (const c of categories)
      try {
        await category(c.key);
      } catch (e) {
        errors.push(c.key + ": " + String(e));
      }
    for (const r of manifest.filter(
      (r) => !["products", "categories"].includes(r.kind),
    ))
      try {
        await upload(r);
        r.imported = true;
      } catch (e) {
        errors.push(r.url + ": " + String(e));
      }
  }
  await save(path.join(root, "image-manifest.json"), manifest);
  await save(path.join(root, "migration-report.json"), {
    ...(await read(path.join(root, "migration-report.json"), {})),
    importedProducts: imported,
    importedCategories: ids.size,
    importErrors: errors,
    verifiedComplete: false,
  });
  console.log({ imported, errors });
  if (errors.length) process.exitCode = 1;
  return importedKeys;
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
