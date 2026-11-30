import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
// Process committed outbox rows. Resend's idempotency key also covers simultaneous workers.
async function main() {
  const required = z
    .object({
      NEXT_PUBLIC_SUPABASE_URL: z.url(),
      SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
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
      env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } },
    );
  const { data, error } = await db
    .from("notification_outbox")
    .select(
      "id,recipient,rental_requests(id,production,request_items(item_name,quantity,pickup,due),customers(email))",
    )
    .is("sent_at", null)
    .order("created_at")
    .limit(25);
  if (error) throw error;
  const entries = z
    .array(
      z.object({
        id: z.uuid(),
        recipient: z.enum(["customer", "warehouse"]),
        rental_requests: z.object({
          id: z.uuid(),
          production: z.string(),
          request_items: z.array(
            z.object({
              item_name: z.string(),
              quantity: z.number(),
              pickup: z.string(),
              due: z.string(),
            }),
          ),
          customers: z.object({ email: z.email() }),
        }),
      }),
    )
    .parse(data);
  for (const e of entries) {
    const r = e.rental_requests;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: "Bearer " + env.RESEND_API_KEY,
        "content-type": "application/json",
        "idempotency-key": "rental-request/" + e.id,
      },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [
          e.recipient === "customer" ? r.customers.email : env.WAREHOUSE_EMAIL,
        ],
        subject:
          e.recipient === "customer"
            ? "Hemos recibido tu selección · Andalucía Props"
            : "Nueva solicitud de presupuesto · Andalucía Props",
        text: [
          "Solicitud " + r.id,
          r.production,
          ...r.request_items.map(
            (i) =>
              `${i.quantity} × ${i.item_name} · Recogida ${i.pickup} · Devolución ${i.due}`,
          ),
          e.recipient === "customer"
            ? "Revisaremos las piezas y confirmaremos su disponibilidad."
            : "Consulta la solicitud en el panel de administración.",
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      console.error("Aviso pendiente", e.id, "HTTP", response.status);
      process.exitCode = 1;
      continue;
    }
    const saved = await db
      .from("notification_outbox")
      .update({ sent_at: new Date().toISOString() })
      .eq("id", e.id)
      .is("sent_at", null);
    if (saved.error) throw saved.error;
    console.log("Enviado", e.id);
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
