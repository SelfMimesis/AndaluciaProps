import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { temporaryDatabase } from "./harness";
import { randomUUID } from "node:crypto";
describe.sequential("Reglas PostgreSQL con datos aislados", () => {
  let db: Awaited<ReturnType<typeof temporaryDatabase>>;
  const staff = randomUUID(),
    customer = randomUUID(),
    pid = randomUUID();
  const as = async (role: string, id = "") => {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    await db.exec("set role " + role);
  };
  beforeAll(async () => {
    db = await temporaryDatabase();
    await db.query(
      "insert into auth.users values($1,'staff@example.test',now()),($2,'cliente@example.test',now())",
      [staff, customer],
    );
    await db.query("insert into profiles(id,role) values($1,'admin')", [staff]);
    await db.query(
      "insert into products(id,name,sku,slug,status) values($1,'Lámpara de ensayo','TEST-42','pieza-de-ensayo','published')",
      [pid],
    );
    await db.query(
      "insert into inventory(product_id,quantity,notes) values($1,3,'privado')",
      [pid],
    );
    await db.exec(
      "insert into products(name,slug) values('Borrador de ensayo','borrador')",
    );
  });
  afterAll(async () => {
    if (db) await db.close();
  });
  it("limita el catálogo público, protege notas y busca por SKU y acentos", async () => {
    await as("anon");
    expect((await db.query("select id from products")).rows).toHaveLength(1);
    await expect(db.query("select notes from inventory")).rejects.toThrow();
    for (const term of ["lampara", "TEST-42", "lamparra"]) {
      const r = await db.query<{ r: { total: number } }>(
        "select public.search_catalog($1) r",
        [term],
      );
      expect(r.rows[0].r.total).toBe(1);
    }
    await expect(
      db.query(
        "select confirm_reservation(current_date,current_date,'[]','test')",
      ),
    ).rejects.toThrow();
  });
  it("reintentar la solicitud conserva una petición y cero ocupación", async () => {
    await as("authenticated", customer);
    const input = {
      submission: randomUUID(),
      production: "Prueba aislada",
      pickup: "2035-01-01",
      due: "2035-01-04",
      items: [{ id: pid, quantity: 2, pickup_time:"08:00", due_time:"17:00" }],
      notes: "",
      transport: false,
    };
    const call = () =>
      db.query("select submit_request($1::jsonb) id", [JSON.stringify(input)]);
    await expect(db.query("select submit_request($1::jsonb)", [JSON.stringify({...input,items:[{...input.items[0],due_time:null}]})])).rejects.toThrow(/horas/);
    expect((await call()).rows).toEqual((await call()).rows);
    await as("authenticated", staff);
    expect(
      (
        await db.query(
          "select peak_occupation($1,'2035-01-01','2035-01-04') n",
          [pid],
        )
      ).rows[0],
    ).toEqual({ n: 0 });
  });
  it("usa el pico, incluye la devolución y revierte las reservas incompatibles", async () => {
    await as("authenticated", staff);
    const book = (a: string, b: string, n: number) =>
      db.query("select book_manual(gen_random_uuid(),$1,$2,$3::jsonb,'test')", [
        a,
        b,
        JSON.stringify([{ product_id: pid, quantity: n }]),
      ]);
    await book("2035-01-01", "2035-01-02", 2);
    await book("2035-01-03", "2035-01-04", 2);
    await book("2035-01-01", "2035-01-04", 1);
    await expect(book("2035-01-02", "2035-01-02", 1)).rejects.toThrow(
      /Existencias/,
    );
    expect((await db.query("select id from reservations")).rows).toHaveLength(
      3,
    );
    await expect(
      db.query(
        "select add_inventory_block($1,'2035-01-04','2035-01-05',1,'Mantenimiento')",
        [pid],
      ),
    ).rejects.toThrow(/Existencias/);
  });
  it("mantiene las modificaciones del editor en una transacción", async () => {
    await as("authenticated", staff);
    const p = {
      id: null,
      name: "Prueba de edición",
      slug: "edicion",
      sku: null,
      status: "draft",
      quantity: 2,
      categories: [],
      tags: [],
      attributes: { Material: ["Madera"] },
      images: [],
    };
    const {
      rows: [row],
    } = await db.query<{ id: string }>("select save_product($1) id", [
      JSON.stringify(p),
    ]);
    expect(row.id).toBeTruthy();
    await expect(
      db.query("select save_product($1)", [
        JSON.stringify({ ...p, id: row.id, updated_at: "2020-01-01" }),
      ]),
    ).rejects.toThrow(/cambiado/);
    await as("authenticated", customer);
    await expect(
      db.query("select save_product($1)", [JSON.stringify(p)]),
    ).rejects.toThrow(/Permiso/);
  });
  it("importa dos veces con la misma identidad y conserva las fotos", async () => {
    await as("postgres");
    const p = {
      key: "test-1",
      originalId: 881,
      name: "Fixture de importación",
      slug: "fixture",
      quantity: null,
      attributes: { Color: ["ocre"] },
      tags: [],
    };
    const photos = [
      {
        path: "migration/a.webp",
        url: "https://example.test/a.jpg",
        position: 1,
        sha256: "test",
      },
    ];
    const run = () =>
      db.query<{ id: string }>("select import_catalog_product($1,$2,'{}','fingerprint') id", [
        JSON.stringify(p),
        JSON.stringify(photos),
      ]);
    const [{ id }] = (await run()).rows;
    const stock = () => db.query("select quantity from inventory where product_id=$1", [id]);
    expect((await stock()).rows).toEqual([{ quantity: 1 }]);
    for (const quantity of [4, 0]) {
      await db.query("update inventory set quantity=$2 where product_id=$1", [id, quantity]);
      expect((await run()).rows).toEqual([{ id }]);
      expect((await stock()).rows).toEqual([{ quantity }]);
    }
    expect(
      (
        await db.query(
          "select * from product_images where storage_path='migration/a.webp'",
        )
      ).rows,
    ).toHaveLength(1);
  });
});
