// node --import tsx scripts/cpanel/paquete-idiomas.mjs <catálogo privado> [solo-diccionarios]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const load = createRequire(import.meta.url);
const { catalogLookup } = load("../../src/features/i18n/catalog-lookup.ts");
const { interfaceText } = load("../../src/features/i18n/interface.ts");
const { productSchema } = load("../../src/features/catalog/model.ts");
const languages = ["en", "fr", "de", "it", "nl", "pt", "ru", "ar", "zh"];
const input = ".local/catalog-i18n";
const root = ".local/entrega-idiomas";
const stage = join(root, "idiomas");
const path = process.argv[2];
const onlyDictionaries = process.argv[3] === "solo-diccionarios";
const output = onlyDictionaries ? ".local/qa-diccionarios" : join(stage, "catalog-i18n");
const read = file => JSON.parse(readFileSync(file, "utf8"));
const excluded = new Set(["tarifas-de-reserva", "dua-vat-valuation-4",
  "dua-vat-valuation-10", "dua-vat-valuation-21"]);
const products = read(path).filter(p => !excluded.has(p.slug)).map(p => productSchema.parse(p));
assert.equal(products.length, 1804, "Revisar el inventario antes de preparar otra entrega");
const normalized = text => text.trim().replace(/\s+/gu, " ");
const terms = new Set(), examples = new Set();
for (const p of products) {
  for (const text of [p.name, p.description, p.short_description, ...p.images.map(i => i.alt),
    ...p.tags, ...p.categories, ...Object.keys(p.attributes), ...Object.values(p.attributes)]) {
    if (!text?.trim()) continue;
    const key = normalized(text);
    examples.add(key);
    for (const part of key.split(/ \/ /)) {
      if (Object.values(p.attributes).includes(text)) {
        for (const value of part.split(/, /)) terms.add(value);
      } else terms.add(part);
    }
  }
  if (p.categories.length) examples.add(normalized(p.categories.join(" · ")));
  for (const label of ["Añadir " + p.name + " a mi selección", "Cantidad de " + p.name,
    "Eliminar " + p.name]) examples.add(normalized(label));
}
const corrections = join(input, "revision.json");
const editorial = existsSync(corrections) ? read(corrections) : {};
for (const row of Object.values(editorial)) {
  assert.ok(row.length === languages.length && row.every(x => x === null || (typeof x === "string" && x.trim())));
}
if (!onlyDictionaries) {
  mkdirSync(root, { recursive: true });
  mkdirSync(stage);
}
mkdirSync(output, { recursive: onlyDictionaries });
for (const [index, lang] of languages.entries()) {
  const generated = read(join(input, lang + ".json"));
  const alternative = join(input, "variantes-" + lang + ".json");
  const variants = existsSync(alternative) ? read(alternative) : {};
  const entries = Object.create(null);
  for (const term of terms) {
    const source = editorial[term]?.[index] ?? variants[term] ?? generated[term];
    if (source == null && interfaceText(term, lang)) continue;
    assert.ok(typeof source === "string" && source.trim(), lang + " contiene un término vacío");
    const text = source.trim().replace(/\.{2}(?=\s|$)/gu, ".").replace(/。\./gu, "。");
    assert.ok(!/[\u0000-\u0008\ufffd]/u.test(text) && !text.includes("__" + lang + "__"));
    for (const number of term.match(/\d+/g) ?? []) {
      assert.ok(text.includes(number), lang + " altera una cifra");
    }
    entries[term] = text;
  }
  const lookup = catalogLookup(lang, entries);
  const verify = [...examples].filter(text => !interfaceText(text, lang));
  const { missing } = lookup(verify);
  assert.equal(missing.length, 0, lang + " sin traducir en índices " + missing.slice(0, 10).join(","));
  writeFileSync(join(output, lang + ".json"), JSON.stringify(entries));
  console.log(lang, Object.keys(entries).length, "entradas", examples.size, "textos comprobados");
}
if (!onlyDictionaries) {
  const include = [
    "src/app/api/traduccion/route.ts", "src/features/i18n/catalog-lookup.ts",
    "src/features/i18n/catalog-text.ts", "src/lib/catalog-translation.ts",
    "scripts/cpanel/instalar-idiomas.sh", "scripts/cpanel/probar-revision.mjs",
    "scripts/cpanel/probar-idiomas.mjs", "scripts/cpanel/verificar-online.mjs",
  ];
  for (const file of include) {
    const destination = file.replace("scripts/cpanel/", "").replace("instalar-idiomas.sh", "instalar.sh");
    mkdirSync(join(stage, destination, ".."), { recursive: true });
    writeFileSync(join(stage, destination), readFileSync(file, "utf8").replace(/\r\n/g, "\n"));
  }
  execFileSync("tar", ["-czf", ".local/idiomas.tgz", "-C", root, "idiomas"]);
}
