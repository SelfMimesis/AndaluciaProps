import { createClient } from "@supabase/supabase-js";
import { pathToFileURL } from "node:url";
import { adminMailbox } from "./mail-policy.mjs";
import { deliverRequestMail } from "./request-mail.mjs";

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
async function sendResend(token, from, _to, key, message) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, "Idempotency-Key": key },
    body: JSON.stringify({ from, subject: message.subject, text: message.text, html: message.html, to: [adminMailbox] }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("Aviso pendiente.");
}

export function ownerReminderMessage(event) {
  const date = day.format(new Date(event.event_day + "T12:00:00Z"));
  const reference = "Ref. " + event.source_id.slice(0, 8);
  const calendar = "Calendario del almacén · Andalucía Props";
  const title = event.title.replace(/[\r\n]+/g, " ");
  if (event.kind === "visit") {
    return {
      subject: "Recordatorio · " + title,
      text: [title, date, reference, calendar].join("\n"),
    };
  }
  const clock = event.at_time?.slice(0, 5);
  const hour = clock ? clock + " (hora de Madrid)" : "Hora por confirmar";
  const safeTitle = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return {
    subject: ["Recordatorio", title, date, clock].filter(Boolean).join(" · "),
    text: [title, date, hour, reference, calendar].join("\n"),
    html: `<html lang="es"><body style="font:16px/1.5 Arial,sans-serif;color:#20362a">
      <p>${calendar}</p><h1 style="font-size:22px">${safeTitle}</h1>
      <p>${date}<br><strong>${hour}</strong></p><p>${reference}</p>
    </body></html>`,
  };
}

export async function deliverOwnerReminders({ claim, current, send, finish }) {
  let sent = 0, failed = 0;
  for (const event of await claim()) {
    try {
      if (!(await current(event))) continue;
      const key = ["warehouse", event.source_id, event.kind, event.event_day, event.owner_id];
      if (event.kind !== "visit") key.push(event.at_time || "day");
      await send(event.email, key.join("/"), ownerReminderMessage(event));
      await finish(event);
      sent++;
    } catch { failed++; }
  }
  return { sent, failed };
}

export async function localReminders(pg, inbox, authorization, mail = {}) {
  const db = pg.getPgClient();
  await db.connect();
  try {
    await db.query("set role ap_mail_worker");
    async function sendLocal(to, subject, text) {
      const response = await fetch(inbox + "/api/v1/send", {
        method:"POST", headers:{"Content-Type":"application/json",Authorization:authorization},
        body: JSON.stringify({From:{Email:"almacen@andaluciaprops.local",Name:"Andalucía Props"},To:[{Email:to}],Subject:subject,Text:text}),
        signal:AbortSignal.timeout(10000),
      });
      if (!response.ok) throw Error("La bandeja local no ha aceptado el aviso.");
    }
    const requests = await deliverRequestMail({
      warehouse:"almacen@andaluciaprops.local",
      claim:async () => (await db.query("select public.claim_request_mail() mail")).rows.map(r=>r.mail),
      send:(_id,m)=>sendLocal(m.to,m.subject,m.text),
      finish:(id,claim)=>db.query("select public.finish_request_mail($1,$2,'local')",[id,claim]),
    });
    const calendar = await deliverReminders({
      claim: async () =>
        (await db.query("select * from public.claim_team_reminders()")).rows,
      current: async (e) =>
        (
          await db.query("select public.team_reminder_current($1,$2) ok", [
            e.id,
            e.version,
          ])
        ).rows[0].ok,
      send: (e, m) => sendLocal(e.email,m.subject,m.text),
      finish: (e) =>
        db.query("select public.finish_team_reminder($1,$2)", [
          e.id,
          e.version,
        ]),
    });
    const owners = mail.token && mail.from ? await deliverOwnerReminders({
      claim: async () => (await db.query("select source_id,kind,event_day::text,owner_id,claim,email,title,at_time from public.claim_owner_reminders()")).rows,
      current: async e => (await db.query("select public.owner_reminder_current($1,$2) ok",[e.claim,e.email])).rows[0].ok,
      send: (to,key,message) => sendResend(mail.token,mail.from,to,key,message),
      finish: e => db.query("select public.finish_owner_reminder($1)",[e.claim]),
    }) : { sent: 0, failed: 0 };
    return {sent:calendar.sent+requests.sent+owners.sent,failed:calendar.failed+requests.failed+owners.failed};
  } finally {
    await db.end();
  }
}
async function runRemote() {
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    MAIL_WORKER_TOKEN: key,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable,
    RESEND_API_KEY: token,
    MAIL_FROM: from,
  } = process.env;
  if (!url || !key || !publishable || !token || !from)
    throw Error(
      "Configura el servicio de correo y la conexión del trabajador.",
    );
  const db = createClient(url, publishable, {
    global: { headers: { Authorization: "Bearer " + key } },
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
    send: (e, m) => sendResend(token, from, e.email, "team-event/" + e.id + "/" + e.version, m),
    finish: (e) =>
      rpc("finish_team_reminder", { event_id: e.id, event_version: e.version }),
  });
  const owners = await deliverOwnerReminders({
    claim: () => rpc("claim_owner_reminders"),
    current: e => rpc("owner_reminder_current", {token:e.claim,recipient:e.email}),
    send: (to,key,message) => sendResend(token,from,to,key,message),
    finish: e => rpc("finish_owner_reminder",{token:e.claim}),
  });
  console.log("Avisos enviados:", result.sent + owners.sent, "Fallidos:", result.failed + owners.failed);
  if (result.failed || owners.failed) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  runRemote().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
