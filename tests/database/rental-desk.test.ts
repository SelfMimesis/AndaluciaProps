import { beforeEach, afterEach, test, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { temporaryDatabase } from "./harness";
let db: Awaited<ReturnType<typeof temporaryDatabase>>;
const owner = randomUUID(),
  client = randomUUID(),
  other = randomUUID(),
  product = randomUUID();
const who = async (user: string) => {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  await db.exec("set role authenticated");
};
beforeEach(async () => {
  db = await temporaryDatabase();
  for (const uid of [owner, client, other])
    await db.query("insert into auth.users values($1,$2,now())", [
      uid,
      uid + "@example.test",
    ]);
  await db.query("insert into profiles(id,role) values($1,'admin')", [owner]);
  await db.query(
    "insert into products(id,original_id,name,slug,status) values($1,123,'Pieza de ensayo','pieza-qa','published')",
    [product],
  );
  await db.query("insert into inventory(product_id,quantity) values($1,1)", [
    product,
  ]);
});
afterEach(async () => {
  await db?.close();
});
test("filtra las líneas antes de sumar un movimiento y distingue la previsión de las unidades bloqueadas", async () => {
  const second = randomUUID();
  await db.query(
    "insert into products(id,name,slug,status) values($1,'Otra pieza de ensayo','otra-qa','published')",
    [second],
  );
  await db.query(
    "insert into inventory_blocks(product_id,quantity,starts_on,ends_on,reason,active) values($1,2,'2041-01-02','2041-01-02','Ensayo',true)",
    [second],
  );
  await who(client);
  const { rows } = await db.query<{ id: string }>(
    "select submit_request($1) id",
    [
      JSON.stringify({
        production: "Calendario unificado QA",
        submission: randomUUID(),
        transport: false,
        pickup: "2041-01-01",
        due: "2041-01-03",
        items: [
          { id: product, quantity: 1 },
          { id: second, quantity: 3 },
        ],
      }),
    ],
  );
  await who(owner);
  await db.query("select review_request($1,'accept')", [rows[0].id]);
  const movements = (prop: string | null) =>
    db.query<{ units: number }>(
      "select units::int from team_calendar_movements('2041-01-01','2041-01-04',$1) order by day",
      [prop],
    );
  expect((await movements(null)).rows).toEqual([{ units: 4 }, { units: 4 }]);
  expect((await movements(product)).rows).toEqual([{ units: 1 }, { units: 1 }]);
  const occupancy = (prop: string) =>
    db.query<{ units: number }>(
      "select units::int from agenda_days('2041-01-02','2041-01-02',$1)",
      [prop],
    );
  expect((await occupancy(product)).rows).toEqual([{ units: 0 }]);
  expect((await occupancy(second)).rows).toEqual([{ units: 2 }]);
  await who(client);
  expect((await movements(second)).rows).toEqual([]);
  await expect(occupancy(second)).rejects.toThrow("Permiso denegado");
});
test("agrupa proyectos por cliente y reserva cada periodo, incluso para la misma pieza", async () => {
  const send = async (name: string, periods: string[][]) => {
    const payload = {
      production: name,
      transport: false,
      submission: randomUUID(),
      items: periods.map(([pickup, due]) => ({
        id: product,
        quantity: 1,
        pickup,
        due,
      })),
    };
    return (
      await db.query<{ id: string }>("select submit_request($1) id", [
        JSON.stringify(payload),
      ])
    ).rows[0].id;
  };
  const confirm = async (ticket: string) => {
    await who(owner);
    await db.query("select review_request($1,'accept')", [ticket]);
    const lines = await db.query<{ line_id: string }>(
      "select line_id from request_items where request_id=$1 order by pickup",
      [ticket],
    );
    const offer = {
      prices: Object.fromEntries(lines.rows.map((l, i) => [l.line_id, 20 + i])),
      until: "2041-01-01",
      transport: 0,
      tax: 0,
    };
    const q = (
      await db.query<{ id: string }>("select issue_rental_quote($1,$2) id", [
        ticket,
        JSON.stringify(offer),
      ])
    ).rows[0].id;
    await who(client);
    await db.query("select reply_rental_quote($1,true)", [q]);
    await who(owner);
    return db.query("select book_request($1)", [ticket]);
  };
  const movements = async (ticket: string) =>
    (
      await db.query<{
        day: string;
        kind: string;
        status: string;
        source_id: string;
        project_id: string;
      }>(
        "select day::text,kind,status,source_id,project_id from team_calendar_movements('2041-02-01','2041-03-01') where request_id=$1 order by day,kind",
        [ticket],
      )
    ).rows;
  await who(client);
  const first = await send("Rodaje Norte", [
    ["2041-02-01", "2041-02-03"],
    ["2041-02-09", "2041-02-11"],
  ]);
  const second = await send("  rodaje   NORTE ", [
    ["2041-02-15", "2041-02-16"],
  ]);
  const overlap = await send("Otro rodaje", [
    ["2041-03-01", "2041-03-05"],
    ["2041-03-05", "2041-03-07"],
  ]);
  await who(other);
  await send("Rodaje Norte", [["2041-04-01", "2041-04-01"]]);
  const inbox = async (staff: boolean) =>
    (
      await db.query<{ project_name: string; entries: { id: string }[] }>(
        "select * from rental_project_inbox($1,'')",
        [staff],
      )
    ).rows;
  expect(
    (await inbox(false)).find((g) => g.project_name === "Rodaje Norte")
      ?.entries,
  ).toHaveLength(1);
  expect(await inbox(true)).toHaveLength(0);
  await who(client);
  expect(
    (await inbox(false))
      .find((g) => g.project_name === "Rodaje Norte")
      ?.entries.map((x) => x.id)
      .sort(),
  ).toEqual([first, second].sort());
  await who(owner);
  expect(await movements(first)).toHaveLength(0);
  await db.query("select review_request($1,'accept')", [first]);
  const forecast = await movements(first);
  expect(forecast.map((m) => [m.day, m.kind, m.status])).toEqual([
    ["2041-02-01", "recogida", "in_review"],
    ["2041-02-03", "entrega", "in_review"],
    ["2041-02-09", "recogida", "in_review"],
    ["2041-02-11", "entrega", "in_review"],
  ]);
  await who(client);
  expect(await movements(first)).toHaveLength(0);
  await confirm(first);
  const booked = await movements(first);
  expect(booked.map((m) => [m.day, m.kind, m.project_id])).toEqual(
    forecast.map((m) => [m.day, m.kind, m.project_id]),
  );
  expect(
    booked.every((m) => m.status === "confirmed" && m.source_id !== first),
  ).toBe(true);
  await confirm(second);
  const agenda = async (start: string, end: string) =>
    (
      await db.query<{ entries: { items: unknown[] }[] }>(
        "select entries from rental_project_agenda($1,$2,$3)",
        [start, end, product],
      )
    ).rows;
  const month = await agenda("2041-02-01", "2041-02-28");
  expect(month).toHaveLength(1);
  expect(month[0].entries.map((r) => r.items.length)).toEqual([2, 1]);
  expect(await agenda("2041-02-05", "2041-02-05")).toHaveLength(0);
  expect(
    (await agenda("2041-02-09", "2041-02-09"))[0].entries[0].items,
  ).toHaveLength(1);
  await expect(confirm(overlap)).rejects.toThrow(/Existencias insuficientes/);
  expect(await agenda("2041-03-01", "2041-03-10")).toHaveLength(0);
  await db.query("select change_booking($1,'cancelled')", [
    booked[0].source_id,
  ]);
  expect(await movements(first)).toHaveLength(0);
  await who(other);
  expect(await agenda("2041-02-01", "2041-02-28")).toHaveLength(0);
});
test("la conversación es privada, los códigos están pausados y la aceptación no ocupa stock", async () => {
  const submit = async (id: string) => {
    const args = {
      production: "Ensayo SQL",
      coupon: "TEST",
      pickup: "2040-01-04",
      due: "2040-01-06",
      transport: false,
      notes: "",
      submission: id,
      items: [{ id: "123", quantity: 1 }],
    };
    return (
      await db.query<{ id: string }>("select submit_request($1) id", [
        JSON.stringify(args),
      ])
    ).rows[0].id;
  };
  await who(client);
  const ticket = await submit(randomUUID()),
    second = await submit(randomUUID());
  const nonce = randomUUID();
  for (let i = 0; i < 2; i++)
    await db.query("select post_message($1,'Privado',$2)", [ticket, nonce]);
  await who(other);
  expect((await db.query("select id from request_messages")).rows).toHaveLength(
    0,
  );
  expect((await db.query("select id from rental_requests")).rows).toHaveLength(
    0,
  );
  await expect(
    db.query("select post_message($1,'hola',$2)", [ticket, randomUUID()]),
  ).rejects.toThrow();
  await expect(
    db.query("select review_request($1,'accept')", [ticket]),
  ).rejects.toThrow();
  await who(owner);
  expect((await db.query("select id from request_messages")).rows).toHaveLength(
    1,
  );
  await expect(
    db.exec(
      "insert into discount_codes(code,kind,amount) values('TEST','fixed',25)",
    ),
  ).rejects.toThrow(/permission denied/);
  expect(
    (
      await db.query(
        "select requested_coupon from rental_requests where id=$1",
        [ticket],
      )
    ).rows[0],
  ).toEqual({ requested_coupon: null });
  for (const id of [ticket, second])
    await db.query("select review_request($1,'accept')", [id]);
  const issue = (id: string, price: number, code = "") =>
    db.query<{ id: string }>("select issue_rental_quote($1,$2) id", [
      id,
      JSON.stringify({
        prices: { [product]: price },
        transport: 10,
        tax: 21,
        until: "2040-01-01",
        code,
      }),
    ]);
  await expect(issue(ticket, 100, "TEST")).rejects.toThrow(/desactivados/);
  const q = (await issue(ticket, 100)).rows[0].id;
  await who(other);
  expect((await db.query("select id from quotes")).rows).toHaveLength(0);
  await expect(
    db.query("select reply_rental_quote($1,true)", [q]),
  ).rejects.toThrow();
  await who(client);
  expect(
    (
      await db.query<{ total: string }>(
        "select snapshot->>'total' total from quotes where id=$1",
        [q],
      )
    ).rows[0].total,
  ).toBe("133.10");
  await db.query("select reply_rental_quote($1,true)", [q]);
  await expect(db.query("select book_request($1)", [ticket])).rejects.toThrow();
  await who(owner);
  expect((await db.query("select id from reservations")).rows).toHaveLength(0);
  const book = () =>
    db.query<{ id: string }>("select book_request($1) id", [ticket]);
  const booking = (await book()).rows[0].id;
  expect((await book()).rows[0].id).toBe(booking);
  expect(
    (
      await db.query("select units_available from request_availability($1)", [
        second,
      ])
    ).rows[0],
  ).toEqual({ units_available: 0 });
  await expect(
    db.query("select change_booking($1,'returned')", [booking]),
  ).rejects.toThrow();
  await db.query("select change_booking($1,'delivered')", [booking]);
  await db.query("select change_booking($1,'returned')", [booking]);
  expect(
    (
      await db.query("select units_available from request_availability($1)", [
        second,
      ])
    ).rows[0],
  ).toEqual({ units_available: 1 });
});
