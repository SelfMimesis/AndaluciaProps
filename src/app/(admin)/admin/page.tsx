import Link from "next/link";
import { requireStaff } from "@/lib/supabase";
export default async function Dashboard() {
  const db = await requireStaff();
  const tables = ["products", "rental_requests", "reservations"] as const;
  const results = await Promise.all(
    tables.map((t) => db.from(t).select("id", { count: "exact", head: true })),
  );
  if (results.some((r) => r.error)) throw Error("Error al cargar el resumen");
  return (
    <>
      <p className="eyebrow">ALMACÉN</p>
      <h1>Resumen</h1>
      <dl className="specs">
        {["Productos", "Solicitudes", "Reservas"].map((n, i) => (
          <div key={n}>
            <dt>{n}</dt>
            <dd>{results[i].count}</dd>
          </div>
        ))}
      </dl>
      <Link href="/admin/productos/nuevo" className="darkbutton">
        Crear producto
      </Link>
    </>
  );
}
