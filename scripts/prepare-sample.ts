import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  root,
  save,
  type Category,
  type RecordProduct,
  type Manifest,
} from "./migration/io";
import { slugify } from "./migration/parse";
import sample from "../data/sample.json";
import assignments from "../data/migration/sample-categories.json";
import evidence from "../data/migration/sample-image-manifest.json";
import report from "../data/migration/sample-report.json";
async function main() {
  const categories: Category[] = Object.entries(sample.categoryImages).map(
    ([name, image]) => ({
      key: slugify(name),
      originalId: null,
      name,
      slug: slugify(name),
      parent: null,
      sourceUrl: null,
      image: { url: image.sourceUrl, alt: image.alt },
    }),
  );
  for (const c of assignments) {
    const [family, child] = c.name.split(" / ");
    categories.push({
      key: String(c.id),
      originalId: c.id,
      name: child || family,
      slug: c.slug,
      parent: child ? slugify(family) : null,
      sourceUrl: c.link,
      image: null,
    });
  }
  const products: RecordProduct[] = sample.products.map((p) => ({
    key: p.id,
    originalId: Number(p.id),
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    sourceUrl: p.sourceUrl,
    description: p.description,
    shortDescription: p.shortDescription,
    categories: p.categories.map((n) =>
      String(assignments.find((c) => c.name === n)!.id),
    ),
    tags: p.tags,
    attributes: Object.fromEntries(
      Object.entries(p.attributes).map(([k, v]) => [k, String(v).split(", ")]),
    ),
    dimensions: null,
    quantity: p.stock,
    price: null,
    images: p.images.map((i) => ({ url: i.sourceUrl, alt: i.alt })),
  }));
  const manifest: Manifest[] = await Promise.all(
    evidence.map(async (i) => {
      const present = await readFile(i.localPath).then(
        () => true,
        () => false,
      );
      return {
        kind:
          i.kind === "product"
            ? "products"
            : i.kind === "category"
              ? "categories"
              : "portfolio",
        owner: i.ownerId,
        sku: i.sku,
        url: i.sourceUrl,
        alt: i.originalAlt,
        position: i.galleryOrder + 1,
        originalName: i.originalName,
        localPath: present ? i.localPath : null,
        sha256: i.sha256,
        width: i.width,
        height: i.height,
        format: i.format,
        bytes: i.sizeBytes,
        status: present ? "ok" : "pending",
        imported: false,
        error: null,
      } satisfies Manifest;
    }),
  );
  await save(path.join(root, "products.json"), products);
  await save(path.join(root, "categories.json"), categories);
  await save(path.join(root, "image-manifest.json"), manifest);
  await save(path.join(root, "authorized-assets.json"), [
    {
      kind: "portfolio",
      owner: "portfolio-DSC4855",
      images: [{ url: sample.hero.sourceUrl, alt: sample.hero.alt }],
    },
  ]);
  await save(
    path.join(root, "redirects.json"),
    products.map((p) => ({
      source: new URL(p.sourceUrl!).pathname,
      destination: "/catalogo/" + p.slug,
      status: 301,
    })),
  );
  await save(path.join(root, "discovery-report.json"), {
    source: "Muestra Store API verificada",
    scope: "sample",
    discovered: report.productsDiscoveredInQueries,
    extracted: products.length,
    categories: categories.length,
    subcategories: assignments.length,
    missingSku: products.filter((p) => !p.sku).map((p) => p.key),
    incomplete: products.map((p) => p.key),
    imagesFound: manifest.length,
    discoveryComplete: false,
    errors: ["wp-sitemap.xml HTTP 404", "sitemap_index.xml HTTP 404"],
  });
  console.log(
    "Muestra preparada:",
    products.length,
    "productos,",
    manifest.length,
    "asociaciones.",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
