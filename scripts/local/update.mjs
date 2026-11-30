import Embedded from "embedded-postgres";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { root, ports, media } from "./config.mjs";
import { migrate } from "./migrate.mjs";
const secrets = JSON.parse(
  await readFile(path.join(root, "instance.json"), "utf8"),
);
const db = new Embedded({
  user: "postgres",
  port: ports.db,
  password: secrets.db,
}).getPgClient();
await db.connect();
try {
  await migrate(db, media);
} finally {
  await db.end();
}
