import { photoPalette } from "../../src/lib/photo-palette";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import Embedded from "embedded-postgres";
import { fillSampleFilters } from "../local/seed.mjs";
import { host, media, ports, root } from "../local/config.mjs";
import type { Category, RecordProduct } from "./io";

export async function openWarehouse() {
  const secrets = JSON.parse(
    await readFile(path.join(root, "instance.json"), "utf8"),
  );
  const db = new Embedded({
    user: "postgres",
    password: secrets.db,
    port: ports.db,
  }).getPgClient("postgres", host);
  await db.connect();
  try {
    const target = await db.query("show data_directory");
    if (
      path.resolve(target.rows[0].data_directory) !==
      path.join(root, "postgres")
    )
      throw Error("El directorio PostgreSQL no corresponde al almacén local.");
    await db.query("set role service_role");
  } catch (error) {
    await db.end();
    throw error;
  }
  return {
    async restoreKnownFilters(keys: Set<string>) {
      await db.query("begin");
      try {
        await fillSampleFilters(db, keys);
        await db.query("commit");
      } catch (error) {
        await db.query("rollback");
        throw error;
      }
    },
    close: () => db.end(),
    async store(object: string, bytes: Buffer) {
      const file = path.join(media, object);
      const temp = file + "." + randomUUID() + ".tmp";
      await mkdir(path.dirname(file), { recursive: true });
      try {
        await writeFile(temp, bytes);
        await rename(temp, file);
        await db.query("insert into public.photo_palettes values($1,$2) on conflict do nothing",[object,await photoPalette(bytes)]);
      } finally {
        await rm(temp, { force: true });
      }
    },
    async category(
      c: Category,
      parent: string | null,
      photo: string | null,
    ): Promise<string> {
      const values = [c.originalId, c.name, c.slug, parent, photo];
      await db.query("begin");
      try {
        // The four starter families have a known slug and parent but no WooCommerce ID yet.
        if (c.originalId !== null) {
          await db.query(
            `update public.categories set original_id=$1
            where original_id is null and name=$2 and slug=$3 and parent_id is not distinct from $4::uuid`,
            values.slice(0, 4),
          );
        }
        const conflict = c.originalId === null ? "slug" : "original_id";
        const result = await db.query(
          `insert into public.categories(original_id,name,slug,parent_id,image_path)
          values($1,$2,$3,$4,$5) on conflict (${conflict}) do update set
          name=excluded.name,slug=excluded.slug,parent_id=excluded.parent_id,
          image_path=coalesce(excluded.image_path,categories.image_path) returning id`,
          values,
        );
        await db.query("commit");
        return result.rows[0].id;
      } catch (error) {
        await db.query("rollback");
        throw error;
      }
    },
    async product(
      p: RecordProduct,
      images: unknown[],
      categories: string[],
      fingerprint: string,
    ) {
      await db.query("select public.import_catalog_product($1,$2,$3,$4)", [
        JSON.stringify(p),
        JSON.stringify(images),
        categories,
        fingerprint,
      ]);
    },
  };
}
