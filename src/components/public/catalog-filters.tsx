"use client";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { catalogUrl, toggleChoice, type Query } from "@/features/catalog/model";
import { todayInMadrid } from "@/features/catalog/availability";
import { swatch } from "@/features/catalog/colors";
import s from "./catalog.module.css";

export function FilterRail({
  children,
  count,
  total,
}: {
  children: ReactNode;
  count: number;
  total: number;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <aside className={s.rail}>
      <button
        type="button"
        className={s.mobileToggle}
        aria-controls={id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={16} /> Filtros{" "}
        {count > 0 && <span>({count})</span>} <ChevronDown size={14} />
      </button>
      <div id={id} className={s.filterBody} data-open={open}>
        {children}
        <button
          className={s.showResults}
          type="button"
          onClick={() => setOpen(false)}
        >
          Ver {total} {total === 1 ? "pieza" : "piezas"}
        </button>
      </div>
    </aside>
  );
}
export function FilterGroup({
  label,
  children,
  open = true,
}: {
  label: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className={s.group} open={open}>
      <summary>
        {label}
        <ChevronDown size={14} />
      </summary>
      {children}
    </details>
  );
}
export function Choices({
  q,
  group,
  values,
}: {
  q: Query;
  group: string | null;
  values: string[];
}) {
  const colorGroup = group?.toLocaleLowerCase("es") === "color";
  const selected = group === null ? q.tags : q.facets[group] || [];
  return (
    <div className={colorGroup ? s.palette : s.choices}>
      {values.map((v) => (
        <Link
          key={v}
          prefetch={false}
          href={toggleChoice(q, group, v)}
          scroll={false}
          className={s.choice}
          data-selected={selected.includes(v)}
          aria-label={
            (selected.includes(v) ? "Quitar " : "Filtrar por ") +
            (group || "etiqueta") +
            ": " +
            v
          }
        >
          {colorGroup && swatch(v) && (
            <i className={s.swatch} style={{ backgroundColor: swatch(v) }} />
          )}
          {v}
          {selected.includes(v) && <Check size={12} />}
        </Link>
      ))}
    </div>
  );
}
export function HiddenQuery({ q, omit }: { q: Query; omit: string[] }) {
  const url = new URL(catalogUrl(q), "http://localhost");
  return [...url.searchParams]
    .filter(([k]) => k !== "pagina" && !omit.includes(k))
    .map(([k, v]) => (
      <input key={JSON.stringify([k, v])} type="hidden" name={k} value={v} />
    ));
}
export function DateFilter({ q }: { q: Query }) {
  const [start, setStart] = useState(q.pickup);
  return (
    <form action="/catalogo" className={s.dateForm}>
      <HiddenQuery q={q} omit={["recogida", "devolucion"]} />
      <label>
        Recogida
        <input
          type="date"
          name="recogida"
          value={start}
          min={todayInMadrid()}
          required
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <label>
        Devolución
        <input
          type="date"
          name="devolucion"
          min={start || todayInMadrid()}
          defaultValue={q.due}
          required
        />
      </label>
      <small>
        Piezas con al menos una unidad verificada disponible durante todo el
        periodo.
      </small>
      <button type="submit">Aplicar fechas</button>
    </form>
  );
}
export function Sort({ q }: { q: Query }) {
  return (
    <form action="/catalogo" className={s.sort}>
      <HiddenQuery q={q} omit={["orden"]} />
      <label>
        Ordenar
        <select
          name="orden"
          defaultValue={q.sort === "name" ? "nombre" : ""}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        >
          <option value="">Más recientes</option>
          <option value="nombre">Nombre A–Z</option>
        </select>
      </label>
      <noscript>
        <button>Ordenar</button>
      </noscript>
    </form>
  );
}
