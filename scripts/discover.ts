import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import {
  arg,
  root,
  origin,
  save,
  retrieve,
  bulkLimit,
  AccessDenied,
  HttpError,
  sha,
  allowed,
  type Category,
  type RecordProduct,
} from "./migration/io";
import {
  apiCategory,
  apiProduct,
  csvRecords,
  htmlPage,
} from "./migration/parse";

async function main() {
  const limit = bulkLimit(5),
    prices = process.argv.includes("--authorized-prices");
  const products = new Map<string, RecordProduct>(),
    cats = new Map<string, Category>();
  const errors: string[] = [];
  const seen = new Set<string>();
  let source = "",
    expected: number | null = null,
    complete = false;
  function mergeCategory(c: Category) {
    const previous = cats.get(c.key);
    cats.set(c.key, {
      ...previous,
      ...c,
      image: c.image ?? previous?.image ?? null,
      parent: c.parent ?? previous?.parent ?? null,
    });
  }
  const raw = path.join(root, "raw", "discovery");
  await mkdir(raw, { recursive: true });
  const add = (p: RecordProduct) => {
    seen.add(p.key);
    if (products.size < limit || products.has(p.key)) products.set(p.key, p);
  };
  const capture = async (url: string, headers: Record<string, string> = {}) => {
    const r = await retrieve(url, headers);
    await writeFile(path.join(raw, sha(url) + ".bin"), r.bytes);
    return r;
  };
  async function pages(
    route: string,
    category: boolean,
    headers: Record<string, string>,
  ) {
    const size = Number.isFinite(limit) ? Math.min(12, limit) : 80;
    let page = 1;
    for (; ; page++) {
      const url = origin + route + "?per_page=" + size + "&page=" + page;
      const r = await capture(url, headers);
      const rows: Record<string, unknown>[] = JSON.parse(r.bytes.toString());
      if (!Array.isArray(rows)) throw Error("Respuesta inesperada " + url);
      if (!category && r.headers.has("x-wp-total"))
        expected = Number(r.headers.get("x-wp-total"));
      for (const v of rows) {
        if (category) {
          const c = apiCategory(v);
          cats.set(c.key, c);
        } else {
          const p = apiProduct(v, prices);
          add(p);
          for (const c of (v.categories || []) as Record<string, unknown>[]) {
            const entry = apiCategory(c);
            if (!cats.has(entry.key)) cats.set(entry.key, entry);
          }
        }
      }
      console.log(category ? "Categorías" : "Productos", page, rows.length);
      const last = Number(r.headers.get("x-wp-totalpages"));
      if (
        rows.length < size ||
        (last > 0 && page >= last) ||
        Number.isFinite(limit)
      )
        break;
    }
  }
  async function crawl() {
    const queue = [
      origin + "/wp-sitemap.xml",
      origin + "/sitemap_index.xml",
      origin + "/catalogo/",
    ];
    const visited = new Set<string>();
    while (queue.length && products.size < limit) {
      const url = queue.shift()!;
      if (visited.has(url)) continue;
      visited.add(url);
      let page;
      try {
        page = htmlPage(
          (await capture(allowed(url).href)).bytes.toString(),
          url,
        );
      } catch (e) {
        errors.push(String(e));
        if (e instanceof AccessDenied) throw e;
        continue;
      }
      for (const c of page.categories) mergeCategory(c);
      if (page.product) add(page.product);
      for (const next of page.links) {
        const u = new URL(next);
        u.hash = "";
        for (const k of [...u.searchParams.keys()])
          if (k !== "paged" && k !== "product-page") u.searchParams.delete(k);
        if (!visited.has(u.href) && !queue.includes(u.href)) queue.push(u.href);
      }
    }
  }
  try {
    const csv = arg("csv"),
      archive = arg("archive");
    if (csv) {
      source = "csv";
      const taxonomyFile = arg("csv-categories");
      const taxonomy: Category[] = taxonomyFile
        ? JSON.parse(await readFile(taxonomyFile, "utf8")).map(apiCategory)
        : [];
      const parsed = csvRecords(await readFile(csv, "utf8"), prices, taxonomy);
      expected = parsed.products.length;
      parsed.products.forEach(add);
      parsed.categories.forEach((c) => cats.set(c.key, c));
    } else if (archive) {
      source = "archivo";
      for (const name of await readdir(archive)) {
        if (!/\.(html?|har|json)$/i.test(name)) continue;
        const body = await readFile(path.join(archive, name), "utf8");
        const page = (s: string, url: string) => {
          const p = htmlPage(s, url);
          if (p.product) add(p.product);
          p.categories.forEach(mergeCategory);
        };
        if (/\.har$/i.test(name)) {
          const har = JSON.parse(body);
          for (const row of har.log.entries) {
            const url = String(row.request.url);
            if (new URL(url).origin !== origin || !row.response.content.text)
              continue;
            const content =
              row.response.content.encoding === "base64"
                ? Buffer.from(row.response.content.text, "base64").toString()
                : row.response.content.text;
            if (url.includes("/products") && content.trim().startsWith("[")) {
              for (const v of JSON.parse(content)) {
                if (url.includes("/categories")) {
                  const c = apiCategory(v);
                  cats.set(c.key, c);
                } else add(apiProduct(v, prices));
              }
            } else if (row.response.content.mimeType?.includes("html"))
              page(content, url);
          }
        } else if (/\.html?$/i.test(name)) page(body, origin + "/");
        else {
          const v = JSON.parse(body);
          if (Array.isArray(v))
            for (const item of v) {
              if (item.permalink && item.images) add(apiProduct(item, prices));
              else if (item.slug && "parent" in item) {
                const c = apiCategory(item);
                cats.set(c.key, c);
              }
            }
        }
      }
    } else {
      const authenticated = Boolean(
        process.env.WC_CONSUMER_KEY && process.env.WC_CONSUMER_SECRET,
      );
      source = authenticated ? "wc/v3" : "wc/store/v1";
      const headers: Record<string, string> = authenticated
        ? {
            Authorization:
              "Basic " +
              Buffer.from(
                process.env.WC_CONSUMER_KEY +
                  ":" +
                  process.env.WC_CONSUMER_SECRET,
              ).toString("base64"),
          }
        : {};
      try {
        await pages("/wp-json/" + source + "/products", false, headers);
        await pages(
          "/wp-json/" + source + "/products/categories",
          true,
          headers,
        );
      } catch (e) {
        if (
          e instanceof HttpError &&
          [404, 405].includes(e.status) &&
          !products.size
        ) {
          errors.push(String(e));
          source = "sitemaps/html";
          await crawl();
        } else throw e;
      }
    }
    complete =
      !Number.isFinite(limit) &&
      !errors.length &&
      source !== "archivo" &&
      products.size > 0 &&
      (expected === null || expected === products.size);
  } catch (e) {
    errors.push(String(e));
    process.exitCode = 1;
  }
  const rows = [...products.values()];
  await save(path.join(root, "products.json"), rows);
  await save(path.join(root, "categories.json"), [...cats.values()]);
  await save(
    path.join(root, "redirects.json"),
    rows
      .filter((p) => p.sourceUrl)
      .map((p) => ({
        source: new URL(p.sourceUrl!).pathname,
        destination: "/catalogo/" + p.slug,
        status: 301,
      })),
  );
  await save(path.join(root, "discovery-report.json"), {
    source,
    scope: Number.isFinite(limit) ? "sample" : "full",
    expected,
    discovered: seen.size,
    extracted: rows.length,
    categories: cats.size,
    subcategories: [...cats.values()].filter((c) => c.parent).length,
    missingSku: rows.filter((p) => !p.sku).map((p) => p.key),
    incomplete: rows
      .filter((p) => !p.images.length || !p.description || p.quantity == null)
      .map((p) => p.key),
    imagesFound:
      rows.reduce((n, p) => n + p.images.length, 0) +
      [...cats.values()].filter((c) => c.image).length,
    errors,
    discoveryComplete: complete,
  });
  console.log("Productos extraídos:", rows.length, "Errores:", errors);
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
