// Run with tsx. The manifest contains only the photographs admitted to the private review.
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { catalogThumbnail } from "../../src/lib/catalog-thumbnail";

async function prepare() {
  const root = ".local/media";
  const output = ".local/fluida/tarjetas";
  const keys = new Set((await readFile(".local/revision-media-list.txt", "utf8")).trim().split(/\s+/));
  const queue = keys.values();
  let original = 0, transferred = 0, count = 0;
  async function worker() {
    for (const key of queue) {
      if (!/^(uploads|migration)\/[a-f0-9-]+\.webp$/.test(key)) throw Error("Ruta no admitida");
      const info = await stat(join(root, key));
      const thumbnail = await catalogThumbnail(root, key, Math.trunc(info.mtimeMs) + "-" + info.size);
      original += info.size;
      transferred += Math.min(info.size, thumbnail.length);
      if (thumbnail.length >= info.size) continue;
      const file = join(output, key);
      await mkdir(dirname(file), {recursive: true});
      await writeFile(file, thumbnail, {mode: 0o600});
      count++;
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  console.log({files: keys.size, count, original, transferred});
}

void prepare();
