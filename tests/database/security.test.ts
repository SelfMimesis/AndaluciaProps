import { beforeAll, afterAll, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { temporaryDatabase } from "./harness";
let db: Awaited<ReturnType<typeof temporaryDatabase>>;
const owner = randomUUID(),
  employee = randomUUID(),
  client = randomUUID(),
  piece = randomUUID();
async function session(id: string, aal: string) {
  await db.exec("reset role");
  await db.query(
    "select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",
    [id, JSON.stringify({ aal })],
  );
  await db.exec("set role authenticated");
}
beforeAll(async () => {
  db = await temporaryDatabase();
  for (const [id, role] of [
    [owner, "admin"],
    [employee, "employee"],
    [client, "customer"],
  ]) {
    await db.query("insert into auth.users values($1,$2,now())", [
      id,
      id + "@example.test",
    ]);
    await db.query("insert into profiles(id,role) values($1,$2)", [id, role]);
  }
  await db.query(
    "insert into products(id,name,slug,status) values($1,'Pieza QA','qa-seguridad','published')",
    [piece],
  );
  await db.query("insert into inventory(product_id,quantity) values($1,3)", [
    piece,
  ]);
});
afterAll(async () => {
  await db?.close();
});
it("exige un segundo factor al equipo y reserva los ajustes al propietario", async () => {
  for (const [id, level, staff, admin] of [
    [owner, "aal1", false, false],
    [client, "aal2", false, false],
    [employee, "aal2", true, false],
    [owner, "aal2", true, true],
  ] as const) {
    await session(id, level);
    expect(
      (await db.query("select is_staff() staff,is_owner() admin")).rows[0],
    ).toEqual({ staff, admin });
  }
  await session(employee, "aal2");
  await expect(
    db.query("insert into site_settings(key,value) values('prueba','{}')"),
  ).rejects.toThrow();
});
it("mantiene la identidad del inventario y los reintentos de la reserva manual", async () => {
  await session(owner, "aal2");
  expect(
    (
      await db.query(
        "select has_function_privilege(current_user,'public.confirm_reservation(date,date,jsonb,text,uuid,uuid)','execute') allowed",
      )
    ).rows[0],
  ).toEqual({ allowed: false });
  const args = [
    randomUUID(),
    JSON.stringify([{ product_id: piece, quantity: 1 }]),
  ];
  const book = () =>
    db.query(
      "select book_manual($1,current_date,current_date,$2,'teléfono') id",
      args,
    );
  expect((await book()).rows).toEqual((await book()).rows);
  await expect(
    db.query("update inventory set product_id=$1 where product_id=$2", [
      randomUUID(),
      piece,
    ]),
  ).rejects.toThrow(/inmutable/);
});
it("limita mensajes, registra las transiciones y entrega correo con permisos mínimos", async () => {
  await session(client, "aal1");
  const payload = {
    submission: randomUUID(),
    production: "Proyecto de prueba",
    transport: false,
    items: [
      { id: piece, quantity: 1, pickup_time:"08:00", due_time:"17:00", pickup: "2040-01-02", due: "2040-01-03" },
    ],
  };
  const [{ ticket }] = (
    await db.query<{ ticket: string }>("select submit_request($1) ticket", [
      JSON.stringify(payload),
    ])
  ).rows;
  const nonce = randomUUID();
  await db.query("select post_message($1,'Mensaje QA',$2)", [ticket, nonce]);
  for (let n = 1; n < 6; n++)
    await db.query("select post_message($1,'Mensaje QA',$2)", [
      ticket,
      randomUUID(),
    ]);
  await db.query("select post_message($1,'Mensaje QA',$2)", [ticket, nonce]);
  await expect(
    db.query("select post_message($1,'Mensaje QA',$2)", [ticket, randomUUID()]),
  ).rejects.toThrow(/Espera/);
  await session(employee, "aal2");
  await db.query("select review_request($1,'accept')", [ticket]);
  expect(
    (
      await db.query(
        "select previous_state,next_state from audit_logs where entity_id=$1 and action='UPDATE'",
        [ticket],
      )
    ).rows,
  ).toContainEqual({ previous_state: "received", next_state: "in_review" });
  await db.exec("reset role; set role ap_mail_worker");
  await expect(db.query("select * from customers")).rejects.toThrow();
  const { rows } = await db.query<{ mail: { id: string; claim_id: string } }>(
    "select claim_request_mail() mail",
  );
  expect(rows).toHaveLength(2);
  expect((await db.query("select claim_request_mail()")).rows).toHaveLength(0);
  await db.query("select finish_request_mail($1,$2)", [
    rows[0].mail.id,
    rows[0].mail.claim_id,
  ]);
  await db.exec("reset role");
  await db.query("update notification_outbox set retry_at=now() where id=$1", [
    rows[1].mail.id,
  ]);
  expect((await db.query("select claim_request_mail()")).rows).toHaveLength(1);
});
