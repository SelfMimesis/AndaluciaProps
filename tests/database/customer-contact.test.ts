import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { temporaryDatabase } from "./harness";

it("guarda los datos de la cuenta verificada y conserva su ficha de cliente", async () => {
  const db = await temporaryDatabase();
  const alice = randomUUID(), bob = randomUUID(), unverified = randomUUID();
  const save = "select public.save_my_contact($1,$2,$3)";
  const identify = (id: string) => db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  try {
    for (const id of [alice, bob, unverified])
      await db.query("insert into auth.users values($1,$2,$3)", [id, id + "@example.test", id === unverified ? null : new Date()]);
    const existing = await db.query<{ id: string }>("insert into customers(user_id,email) values($1,$2) returning id", [alice, alice + "@example.test"]);
    await db.exec("set role anon");
    await expect(db.query(save, ["QA", "", ""])).rejects.toThrow();
    await db.exec("reset role; set role authenticated");
    await identify(unverified);
    await expect(db.query(save, ["QA", "", ""])).rejects.toThrow(/verificada/);
    await identify(alice);
    await db.query(save, [" QA Uno ", "QA Empresa", "+34 600 000 000"]);
    expect((await db.query("select id,name,company,mobile from customers")).rows).toEqual([
      { ...existing.rows[0], name: "QA Uno", company: "QA Empresa", mobile: "+34 600 000 000" },
    ]);
    await expect(db.query(save, ["QA", "", "abcd"])).rejects.toThrow();
    await db.query(save, ["QA Uno", " ", ""]);
    expect((await db.query("select company,mobile from customers")).rows).toEqual([{company: null, mobile: null}]);
    await identify(bob);
    expect((await db.query("select * from customers")).rows).toHaveLength(0);
    await db.query(save, ["QA Dos", "", ""]);
    expect((await db.query("select user_id,name from customers")).rows).toEqual([{user_id: bob, name: "QA Dos"}]);
  } finally { await db.close(); }
});
