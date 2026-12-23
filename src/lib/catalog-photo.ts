import sharp from "sharp";

export async function encodeCatalogPhoto(
  bytes: Buffer,
  limitInputPixels: number,
  preserveAnimation = false,
) {
  const img = sharp(bytes, { failOn: "warning", limitInputPixels });
  const meta = await img.metadata();
  if (!["jpeg", "png", "webp", "avif", "heif"].includes(meta.format || "") && !(preserveAnimation && meta.format === "gif"))
    throw Error("Formato de imagen no permitido.");
  const animated = preserveAnimation && (meta.format === "gif" || meta.format === "webp") && (meta.pages ?? 1) > 1;
  const source = animated ? sharp(bytes, { animated: true, failOn: "warning", limitInputPixels }) : img.rotate();
  return source
    .resize({
      width: 2400,
      height: 2400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 88 })
    .toBuffer();
}
