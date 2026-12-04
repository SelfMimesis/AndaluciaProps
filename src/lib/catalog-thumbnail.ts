import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";

const pending = new Map<string, Promise<Buffer>>();

export async function catalogThumbnail(root: string, key: string, version: string, size: "card" | "cover" = "card") {
  const cover = size === "cover";
  const file = join(root, cover ? "thumb-cover-v1" : "thumb-640-v1", key + "." + version + ".webp");
  try {
    return await readFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const running = pending.get(file);
  if (running) return running;
  const build = async () => {
    const image = sharp(join(root, key));
    if (cover) image.trim({ background: "#ffffff", threshold: 12 });
    const side = cover ? 1152 : 640;
    const bytes = await image.resize({
      width: side, height: side, fit: "inside", withoutEnlargement: true,
    }).webp({quality: cover ? 83 : 77}).toBuffer();
    await mkdir(dirname(file), {recursive: true});
    const tmp = file + "." + randomUUID() + ".tmp";
    try {
      await writeFile(tmp, bytes);
      await rename(tmp, file);
    } finally {
      await rm(tmp, {force:true});
    }
    return bytes;
  };
  const result = build().finally(() => pending.delete(file));
  pending.set(file, result);
  return result;
}
