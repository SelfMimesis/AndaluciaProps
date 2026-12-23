import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { temporaryDatabase } from "./harness";
import { deliverOwnerReminders } from "../../scripts/calendar-reminders.mjs";

let db: Awaited<ReturnType<typeof temporaryDatabase>>;
const owner = randomUUID(),
  second = randomUUID(),
  customer = randomUUID(),
  product = randomUUID();
const email = (id: string) => id + "@example.test";
beforeAll(async () => {
  db = await temporaryDatabase();
  for (const [id, role, verified] of [
    [owner, "admin", true],
    [second, "admin", true],
    [randomUUID(), "admin", false],
    [randomUUID(), "employee", true],
    [customer, "customer", true],
  ]) {
    await db.query(
      "insert into auth.users values($1,$2,case when $3 then now() end)",
      [id, email(String(id)), verified],
    );
    await db.query("insert into profiles(id,role) values($1,$2)", [id, role]);
  }
  await db.query(
    "insert into products(id,name,slug,status) values($1,'Pieza de prueba','prueba-correo','published')",
    [product],
  );
  await db.query(
    "insert into inventory(product_id,quantity,verified) values($1,10,true)",
    [product],
  );
});
beforeEach(async () => {
  await db.exec("begin");
});
afterEach(async () => {
  await db.exec("rollback");
});
afterAll(async () => {
  await db?.close();
});

it("agrupa las piezas del alquiler por hora y respeta el día de Madrid en verano", async () => {
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    customer,
  ]);
  const pickup = "2035-07-14",
    due = "2035-07-15";
  const {
    rows: [ticket],
  } = await db.query<{ id: string }>("select submit_request($1) id", [
    JSON.stringify({
      production: "Rodaje de prueba",
      submission: randomUUID(),
      pickup,
      due,
      items: ["00:15", "13:00", "13:00"].map((pickup_time) => ({
        id: product,
        quantity: 1,
        pickup_time,
        due_time: "11:00",
      })),
    }),
  ]);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    owner,
  ]);
  await db.query("select review_request($1,'accept')", [ticket.id]);
  const slots = async (now: string) =>
    (
      await db.query<{ kind: string; at_time: string; email: string }>(
        "select kind,at_time,email from calendar_private.owner_events_due($1) order by at_time,email",
        [now],
      )
    ).rows;
  expect(await slots("2035-07-13 23:59+02")).toEqual([]);
  expect((await slots("2035-07-14 00:00+02")).map((e) => e.at_time)).toEqual([
    "00:15:00",
    "00:15:00",
  ]);
  expect(await slots("2035-07-14 12:29:59+02")).toHaveLength(2);
  const midday = (await slots("2035-07-14 10:30Z")).filter(
    (e) => e.at_time === "13:00:00",
  );
  expect(midday.map((e) => e.email).sort()).toEqual(
    [email(owner), email(second)].sort(),
  );
  expect(await slots("2035-07-15 10:29+02")).toEqual([]);
  expect((await slots("2035-07-15 10:30+02")).map((e) => e.kind)).toEqual([
    "return",
    "return",
  ]);
  const {
    rows: [booking],
  } = await db.query<{ id: string }>(
    "select id from reservations where request_id=$1",
    [ticket.id],
  );
  await db.query(
    "select schedule_calendar_movement($1,'recogida',$2,'15:00','13:00')",
    [booking.id, pickup],
  );
  expect((await slots("2035-07-14 12:59+02")).map((e) => e.at_time)).toEqual([
    "00:15:00",
    "00:15:00",
  ]);
});

