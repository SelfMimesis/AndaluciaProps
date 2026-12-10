import Embedded from "embedded-postgres";
import { access, cp, mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

const backups = await realpath(".local/backups");
const snapshot = await realpath(process.argv[2] || ".");
if (path.dirname(snapshot) !== backups)
  throw Error("Selecciona una copia privada del almacén.");
await access(path.join(snapshot, "COMPLETE"));
const scratch = await mkdtemp(path.join(backups, "restore-test-"));
let pg,
  db,
  started = false;
try {
  const dir = path.join(scratch, "postgres");
  await cp(path.join(snapshot, "postgres"), dir, { recursive: true });
  const { db: password } = JSON.parse(
    await readFile(path.join(snapshot, "instance.json"), "utf8"),
  );
  pg = new Embedded({
    databaseDir: dir,
    port: 55679,
    user: "postgres",
    password,
    persistent: true,
    postgresFlags: [
      "-c",
      "listen_addresses=127.0.0.1",
      "-c",
      "default_transaction_read_only=on",
    ],
    onLog() {},
    onError() {},
  });
  await pg.start();
  started = true;
  db = pg.getPgClient();
  await db.connect();
  const {
    rows: [counts],
  } = await db.query(
    "select (select count(*) from products) products, (select count(*) from auth.users) accounts, (select count(*) from rental_requests) requests, (select count(*) from quotes) quotes, (select count(*) from reservations) reservations",
  );
  const { rows } = await db.query(
    "select distinct storage_path from public.product_images union select distinct image_path from public.categories where image_path is not null",
  );
  const hashes = JSON.parse(
    (await readFile(path.join(snapshot, "media-sha256.json"), "utf8")).replace(
      /^\uFEFF/,
      "",
    ),
  );
  let verified = 0;
  for (const { storage_path: object } of rows) {
    if (!/^(uploads|migration)\/[a-f0-9-]+\.webp$/.test(object))
      throw Error("Referencia de foto inesperada.");
    const bytes = await readFile(path.join(snapshot, "media", object));
    if (createHash("sha256").update(bytes).digest("hex") !== hashes[object])
      throw Error("No coincide la huella de la fotografía.");
    verified++;
  }
  console.log({ ...counts, media: verified });
} finally {
  await db?.end();
  if (started) await pg.stop();
  if (
    path.dirname(scratch) === backups &&
    path.basename(scratch).startsWith("restore-test-")
  )
    await rm(scratch, { recursive: true, force: true });
}
