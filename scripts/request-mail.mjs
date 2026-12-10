import { z } from "zod";

const notice = z.object({
  id: z.uuid(),
  claim_id: z.uuid(),
  recipient: z.enum(["customer", "warehouse"]),
  rental_requests: z.object({
    id: z.uuid(),
    production: z.string(),
    customers: z.object({ email: z.email() }),
    request_items: z.array(
      z.object({
        item_name: z.string(),
        quantity: z.number(),
        pickup: z.string(),
        due: z.string(),
      }),
    ),
  }),
});

export async function deliverRequestMail({ claim, send, finish, warehouse }) {
  const rows = await claim();
  let failed = 0,
    sent = 0;
  for (const raw of rows) {
    try {
      const row = notice.parse(raw),
        request = row.rental_requests,
        customer = row.recipient === "customer";
      await send(row.id, {
        to: customer ? request.customers.email : warehouse,
        subject: customer
          ? "Hemos recibido tu selección · Andalucía Props"
          : "Nueva solicitud de presupuesto · Andalucía Props",
        text: [
          "Solicitud " + request.id,
          request.production,
          ...request.request_items.map(
            (i) =>
              i.quantity +
              " × " +
              i.item_name +
              " · Recogida " +
              i.pickup +
              " · Devolución " +
              i.due,
          ),
          customer
            ? "Revisaremos las piezas y confirmaremos su disponibilidad."
            : "Consulta la solicitud en el panel de administración.",
        ].join("\n"),
      });
      await finish(row.id, row.claim_id);
      sent++;
    } catch {
      console.warn(
        "Aviso de solicitud pendiente",
        z.uuid().safeParse(raw?.id).success ? raw.id : "sin referencia",
      );
      failed++;
    }
  }
  return { sent, failed };
}
