import { load } from "cheerio";
import { origin, sha, type Category, type Photo } from "./io";
import { editorialSlug as slugify } from "../../src/features/catalog/editor-schema";
export function htmlTaxonomy(html: string, address: string) {
  const $ = load(html);
  const categories = new Map<string, Category>();
  function addBranch(input: string, label: string, image: Photo | null = null) {
    let url: URL;
    try {
      url = new URL(input, address);
    } catch {
      return null;
    }
    if (url.origin !== origin) return null;
    const match = url.pathname.match(
      /^(.*?\/(?:categoria-producto|product-category)\/)(.+?)\/?$/,
    );
    if (!match) return null;
    const parts = match[2].split("/").filter(Boolean);
    const pagination = parts.indexOf("page");
    if (pagination >= 0) parts.splice(pagination);
    let parent: string | null = null;
    for (const [i, part] of parts.entries()) {
      const sourceUrl =
        url.origin + match[1] + parts.slice(0, i + 1).join("/") + "/";
      const key = "web-" + sha(sourceUrl).slice(0, 16);
      const leaf = i === parts.length - 1;
      const old = categories.get(key);
      categories.set(key, {
        key,
        originalId: null,
        name: leaf && label ? label : old?.name || decodeURIComponent(part),
        slug: slugify(parts.slice(0, i + 1).join("-")),
        parent,
        sourceUrl,
        image: leaf ? image || old?.image || null : old?.image || null,
      });
      parent = key;
    }
    return parent;
  }
  const assigned: string[] = [];
  $(".posted_in a, .product_meta a[rel=tag]").each((_, a) => {
    const href = $(a).attr("href");
    if (!href) return;
    const key = addBranch(href, $(a).text().trim());
    if (key && !assigned.includes(key)) assigned.push(key);
  });
  $("a[href*='/categoria-producto/'], a[href*='/product-category/']").each(
    (_, a) => {
      const el = $(a),
        i = el.find("img").first();
      const u =
        i.attr("data-large_image") || i.attr("data-src") || i.attr("src");
      let img: Photo | null = null;
      if (u && !u.startsWith("data:")) {
        try {
          img = { url: new URL(u, address).href, alt: i.attr("alt") || null };
        } catch {}
      }
      const name = el
        .find("h2,h3,.woocommerce-loop-category__title")
        .first()
        .clone();
      name.find(".count").remove();
      addBranch(
        el.attr("href")!,
        name.text().trim() ||
          el
            .text()
            .trim()
            .replace(/\s*\(\d+\)\s*$/, "") ||
          i.attr("alt") ||
          "",
        img,
      );
    },
  );
  return { categories: [...categories.values()], assigned };
}
