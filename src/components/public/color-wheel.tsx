"use client";

import Link from "next/link";
import { useRef } from "react";
import { swatch } from "@/features/catalog/colors";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { normalize, toggleChoice, type Query } from "@/features/catalog/model";
import s from "./catalog.module.css";

const neutrals = ["Negro", "Antracita", "Gris", "Arena", "Gris perla", "Blanco"];
const metals = {
  plateado: "linear-gradient(130deg,#777c7d,#f2f3f1 46%,#858b8c 76%)",
  dorado: "linear-gradient(130deg,#907033,#f6dda0 46%,#aa8135 76%)",
  nacar: "linear-gradient(130deg,#91bcc7,#fff 44%,#afd8df 73%,#eaf6f5)",
  cobre: "linear-gradient(130deg,#875643,#eab99c 46%,#a56b51 76%)",
};

const rim = [
  "#f25450",
  "#ffae46",
  "#f5ed4b",
  "#76ef5c",
  "#44e8ae",
  "#53dcec",
  "#516de8",
  "#995ce8",
  "#f06cae",
];
function wheelColor(x: number, y: number) {
  const phase = ((Math.atan2(y, x) / (Math.PI * 2) + 1.5) % 1) * rim.length;
  const radius = Math.min(1, Math.hypot(x, y));
  const index = Math.floor(phase),
    fraction = phase - index;
  const channel = (hex: string, k: number) =>
    parseInt(hex.slice(1 + 2 * k, 3 + 2 * k), 16);
  return (
    "#" +
    [0, 1, 2]
      .map((k) => {
        const edge =
          channel(rim[index], k) * (1 - fraction) +
          channel(rim[(index + 1) % rim.length], k) * fraction;
        return Math.round(channel("#fffdfa", k) * (1 - radius) + edge * radius)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}
export function SelectedColor({ q }: { q: Query }) {
  const value = q.facets.Color?.at(-1);
  if (!value) return null;
  return (
    <div className={s.selectedColor} aria-live="polite">
      <i
        style={{
          background:
            metals[normalize(value) as keyof typeof metals] ?? swatch(value),
        }}
        aria-hidden="true"
      />
      <span>
        Color seleccionado <small>{value}</small>
      </span>
      <Link
        scroll={false}
        prefetch={false}
        href={toggleChoice(q, "Color", value)}
        aria-label="Quitar color seleccionado"
      >
        <X size={14} />
      </Link>
    </div>
  );
}
export function ColorWheel({
  q,
  group,
  values,
}: {
  q: Query;
  group: string;
  values: string[];
}) {
  const router = useRouter();
  const selectRef = useRef<HTMLSelectElement>(null);

  const names = new Map(values.map((value) => [normalize(value), value]));
  const selected = q.facets[group] || [];
  const label = (name: string) =>
    (selected.includes(name) ? "Quitar " : "Filtrar por ") +
    group +
    ": " +
    name;
  const samples = (palette: string[]) => (
    <div className={s.samples}>
      {palette.map((key) => {
        const name = names.get(normalize(key)) ?? key;
        return (
            <Link
              key={key}
              replace
              href={toggleChoice(q, group, name)}
              scroll={false}
              prefetch={false}
              aria-label={label(name)}
              title={name}
              data-selected={selected.includes(name)}
            >
              <span
                aria-hidden="true"
                style={{ background: metals[normalize(key) as keyof typeof metals] ?? swatch(key) }}
              />
            </Link>
        );
      })}
    </div>
  );

  return (
    <div className={s.colorPicker}>
      <button
        type="button"
        className={s.wheel}
        aria-label="Rueda de color"
        title="Seleccionar un tono"
        onClick={(event) => {
          if (!event.detail) {
            selectRef.current?.focus();
            return;
          }
          const rect = event.currentTarget.getBoundingClientRect();
          const color = wheelColor(
            (2 * (event.clientX - rect.left)) / rect.width - 1,
            (2 * (event.clientY - rect.top)) / rect.height - 1,
          );
          router.replace(toggleChoice(q, group, color), { scroll: false });
        }}
      />
      {samples(neutrals)}
      {samples(["Plateado", "Dorado", "Nácar", "Cobre"])}
      <select
        ref={selectRef}
        aria-label="Elegir color por nombre"
        value={
          selected.length && values.includes(selected[0]) ? selected[0] : ""
        }
        onChange={(event) => {
          if (event.target.value)
            router.replace(toggleChoice(q, group, event.target.value), {
              scroll: false,
            });
        }}
      >
        <option value="">Elegir por nombre</option>
        {values.map((name) => (
          <option key={name} value={name}>
            {selected.includes(name) ? "✓ " : ""}
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}