it("avisa a las nueve en Madrid de un movimiento antiguo sin hora", async () => {
  const id = randomUUID();
  await db.query(
    "insert into reservations(id,pickup,due,channel,status) values($1,'2035-01-03','2035-01-04','test','confirmed')",
    [id],
  );
  await db.query(
    "insert into reservation_items(reservation_id,product_id,quantity,starts_on,ends_on,pickup,due) values($1,$2,1,'2035-01-03','2035-01-04','2035-01-03','2035-01-04')",
    [id, product],
  );
  const due = async (when: string) =>
    (
      await db.query(
        "select kind,at_time from calendar_private.owner_events_due($1)",
        [when],
      )
    ).rows;
  expect(await due("2035-01-03 07:59Z")).toEqual([]);
  expect(await due("2035-01-03 08:00Z")).toEqual(
    Array(2).fill({ kind: "pickup", at_time: null }),
  );
  await db.query("update reservations set status='delivered' where id=$1", [
    id,
  ]);
  expect(await due("2035-01-03 16:00Z")).toEqual([]);
  expect(await due("2035-01-04 16:00Z")).toEqual(
    Array(2).fill({ kind: "return", at_time: null }),
  );
  expect(await due("2035-01-05 16:00Z")).toEqual([]);
});

it("entrega cada cita manual a cada administrador una vez y recupera un fallo individual", async () => {
  const id = randomUUID();
  await db.query(
    `insert into team_events(id,series_id,title,kind,assignee,location,notes,starts_at,ends_at,all_day,minutes_before,created_by)
    select $1,$1,'Prueba <taller>','recogida','','','',t,t+interval '1 hour',false,30,$2
    from (select (((now() at time zone 'Europe/Madrid')::date + time '00:20') at time zone 'Europe/Madrid') t) s`,
    [id, owner],
  );
  await db.exec("set local role ap_mail_worker");
  type Notice = {
    claim: string;
    email: string;
    source_id: string;
    kind: string;
    event_day: string;
    owner_id: string;
    title: string;
    at_time: string;
  };
  const claim = async () =>
    (
      await db.query<Notice>(
        "select source_id,kind,event_day::text,owner_id,claim,email,title,at_time from claim_owner_reminders()",
      )
    ).rows;
  const current = async (e: Notice) =>
    (
      await db.query<{ ok: boolean }>(
        "select owner_reminder_current($1,$2) ok",
        [e.claim, e.email],
      )
    ).rows[0].ok;
  const finish = (e: Notice) =>
    db.query("select finish_owner_reminder($1)", [e.claim]);
  const keys = new Map<string, string>();
  const delivered: string[] = [];
  let outage = true;
  const send = async (
    to: string,
    key: string,
    m: { html: string; text: string; subject: string },
  ) => {
    if (keys.has(to)) expect(key).toBe(keys.get(to));
    keys.set(to, key);
    if (to === email(second) && outage) throw Error("Fallo de prueba");
    expect(m.subject).toContain("00:20");
    expect(m.text).toContain("hora de Madrid");
    expect(m.html).toContain("&lt;taller&gt;");
    delivered.push(to);
  };
  const run = () => deliverOwnerReminders({ claim, current, finish, send });
  expect(await run()).toEqual({ sent: 1, failed: 1 });
  expect(await run()).toEqual({ sent: 0, failed: 0 });
  await db.exec(
    "reset role; update calendar_private.owner_deliveries set leased_until=now() where sent_at is null; set local role ap_mail_worker",
  );
  outage = false;
  expect(await run()).toEqual({ sent: 1, failed: 0 });
  expect(delivered.sort()).toEqual([email(owner), email(second)].sort());
  expect(new Set(keys.values()).size).toBe(2);
  expect(await claim()).toEqual([]);
  await db.exec("reset role");
  await db.query(
    "update team_events set starts_at=starts_at-interval '1 minute' where id=$1",
    [id],
  );
  const next = await claim();
  expect(next).toHaveLength(2);
  await db.query("update profiles set role='employee' where id=$1", [second]);
  expect(await current(next.find((e) => e.owner_id === second)!)).toBe(false);
  await db.query("update team_events set cancelled=true where id=$1", [id]);
  expect(await current(next.find((e) => e.owner_id === owner)!)).toBe(false);
});
