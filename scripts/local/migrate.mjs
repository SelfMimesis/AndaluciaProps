import { readFile, readdir } from "node:fs/promises";
import { seedCatalog, fillSampleFilters } from "./seed.mjs";
import { join } from "node:path";
import { photoPalette } from "../../src/lib/photo-palette.ts";
export async function migrate(db, media) {
  await db.query("select pg_advisory_lock(11028579)");
  try {
    await db.query(
      "create table if not exists public.local_migrations(name text primary key);alter table public.local_migrations enable row level security;revoke all on public.local_migrations from public,anon,authenticated;alter table storage.buckets enable row level security",
    );
    const names = [
      ...(await readdir("supabase/migrations"))
        .filter((s) => s.endsWith(".sql"))
        .sort(),
      "initial_catalog",
      "sample_filters_v1",
    ];
    for (const name of names) {
      if (
        (
          await db.query(
            "select 1 from public.local_migrations where name=$1",
            [name],
          )
        ).rowCount
      )
        continue;
      await db.query("begin");
      try {
        if (name === "initial_catalog") await seedCatalog(db, media);
        else if (name === "sample_filters_v1") await fillSampleFilters(db);
        else
          await db.query(await readFile("supabase/migrations/" + name, "utf8"));
        await db.query("insert into public.local_migrations values($1)", [
          name,
        ]);
        await db.query("commit");
      } catch (e) {
        await db.query("rollback");
        throw e;
      }
    }
    const missing = await db.query(`select distinct i.storage_path from public.product_images i
      left join public.photo_palettes c using(storage_path) where c.storage_path is null or c.extraction_version < 2`);
    for (let start=0; start<missing.rows.length; start+=6) {
      const batch = await Promise.all(missing.rows.slice(start,start+6).map(async ({storage_path}) => {
        if (!/^(uploads|migration)\/[a-f0-9-]+\.webp$/.test(storage_path)) return;
        const bytes = await readFile(join(media,storage_path)).catch(error => {
          if (error.code !== "ENOENT") throw error;
          return null;
        });
        if (!bytes) return;
        const colors = await photoPalette(bytes);
        return { storage_path, colors };
      }));
      for (const row of batch) if (row) await db.query(
        `insert into public.photo_palettes(storage_path,colors,extraction_version) values($1,$2,2)
         on conflict(storage_path) do update set colors=excluded.colors, extraction_version=excluded.extraction_version
         where photo_palettes.extraction_version < excluded.extraction_version`, [row.storage_path,row.colors]);
    }
    await db.query("notify pgrst,'reload schema'");
  } finally {
    await db.query("select pg_advisory_unlock(11028579)");
  }
}
