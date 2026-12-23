import { expect, test } from "vitest";
import { temporaryDatabase } from "./harness";

test("ordena las familias por visitas recientes a categorías de piezas publicadas", async () => {
  const db = await temporaryDatabase();
  try {
    await db.exec(`
      insert into products(name,slug,status) values ('QA pieza','qa-pieza','published');
      insert into categories(name,slug) values ('A / QA','qa-a'),('B','qa-b');
      insert into product_categories select p.id,c.id from products p cross join categories c where p.slug='qa-pieza';
      insert into category_visits values ('A',current_date-30,100);
      set role service_role;
      select record_category_visit('A'),record_category_visit('B');
      select record_category_visit('B'),record_category_visit('desconocida');
      reset role;
      set role anon;
    `);
    expect((await db.query("select * from popular_categories()")).rows).toEqual([{category:"B"},{category:"A"}]);
    await expect(db.query("select record_category_visit('A')")).rejects.toMatchObject({code:"42501"});
  } finally { await db.close(); }
});
