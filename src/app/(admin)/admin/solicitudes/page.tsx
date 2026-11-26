import { requireStaff } from "@/lib/supabase";
import { z } from "zod";
import Link from "next/link";
export default async function Requests({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const page = Math.max(1, Number((await searchParams).pagina) || 1);
  const { data, error, count } = await (
    await requireStaff()
  )
    .from("rental_requests")
    .select(
      "id,production,pickup,due,transport,notes,customers(email),request_items(quantity,products(name,sku))",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * 20, page * 20 - 1);
  if (error) throw Error("Error al leer solicitudes");
  const rows = z
    .array(
      z.object({
        id: z.string(),
        production: z.string(),
        pickup: z.string(),
        due: z.string(),
        transport: z.boolean(),
        notes: z.string().nullable(),
        customers: z.object({ email: z.string() }),
        request_items: z.array(
          z.object({
            quantity: z.number(),
            products: z.object({
              name: z.string(),
              sku: z.string().nullable(),
            }),
          }),
        ),
      }),
    )
    .parse(data);
  return (
    <>
      <h1>Solicitudes</h1>
      {!rows.length && <p>Todavía no hay solicitudes en esta página.</p>}
      {rows.map((r) => (
        <details key={r.id}>
          <summary>
            {r.production} · {r.pickup} – {r.due}
          </summary>
          <p>
            {r.customers.email} ·{" "}
            {r.transport ? "Transporte" : "Recogida en almacén"}
          </p>
          <p>{r.notes}</p>
          <ul>
            {r.request_items.map((i, n) => (
              <li key={n}>
                {i.quantity} × {i.products.name} · {i.products.sku}
              </li>
            ))}
          </ul>
        </details>
      ))}
      <div className="pagination">
        {page > 1 && <Link href={"?pagina=" + (page - 1)}>Anterior</Link>}
        {page * 20 < (count || 0) && (
          <Link href={"?pagina=" + (page + 1)}>Siguiente</Link>
        )}
      </div>
    </>
  );
}
