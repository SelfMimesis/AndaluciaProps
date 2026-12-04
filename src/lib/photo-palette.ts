import sharp from "sharp";
import { packColor } from "../features/catalog/color-space.ts";

export async function photoPalette(input: Buffer | string) {
  const { data, info } = await sharp(input)
    .rotate()
    .resize(96, 96, { fit: "inside", withoutEnlargement: true })
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const size = info.width * info.height;
  const excluded = new Uint8Array(size);
  // Remove only near-white background connected to an edge on opaque studio photographs.
  if (!data.some((v, i) => i % 4 === 3 && v < 128)) {
    const queue: number[] = [];
    const visit = (i: number) => {
      if (
        excluded[i] ||
        Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < 245
      )
        return;
      excluded[i] = 1;
      queue.push(i);
    };
    for (let i = 0; i < size; i++) {
      if (
        i < info.width ||
        i >= size - info.width ||
        i % info.width === 0 ||
        i % info.width === info.width - 1
      )
        visit(i);
    }
    for (let j = 0; j < queue.length; j++) {
      const i = queue[j];
      if (i % info.width) visit(i - 1);
      if (i % info.width < info.width - 1) visit(i + 1);
      if (i >= info.width) visit(i - info.width);
      if (i + info.width < size) visit(i + info.width);
    }
  }
  const bins = new Map<
    number,
    { count: number; r: number; g: number; b: number }
  >();
  for (let i = 0; i < size; i++) {
    if (excluded[i] || data[i * 4 + 3] < 160) continue;
    const [r, g, b] = data.subarray(i * 4, i * 4 + 3);
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bin = bins.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
    bin.count++;
    bin.r += r;
    bin.g += g;
    bin.b += b;
    bins.set(key, bin);
  }
  return [
    ...new Set(
      [...bins.values()]
        .filter((bin) => bin.count >= 3)
        .map((bin) =>
          packColor(bin.r / bin.count, bin.g / bin.count, bin.b / bin.count),
        ),
    ),
  ];
}
