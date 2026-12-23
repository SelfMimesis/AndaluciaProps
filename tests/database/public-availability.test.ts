import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { temporaryDatabase } from "./harness";

describe("Calendario de una pieza publicada", () => {
  let db: Awaited<ReturnType<typeof temporaryDatabase>>;
  beforeAll(async () => {
    db = await temporaryDatabase();
    await db.exec(`
      insert into products(slug,name,status)
        values ('ensayo','Ensayo aislado','published'),('pendiente','Pendiente','published'),
        ('sin-ficha','Sin recuento','published'),('cero','Cero','published'),('borrador','Borrador','draft');
      insert into inventory(product_id,quantity,verified,buffer_before,buffer_after)
        select id, case when slug='cero' then 0 else 3 end, slug<>'pendiente',1,0
        from products where slug<>'sin-ficha';
      with booking as (
        insert into reservations(pickup,due,channel,status) values ('2096-01-31','2096-02-02','ensayo','confirmed') returning id
      )
      insert into reservation_items(reservation_id,product_id,quantity,starts_on,ends_on)
        select booking.id,p.id,2,'2096-01-30','2096-02-02' from booking,products p where p.slug='ensayo';
      insert into inventory_blocks(product_id,quantity,starts_on,ends_on,reason,active)
        select id,1,'2096-02-01','2096-02-01','Prueba aislada',true from products where slug='ensayo';
      with booking as (
        insert into reservations(pickup,due,channel,status)
        values ('2096-03-10','2096-03-12','ensayo','confirmed'),
               ('2096-03-20','2096-03-21','ensayo','cancelled') returning id,pickup,due
      )
      insert into reservation_items(reservation_id,product_id,quantity,starts_on,ends_on,pickup,due)
        select b.id,p.id,1,b.pickup,b.due,b.pickup,b.due from booking b,products p where p.slug in ('pendiente','sin-ficha');
      update products set tags=array['etiqueta privada'] where slug='borrador';
      update products set tags=array['ensayo público'] where slug='ensayo';
      update products set tags=array['sin recuento'] where slug='sin-ficha';
      set role anon;
    `);
  });
  it("filtra el catálogo por todo el periodo y por etiquetas publicadas", async () => {
    const readCatalog = async (to: string) =>
      (
        await db.query<{ total: number }>(
          "select (browse_catalog('','','{}',array['ensayo público'],'recent',1,24,'2096-01-29',$1)->>'total')::int total",
          [to],
        )
      ).rows[0].total;
    expect(await readCatalog("2096-01-30")).toBe(1);
    expect(await readCatalog("2096-02-04")).toBe(0);
    const options = await db.query<{ tags: string[] }>(
      "select catalog_filter_options()->'tags' tags",
    );
    expect(options.rows[0].tags).toEqual(["ensayo público", "sin recuento"]);
  });
  afterAll(async () => {
    if (db) await db.close();
  });
  const read = async (
    slug: string,
    from: string,
    to: string,
    units: number,
    daily = true,
  ) =>
    (
      await db.query<{ day: string; state: string }>(
        "select day::text,state from catalog_availability($1,$2,$3,$4,$5)",
        [slug, from, to, units, daily],
      )
    ).rows;
  it("aplica el margen de la nueva recogida, la devolución inclusiva, los bloqueos y la cantidad", async () => {
    const a = await read("ensayo", "2096-01-29", "2096-02-04", 2);
    expect(a.map((r) => r.state)).toEqual([
      "available",
      ...Array(5).fill("unavailable"),
      "available",
    ]);
    const b = await read("ensayo", "2096-01-31", "2096-02-04", 1);
    expect(b.map((r) => r.state)).toEqual([
      "available",
      "unavailable",
      "unavailable",
      "available",
      "available",
    ]);
    expect(await read("ensayo", "2096-01-29", "2096-02-04", 1, false)).toEqual([
      { day: "2096-01-29", state: "unavailable" },
    ]);
  });
  it("ofrece una unidad en días libres, cuenta compromisos reales y conserva el recuento privado", async () => {
    for (const slug of ["pendiente", "sin-ficha"]) {
      expect((await read(slug, "2096-02-29", "2096-02-29", 1))[0].state).toBe(
        "available",
      );
      expect((await read(slug, "2096-02-29", "2096-02-29", 2))[0].state).toBe(
        "unknown",
      );
      expect((await read(slug, "2096-03-09", "2096-03-14", 1, false))[0].state).toBe("unavailable");
      expect((await read(slug, "2096-03-11", "2096-03-11", 1))[0].state).toBe("unavailable");
      expect((await read(slug, "2096-03-20", "2096-03-21", 1, false))[0].state).toBe("available");
    }
    for (const [from, to, total] of [["2096-03-20", "2096-03-21", 1], ["2096-03-09", "2096-03-12", 0]] as const) {
      const catalog = await db.query<{total: number}>(
        "select (browse_catalog('','','{}',array['sin recuento'],'recent',1,5,$1,$2)->>'total')::int total",
        [from, to],
      );
      expect(catalog.rows[0].total).toBe(total);
    }
  });
  it("respeta el cero real, oculta borradores y rechaza consultas no válidas", async () => {
    expect((await read("cero", "2096-02-29", "2096-02-29", 1))[0].state).toBe(
      "unavailable",
    );
    expect(await read("borrador", "2096-02-29", "2096-02-29", 1)).toEqual([]);
    await expect(
      read("ensayo", "2096-01-01", "2096-03-01", 1),
    ).rejects.toThrow();
    await expect(
      read("ensayo", "2096-02-29", "2096-02-29", 0),
    ).rejects.toThrow();
    await expect(
      db.query("select save_product_with_availability('{}')"),
    ).rejects.toThrow();
  });
});
