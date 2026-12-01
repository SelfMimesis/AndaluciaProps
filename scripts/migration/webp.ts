import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { root, sha } from "./io";

// Keep derivatives scoped to this run and recipe. Both digests are checked on reuse.
export async function catalogWebp(bytes: Buffer, originalHash: string) {
  if (sha(bytes) !== originalHash)
    throw Error("Hash incorrecto del original " + originalHash);
  const dir = path.join(root, "webp-2400-q88");
  const file = path.join(dir, originalHash + ".webp");
  const checksum = file + ".sha256";
  try {
    const [cached, digest] = await Promise.all([
      readFile(file),
      readFile(checksum, "utf8"),
    ]);
    if (sha(cached) === digest) return cached;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const webp = await sharp(bytes)
    .rotate()
    .resize({
      width: 2400,
      height: 2400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 88 })
    .toBuffer();
  await mkdir(dir, { recursive: true });
  const tmp = file + "." + randomUUID() + ".tmp";
  await writeFile(tmp, webp);
  await rename(tmp, file);
  await writeFile(checksum, sha(webp));
  return webp;
}
