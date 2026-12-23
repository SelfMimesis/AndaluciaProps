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
  // Estimate the studio backdrop from opaque, pale pixels on the perimeter.
  const border: number[] = [];
  let perimeter = 0;
  for (let i = 0; i < size; i++) {
    if (
      i >= info.width &&
      i < size - info.width &&
      i % info.width !== 0 &&
      i % info.width !== info.width - 1
    )
      continue;
    perimeter++;
    const p = i * 4;
    const min = Math.min(data[p], data[p + 1], data[p + 2]);
    if (
      data[p + 3] >= 240 &&
      min >= 215 &&
      Math.max(data[p], data[p + 1], data[p + 2]) - min <= 24
    )
      border.push(i);
  }
  if (border.length >= perimeter * 0.4) {
    const backdrop = [0, 1, 2].map((channel) => {
      const samples = border
        .map((i) => data[i * 4 + channel])
        .sort((a, b) => a - b);
      return samples[Math.floor(samples.length / 2)];
    });
    const seen = new Uint8Array(size);
    const difference = (i: number) =>
      Math.max(...backdrop.map((v, k) => Math.abs(data[4 * i + k] - v)));
    // A flat patch inside a handle or between spokes can also be the backdrop.
    // Preserve enclosed white regions that have a shaded, light-coloured rim.
    for (let seed = 0; seed < size; seed++) {
      if (seen[seed] || data[4 * seed + 3] < 160 || difference(seed) > 10)
        continue;
      const patch = [seed];
      seen[seed] = 1;
      let edge = false,
        paleRim = 0,
        rim = 0;
      for (let j = 0; j < patch.length; j++) {
        const i = patch[j];
        const visit = (n: number) => {
          if (data[4 * n + 3] < 160) {
            edge = true;
            return;
          }
          if (difference(n) > 10) {
            rim++;
            if (Math.min(data[4 * n], data[4 * n + 1], data[4 * n + 2]) >= 207)
              paleRim++;
          } else if (!seen[n]) {
            seen[n] = 1;
            patch.push(n);
          }
        };
        if (i % info.width) visit(i - 1);
        else edge = true;
        if (i % info.width < info.width - 1) visit(i + 1);
        else edge = true;
        if (i >= info.width) visit(i - info.width);
        else edge = true;
        if (i + info.width < size) visit(i + info.width);
        else edge = true;
      }
      if (edge || paleRim < rim * 0.85) for (const i of patch) excluded[i] = 1;
    }
  }
  let foreground = 0;
  const bins = new Map<
    number,
    { count: number; r: number; g: number; b: number }
  >();
  for (let i = 0; i < size; i++) {
    if (excluded[i] || data[i * 4 + 3] < 160) continue;
    foreground++;
    const [r, g, b] = data.subarray(i * 4, i * 4 + 3);
    if (
      Math.min(r, g, b) >= 212 &&
      ((i % info.width > 0 && excluded[i - 1]) ||
        (i % info.width < info.width - 1 && excluded[i + 1]) ||
        excluded[i - info.width] ||
        excluded[i + info.width])
    )
      continue;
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
        .filter((bin) => {
          // A handful of antialiased edge pixels or specular highlights is not a white detail.
          const light = Math.min(bin.r, bin.g, bin.b) / bin.count >= 212;
          return bin.count >= (light ? Math.max(4, foreground * 0.035) : 3);
        })
        .map((bin) =>
          packColor(bin.r / bin.count, bin.g / bin.count, bin.b / bin.count),
        ),
    ),
  ];
}
