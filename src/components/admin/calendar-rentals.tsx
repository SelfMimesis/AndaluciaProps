"use client";
import Link from "next/link";
import { day } from "@/features/rental/presentation";
import { StatusBadge } from "@/components/rental/status-badge";
import type { RentalGroups } from "@/features/calendar/rentals";
import type { CalendarProduct } from "@/features/calendar/model";
import { useEffect, useState } from "react";

export function RentalFilters({
  first,
  last,
  product,
  load,
}: {
  first: string;
  last: string;
  product: CalendarProduct | null;
  load: () => Promise<CalendarProduct[]>;
}) {
  const [products, setProducts] = useState<CalendarProduct[] | null>(null);
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [start, setStart] = useState(first);
  useEffect(() => {
    let active = true;
    load().then(
      (rows) => {
        if (active) setProducts(rows);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);
  return (
    <form className="cal-rental-filters" action="/admin/calendario">
      <label>
        Desde
        <input
          type="date"
          name="desde"
          required
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <label>
        Hasta
        <input
          type="date"
          name="hasta"
          min={start}
          required
          defaultValue={last}
        />
      </label>
      <label>
        Pieza de alquiler
        <select name="pieza" defaultValue={product?.id ?? ""}>
          <option value="">Todas las piezas</option>
          {(products ?? (product ? [product] : [])).map((p) => (
            <option key={p.id} value={p.id}>
              {p.sku ? p.sku + " · " : ""}
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <button>Consultar fechas</button>
      {failed && (
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            retry(attempt + 1);
          }}
        >
          Reintentar carga de piezas
        </button>
      )}
    </form>
  );
}

export function CalendarRentals({
  first,
  last,
  groups,
  count,
  page,
  onPage,
  loading,
  failed,
  product,
}: {
  first: string;
  last: string;
  groups: RentalGroups;
  count: number;
  page: number;
  onPage: (page: number) => void;
  loading: boolean;
  failed: boolean;
  product: CalendarProduct | null;
}) {
  return (
    <section
      id="reservas"
      className="cal-rentals"
      tabIndex={-1}
      aria-labelledby="cal-rentals-title"
      aria-busy={loading}
    >
      <h2 id="cal-rentals-title">Reservas del periodo</h2>
      <p>
        {day(first)}
        {first !== last && " — " + day(last)}
        {product && <span className="piece-name" title={product.name}>{product.name}</span>}
      </p>
      {groups.map((g) => (
        <section key={g.group_id} className="project-group">
          <h3>{g.project_name}</h3>
          {g.email && <small>{g.email}</small>}
          {g.entries.map((r) => (
            <article key={r.id} className="desk-section">
              <StatusBadge status={r.status} />{" "}
              <strong>Reserva · {r.id.slice(0, 8)}</strong>
              {!g.email && r.email && <div dir="auto" translate="no">{r.email}</div>}
              {r.items.map((i) => (
                <p key={[i.product_id, i.pickup, i.due].join("/")}>
                  <span className="piece-name" title={i.name}>{i.quantity} × {i.name}</span>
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
      {!groups.length && (
        <p role="status">
          {failed
            ? "No se pudieron cargar las reservas."
            : loading
              ? "Consultando reservas…"
              : "No hay reservas que coincidan con estas fechas y pieza."}
        </p>
      )}
      {(page > 1 || page * 50 < count) && (
        <div className="pagination">
          {page > 1 && (
            <button onClick={() => onPage(page - 1)}>Anterior</button>
          )}
          {page * 50 < count && (
            <button onClick={() => onPage(page + 1)}>Siguiente</button>
          )}
        </div>
      )}
    </section>
  );
}
