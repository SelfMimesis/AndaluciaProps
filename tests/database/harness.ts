import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
export async function temporaryDatabase() {
  const db = new PGlite({ extensions: { pg_trgm, unaccent } });
  // Existing staff workflows run with a verified test factor. Security tests also exercise AAL1.
  await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({aal:"aal2"})]);
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated;create schema storage;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema storage to anon,authenticated;grant select on storage.objects to anon,authenticated;`);
  for (const f of (await readdir("supabase/migrations"))
    .filter((n) => n.endsWith(".sql"))
    .sort())
    await db.exec(await readFile(path.join("supabase/migrations", f), "utf8"));
  return db;
}
