import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { filmGenre, stylePeriod } from "../../src/features/catalog/classification";
import { productInput, blankProduct } from "../../src/features/catalog/editor-schema";
import { catalogUrl, productSchema, queryFrom } from "../../src/features/catalog/model";
import { temporaryDatabase } from "./harness";

test("los enlaces anteriores a la revisión ortográfica conservan los filtros", () => {
  expect(queryFrom({ categoria: "Hosteleria" }).category).toBe("Hostelería");
  expect(queryFrom({ categoria: "Ambientación / Niño y Bebe" }).category).toBe("Ambientación / Niño y bebé");
  expect(queryFrom({ categoria: "Decoración / Paragueros" }).category).toBe("Decoración / Paragüeros");
  expect(queryFrom({ "a.Estilo": ["Art Deco", "Art Déco"] }).facets[stylePeriod]).toEqual(["Art Déco"]);
});

test("los enlaces históricos, el editor y las fichas comparten una clasificación", () => {
  const q = queryFrom({ "a.Estilo": "Victoriano", "a.Epoca/Estilo": ["Victoriano", "Art Déco"] });
  expect(q.facets).toEqual({ [stylePeriod]: ["Victoriano", "Art Déco"] });
  expect(new URL(catalogUrl(q), "http://localhost").searchParams.getAll("a." + stylePeriod))
    .toEqual(["Victoriano", "Art Déco"]);
  const piece = { name: "QA", slug: "qa", attributes: {
    Estilo: "Victoriano", "Época / Estilo": "Victoriano, Art Déco", Acabado: "Mate, liso",
  } };
  expect(productSchema.parse({ ...piece, id: "qa" }).attributes)
    .toEqual({ [stylePeriod]: "Victoriano, Art Déco", Acabado: "Mate, liso" });
  expect(productInput.parse({ ...blankProduct, name: "QA", slug: "qa", attributes: {
    Estilo: ["Victoriano"], Época: ["Art Déco"], [filmGenre]: ["Drama", "Drama", "Misterio"],
  } }).attributes).toEqual({ [stylePeriod]: ["Victoriano", "Art Déco"], [filmGenre]: ["Drama", "Misterio"] });
});

test("los géneros guardados y los estilos importados filtran solo las piezas publicadas", async () => {
  const db = await temporaryDatabase();
  try {
    async function options() {
      const { rows } = await db.query<{ facets: Record<string, string[]> }>(
        "select catalog_filter_options()->'facets' as facets",
      );
      return rows[0].facets;
    }
    expect((await options())[filmGenre]).toEqual([]);
    const staff = randomUUID();
    await db.query("insert into auth.users values($1,'clasificacion@example.test',now())", [staff]);
    await db.query("insert into profiles(id,role) values($1,'admin')", [staff]);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [staff]);
    await db.exec("set role authenticated");
    const pieces = [
      { slug: "qa-a", attributes: { Estilo: ["Victoriano"], "Epoca/Estilo": ["Victoriano"], [filmGenre]: ["Drama", "Misterio"] } },
      { slug: "qa-b", attributes: { Época: ["Art Déco"], [filmGenre]: ["Drama"] } },
      { slug: "qa-c", attributes: { [stylePeriod]: ["Victoriano"] } },
      { slug: "qa-d", status: "draft", attributes: { [filmGenre]: ["Terror"] } },
    ];
    for (const piece of pieces) {
      await db.query("select save_product_with_availability($1)", [JSON.stringify({
        ...blankProduct, status: "published", name: piece.slug, ...piece,
      })]);
    }
    await db.exec("reset role; set role anon");
    expect(await options()).toEqual({ [stylePeriod]: ["Art Déco", "Victoriano"], [filmGenre]: ["Drama", "Misterio"] });
    async function matches(facets: Record<string, string[]>) {
      const { rows } = await db.query<{ result: { products: { slug: string }[]; total: number } }>(
        "select browse_catalog('','',$1,'{}','name',1,24) result", [JSON.stringify(facets)],
      );
      const slugs = rows[0].result.products.map(p => p.slug);
      expect(rows[0].result.total).toBe(slugs.length);
      return slugs;
    }
    expect(await matches({ Estilo: ["Victoriano"] })).toEqual(["qa-a", "qa-c"]);
    expect(await matches({ Estilo: ["Victoriano"], "Epoca/Estilo": ["Art Déco"] })).toEqual(["qa-a", "qa-b", "qa-c"]);
    expect(await matches({ [filmGenre]: ["Drama", "Misterio"] })).toEqual(["qa-a", "qa-b"]);
    expect(await matches({ [stylePeriod]: ["Victoriano"], [filmGenre]: ["Drama"] })).toEqual(["qa-a"]);
    expect(await matches({ [filmGenre]: ["Terror"] })).toEqual([]);
    await db.exec("reset role; set role authenticated");
    const { rows: [original] } = await db.query<{ id: string; updated_at: string }>(
      "select id, updated_at::text from products where slug='qa-a'",
    );
    const edited = productInput.parse({ ...blankProduct, ...original, name: "qa-a", slug: "qa-a",
      status: "published", attributes: { [stylePeriod]: ["Victoriano"], [filmGenre]: ["Drama"] } });
    await db.query("select save_product_with_availability($1)", [JSON.stringify(edited)]);
    await db.exec("reset role; set role anon");
    expect((await options())[filmGenre]).toEqual(["Drama"]);
    expect(await matches({ [filmGenre]: ["Misterio"] })).toEqual([]);
  } finally {
    await db.close();
  }
});
