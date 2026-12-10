"use client";
import Link from "next/link";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { catalogUrl, toggleChoice, type Query } from "@/features/catalog/model";
import { todayInMadrid } from "@/features/catalog/availability";
import { ColorWheel } from "./color-wheel";
import s from "./catalog.module.css";

const Accordion = createContext<{
  active: string | null;
  toggle: (label: string) => void;
} | null>(null);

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
  const rail = useRef<HTMLElement>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState<string | null>("Categorías");
  function closePanel() {
    setOpen(false);
    toggleButton.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!rail.current?.contains(event.target as Node)) setOpen(false);
    }
    const mobile = matchMedia("(max-width: 760px)");
    function resize() {
      if (!mobile.matches) setOpen(false);
    }
    document.addEventListener("pointerdown", outside, true);
    mobile.addEventListener("change", resize);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      mobile.removeEventListener("change", resize);
    };
  }, [open]);
  return (
    <aside ref={rail} className={s.rail}
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          closePanel();
        }
      }}>
      <button
        ref={toggleButton}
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
        <Accordion.Provider
          value={{
            active,
            toggle: (label) =>
              setActive((current) => (current === label ? null : label)),
          }}
        >
          {children}
        </Accordion.Provider>
        <button
          className={s.showResults}
          type="button"
          onClick={closePanel}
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
}: {
  label: string;
  children: ReactNode;
}) {
  const accordion = useContext(Accordion);
  return (
    <details
      className={s.group}
      data-filter-group
      open={accordion?.active === label}
    >
      <summary
        onClick={(event) => {
          if (accordion) {
            event.preventDefault();
            accordion.toggle(label);
          }
        }}
      >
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
  if (group?.toLocaleLowerCase("es") === "color")
    return <ColorWheel q={q} group={group} values={values} />;
  const selected = group === null ? q.tags : q.facets[group] || [];
  return (
    <div className={s.choices}>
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
  if(q.facets.Color?.length) return <span className={s.sort}>Por similitud de color</span>;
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
