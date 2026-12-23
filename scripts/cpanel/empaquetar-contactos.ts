// Run with tsx. Upload only the generated handler into the private application root.
import { readFileSync, writeFileSync } from "node:fs";
import { languages } from "../../src/features/i18n/languages";
import { interfaceText } from "../../src/features/i18n/interface";
import { mailText } from "../../src/features/i18n/mail-text";
const keys = [
  ...mailText.map((row) => row[0]),
  "Recogida",
  "Devolución",
  "Panel del almacén",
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
const src = readFileSync("scripts/cpanel/contactos.cjs", "utf8");
const out = src.replace('loadModule("./mail-text.json")', () =>
  JSON.stringify(labels),
);
if (out === src) throw Error("Falta el glosario");
writeFileSync(".local/contactos.cjs", out);
writeFileSync(
  ".local/contactos",
  readFileSync("scripts/cpanel/instalar-contactos.sh", "utf8")
    .replace("__LABEL__", () => out)
    .replaceAll("\r", ""),
);
