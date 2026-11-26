import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";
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
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw Error("Faltan URL y clave privada del entorno de destino.");
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname) &&
    !process.argv.includes("--authorized-remote")
  )
    throw Error("El destino remoto requiere autorización explícita.");
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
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
    const webp = await sharp(bytes)
      .rotate()
      .resize({
        width: 2400,
        height: 2400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer();
    const { error } = await db.storage
      .from("catalog")
      .upload(object, webp, {
        contentType: "image/webp",
        upsert: false,
        cacheControl: "31536000",
      });
    if (
      error &&
      !["409", "Duplicate"].includes(
        String("statusCode" in error ? error.statusCode : ""),
      ) &&
      !/already exists/i.test(error.message)
    )
      throw error;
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
    const { data, error } = await db
      .from("categories")
      .upsert(
        {
          original_id: c.originalId,
          name: c.name,
          slug: c.slug,
          parent_id: parent,
          ...(c.image ? { image_path: await upload(row!) } : {}),
        },
        { onConflict: c.originalId ? "original_id" : "slug" },
      )
      .select("id")
      .single();
    if (error) throw error;
    if (row) row.imported = true;
    ids.set(key, data.id);
    return data.id;
  }
  let imported = 0;
  for (const p of selected) {
    try {
      const rows = manifest
        .filter((r) => r.kind === "products" && r.owner === p.key)
        .sort((a, b) => a.position - b.position);
      if (rows.length !== p.images.length)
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
      const { error } = await db.rpc("import_catalog_product", {
        p,
        image_rows: images,
        category_ids: categoryIds,
        fingerprint: sha(JSON.stringify([p, images, categoryIds])),
      });
      if (error) throw error;
      for (const r of rows) r.imported = true;
      imported++;
    } catch (e) {
      errors.push(
        p.key + ": " + (e instanceof Error ? e.message : JSON.stringify(e)),
      );
    }
    await save(path.join(root, "image-manifest.json"), manifest);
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
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
