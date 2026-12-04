import Link from "next/link";
import { ClipboardList, CalendarDays, Package } from "lucide-react";
import { requireStaff } from "@/lib/supabase";
import { day, labels, today } from "@/features/rental/desk";
export default async function Dashboard() {
  const db = await requireStaff();
  const [pending, bookings, objects, recent, alerts] = await Promise.all([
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
      .from("rental_requests")
      .select("id,production,pickup,due,status")
      .order("created_at", { ascending: false })
      .limit(6),
    db.rpc("security_alert_counts"),
  ]);
  if ([pending, bookings, objects, recent, alerts].some((r) => r.error))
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
      url: "/admin/calendario#reservas",
      icon: CalendarDays,
    },
    {
      name: "Piezas publicadas",
      n: objects.count,
      url: "/admin/productos",
      icon: Package,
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
      {alerts.data?.mail > 0 && <p className="notice" role="status">Correo pendiente de revisión: {alerts.data.mail} avisos de solicitudes. Comprueba el trabajador de correo.</p>}
      {alerts.data?.privileges > 0 && <p className="notice" role="status">Cambios de permisos de equipo en las últimas 24 horas: {alerts.data.privileges}. Revisa la auditoría si no los reconoces.</p>}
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
