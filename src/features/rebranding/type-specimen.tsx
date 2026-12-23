import { useState, type CSSProperties } from "react";
import { RotateCcw } from "lucide-react";
import { seasonFaces } from "./season-reference";

const phrases = [
  "Andalucía Props",
  "d c s",
  "Construcción y realización de decorados",
  "Vestuario y caracterización",
  "Alquiler de atrezo",
  "Cuaderno de escenografía",
  "Taller de Utrera",
  "Cine, teatro y televisión",
  "Una colección de objetos con historia",
  "El arte de construir otros mundos",
  "The art of building other worlds",
];

const sliders = [
  ["size", "Tamaño", 14, 170, 1, "px"],
  ["weight", "Peso", 200, 800, 1, ""],
  ["optical", "Tamaño óptico", 6, 72, 1, ""],
  ["leading", "Interlineado", 0.8, 1.8, 0.01, ""],
  ["tracking", "Interletraje", -0.08, 0.14, 0.001, "em"],
  ["width", "Ancho de columna", 110, 720, 1, "px"],
] as const;

const defaults = {
  copy: phrases[0],
  size: null as number | null,
  weight: 400,
  optical: 48,
  leading: 1.04,
  tracking: 0,
  width: 440,
  paper: "#eae5da",
  ink: "#172e28",
  italic: false,
};

const seasonRules = seasonFaces
  .map(
    ({ file, weight, style }) =>
      `@font-face{font-family:SeasonReference;src:url("/admin/identidad/recursos/${file}") format("woff2");font-weight:${weight};font-style:${style};font-display:swap}`,
  )
  .join("\n");

export function TypeSpecimen({
  hasSeason,
  compact,
}: {
  hasSeason: boolean;
  compact: boolean;
}) {
  const initial = {
    ...defaults,
    reference: hasSeason ? "season" : "newsreader",
  };
  const [settings, set] = useState(initial);
  const values = { ...settings, size: settings.size ?? (compact ? 48 : 68) };
  const {
    copy,
    size,
    weight,
    optical,
    leading,
    tracking,
    width,
    paper,
    ink,
    italic,
    reference,
  } = values;
  const fontStyle = italic ? "italic" : "normal";
  const season = reference === "season";
  const face = seasonFaces
    .filter((item) => item.style === fontStyle)
    .reduce((a, b) =>
      Math.abs(a.weight - weight) <= Math.abs(b.weight - weight) ? a : b,
    );
  const sample: CSSProperties = {
    fontSize: size,
    fontWeight: weight,
    fontStyle,
    fontVariationSettings: `"opsz" ${optical}`,
    lineHeight: leading,
    letterSpacing: tracking + "em",
    maxWidth: width,
  };
  const comparison: CSSProperties = season
    ? {
        fontFamily: "SeasonReference, Georgia, serif",
        fontWeight: face.weight,
        fontVariationSettings: "normal",
      }
    : { fontFamily: "var(--book-newsreader), Georgia, serif" };
  const slant = italic ? " Italic" : "";

  return (
    <div className="type-lab">
      {hasSeason && <style>{seasonRules}</style>}
      <div className="type-options">
        <label>
          Texto de muestra
          <select
            value={phrases.includes(copy) ? copy : ""}
            onChange={(e) => set({ ...settings, copy: e.target.value })}
          >
            <option value="" disabled>
              Texto libre
            </option>
            {phrases.map((text) => (
              <option translate="no" key={text} value={text}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <label>
          Editar texto
          <textarea
            dir="auto"
            rows={1}
            value={copy}
            onChange={(e) => set({ ...settings, copy: e.target.value })}
          />
        </label>
        <label>
          Comparar con
          <select
            disabled={!hasSeason}
            value={reference}
            onChange={(e) => set({ ...settings, reference: e.target.value })}
          >
            {hasSeason && (
              <option translate="no" value="season">
                Season Mix
              </option>
            )}
            <option translate="no" value="newsreader">
              Newsreader
            </option>
          </select>
        </label>
        <label className="type-italic">
          <input
            type="checkbox"
            checked={italic}
            onChange={(e) => set({ ...settings, italic: e.target.checked })}
          />
          Cursiva
        </label>
        <button type="button" onClick={() => set(initial)}>
          <RotateCcw size={15} />
          Restablecer
        </button>
      </div>
      <div
        className="type-pair"
        translate="no"
        style={{ backgroundColor: paper, color: ink }}
      >
        <div>
          <h3 dir="ltr">
            Utrera Serif{slant} · {weight}
          </h3>
          <p dir="auto" style={sample}>
            {copy}
          </p>
        </div>
        <div>
          <h3 dir="ltr">
            {season
              ? `Season Mix · ${face.name}${slant} · ${face.weight}`
              : `Newsreader${slant} · ${weight}`}
          </h3>
          <p dir="auto" style={{ ...sample, ...comparison }}>
            {copy}
          </p>
        </div>
      </div>
      <div className="type-settings">
        <div className="type-sliders">
          {sliders.map(([key, title, min, max, step, unit]) => (
            <div key={key}>
              <label htmlFor={"type-" + key}>{title}</label>
              <output htmlFor={"type-" + key} translate="no">
                {String(values[key]).replace(".", ",")} {unit}
              </output>
              <input
                id={"type-" + key}
                type="range"
                min={min}
                max={max}
                step={step}
                value={values[key]}
                onChange={(e) =>
                  set({ ...settings, [key]: e.target.valueAsNumber })
                }
              />
            </div>
          ))}
        </div>
        <div className="type-colors">
          <label>
            Fondo
            <input
              type="color"
              value={paper}
              onChange={(e) => set({ ...settings, paper: e.target.value })}
            />
          </label>
          <label>
            Texto
            <input
              type="color"
              value={ink}
              onChange={(e) => set({ ...settings, ink: e.target.value })}
            />
          </label>
        </div>
      </div>
      <div className="type-proof" translate="no" dir="ltr">
        {["Utrera Serif", "Newsreader"].map((name) => (
          <div key={name}>
            <h3>{name} · Regular · 400</h3>
            <p>
              Andalucía
              <br />
              Props
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
