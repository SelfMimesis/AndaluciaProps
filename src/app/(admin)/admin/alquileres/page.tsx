import Link from "next/link";
import { requireStaff } from "@/lib/supabase";
import { day, labels, today } from "@/features/rental/desk";
import { z } from "zod";
const groupsSchema = z.array(
  z.object({
    group_id: z.string(),
    project_name: z.string(),
    email: z.string().nullable(),
    entries: z.array(
      z.object({
        id: z.string(),
        status: z.string(),
        request_id: z.string().nullable(),
        items: z.array(
          z.object({
            product_id: z.string(),
            name: z.string(),
            quantity: z.number(),
            pickup: z.string(),
            due: z.string(),
          }),
        ),
      }),
    ),
  }),
);
export default async function Rentals({
  searchParams,
}: {
  searchParams: Promise<{
    desde?: string;
    hasta?: string;
    pieza?: string;
    pagina?: string;
  }>;
}) {
  const p = await searchParams,
    first = z.iso.date().safeParse(p.desde),
    last = z.iso.date().safeParse(p.hasta),
    start = first.success ? first.data : today().slice(0, 7) + "-01";
  const monthEnd = new Date(
    Date.UTC(Number(start.slice(0, 4)), Number(start.slice(5, 7)), 0),
  )
    .toISOString()
    .slice(0, 10);
  const end = last.success && last.data >= start ? last.data : monthEnd,
    page = Math.max(1, parseInt(p.pagina || "1") || 1),
    product = z.uuid().safeParse(p.pieza),
    db = await requireStaff();
  const { data: products, error: pe } = await db
    .from("products")
    .select("id,name,sku")
    .order("name")
    .limit(1000);
  if (pe) throw Error("No se pudieron cargar las piezas.");
  const { data, error, count } = await db
    .rpc(
      "rental_project_agenda",
      {
        first_day: start,
        last_day: end,
        prop: product.success ? product.data : null,
      },
      { count: "exact" },
    )
    .range((page - 1) * 50, page * 50 - 1);
  if (error) throw Error("No se pudieron cargar los alquileres.");
  const days = (Date.parse(end) - Date.parse(start)) / 86400000;
  const calendar =
    days >= 0 && days <= 62
      ? await db.rpc("agenda_days", {
          first_day: start,
          last_day: end,
          prop: product.success ? product.data : null,
        })
      : null;
  if (calendar?.error) throw Error("No se pudo cargar la ocupación.");
  const shiftMonth = (delta: number) => {
    const d = new Date(start + "T12:00:00Z");
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + delta);
    return (
      "?desde=" +
      d.toISOString().slice(0, 10) +
      "&pieza=" +
      (product.success ? product.data : "")
    );
  };
  const rows = groupsSchema.parse(data),
    pageUrl = (n: number) =>
      "?" +
      new URLSearchParams({
        desde: start,
        hasta: end,
        pieza: p.pieza || "",
        pagina: String(n),
      });
  return (
    <>
      <p className="eyebrow">Disponibilidad</p>
      <div className="desk-title"><h1>Agenda de alquileres</h1><Link className="textlink" href="/admin/calendario">Calendario del equipo ↗</Link></div>
      <form className="desk-filters">
        <label>
          Desde
          <input type="date" name="desde" defaultValue={start} />
        </label>
        <label>
          Hasta
          <input type="date" name="hasta" defaultValue={end} />
        </label>
        <label>
          Pieza
          <select name="pieza" defaultValue={p.pieza || ""}>
            <option value="">Todas las piezas</option>
            {products?.map((x) => (
              <option key={x.id} value={x.id}>
                {x.sku || x.name} · {x.name}
              </option>
            ))}
          </select>
        </label>
        <button className="darkbutton">Consultar fechas</button>
      </form>
      <div className="desk-title">
        <h2>
          {day(start)} — {day(end)}
        </h2>
        <div className="desk-tools">
          <Link className="textlink" href={shiftMonth(-1)}>
            ← Mes anterior
          </Link>
          <Link className="textlink" href={shiftMonth(1)}>
            Mes siguiente →
          </Link>
        </div>
      </div>
      {calendar?.data && (
        <section aria-label="Calendario de unidades comprometidas">
          <p>Unidades comprometidas por alquiler o bloqueo en cada día.</p>
          <div className="booking-calendar">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((x) => (
              <b key={x}>{x}</b>
            ))}
            {(calendar.data as { day: string; units: number }[]).map((d, i) => (
              <Link
                key={d.day}
                href={
                  "?desde=" +
                  d.day +
                  "&hasta=" +
                  d.day +
                  "&pieza=" +
                  (product.success ? product.data : "")
                }
                className={d.units ? "occupied" : ""}
                style={
                  !i
                    ? {
                        gridColumnStart:
                          ((new Date(d.day + "T12:00:00Z").getUTCDay() + 6) %
                            7) +
                          1,
                      }
                    : undefined
                }
                aria-label={
                  day(d.day) + ", " + d.units + " unidades comprometidas"
                }
              >
                <span>{Number(d.day.slice(-2))}</span>
                {d.units > 0 && (
                  <strong>
                    {d.units} <small>ud.</small>
                  </strong>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}
      {!rows.length && (
        <p className="desk-empty">
          No hay alquileres que coincidan con estas fechas y pieza.
        </p>
      )}
      {rows.map((group) => (
        <section key={group.group_id} className="project-group">
          <h3>{group.project_name}</h3>
          {group.email && <small>{group.email}</small>}
          {group.entries.map((r) => (
            <article key={r.id} className="desk-section">
              <span className="desk-badge">{labels[r.status]}</span>{" "}
              <strong>Reserva · {r.id.slice(0, 8)}</strong>
              {r.items.map((i) => (
                <p key={[i.product_id, i.pickup, i.due].join("/")}>
                  {i.quantity} × {i.name}
                  <small className="period-note">
                    {day(i.pickup)} — {day(i.due)}
                  </small>
                </p>
              ))}
              {r.request_id && (
                <Link
                  className="textlink"
                  href={"/admin/solicitudes/" + r.request_id}
                >
                  Abrir solicitud ↗
                </Link>
              )}
            </article>
          ))}
        </section>
      ))}
      <div className="pagination">
        {page > 1 && <Link href={pageUrl(page - 1)}>Anterior</Link>}
        {page * 50 < (count || 0) && (
          <Link href={pageUrl(page + 1)}>Siguiente</Link>
        )}
      </div>
    </>
  );
}
