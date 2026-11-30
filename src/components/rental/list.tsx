import Link from "next/link";
import { getList, day, labels } from "@/features/rental/desk";
export async function RequestList({
  staff,
  params,
}: {
  staff: boolean;
  params: { pagina?: string; estado?: string };
}) {
  const page = Math.max(1, Math.min(100000, Number(params.pagina) || 1)),
    status = params.estado || "",
    { rows, count } = await getList(staff, page, status);
  const base = staff ? "/admin/solicitudes/" : "/cuenta/solicitudes/",
    url = (p: number) =>
      "?" + new URLSearchParams({ pagina: String(p), estado: status });
  return (
    <>
      <form className="desk-filters">
        <label>
          Estado
          <select name="estado" defaultValue={status}>
            <option value="">Todos los estados</option>
            {["received", "in_review", "closed", "rejected", "cancelled"].map(
              (s) => (
                <option value={s} key={s}>
                  {labels[s]}
                </option>
              ),
            )}
          </select>
        </label>
        <button className="lightbutton">Filtrar</button>
      </form>
      <div className="desk-list">
        {rows.map((group) => (
          <section className="project-group" key={group.group_id}>
            <h2>{group.project_name}</h2>
            {staff && <small>{group.email}</small>}
            {group.entries.map((r) => (
              <Link className="desk-row" href={base + r.id} key={r.id}>
                <div>
                  <strong>
                    {r.kind === "visit" ? "Cita" : "Solicitud"} ·{" "}
                    {r.id.slice(0, 8)}
                  </strong>
                  <small>
                    {day(r.pickup)} — {day(r.due)}
                  </small>
                  {r.last && (
                    <small className="desk-preview">
                      {r.last.staff ? "Almacén" : "Cliente"} · {r.last.body}
                    </small>
                  )}
                </div>
                <span className="desk-badge">{r.state}</span>
                <span aria-hidden="true">↗</span>
              </Link>
            ))}
          </section>
        ))}
        {!rows.length && (
          <p className="desk-empty">
            {status
              ? "No hay solicitudes con este estado."
              : staff
                ? "Las solicitudes enviadas desde la selección aparecerán aquí."
                : "Todavía no has enviado ninguna solicitud."}
          </p>
        )}
      </div>
      <div className="pagination">
        {page > 1 && <Link href={url(page - 1)}>Anterior</Link>}
        {page * 20 < count && <Link href={url(page + 1)}>Siguiente</Link>}
      </div>
    </>
  );
}
