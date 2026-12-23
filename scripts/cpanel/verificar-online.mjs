import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const origin = "https://nueva.andaluciaprops.es";
// cPanel can supply the preview variable only to Passenger, not the SSH shell.
// Reuse it solely on the hosting account for the configured HTTPS origin.
function previewPassword() {
  if (process.env.AP_PREVIEW_PASSWORD) return process.env.AP_PREVIEW_PASSWORD;
  if (process.cwd() !== join(homedir(), "apps/andaluciaprops/previa")) return;
  try {
    const config = readFileSync(
      join(homedir(), new URL(origin).hostname, ".htaccess"),
      "utf8",
    );
    const match = config.match(
      /^[ \t]*(?:SetEnv|PassengerEnvVar)[ \t]+AP_PREVIEW_PASSWORD[ \t]+(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([^\s"']+))[ \t]*\r?$/m,
    );
    return match?.[1] ?? match?.[2] ?? match?.[3];
  } catch {
    return undefined;
  }
}
const password = previewPassword();
if (!password)
  throw Error("Falta la variable de revisión. Verificar en el navegador.");
const authorization =
  "Basic " + Buffer.from("revision:" + password).toString("base64");
async function check(path, status, body) {
  const headers = status === 401 ? {} : { authorization };
  if (body)
    Object.assign(headers, { "content-type": "application/json", origin });
  const r = await fetch(origin + path, {
    method: body ? "POST" : "GET",
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(25000),
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal(r.status, status, path + " HTTP " + r.status);
  return r;
}
await check("/decorados", 401);
for (let n = 0; n < 6; n++) {
  try {
    await check("/decorados", 200);
    break;
  } catch (e) {
    if (n === 5 || e.actual === 401) throw e;
    await wait(3000);
  }
}
await check("/vestuario", 401);
await check("/vestuario", 200);
for (const path of [
  "/editorial/caballe/teatro.webp",
  "/video/vestuario/taller-boomerang.mp4",
  "/video/construccion/caballe-original.mp4",
]) {
  await check(path, 401);
  const media = await check(path, 200);
  assert.match(
    media.headers.get("content-type") || "",
    /^(image\/webp|video\/mp4)/,
  );
  await media.body?.cancel();
}
for (const slug of [
  "tarifas-de-reserva",
  "dua-vat-valuation-4",
  "dua-vat-valuation-10",
  "dua-vat-valuation-21",
])
  await check("/catalogo/" + slug, 404);
const last = await (await check("/api/catalogo?pagina=76", 200)).json();
assert.equal(last.products.length, 4);
console.log("ONLINE_OK");
// Inspect the exact JS served with the catalogue, without executing remote code.
const catalogue = await (await check("/catalogo", 200)).text();
assert.doesNotMatch(catalogue, /href="\/(?:decorados|vestuario)(?:[?#/"])/);
const references = [
  ...catalogue.matchAll(
    /<script\b[^>]*\bsrc="(\/_next\/static\/chunks\/[a-zA-Z0-9._~-]+\.js)(?:\?[^"]*)?"/g,
  ),
];
const labels = [
  "Catálogo",
  "Nosotros",
  "Proyectos",
  "Contacto",
  "Filtros",
  "Disponibilidad",
  "Novedades",
  "Buscar",
];
const glossary = readFileSync("src/features/i18n/interface.ts", "utf8").split(
  /\r?\n/,
);
const expected = labels.map((label) => {
  const row = glossary.find((line) =>
    line.trim().startsWith("[" + JSON.stringify(label) + ","),
  );
  assert.ok(row, label);
  const cells = JSON.parse(row.trim().replace(/,$/, ""));
  assert.ok(
    cells.length === 10 &&
      cells.every((text) => typeof text === "string" && text.trim()),
  );
  return JSON.stringify(cells);
});
let verified = false;
for (const [, path] of references) {
  const diskPath = join(".next", path.slice("/_next/".length));
  if (!readFileSync(diskPath, "utf8").includes("New arrivals")) continue;
  const js = (await (await check(path, 200)).text()).replace(
    /\\x([\da-f]{2})/gi,
    (_, hex) => String.fromCharCode(parseInt(hex, 16)),
  );
  assert.ok(js.includes('["en","fr","de","it","nl","pt","ru","ar","zh"]'));
  for (const [index, row] of expected.entries())
    assert.ok(js.includes(row), labels[index]);
  assert.ok(
    js.includes('"rtl"') && js.includes('"ltr"') && js.includes("zh-Hans"),
  );
  verified = true;
  break;
}
assert.ok(
  verified,
  "No se encontró el glosario de la interfaz en los scripts del catálogo",
);
console.log("INTERFAZ_HTTPS_OK", labels.length, "etiquetas x 10 idiomas");
const source = "Pequeña mesa redonda con dos cajones para guardar documentos.";
for (const lang of [
  "es",
  "en",
  "fr",
  "ar",
  "nl",
  "de",
  "it",
  "zh",
  "pt",
  "ru",
]) {
  try {
    const r = await check("/api/traduccion", 200, { lang, texts: [source] });
    const { texts } = await r.json();
    assert.ok(
      texts?.[0] && (lang === "es" ? texts[0] === source : texts[0] !== source),
    );
    console.log(lang, texts[0]);
  } catch (e) {
    console.log(lang, "Traducción pendiente", e.actual ?? "");
    process.exitCode = 1;
  }
}
