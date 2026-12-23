import { expect, test } from "vitest";
import { temporaryDatabase } from "./harness";

test("clasifica la pieza importada, conserva lo editorial y distingue mármol de imitación", async () => {
  const db = await temporaryDatabase();
  try {
    const source = { key: "qa-ficus", originalId: 23521, name: "Árbol ficus para interior de plástico", slug: "qa-ficus",
      sku: "PLANTAS-0039", description: "Macetero con efecto de mármol.", tags: ["QA editorial"],
      attributes: { Materiales: "Acero, Acero inoxidable, Acrílico, Algodón, Aluminio, Arcilla, Barro, Bronce, Cartón, Caucho, Cerámica, Cobre, Cristal, Cuero, Estaño, Fieltro, Goma, Granito, Hierro, Hueso, Lana, Latón, Lino, Madera, Mármol, Metal, Níquel, Oro, Papel, Piedra, Piel, Plástico, Plata, Platino, Porcelana, Resina, Seda, Tela, Titanio, Vidrio".split(", ").reverse() } };
    const args = [JSON.stringify(source), "[]", "{}", "qa"];
    await db.query("set role service_role");
    await db.query("select import_catalog_product($1,$2,$3,$4)", args);
    await db.query("reset role");
    await db.query("update products set status='published' where slug='qa-ficus'");
    const row = (await db.query<{tags:string[]; attributes:object}>("select tags,attributes from catalog_entries where slug='qa-ficus'")).rows[0];
    expect(row.tags).toEqual(expect.arrayContaining(["Árbol","Ficus","Planta artificial","QA editorial"]));
    expect(row.attributes).toEqual({Material:"Plástico"});
    await db.query("select classify_imported_piece(id,'{}') from products where slug='qa-ficus'");
    expect((await db.query("select tags from products where slug='qa-ficus'")).rows[0]).toEqual({tags:row.tags});
  } finally { await db.close(); }
});
