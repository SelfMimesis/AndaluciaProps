import { createClient } from "@supabase/supabase-js";
import { deliverRequestMail } from "./request-mail.mjs";
import { adminMailbox } from "./mail-policy.mjs";
import { z } from "zod";
// Process committed outbox rows. Resend's idempotency key also covers simultaneous workers.
async function main() {
  const required = z
    .object({
      NEXT_PUBLIC_SUPABASE_URL: z.url(),
      MAIL_WORKER_TOKEN: z.string().min(1),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
      RESEND_API_KEY: z.string().min(1),
      MAIL_FROM: z.string().min(1),
      WAREHOUSE_EMAIL: z.email(),
    })
    .safeParse(process.env);
  if (!required.success)
    throw Error(
      "Configura Supabase y los tres ajustes de correo en el entorno del trabajador.",
    );
  const env = required.data,
    db = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        global: {
          headers: { Authorization: "Bearer " + env.MAIL_WORKER_TOKEN },
        },
        auth: { persistSession: false },
      },
    );
  const result = await deliverRequestMail({
    warehouse: env.WAREHOUSE_EMAIL,
    claim: async () => {
      const { data, error } = await db.rpc("claim_request_mail");
      if (error) throw Error("No se pudo consultar la cola de correo.");
      return data;
    },
    send: async (
      id: string,
      message: { to: string; subject: string; text: string },
    ) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: "Bearer " + env.RESEND_API_KEY,
          "content-type": "application/json",
          "idempotency-key": "rental-request/" + id,
        },
        body: JSON.stringify({
          ...message,
          from: env.MAIL_FROM,
          to: [adminMailbox],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error("Entrega pendiente.");
    },
    finish: async (entry: string, claim: string) => {
      const { error } = await db.rpc("finish_request_mail", { entry, claim });
      if (error) throw Error("No se pudo confirmar la entrega.");
    },
  });
  console.log("Avisos enviados:", result.sent, "Pendientes:", result.failed);
  if (result.failed) process.exitCode = 1;
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
