import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";

const origin = "https://nueva.andaluciaprops.es";
const password = process.env.AP_PREVIEW_PASSWORD;
if (!password) throw Error("Falta la contraseña de revisión");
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
])
  await check(path, 401);
const last = await (await check("/api/catalogo?pagina=76", 200)).json();
assert.equal(last.products.length, 4);
console.log("ONLINE_OK");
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
