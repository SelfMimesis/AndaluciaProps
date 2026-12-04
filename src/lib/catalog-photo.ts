import sharp from "sharp";

export async function encodeCatalogPhoto(
  bytes: Buffer,
  limitInputPixels: number,
) {
  const img = sharp(bytes, { failOn: "warning", limitInputPixels });
  const meta = await img.metadata();
  if (!["jpeg", "png", "webp", "avif", "heif"].includes(meta.format || ""))
    throw Error("Formato de imagen no permitido.");
  return img
    .rotate()
    .resize({
      width: 2400,
      height: 2400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 88 })
    .toBuffer();
}
