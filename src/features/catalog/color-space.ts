// Quantised OKLab coordinates. One stored unit corresponds to 0.01 OKLab.
export function packColor(r: number, g: number, b: number) {
  const linear = (v: number) =>
    v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4;
  const [red, green, blue] = [r, g, b].map(linear);
  const l = Math.cbrt(
    0.41222147 * red + 0.53633254 * green + 0.05144599 * blue,
  );
  const m = Math.cbrt(0.2119035 * red + 0.68069955 * green + 0.10739696 * blue);
  const s = Math.cbrt(0.08830246 * red + 0.28171884 * green + 0.6299787 * blue);
  const light = Math.round(
    100 * (0.21045426 * l + 0.79361779 * m - 0.00407205 * s),
  );
  const a =
    128 + Math.round(100 * (1.9779985 * l - 2.4285922 * m + 0.4505937 * s));
  const chromaB =
    128 + Math.round(100 * (0.025904 * l + 0.78277177 * m - 0.80867577 * s));
  return (light << 16) | (a << 8) | chromaB;
}

export function distanceSquared(a: number, b: number) {
  return (
    ((a >> 16) - (b >> 16)) ** 2 +
    (((a >> 8) & 255) - ((b >> 8) & 255)) ** 2 +
    ((a & 255) - (b & 255)) ** 2
  );
}
