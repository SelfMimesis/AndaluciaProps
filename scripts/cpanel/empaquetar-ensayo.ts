// Run with tsx. Upload only the generated handler into the private application root.
import { readFileSync, writeFileSync } from "node:fs";
import { languages } from "../../src/features/i18n/languages";
import { interfaceText } from "../../src/features/i18n/interface";
import { rehearsalText } from "../../src/features/i18n/rehearsal-text";
const keys = [
  ...rehearsalText.map((row) => row[0]),
  "Almacén",
  "Recogida",
  "Devolución",
  "Precio unitario",
  "Envía tu solicitud",
  "Mis solicitudes",
  "Panel del almacén",
  "Mi cuenta",
];
const labels = Object.fromEntries(
  (Object.keys(languages) as Array<keyof typeof languages>).map((code) => [
    code,
    keys.map((key) => {
      const label = code === "es" ? key : interfaceText(key, code);
      if (!label || /[<>]/.test(label)) throw Error(code + " " + key);
      return label;
    }),
  ]),
);
const src = readFileSync("scripts/cpanel/ensayo.cjs", "utf8");
const out = src.replace('loadModule("./ensayo-text.json")', () =>
  JSON.stringify(labels),
);
if (out === src) throw Error("Falta el glosario");
writeFileSync(".local/ensayo-alquiler.cjs", out);
