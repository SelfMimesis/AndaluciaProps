import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
export async function seedCatalog(db, media) {
  const sample = JSON.parse(await readFile("data/sample.json", "utf8"));
  const children = JSON.parse(
    await readFile("data/migration/sample-categories.json", "utf8"),
  );
  async function mediaCopy(photo) {
    const bytes = await readFile(/^\/sample\/\d+-\d+\.webp$/.test(photo.src)
      ? path.join("data/sample-media",path.basename(photo.src)) : path.join("public", photo.src));
    const hash = createHash("sha256").update(bytes).digest("hex");
    const key = "migration/" + hash + ".webp";
    await mkdir(path.join(media, "migration"), { recursive: true });
    await writeFile(path.join(media, key), bytes);
    return { key, hash };
  }
  const cats = new Map();
  for (const [name, photo] of Object.entries(sample.categoryImages)) {
    const slug = photo.src.slice("/sample/category-".length, -5);
    const { rows } = await db.query(
      "insert into public.categories(name,slug,image_path,position) values($1,$2,$3,$4) returning id",
      [name, slug, (await mediaCopy(photo)).key, cats.size],
    );
    cats.set(name, rows[0].id);
  }
  for (const cat of children) {
    const root = cat.name.split(" / ")[0];
    const { rows } = await db.query(
      "insert into public.categories(name,original_id,slug,parent_id) values($1,$2,$3,$4) returning id",
      [cat.name, cat.id, cat.slug, cats.get(root)],
    );
    cats.set(cat.name, rows[0].id);
  }
  for (const p of sample.products) {
    const photos = [];
    for (const photo of p.images) {
      const { key, hash } = await mediaCopy(photo);
      photos.push({
        path: key,
        url: photo.sourceUrl,
        alt: photo.alt,
        sha256: hash,
        position: photos.length,
      });
    }
    const attributes = Object.fromEntries(
      Object.entries(p.attributes).map(([k, v]) => [k, v.split(", ")]),
    );
    const payload = {
      ...p,
      attributes,
      key: p.id,
      originalId: p.id,
      quantity: p.quantity ?? 1,
    };
    const { rows } = await db.query(
      "select public.import_catalog_product($1,$2,$3,$4) id",
      [
        JSON.stringify(payload),
        JSON.stringify(photos),
        p.categories.map((c) => cats.get(c)),
        createHash("sha256").update(JSON.stringify(payload)).digest("hex"),
      ],
    );
    await db.query(
      "update public.products set status='published' where id=$1",
      [rows[0].id],
    );
  }
}

// Backfill only the documented sample on installations seeded before the catalogue filters.
export async function fillSampleFilters(db, importedKeys) {
  const { products } = JSON.parse(await readFile("data/sample.json", "utf8"));
  for (const p of products) {
    if (importedKeys && !importedKeys.has(String(p.id))) continue;
    const { rows } = await db.query(
      "select id from public.products where original_id=$1 and source_url=$2 and description=$3 for update",
      [p.id, p.sourceUrl, p.description],
    );
    if (!rows.length) continue;
    const id = rows[0].id;
    await db.query(
      "update public.products set tags=$2 where id=$1 and cardinality(tags)=0",
      [id, p.tags],
    );
    for (const [name, raw] of Object.entries(p.attributes)) {
      const existing = await db.query(
        "select 1 from public.product_attributes pa join public.attribute_values v on v.id=pa.value_id join public.attributes a on a.id=v.attribute_id where pa.product_id=$1 and a.name=$2 limit 1",
        [id, name],
      );
      if (existing.rowCount) continue;
      await db.query(
        "insert into public.attributes(name) values($1) on conflict do nothing",
        [name],
      );
      const values = raw.split(", ");
      await db.query(
        "insert into public.attribute_values(attribute_id,value) select a.id,v from public.attributes a cross join unnest($2::text[]) v where a.name=$1 on conflict do nothing",
        [name, values],
      );
      await db.query(
        "insert into public.product_attributes(product_id,value_id) select $1,v.id from public.attribute_values v join public.attributes a on a.id=v.attribute_id where a.name=$2 and v.value=any($3::text[]) on conflict do nothing",
        [id, name, values],
      );
    }
  }
}
