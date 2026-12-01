import { createClient } from "@supabase/supabase-js";
import { pathToFileURL } from "node:url";

const time = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  dateStyle: "full",
  timeStyle: "short",
});
const day = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  dateStyle: "full",
});
export function reminderMessage(event) {
  const first = new Date(event.starts_at),
    last = new Date(event.ends_at);
  const when = event.all_day
    ? day.formatRange(first, new Date(last.getTime() - 1)) + " · Todo el día"
    : time.formatRange(first, last) + " · Hora de Madrid";
  return {
    subject: "Calendario · " + event.title,
    text: [
      event.title,
      when,
      event.assignee && "Responsable: " + event.assignee,
      event.location && "Lugar: " + event.location,
      event.notes,
      "Andalucía Props",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
export async function deliverReminders({ claim, current, send, finish }) {
  let sent = 0,
    failed = 0;
  const rows = await claim();
  for (const event of rows) {
    try {
      if (!(await current(event))) continue;
      await send(event, reminderMessage(event));
      await finish(event);
      sent++;
    } catch {
      failed++;
    }
  }
  return { sent, failed };
}
export async function localReminders(pg, inbox) {
  const db = pg.getPgClient();
  await db.connect();
  try {
    await db.query("set role service_role");
    return await deliverReminders({
      claim: async () =>
        (await db.query("select * from public.claim_team_reminders()")).rows,
      current: async (e) =>
        (
          await db.query("select public.team_reminder_current($1,$2) ok", [
            e.id,
            e.version,
          ])
        ).rows[0].ok,
      send: async (e, m) => {
        const result = await fetch(inbox + "/api/v1/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            From: {
              Email: "calendario@andaluciaprops.local",
              Name: "Andalucía Props",
            },
            To: [{ Email: e.email }],
            Subject: m.subject,
            Text: m.text,
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (!result.ok)
          throw Error("La bandeja local no ha aceptado el aviso.");
      },
      finish: (e) =>
        db.query("select public.finish_team_reminder($1,$2)", [
          e.id,
          e.version,
        ]),
    });
  } finally {
    await db.end();
  }
}
async function runRemote() {
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    SUPABASE_SERVICE_ROLE_KEY: key,
    RESEND_API_KEY: token,
    MAIL_FROM: from,
  } = process.env;
  if (!url || !key || !token || !from)
    throw Error(
      "Configura el servicio de correo y la conexión del trabajador.",
    );
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const rpc = async (name, args) => {
    const { data, error } = await db.rpc(name, args);
    if (error) throw Error("Error de base de datos en el trabajador.");
    return data;
  };
  const result = await deliverReminders({
    claim: () => rpc("claim_team_reminders"),
    current: (e) =>
      rpc("team_reminder_current", {
        event_id: e.id,
        event_version: e.version,
      }),
    send: async (e, m) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
          "Idempotency-Key": "team-event/" + e.id + "/" + e.version,
        },
        body: JSON.stringify({ from, to: [e.email], ...m }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error("Aviso pendiente.");
    },
    finish: (e) =>
      rpc("finish_team_reminder", { event_id: e.id, event_version: e.version }),
  });
  console.log("Avisos enviados:", result.sent, "Fallidos:", result.failed);
  if (result.failed) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  runRemote().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
