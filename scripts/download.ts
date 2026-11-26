import { mkdir, readFile, writeFile, rename, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  root,
  read,
  save,
  sha,
  retrieve,
  allowed,
  AccessDenied,
  bulkLimit,
  type Manifest,
  type Photo,
  type Category,
  type RecordProduct,
} from "./migration/io";

async function main() {
  const limit = bulkLimit(8),
    manifestPath = path.join(root, "image-manifest.json");
  const products = await read<RecordProduct[]>(
      path.join(root, "products.json"),
      [],
    ),
    categories = await read<Category[]>(path.join(root, "categories.json"), []);
  const extras = await read<
    {
      kind: "portfolio" | "corporate" | "branding";
      owner: string;
      images: Photo[];
    }[]
  >(path.join(root, "authorized-assets.json"), []);
  const prior = await read<Manifest[]>(manifestPath, []);
  const old = new Map(
    prior.map((r) => [[r.kind, r.owner, r.position, r.url].join("|"), r]),
  );
  const rows: Manifest[] = [];
  function enqueue(
    kind: Manifest["kind"],
    owner: string,
    sku: string | null,
    images: Photo[],
  ) {
    for (const [i, img] of images.entries()) {
      const previous = old.get([kind, owner, i + 1, img.url].join("|"));
      rows.push(
        previous ?? {
          kind,
          owner,
          sku,
          url: img.url,
          alt: img.alt,
          position: i + 1,
          originalName: img.url.split("/").pop()?.split("?")[0] || "image",
          localPath: null,
          sha256: null,
          width: null,
          height: null,
          format: null,
          bytes: null,
          status: "pending",
          imported: false,
          error: null,
        },
      );
    }
  }
  for (const p of products) enqueue("products", p.key, p.sku, p.images);
  for (const c of categories)
    if (c.image) enqueue("categories", c.key, null, [c.image]);
  for (const x of extras) enqueue(x.kind, x.owner, null, x.images);
  const hashes = new Map<string, Manifest>(),
    urls = new Map<string, Manifest>();
  let processed = 0,
    halt = false;
  async function validate(r: Manifest) {
    if (!r.localPath || !r.sha256) return false;
    try {
      const file = await readFile(r.localPath);
      return sha(file) === r.sha256;
    } catch {
      return false;
    }
  }
  // A single worker bounds load, makes checkpoints atomic and prevents duplicate downloads.
  for (const r of rows) {
    try {
      allowed(r.url);
      if (
        (r.status === "ok" || r.status === "duplicate") &&
        (await validate(r))
      ) {
        urls.set(r.url, r);
        hashes.set(r.sha256!, r);
        continue;
      }
      if (processed >= limit) continue;
      processed++;
      let match = urls.get(r.url);
      if (!match) {
        const { bytes } = await retrieve(r.url);
        const hash = sha(bytes);
        match = hashes.get(hash);
        if (!match) {
          const img = sharp(bytes, {
            failOn: "warning",
            limitInputPixels: 64000000,
          });
          const meta = await img.metadata();
          if (
            !meta.format ||
            !["jpeg", "png", "webp", "avif", "heif"].includes(meta.format)
          )
            throw Error("Formato no admitido");
          await img.stats();
          const folder = path.join(
            process.env.MIGRATION_IMAGES_DIR || "data/images",
            r.kind,
            /^[A-Za-z0-9_-]+$/.test(r.owner) ? r.owner : sha(r.owner),
          );
          await mkdir(folder, { recursive: true });
          const localPath = path.join(
            folder,
            String(r.position).padStart(2, "0") +
              "-" +
              hash.slice(0, 16) +
              "." +
              (meta.format === "jpeg" ? "jpg" : meta.format),
          );
          await writeFile(localPath + ".part", bytes);
          await rename(localPath + ".part", localPath);
          Object.assign(r, {
            localPath,
            sha256: hash,
            width: meta.width,
            height: meta.height,
            format: meta.format,
            bytes: (await stat(localPath)).size,
            status: "ok",
            imported: false,
            error: null,
          });
          hashes.set(hash, r);
        }
      }
      if (match)
        Object.assign(r, {
          localPath: match.localPath,
          sha256: match.sha256,
          width: match.width,
          height: match.height,
          format: match.format,
          bytes: match.bytes,
          status: "duplicate",
          imported: false,
          error: null,
        });
      urls.set(r.url, r);
    } catch (e) {
      r.status = "error";
      r.error = String(e);
      r.imported = false;
      if (e instanceof AccessDenied) halt = true;
    }
    await save(manifestPath, rows);
    console.log(processed, r.kind, r.owner, r.position, r.status);
    if (halt) break;
  }
  await save(manifestPath, rows);
  const missing = rows.filter((r) => !["ok", "duplicate"].includes(r.status));
  const previousReport = await read<{ importedProducts?: number }>(
    path.join(root, "migration-report.json"),
    {},
  );
  const storage = new Map(
    rows
      .filter((r) => r.sha256 && !missing.includes(r))
      .map((r) => [r.sha256, r.bytes || 0]),
  );
  await save(path.join(root, "migration-report.json"), {
    ...(await read(path.join(root, "discovery-report.json"), {})),
    imageAssociations: rows.length,
    downloaded: rows.length - missing.length,
    duplicates: rows.filter((r) => r.status === "duplicate").length,
    missing: missing.map((r) => ({ url: r.url, error: r.error })),
    productsWithoutImages: products
      .filter((p) => !p.images.length)
      .map((p) => p.key),
    storageBytes: [...storage.values()].reduce((n, v) => n + v, 0),
    importedProducts: previousReport.importedProducts ?? 0,
    verifiedComplete: false,
  });
  if (halt || rows.some((r) => r.status === "error")) process.exitCode = 1;
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
