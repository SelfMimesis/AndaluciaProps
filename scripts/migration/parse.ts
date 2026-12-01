import { load } from "cheerio";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import {
  origin,
  sha,
  type RecordProduct,
  type Photo,
  type Category,
} from "./io";
import { htmlTaxonomy } from "./taxonomy";
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown) => (Array.isArray(v) ? v : []);
const text = (v: unknown) =>
  typeof v === "string" ? load(v, null, false).text().trim() : "";
export const slugify = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const integer = (v: unknown) =>
  v != null && String(v).trim() !== "" && Number.isInteger(Number(v))
    ? Number(v)
    : null;
const photo = (v: Obj): Photo | null =>
  typeof v.src === "string" && v.src
    ? { url: v.src, alt: text(v.alt) || null }
    : null;
export function apiCategory(v: Obj): Category {
  const id = z.coerce.number().int().positive().parse(v.id);
  return {
    key: String(id),
    originalId: id,
    name: text(v.name),
    slug: text(v.slug),
    parent: Number(v.parent) > 0 ? String(v.parent) : null,
    sourceUrl: text(v.permalink ?? v.link) || null,
    image: photo(obj(v.image)),
  };
}
export function apiProduct(v: Obj, prices = false): RecordProduct {
  const id = z.coerce.number().int().positive().parse(v.id);
  const name = z.string().min(1).parse(text(v.name));
  const dimensions = Object.fromEntries(
    Object.entries(obj(v.dimensions))
      .filter(([, v]) => typeof v === "string" && v.trim())
      .map(([k, v]) => [k, String(v)]),
  );
  return {
    key: String(id),
    originalId: id,
    name,
    slug: text(v.slug) || slugify(name) + "-" + id,
    sku: text(v.sku) || null,
    sourceUrl: text(v.permalink) || null,
    description: text(v.description) || null,
    shortDescription: text(v.short_description) || null,
    categories: arr(v.categories).map((c) => String(c.id)),
    tags: arr(v.tags)
      .map((t) => text(t.name))
      .filter(Boolean),
    attributes: Object.fromEntries(
      arr(v.attributes).map((a) => [
        text(a.name),
        arr(a.terms ?? a.options)
          .map((t) => text(typeof t === "string" ? t : t.name))
          .filter(Boolean),
      ]),
    ),
    dimensions: Object.keys(dimensions).length ? dimensions : null,
    quantity: integer(v.stock_quantity),
    price: prices ? (v.prices ?? v.price ?? null) : null,
    images: arr(v.images)
      .map((i) => photo(obj(i)))
      .filter((i): i is Photo => !!i),
  };
}
export function csvRecords(
  input: string,
  prices = false,
  taxonomy: Category[] = [],
) {
  const rows = parse(input, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    delimiter: input.split(/\r?\n/)[0].includes(";") ? ";" : ",",
  }) as Record<string, string>[];
  const categories = new Map<string, Category>();
  const children = new Map(
    taxonomy.map((c) => [JSON.stringify([c.parent, c.name]), c]),
  );
  const products = rows.map((r, index) => {
    const get = (...keys: string[]) =>
      keys.map((k) => r[k]?.trim()).find(Boolean) || "";
    const wp = "post_title" in r;
    const name = get("Name", "Nombre", "post_title");
    if (!name) throw Error("Nombre ausente en fila " + (index + 2));
    const originalId = integer(get("ID"));
    const sku = get("SKU", "Referencia", "sku") || null;
    const sourceUrl =
      get(
        "Permalink",
        "URL original",
        "Enlace permanente",
        "product_page_url",
      ) || null;
    if (!originalId && !sku && !sourceUrl)
      throw Error("Fila sin identificador estable: " + (index + 2));
    const key = String(originalId ?? sha(sku || sourceUrl!).slice(0, 24));
    const categoryKeys: string[] = [];
    for (const branch of get("Categories", "Categorías", "tax:product_cat")
      .split(wp ? "|" : ",")
      .filter(Boolean)) {
      let parent: string | null = null;
      let path = "";
      for (const c of branch
        .split(">")
        .map((s) => s.trim())
        .filter(Boolean)) {
        path += (path ? "/" : "") + c;
        const source = children.get(JSON.stringify([parent, c]));
        if (taxonomy.length && !source)
          throw Error("Categoría sin correspondencia: " + path);
        const k = source?.key ?? "csv-" + sha(path).slice(0, 16);
        categories.set(
          k,
          source ?? {
            key: k,
            originalId: null,
            name: c,
            slug: slugify(path),
            parent,
            sourceUrl: null,
            image: null,
          },
        );
        parent = k;
      }
      if (parent) categoryKeys.push(parent);
    }
    const attrs: Record<string, string[]> = {};
    for (const [field, value] of Object.entries(r)) {
      if (field.startsWith("attribute:") && value.trim())
        attrs[field.slice("attribute:".length)] = value
          .split("|")
          .map((v) => v.trim())
          .filter(Boolean);
    }
    for (let i = 1; i <= 50; i++) {
      const label = get("Attribute " + i + " name", "Nombre del atributo " + i);
      if (label)
        attrs[label] = get(
          "Attribute " + i + " value(s)",
          "Valor(es) del atributo " + i,
        )
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
    }
    const dims = Object.fromEntries(
      [
        ["length", get("Length (cm)", "Longitud (cm)", "length")],
        ["width", get("Width (cm)", "Anchura (cm)", "width")],
        ["height", get("Height (cm)", "Altura (cm)", "height")],
      ].filter(([, v]) => !!v),
    );
    return {
      key,
      originalId,
      name,
      slug: get("Slug", "post_name") || slugify(name) + "-" + key,
      sku,
      sourceUrl,
      description:
        text(get("Description", "Descripción", "post_content")) || null,
      shortDescription:
        text(get("Short description", "Descripción corta", "post_excerpt")) ||
        null,
      categories: categoryKeys,
      tags: get("Tags", "Etiquetas", "tax:product_tag")
        .split(wp ? "|" : ",")
        .map((s) => s.trim())
        .filter(Boolean),
      attributes: attrs,
      dimensions: Object.keys(dims).length ? dims : null,
      quantity: integer(get("Stock", "Inventario", "stock")),
      price: prices
        ? get("Regular price", "Precio normal", "regular_price") || null
        : null,
      images: wp
        ? get("images")
            .split(/\s*\|\s*(?=https?:\/\/)/)
            .filter(Boolean)
            .map((entry) => {
              const [url, ...fields] = entry.split(/\s+!\s+/);
              const alt = fields
                .find((s) => /^alt\s*:/i.test(s))
                ?.replace(/^alt\s*:\s*/i, "");
              return { url: url.trim(), alt: alt?.trim() || null };
            })
        : get("Images", "Imágenes")
            .split(",")
            .map((url) => ({ url: url.trim(), alt: null }))
            .filter((i) => i.url),
    } satisfies RecordProduct;
  });
  return { products, categories: [...categories.values()] };
}
export function htmlPage(html: string, address: string) {
  const $ = load(html);
  const link = (s: string | undefined) => {
    try {
      return s ? new URL(s, address).href : null;
    } catch {
      return null;
    }
  };
  const links = new Set<string>();
  $("a[href],loc").each((_, el) => {
    const href = link($(el).attr("href") || $(el).text().trim());
    if (href) {
      const u = new URL(href);
      if (
        u.origin === origin &&
        !u.searchParams.has("add-to-cart") &&
        (/\/(catalogo|tienda|producto|product|categoria-producto|product-category|page)\//.test(
          u.pathname,
        ) ||
          /sitemap.*\.xml$/i.test(u.pathname))
      )
        links.add(href);
    }
  });
  const nodes: Obj[] = [];
  function visit(v: unknown) {
    if (Array.isArray(v)) {
      v.forEach(visit);
      return;
    }
    const o = obj(v);
    if (o["@graph"]) visit(o["@graph"]);
    if ([o["@type"]].flat().includes("Product")) nodes.push(o);
  }
  $('script[type="application/ld+json"]').each((_, e) => {
    try {
      visit(JSON.parse($(e).text()));
    } catch {}
  });
  const ld = nodes[0] || {};
  const title = text(ld.name) || $("h1.product_title").text().trim();
  const { categories, assigned } = htmlTaxonomy(html, address);
  if (!title) return { links: [...links], categories, product: null };
  const sourceUrl = link($("link[rel=canonical]").attr("href")) || address;
  const originalId = integer(
    $("[name=add-to-cart]").first().attr("value") ||
      $("body")
        .attr("class")
        ?.match(/postid-(\d+)/)?.[1],
  );
  const key = String(originalId ?? sha(sourceUrl).slice(0, 24));
  const images: Photo[] = [];
  function image(u: string | undefined, alt: string | null) {
    const url = link(u);
    if (url && !images.some((i) => i.url === url)) images.push({ url, alt });
  }
  $(
    ".woocommerce-product-gallery img, .woocommerce-product-gallery__image img, img.wp-post-image",
  ).each((_, el) => {
    const i = $(el);
    const best = (i.attr("data-srcset") || i.attr("srcset") || "")
      .split(",")
      .map((s) => s.trim().split(/\s+/))
      .sort((a, b) => (parseInt(b[1]) || 0) - (parseInt(a[1]) || 0))[0]?.[0];
    const href = i.closest("a").attr("href");
    image(
      i.attr("data-large_image") ||
        (href && /\.(jpeg|jpg|webp|png|avif)(\?|$)/i.test(href)
          ? href
          : undefined) ||
        best ||
        i.attr("data-src") ||
        i.attr("data-lazy-src") ||
        i.attr("src"),
      i.attr("alt") || null,
    );
  });
  for (const i of [ld.image || []].flat())
    image(
      typeof i === "string" ? i : String(obj(i).url || obj(i).contentUrl || ""),
      null,
    );
  const attrs: Record<string, string[]> = {};
  $(".woocommerce-product-attributes tr").each((_, e) => {
    const k = $(e).find("th").text().trim(),
      v = $(e).find("td").text().trim();
    if (k && v) attrs[k] = [v];
  });
  const product: RecordProduct = {
    key,
    originalId,
    name: title,
    slug: slugify(
      new URL(sourceUrl).pathname.split("/").filter(Boolean).pop() || title,
    ),
    sku: text(ld.sku) || $(".sku").first().text().trim() || null,
    sourceUrl,
    description:
      text(ld.description) || $("#tab-description").text().trim() || null,
    shortDescription:
      $(".woocommerce-product-details__short-description").text().trim() ||
      null,
    categories: assigned,
    tags: $(".tagged_as a")
      .map((_, e) => $(e).text().trim())
      .get(),
    attributes: attrs,
    dimensions: null,
    quantity: null,
    price: null,
    images,
  };
  return { links: [...links], categories, product };
}
