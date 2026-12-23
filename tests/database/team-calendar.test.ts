import { afterAll, beforeAll, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { temporaryDatabase } from "./harness";
import {
  blank,
  wall,
  shift,
  projectColors,
  calendarColorGroups,
  visibleKind,
  type CalendarProject,
} from "../../src/features/calendar/model";
import {
  deliverReminders,
  reminderMessage,
} from "../../scripts/calendar-reminders.mjs";

let db: Awaited<ReturnType<typeof temporaryDatabase>>;
const staff = randomUUID(),
  visitor = randomUUID();
async function who(user: string) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  await db.exec("set role authenticated");
}
beforeAll(async () => {
  db = await temporaryDatabase();
  for (const uid of [staff, visitor])
    await db.query("insert into auth.users values($1,$2,now())", [
      uid,
      uid + "@example.test",
    ]);
  await db.query("insert into profiles(id,role) values($1,'employee')", [
    staff,
  ]);
});
afterAll(async () => {
  await db?.close();
});
const write = (d: ReturnType<typeof blank>) =>
  db.query("select save_team_event($1)", [JSON.stringify(d)]);
it("mantiene un color por producción aunque otra cuenta la solicite más tarde", () => {
  const first = { id: "original", name: "Torrente 20", color_slot: 4 };
  const later = { id: "posterior", name: " TORRENTE   20 ", color_slot: 35 };
  const other = { id: "otro", name: "Torrente 21", color_slot: 5 };
  const groups = calendarColorGroups([later, other, first]);
  expect(groups.get(later.id)).toBe(groups.get(first.id));
  expect(projectColors(groups.get(later.id))).toEqual(projectColors(first));
  expect(projectColors(groups.get(other.id))).not.toEqual(projectColors(first));
});
it("incorpora la visita al aceptarla y avisa por fecha y propietario tanto de citas como de material", async () => {
  const today = wall(new Date(Date.now() + 86400000)).slice(0, 10);
  await who(visitor);
  await expect(db.query("select request_visit($1,null,'Prueba',$2)",[today,randomUUID()])).rejects.toThrow();
  const visit = (await db.query<{ id: string }>("select request_visit($1,'10:45','Visita de prueba',$2) id", [today,randomUUID()])).rows[0].id;
  await who(staff);
  const agenda = () => db.query("select kind,at_time from scheduled_calendar_movements($1::date,$1::date+1,null) where source_id=$2", [today,visit]);
  expect((await agenda()).rows).toEqual([]);
  await db.query("select review_request($1,'accept')",[visit]);
  expect((await agenda()).rows).toEqual([{kind:"evento",at_time:"10:45:00"}]);
  await expect(db.query("select * from claim_owner_reminders()")).rejects.toThrow();
  await db.exec("reset role");
  await db.query("update rental_requests set pickup=(now() at time zone 'Europe/Madrid')::date where id=$1",[visit]);
  for (const owner of [randomUUID(),randomUUID()]) {
    await db.query("insert into auth.users values($1,$2,now())",[owner,owner+"@example.test"]);
    await db.query("insert into profiles(id,role) values($1,'admin')",[owner]);
  }
  const booking = randomUUID(), product = randomUUID();
  await db.query("insert into products(id,name,slug) values($1,'Prueba','prueba-aviso')",[product]);
  const eventDay = (await db.query<{day:string}>("select (now() at time zone 'Europe/Madrid')::date::text as day")).rows[0].day;
  await db.query("insert into reservations(id,pickup,due,channel,status) values($1,$2,$2,'test','confirmed')",[booking,eventDay]);
  await db.query("insert into reservation_items(reservation_id,product_id,quantity,starts_on,ends_on,pickup,due) values($1,$2,1,$3,$3,$3,$3)",[booking,product,eventDay]);
  await db.query("insert into calendar_private.movement_times values ($1,'recogida',$2,'00:00'),($1,'entrega',$2,'00:01')",[booking,eventDay]);
  await db.exec("set role ap_mail_worker");
  const claim = () => db.query<{kind:string;claim:string;email:string}>("select * from claim_owner_reminders()");
  const alerts = (await claim()).rows;
  expect(alerts.map(x=>x.kind).sort()).toEqual(["pickup","pickup","return","return","visit","visit"]);
  expect(new Set(alerts.map(x=>x.email)).size).toBe(2);
  expect((await claim()).rows).toEqual([]);
  await db.exec("reset role");
  await db.query("update reservations set status='cancelled' where id=$1",[booking]);
  for (const alert of alerts) {
    expect((await db.query("select owner_reminder_current($1,$2) ok",[alert.claim,alert.email])).rows).toEqual([{ok:alert.kind==="visit"}]);
    if (alert.kind==="visit") await db.query("select finish_owner_reminder($1)",[alert.claim]);
  }
  expect((await claim()).rows).toEqual([]);
});
it("mantiene el color del proyecto entre citas y limita la lista al equipo", async () => {
  await who(staff);
  const first = {
    ...blank("2027-01-21T09:00"),
    title: "Ensayo de recogida",
    kind: "recogida" as const,
    new_project: "Prueba de calendario",
  };
  await write({ ...first, repeat: "daily", count: 2 });
  await write({
    ...first,
    id: randomUUID(),
    kind: "entrega",
    new_project: "  PRUEBA  de calendario ",
  });
  await write({ ...first, id: randomUUID(), new_project: "Segundo ensayo" });
  const projects = (
    await db.query<CalendarProject>(
      "select * from team_calendar_projects order by color_slot",
    )
  ).rows;
  expect(projects).toHaveLength(2);
  expect(
    (
      await db.query("select id from team_events where project_id=$1", [
        projects[0].id,
      ])
    ).rows,
  ).toHaveLength(3);
  expect(projectColors(projects[0]).edge).not.toBe(
    projectColors(projects[1]).edge,
  );
  expect(projectColors(projects[0])).toEqual(
    projectColors({ ...projects[0], name: "Otro título" }),
  );
  const legacy = {
    ...first,
    id: randomUUID(),
    kind: "reunion",
    project_id: projects[0].id,
    new_project: "",
  };
  await db.query("select save_team_event($1)", [JSON.stringify(legacy)]);
  expect(visibleKind("reunion")).toBe("evento");
  await db.query("select save_team_event($1)", [
    JSON.stringify({
      ...legacy,
      kind: "evento",
      version: 1,
      project_id: undefined,
    }),
  ]);
  expect(
    (
      await db.query("select kind,project_id from team_events where id=$1", [
        legacy.id,
      ])
    ).rows[0],
  ).toEqual({ kind: "reunion", project_id: projects[0].id });
  await expect(
    write({ ...first, version: 99, new_project: "Proyecto fallido" }),
  ).rejects.toThrow("ha cambiado");
  expect(
    (await db.query("select id from team_calendar_projects")).rows,
  ).toHaveLength(2);
  await who(visitor);
  expect(
    (await db.query("select id from team_calendar_projects")).rows,
  ).toHaveLength(0);
  await db.exec("reset role; set role anon");
  await expect(
    db.query("select id from team_calendar_projects"),
  ).rejects.toThrow();
});
it("guarda la serie una sola vez, mantiene la hora de Madrid al cambiar el reloj y protege los cambios simultáneos", async () => {
  await who(staff);
  const event = {
    ...blank("2027-03-21T09:00"),
    title: "Ensayo aislado",
    repeat: "weekly" as const,
    count: 3,
  };
  await write(event);
  await write(event);
  const occurrences = (
    await db.query<{ id: string; utc_hour: number }>(
      "select id,extract(hour from starts_at at time zone 'UTC')::int as utc_hour from team_events where series_id=$1 order by starts_at",
      [event.id],
    )
  ).rows;
  expect(occurrences.map((x) => x.utc_hour)).toEqual([8, 7, 7]);
  const change = {
    ...event,
    id: occurrences[1].id,
    version: 1,
    repeat: "none" as const,
    count: 1,
    title: "Turno cambiado",
  };
  await write(change);
  await expect(write(change)).rejects.toThrow("ha cambiado");
  await db.query("select cancel_team_event($1,2)", [change.id]);
  expect(
    (
      await db.query(
        "select title from team_events where series_id=$1 and not cancelled",
        [event.id],
      )
    ).rows,
  ).toHaveLength(2);
  await who(visitor);
  expect((await db.query("select * from team_events")).rows).toHaveLength(0);
  await expect(write(event)).rejects.toThrow("Permiso denegado");
  await expect(
    db.query("select cancel_team_event($1,1)", [event.id]),
  ).rejects.toThrow("Permiso denegado");
  await expect(
    db.query("select * from claim_team_reminders()"),
  ).rejects.toThrow();
  await db.exec("reset role; set role anon");
  await expect(db.query("select * from team_events")).rejects.toThrow();
});
it("rechaza horas inexistentes sin crear una serie a medias y usa fin exclusivo para los días completos", async () => {
  await who(staff);
  const event = {
    ...blank("2027-03-27T02:10"),
    title: "Prueba horaria",
    repeat: "daily" as const,
    count: 3,
  };
  await expect(write(event)).rejects.toThrow("cambio horario");
  expect(
    (
      await db.query("select id from team_events where series_id=$1", [
        event.id,
      ])
    ).rows,
  ).toHaveLength(0);
  const all = {
    ...blank("2027-03-28T00:00", undefined, true),
    title: "Día de prueba",
  };
  await write(all);
  const data = (
    await db.query<{ n: number }>(
      "select extract(epoch from (ends_at-starts_at))::int/3600 n from team_events where id=$1",
      [all.id],
    )
  ).rows[0];
  expect(data.n).toBe(23);
});
it("repite turnos laborables y permite cancelar el resto de la serie desde el lunes", async () => {
  await who(staff);
  const series = {
    ...blank("2027-03-26T14:00"),
    title: "Prueba de turno",
    repeat: "weekdays" as const,
    count: 4,
  };
  await write(series);
  const days = (
    await db.query<{ id: string; day: string }>(
      "select id,to_char(starts_at at time zone 'Europe/Madrid','YYYY-MM-DD') as day from team_events where series_id=$1 order by starts_at",
      [series.id],
    )
  ).rows;
  expect(days.map((x) => x.day)).toEqual([
    "2027-03-26",
    "2027-03-29",
    "2027-03-30",
    "2027-03-31",
  ]);
  await db.query("select cancel_team_event($1,1,true)", [days[1].id]);
  expect(
    (
      await db.query(
        "select id from team_events where series_id=$1 and not cancelled",
        [series.id],
      )
    ).rows,
  ).toEqual([{ id: series.id }]);
});
it("excluye avisos futuros, cancelados y ya entregados, y permite reintentar un envío fallido", async () => {
  await who(staff);
  const start = shift(wall(new Date()), 120);
  const e = {
    ...blank(start),
    title: "Ensayo de aviso",
    email: "prueba@example.test",
    minutes_before: -1,
  };
  await write(e);
  const cancelled = { ...e, id: randomUUID() };
  await write(cancelled);
  await db.query("select cancel_team_event($1,1)", [cancelled.id]);
  await write({ ...e, id: randomUUID(), minutes_before: 0 });
  await db.exec("reset role;set role service_role");
  const claim = async () =>
    (await db.query("select * from claim_team_reminders()")).rows;
  const current = async (x: typeof e) =>
    (
      await db.query<{ ok: boolean }>(
        "select team_reminder_current($1,$2) ok",
        [x.id, x.version],
      )
    ).rows[0].ok;
  const finish = (x: typeof e) =>
    db.query("select finish_team_reminder($1,$2)", [x.id, x.version]);
  expect(
    await deliverReminders({
      claim,
      current,
      finish,
      send: async () => {
        throw Error("Prueba");
      },
    }),
  ).toEqual({ sent: 0, failed: 1 });
  expect(await claim()).toHaveLength(0);
  await db.exec("reset role");
  await db.query("update team_events set lease_until=now() where id=$1", [
    e.id,
  ]);
  await db.exec("set role service_role");
  expect(
    await deliverReminders({
      claim,
      current,
      finish,
      send: async (x: typeof e, m: { text: string }) => {
        expect(x.email).toBe(e.email);
        expect(m.text).toContain("Madrid");
        expect(m).toEqual(reminderMessage(x));
      },
    }),
  ).toEqual({ sent: 1, failed: 0 });
  expect(await claim()).toHaveLength(0);
});
