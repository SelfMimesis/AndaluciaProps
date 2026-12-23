import { spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { adminMailbox, activityRecipients } from "../mail-policy.mjs";
import { deliverRequestMail } from "../request-mail.mjs";
import {
  reminderMessage,
  ownerReminderMessage,
} from "../calendar-reminders.mjs";

const sender = "noreply@andaluciaprops.es";
const hash = (s) => createHash("sha256").update(s).digest("hex");
const mime = (s) => Buffer.from(s).toString("base64");
const privateDir = new URL("./private/", import.meta.url);
const file = (name) => new URL(name, privateDir);
const digest = (s) => Array.from(s.match(/.{1,16}/g)).join(" ");
export function mailArgs(
  message,
  key,
  recipient = adminMailbox,
  allowed = [adminMailbox],
) {
  if (
    !allowed.includes(recipient) ||
    !activityRecipients("evento", recipient, [
      { address: recipient, evento: true },
    ]).includes(recipient)
  )
    throw Error("Destino inválido");
  const subject = Array.from(message.subject.replace(/[\r\n]+/g, " ")).slice(
    0,
    160,
  );
  const parts = [];
  while (subject.length)
    parts.push("=?UTF-8?B?" + mime(subject.splice(0, 11).join("")) + "?=");
  const input = [
    "From: Andalucia Props <" + sender + ">",
    "To: " + recipient,
    "Date: " + new Date().toUTCString(),
    "Message-ID: <" + hash(key + recipient) + "@andaluciaprops.es>",
    "Subject: " + parts.join("\n "),
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    mime(message.text)
      .match(/.{1,76}/g)
      .join("\n"),
    "",
  ].join("\n");
  return { args: ["-i", "-f", sender, recipient], input };
}
function deliver(key, message, recipients = [adminMailbox]) {
  for (const recipient of recipients) {
    const marker = file(hash(key + recipient) + ".sent");
    if (existsSync(marker)) continue;
    const { args, input } = mailArgs(message, key, recipient, recipients);
    const r = spawnSync("/sbin/sendmail", args, {
      input,
      timeout: 20000,
      encoding: "utf8",
    });
    if (r.status !== 0) throw Error("El servidor no ha aceptado el mensaje.");
    writeFileSync(marker, new Date().toISOString(), {
      mode: 0o600,
      flag: "wx",
    });
  }
}
export async function processBatch(rpc, send, contacts = []) {
  const requests = await deliverRequestMail({
    warehouse: adminMailbox,
    claim: () => rpc("solicitudes"),
    send: (id, m) =>
      send("solicitud/" + id, { subject: m.subject, text: m.text }),
    finish: (ref, token) => rpc("solicitud_ok", { ref, token }),
  });
  let { sent, failed } = requests;
  for (const e of await rpc("eventos")) {
    const args = { ref: e.id, ver: e.version };
    try {
      if (!(await rpc("vigente", args))) continue;
      const targets = activityRecipients(e.kind, e.email, contacts);
      const id = "evento/" + e.id + "/" + e.version;
      await send(id, reminderMessage(e));
      if (targets.length > 1) {
        const title = {
          recogida: "Recogida",
          entrega: "Devolución",
          evento: "Cita",
        }[e.kind];
        await send(id, reminderMessage({ ...e, title }), targets.slice(1));
      }
      await rpc("evento_ok", args);
      sent++;
    } catch {
      failed++;
    }
  }
  for (const e of await rpc("movimientos")) {
    const args = { token: e.claim };
    try {
      if (!(await rpc("activo", args))) continue;
      await send(
        ["agenda", e.source_id, e.kind, e.event_day, e.at_time].join("/"),
        ownerReminderMessage(e),
      );
      await rpc("movimiento_ok", args);
      sent++;
    } catch {
      failed++;
    }
  }
  return { sent, failed };
}
async function main() {
  const action = process.argv[2];
  if (action === "init" && !existsSync(file("token")))
    writeFileSync(file("token"), randomBytes(32).toString("hex"), {
      flag: "wx",
      mode: 0o600,
    });
  const secret = readFileSync(file("token"), "utf8");
  if (!/^[a-f0-9]{64}$/.test(secret)) throw Error();
  if (action === "init") return console.log("SHA256", digest(hash(secret)));
  const { url, apikey } = JSON.parse(readFileSync(file("public.json"), "utf8"));
  if (
    !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) ||
    !apikey.startsWith("sb_publishable_")
  )
    throw Error();
  const rpc = async (op, args = {}) => {
    const r = await fetch(url + "/rest/v1/rpc/ap_avisos_cpanel", {
      method: "POST",
      redirect: "error",
      headers: {
        apikey,
        "x-ap-avisos": secret,
        "content-type": "application/json",
      },
      body: JSON.stringify({ op, ...args }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw Error("RPC " + op + " " + r.status);
    return r.json();
  };
  const mode = await rpc("estado");
  if (action === "check")
    return console.log("AVISOS_OK", mode.clientes ? "CONTACTOS" : "SOLO_ADMIN");
  if (action === "test" && mode.clientes === false) {
    deliver("prueba-inicial-2212", {
      subject: "Prueba de avisos · Andalucía Props",
      text: "Este es un mensaje de prueba de Andalucía Props. Los avisos de actividad están limitados al buzón de administración. No se ha realizado ninguna reserva.",
    });
    return console.log("PRUEBA_ACEPTADA");
  }
  if (action !== "run") throw Error();
  const contacts =
    mode.clientes === true
      ? JSON.parse(readFileSync(file("contactos.json"), "utf8"))
      : [];
  const result = await processBatch(rpc, deliver, contacts);
  writeFileSync(
    file("estado.json"),
    JSON.stringify({
      ...result,
      at: new Date(),
      clientes: mode.clientes === true,
    }),
    { mode: 0o600 },
  );
  if (result.sent || result.failed)
    console.log(new Date().toISOString(), result);
  if (result.failed) process.exitCode = 1;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch((e) => {
    console.error(
      /^RPC \w+ \d+$/.test(e.message)
        ? e.message
        : "Fallo del servicio de avisos",
    );
    process.exitCode = 1;
  });
