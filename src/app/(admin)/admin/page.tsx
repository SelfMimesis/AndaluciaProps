import Link from "next/link";
import { ClipboardList, CalendarDays, Package, Tag } from "lucide-react";
import { requireStaff } from "@/lib/supabase";
import { day, labels, today } from "@/features/rental/desk";
export default async function Dashboard() {
  const db = await requireStaff();
  const [pending, bookings, objects, codes, recent] = await Promise.all([
    db
      .from("rental_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "received"),
    db
      .from("reservations")
      .select("id", { count: "exact", head: true })
      .in("status", ["confirmed", "delivered", "in_progress"])
      .gte("due", today()),
    db
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    db
      .from("discount_codes")
      .select("id", { count: "exact", head: true })
      .eq("active", true),
    db
      .from("rental_requests")
      .select("id,production,pickup,due,status")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);
  if ([pending, bookings, objects, codes, recent].some((r) => r.error))
    throw Error("No se pudo cargar el almacén.");
  const cards = [
    {
      name: "Solicitudes pendientes",
      n: pending.count,
      url: "/admin/solicitudes?estado=received",
      icon: ClipboardList,
    },
    {
      name: "Alquileres activos o previstos",
      n: bookings.count,
      url: "/admin/alquileres",
      icon: CalendarDays,
    },
    {
      name: "Piezas publicadas",
      n: objects.count,
      url: "/admin/productos",
      icon: Package,
    },
    {
      name: "Cupones activos",
      n: codes.count,
      url: "/admin/descuentos",
      icon: Tag,
    },
  ];
  return (
    <>
      <p className="eyebrow">Andalucía Props · Gestión</p>
      <div className="desk-title">
        <h1>Panel del almacén</h1>
        <Link className="darkbutton" href="/admin/productos/nuevo">
          + Añadir un prop
        </Link>
      </div>
      <div className="desk-stats">
        {cards.map((c) => (
          <Link href={c.url} key={c.name}>
            <c.icon size={21} />
            <b>{c.n ?? 0}</b>
            <span>{c.name} ↗</span>
          </Link>
        ))}
      </div>
      <section className="desk-section">
        <div className="desk-title">
          <h2>Últimas solicitudes</h2>
          <Link className="textlink" href="/admin/solicitudes">
            Ver todas ↗
          </Link>
        </div>
        {recent.data?.length ? (
          recent.data.map((r) => (
            <Link
              className="desk-row"
              key={r.id}
              href={"/admin/solicitudes/" + r.id}
            >
              <div>
                <strong>{r.production}</strong>
                <small>
                  {day(r.pickup)} — {day(r.due)}
                </small>
              </div>
              <span className="desk-badge">{labels[r.status]}</span>
            </Link>
          ))
        ) : (
          <p className="desk-empty">
            Las producciones aparecerán aquí cuando un cliente envíe su
            selección.
          </p>
        )}
      </section>
    </>
  );
}
