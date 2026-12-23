"use client";
import { useEffect, useId, useMemo, useState } from "react";
import { useLanguage } from "@/features/i18n/client";
import { interfaceText } from "@/features/i18n/interface";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  calendarLabels,
  mondayOffset,
  monthDays,
  shiftMonth,
  type DayStatus,
} from "@/features/catalog/availability";
import styles from "./availability.module.css";

export function availabilityUrl(
  slug: string,
  units: number,
  from: string,
  to: string,
  view: "month" | "range",
) {
  return (
    "/api/disponibilidad/" +
    encodeURIComponent(slug) +
    "?" +
    new URLSearchParams({ units: String(units), from, to, view })
  );
}
export async function readAvailability(
  url: string,
  signal?: AbortSignal,
): Promise<DayStatus[]> {
  const response = await fetch(url, { cache: "no-store", signal });
  if (!response.ok)
    throw new Error("Disponibilidad temporalmente inaccesible.");
  return response.json();
}
function useAvailability(url: string | null, attempt: number) {
  const [result, setResult] = useState<{
    url: string;
    attempt: number;
    rows: DayStatus[] | null;
  }>();
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    readAvailability(url, controller.signal).then(
      (rows) => {
        if (!controller.signal.aborted) setResult({ url, attempt, rows });
      },
      () => {
        if (!controller.signal.aborted) setResult({ url, attempt, rows: null });
      },
    );
    return () => controller.abort();
  }, [url, attempt]);
  return result && result.url === url && result.attempt === attempt
    ? result.rows
    : undefined;
}

const labels = {
  available: "Disponible",
  unavailable: "Sin disponibilidad",
  unknown: "Por confirmar",
} as const;
const rangeMessages = {
  available: "Hay disponibilidad para todo el intervalo.",
  unavailable: "Faltan unidades en el intervalo elegido. Prueba otras fechas.",
  unknown: "El almacén confirmará estas fechas al revisar tu solicitud.",
} as const;
export function AvailabilityCalendar({
  slug,
  units,
  today,
  pickup,
  due,
  onDates,
  disabled,
  revision,
  onRefresh,
}: {
  slug: string;
  units: number;
  today: string;
  pickup: string;
  due: string;
  onDates: (pickup: string, due: string) => void;
  disabled: boolean;
  revision: number;
  onRefresh: () => void;
}) {
  const currentMonth = today.slice(0, 7);
  const lang = useLanguage();
  const monthId = useId();
  const { monthTitle, dayTitle, weekdays, dayNumber } = useMemo(() => calendarLabels(lang), [lang]);
  const [month, setMonth] = useState(
    /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(pickup) && pickup >= today
      ? pickup.slice(0, 7)
      : currentMonth,
  );
  const days = monthDays(month);
  const leadingDays = mondayOffset(month);
  const trailingDays = (7 - (leadingDays + days.length) % 7) % 7;
  const validUnits = Number.isInteger(units) && units >= 1 && units <= 9999;
  const rows = useAvailability(
    validUnits
      ? availabilityUrl(slug, units, days[0], days[days.length - 1], "month")
      : null,
    revision,
  );
  const validRange = validUnits && pickup >= today && due >= pickup;
  const range = useAvailability(
    validRange ? availabilityUrl(slug, units, pickup, due, "range") : null,
    revision,
  );
  const states = new Map(rows?.map(({ day, state }) => [day, state]));
  const showUnknown = rows?.some(({state}) => state === "unknown") || range?.[0]?.state === "unknown";
  const choosingEnd = !!pickup && !due;
  function select(day: string) {
    if (choosingEnd && day >= pickup) onDates(pickup, day);
    else onDates(day, "");
  }
  function goToDate(day: string) {
    if (day >= today && /^\d{4}-\d{2}-\d{2}$/.test(day))
      setMonth(day.slice(0, 7));
  }
  function hint() {
    if (!validUnits) return "Indica una cantidad de unidades válida.";
    if (rows === null || range === null)
      return "No se ha podido consultar la disponibilidad.";
    if (pickup && pickup < today)
      return "La recogida debe ser hoy o posterior.";
    if (range?.[0]) return rangeMessages[range[0].state];
    if (validRange) return "Comprobando el intervalo…";
    if (choosingEnd) return "Elige el día de devolución.";
    if (rows?.length && rows.every((r) => r.state === "unknown"))
      return "El almacén confirmará la cantidad solicitada.";
    return "Elige la recogida y después la devolución.";
  }
  return (
    <>
      <div className={styles.monthBar}>
        <button
          type="button"
          aria-label="Mes anterior"
          disabled={month <= currentMonth || disabled}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft size={17} />
        </button>
        <span id={monthId} translate="no" aria-live="polite">{monthTitle(month)}</span>
        <button
          type="button"
          aria-label="Mes siguiente"
          disabled={month === "9999-12" || disabled}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRight size={17} />
        </button>
      </div>
      <div
        className={styles.grid}
        role="group"
        aria-labelledby={monthId}
        aria-busy={validUnits && rows === undefined}
      >
        {weekdays.map((d, index) => (
          <span className={styles.weekday} translate="no" aria-hidden="true" key={index}>
            {d}
          </span>
        ))}
        {Array.from({ length: leadingDays }, (_, i) => <span key={`before-${i}`} className={styles.emptyDay} aria-hidden="true" />)}
        {days.map((day, i) => {
          const past = day < today;
          const state = states.get(day);
          const label = past ? "Fecha pasada" : state ? labels[state] : "Sin consultar";
          const localizedState = lang === "es" ? label : interfaceText(label, lang) ?? label;
          const endpoint = day === pickup || day === due;
          const selected = endpoint || (!!pickup && day > pickup && day < due);
          return (
            <button
              key={day}
              type="button"
              className={styles.day}
              data-state={past ? "past" : state || "loading"}
              data-selected={selected}
              data-edge={endpoint}
              translate="no"
              title={localizedState}
              aria-label={dayTitle(day) + ", " + localizedState}
              aria-current={day === today ? "date" : undefined}
              aria-pressed={selected}
              disabled={disabled || past || !state || state === "unavailable"}
              onClick={() => select(day)}
            >
              {dayNumber(i + 1)}
            </button>
          );
        })}
        {Array.from({ length: trailingDays }, (_, i) => <span key={`after-${i}`} className={styles.emptyDay} aria-hidden="true" />)}
      </div>
      <ul className={styles.legend} aria-label="Leyenda de disponibilidad">
        {Object.entries(labels).filter(([state]) => state !== "unknown" || showUnknown).map(([state, label]) => (
          <li key={state}>
            <i data-state={state} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
      <div className={styles.dates}>
        <label>
          Recogida
          <input
            type="date"
            name="pickup"
            min={today}
            max="9999-12-31"
            value={pickup}
            disabled={disabled}
            onChange={(e) => {
              const next = e.target.value;
              onDates(next, next && due >= next ? due : "");
              goToDate(next);
            }}
          />
        </label>
        <label>
          Devolución
          <input
            type="date"
            name="due"
            min={pickup || today}
            max="9999-12-31"
            value={due}
            disabled={disabled}
            onChange={(e) => {
              const next = e.target.value;
              onDates(pickup, next);
              goToDate(next);
            }}
          />
        </label>
      </div>
      <p className={styles.hint} role="status">
        {hint()}{" "}
        {(rows === null || range === null) && (
          <button type="button" onClick={onRefresh}>
            Reintentar
          </button>
        )}
      </p>
    </>
  );
}
