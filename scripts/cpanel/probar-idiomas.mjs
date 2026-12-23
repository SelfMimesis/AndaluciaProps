import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";

// Use catalogue texts from the current revision, never credentials or client records.
export async function checkLanguages(check, restart = false) {
  const path = "/api/traduccion";
  await check(path, 401, {lang:"en", texts:["Mesa"]});
  await check("/catalog-i18n/en.json", 401);
  const { products } = await (await check("/api/catalogo", 200)).json();
  const snapshot = JSON.parse(readFileSync("../revision-2212/catalogo.json", "utf8"));
  const sample = products.map(p => snapshot.find(row => row.slug === p.slug && row.name === p.name))
    .filter(p => p?.description && p.description !== p.name).slice(0, 3);
  assert.equal(sample.length, 3);
  const source = sample.flatMap(p => [p.name, p.description, "Añadir " + p.name + " a mi selección"])
    .map(text => text.trim().replace(/\s+/gu, " "));
  const scripts = {ar: /\p{Script=Arabic}/u, ru: /\p{Script=Cyrillic}/u, zh: /\p{Script=Han}/u};
  for (const lang of ["en", "es", "fr", "de", "it", "nl", "pt", "ru", "ar", "zh"]) {
    let response;
    for (let attempt = 0; ; attempt++) {
      try {
        response = await check(path, 200, {lang, texts:source});
        break;
      } catch (error) {
        if (!restart || lang !== "en" || error.actual !== 503 || attempt >= 9) throw error;
        await wait(3000);
      }
    }
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    const {texts, missing} = await response.json();
    assert.equal(texts.length, source.length);
    if (lang === "es") {
      assert.ok(texts.every((t, i) => t === source[i]));
      continue;
    }
    assert.deepEqual(missing, [], lang + " tiene textos sin preparar");
    const dictionary = JSON.parse(readFileSync("catalog-i18n/" + lang + ".json", "utf8"));
    for (const [i, text] of texts.entries()) {
      assert.ok(text && text !== source[i], lang + " sin cambio en índice " + i);
      if (i % 3 === 2) assert.ok(text.includes(texts[i-2]));
      else assert.ok(text === dictionary[source[i]], lang + " difiere del diccionario");
      if (scripts[lang]) assert.ok(scripts[lang].test(text), lang + " tiene otra escritura");
    }
  }
  await check("/catalog-i18n/en.json", 404);
  const unknown = "control-interno-de-cobertura-000";
  const r = await (await check(path, 200, {lang:"en", texts:[source[0], unknown]})).json();
  assert.deepEqual(r.missing, [1]);
  assert.equal(r.texts[1], unknown);
  await check(path, 400, {lang:"../", texts:[]});
  console.log("IDIOMAS_OK", sample.length, "fichas × 10 idiomas, originales y rutas privadas");
}
