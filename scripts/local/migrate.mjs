import { readFile, readdir } from "node:fs/promises";
import { seedCatalog, fillSampleFilters } from "./seed.mjs";
export async function migrate(db, media) {
  await db.query("select pg_advisory_lock(11028579)");
  try {
    await db.query(
      "create table if not exists public.local_migrations(name text primary key);revoke all on public.local_migrations from public,anon,authenticated",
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
    await db.query("notify pgrst,'reload schema'");
  } finally {
    await db.query("select pg_advisory_unlock(11028579)");
  }
}
