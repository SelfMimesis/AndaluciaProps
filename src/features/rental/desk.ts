import { redirect, notFound } from "next/navigation";
import { configured, database, requireStaff } from "@/lib/supabase";
import { z } from "zod";
export const labels: Record<string, string> = {
  received: "Pendiente",
  in_review: "En preparación",
  closed: "Reserva confirmada",
  rejected: "Rechazada",
  cancelled: "Cancelada",
  sent: "Pendiente de respuesta",
  accepted: "Aceptado",
  expired: "Caducado",
  confirmed: "Confirmada",
  delivered: "Entregada",
  in_progress: "En alquiler",
  returned: "Devuelta",
  completed: "Finalizada",
  draft: "Borrador",
};
export const money = (v: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(
    v,
  );
export const day = (v: string) =>
  new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(v.slice(0, 10) + "T12:00:00Z"));
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(
    new Date(),
  );
export async function clientSession(next = "cuenta") {
  if (!configured)
    redirect(next === "visita" ? "/acceso?next=visita" : "/acceso");
  const db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect(next === "visita" ? "/acceso?next=visita" : "/acceso");
  return { db, user };
}
const line = z.object({
  line_id: z.string(),
  pickup: z.string(),
  due: z.string(),
  product_id: z.string(),
  item_name: z.string(),
  item_sku: z.string().nullable(),
  quantity: z.number(),
});
const snapshot = z.object({
  pickup: z.string(),
  due: z.string(),
  subtotal: z.number(),
  total: z.number(),
  discount: z.number(),
  vat: z.number(),
  transport: z.number(),
  tax: z.number(),
  code: z.string().nullable(),
});
const offer = z.object({
  id: z.string(),
  status: z.string(),
  valid_until: z.string().nullable(),
  snapshot: snapshot.nullable(),
  quote_items: z.array(
    z.object({
      name: z.string(),
      quantity: z.number(),
      unit_price: z.number(),
      id: z.string(),
      pickup: z.string().nullable(),
      due: z.string().nullable(),
    }),
  ),
  reservations: z
    .array(z.object({ id: z.string(), status: z.string() }))
    .or(z.object({ id: z.string(), status: z.string() }).nullable())
    .transform((v) => (Array.isArray(v) ? v[0] : v)),
});
const ticketSchema = z.object({
  id: z.string(),
  kind: z.string(),
  production: z.string(),
  status: z.string(),
  pickup: z.string(),
  due: z.string(),
  transport: z.boolean(),
  notes: z.string().nullable(),
  requested_coupon: z.string().nullable(),
  customers: z.object({ email: z.string() }),
  request_items: z.array(line),
  quotes: z.array(offer),
});
export async function getTicket(id: string, staff: boolean, page: number) {
  if (!z.uuid().safeParse(id).success) notFound();
  const session = staff ? null : await clientSession(),
    db = session?.db ?? (await requireStaff());
  let query = db
    .from("rental_requests")
    .select(
      "id,kind,production,status,pickup,due,transport,notes,requested_coupon,customers!inner(email,user_id),request_items(line_id,pickup,due,product_id,item_name,item_sku,quantity),quotes(id,status,issued_at,valid_until,snapshot,quote_items(id,pickup,due,name,quantity,unit_price),reservations(id,status))",
    )
    .eq("id", id)
    .order("issued_at", { referencedTable: "quotes", ascending: false });
  if (session) query = query.eq("customers.user_id", session.user.id);
  const { data, error } = await query.maybeSingle();
  if (error) throw Error("No se pudo cargar la solicitud.");
  if (!data) notFound();
  const {
    data: messages,
    error: failed,
    count: messageCount,
  } = await db
    .from("request_messages")
    .select("id,staff,body,created_at", { count: "exact" })
    .eq("request_id", id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * 50, page * 50 - 1);
  if (failed) throw Error("No se pudo cargar la conversación.");
  const availability = new Map<string, number | null>();
  if (staff) {
    const stock = await db.rpc("request_line_availability", { ticket: id });
    if (stock.error) throw Error("No se pudo comprobar el inventario.");
    for (const entry of stock.data)
      availability.set(entry.line_id, entry.units_available);
  }
  return {
    r: ticketSchema.parse(data),
    messages: (messages ?? []).reverse(),
    messageCount: messageCount ?? 0,
    availability,
  };
}
const inboxEntry = z.object({
  id: z.string(),
  kind: z.string(),
  status: z.string(),
  pickup: z.string(),
  due: z.string(),
  last: z.object({ staff: z.boolean(), body: z.string() }).nullable(),
  offer_status: z.string().nullable(),
  valid_until: z.string().nullable(),
  booking_status: z.string().nullable(),
});
function requestState(r: z.infer<typeof inboxEntry>) {
  if (r.booking_status) return labels[r.booking_status];
  if (r.kind === "visit" && r.status === "closed") return "Cita confirmada";
  if (r.status === "in_review" && r.offer_status === "sent")
    return r.valid_until && r.valid_until < today()
      ? "Presupuesto caducado"
      : "Presupuesto enviado";
  if (r.status === "in_review" && r.offer_status === "accepted")
    return "Pendiente de confirmar reserva";
  return labels[r.status];
}
export async function getList(staff: boolean, page: number, status: string) {
  const db = staff ? await requireStaff() : (await clientSession()).db;
  const { data, count, error } = await db
    .rpc(
      "rental_project_inbox",
      {
        staff_view: staff,
        state_filter: [
          "received",
          "in_review",
          "closed",
          "rejected",
          "cancelled",
        ].includes(status)
          ? status
          : "",
      },
      { count: "exact" },
    )
    .range((page - 1) * 20, page * 20 - 1);
  if (error) throw Error("No se pudo cargar la bandeja.");
  const rows = z
    .array(
      z.object({
        group_id: z.string(),
        project_name: z.string(),
        email: z.string(),
        entries: z.array(
          inboxEntry.transform((r) => ({ ...r, state: requestState(r) })),
        ),
      }),
    )
    .parse(data);
  return { rows, count: count ?? 0 };
}
