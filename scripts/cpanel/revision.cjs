const fs = process.getBuiltinModule("node:fs");
const path = process.getBuiltinModule("node:path");
const load = async () => (await import("./consulta.cjs")).default();
const root = path.join(__dirname, "fotos");
const cards = path.join(__dirname, "tarjetas");
let last = 0, pending, visible = new Set();

async function refresh() {
  const products = await load();
  // Keep the original order within each group, including unphotographed records.
  products.sort((a, b) => Number(!a.images.length) - Number(!b.images.length));
  const next = new Set();
  for (const product of products) {
    for (const {src} of product.images) {
      if (!/^\/media\/(uploads|migration)\/[a-f0-9-]+\.webp$/.test(src))
        throw Error("Ruta de imagen no admitida");
      next.add(src);
    }
  }
  const file = path.join(__dirname, "catalogo.json");
  const tmp = file + "." + process.pid;
  await fs.promises.writeFile(tmp, JSON.stringify(products), {mode:0o600});
  await fs.promises.rename(tmp, file);
  visible = next;
  last = Date.now();
}

module.exports = async function revision(req, res, handle) {
  try {
    const url = new URL(req.url, "http://localhost");
    // Assets behind the same login need no catalog round trip.
    if (/^\/(?:_next\/static|sample|video|editorial)\//.test(url.pathname)) return handle(req, res);
    if (Date.now() - last >= 60000) {
      pending ??= refresh().finally(() => { pending = undefined; });
      await pending;
    }
    if (!url.pathname.startsWith("/media/")) return handle(req, res);
    if (!visible.has(url.pathname)) {
      res.writeHead(404);
      return res.end();
    }
    const key = url.pathname.slice(7);
    let data;
    if (url.searchParams.get("size") === "card") {
      try { data = await fs.promises.readFile(path.join(cards, key)); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
    }
    data ??= await fs.promises.readFile(path.join(root, key));
    res.writeHead(200, {"Content-Type":"image/webp", "Content-Length":data.length,
      "X-Content-Type-Options":"nosniff"});
    return res.end(data);
  } catch (error) {
    res.writeHead(error.code === "ENOENT" ? 404 : 503);
    res.end();
  }
};
