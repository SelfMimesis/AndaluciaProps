import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const brand = new URL("../public/marca/", import.meta.url);
const original = JSON.parse(
  await readFile(new URL("botijo.json", brand), "utf8"),
);
const frameRate = 24;
const frames = Math.round(
  ((original.op - original.ip) * frameRate) / original.fr,
);

// The master has linear Bézier morphs. Sample both vertices and their tangents
// so the handle, spouts and hand-drawn lines keep changing between the views.
function samplePath(keys, time) {
  const index = keys.findLastIndex((key) => key.t <= time);
  const from = keys[index];
  const to = keys[index + 1] ?? from;
  const fraction = from === to ? 0 : (time - from.t) / (to.t - from.t);
  const path = { c: from.s[0].c };
  for (const field of ["v", "i", "o"]) {
    path[field] = from.s[0][field].map((point, i) =>
      point.map((value, axis) => {
        const next = to.s[0][field][i][axis];
        return Math.round((value + (next - value) * fraction) * 100) / 100;
      }),
    );
  }
  return { ty: "sh", ks: { a: 0, k: path } };
}

// On this 384 × 512 drawing the undecorated belly lies between the two bands.
// Closed contours wholly inside it are isolated flecks from the original tracing.
function isBellyFleck(shape) {
  return shape.ks.k.v.every(([, y]) => y > 274 && y < 425);
}

const layers = Array.from({ length: frames }, (_, frame) => {
  const time = original.ip + (frame * original.fr) / frameRate;
  const pose = original.layers.find(
    (layer) => layer.ip <= time && time < layer.op,
  );
  // The cream contours are inside the green silhouette. A single even-odd
  // fill cuts them out, including the opening in the handle.
  const paths = pose.shapes.flatMap((group) =>
    group.it
      .filter((item) => item.ty === "sh")
      .map((item) => samplePath(item.ks.k, time)),
  );
  return {
    ty: 4,
    ind: frame + 1,
    ip: frame,
    op: frame + 1,
    st: 0,
    sr: 1,
    ks: pose.ks,
    shapes: [
      ...paths.filter((path) => !isBellyFleck(path)),
      { ty: "fl", r: 2, c: { a: 0, k: [1, 1, 1, 1] }, o: { a: 0, k: 100 } },
    ],
  };
});

const animation = {
  v: original.v,
  nm: "Botijo blanco",
  w: original.w,
  h: original.h,
  fr: frameRate,
  ip: 0,
  op: frames,
  assets: [],
  layers,
};
await writeFile(
  new URL("botijo-blanco.json", brand),
  JSON.stringify(animation),
);

// Draw the still from the same clean geometry as the first animated frame.
function svgContour({ v, i, o }) {
  const control = (vertex, tangent) =>
    vertex.map((n, axis) => n + tangent[axis]).join(" ");
  const curves = v.map((from, index) => {
    const next = (index + 1) % v.length;
    return `C${control(from, o[index])} ${control(v[next], i[next])} ${v[next].join(" ")}`;
  });
  return `M${v[0].join(" ")}${curves.join("")}Z`;
}
const contours = layers[0].shapes
  .filter((shape) => shape.ty === "sh")
  .map((shape) => svgContour(shape.ks.k));
await writeFile(
  new URL("botijo-blanco.svg", brand),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${animation.w} ${animation.h}"><path fill="#fff" fill-rule="evenodd" d="${contours.join(" ")}"/></svg>\n`,
);

// Keep every pose in the same viewport so the base stays still throughout the turn.
const width = 192, height = 256;
const poses = await Promise.all(layers.map(async (layer, frame) => {
  const d = layer.shapes.filter(shape => shape.ty === "sh").map(shape => svgContour(shape.ks.k)).join(" ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${animation.w} ${animation.h}"><path fill="white" fill-rule="evenodd" d="${d}"/></svg>`;
  return { input: await sharp(Buffer.from(svg)).png().toBuffer(), left: frame * width, top: 0 };
}));
const strip = await sharp({ create: { width: width * frames, height, channels: 4, background: "#0000" } })
  .composite(poses).webp({ lossless: true }).toBuffer();
await writeFile(new URL("botijo-blanco-giro.webp", brand), strip);
