const loadModule = process.getBuiltinModule("node:module").createRequire(__filename);
// Test the packaged preview in isolation, using an in-memory RPC double.
const assert = loadModule("node:assert/strict");
const { Readable } = loadModule("node:stream");
const ssr = loadModule("@supabase/ssr");
const path = require.resolve("@supabase/ssr");
let user = true,
  staff = false,
  phase = 0,
  actions = [];
const original = require.cache[path].exports;
require.cache[path].exports = {
  ...ssr,
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user } }) },
    rpc: async (name, args) => {
      assert.equal(name, "ap_ensayo_alquiler");
      actions.push(args.accion);
      if (args.accion !== "ver" && args.version !== phase)
        return { error: { code: "P0001" } };
      return {
        data: {
          ref: "QA-ALQUILER-01",
          equipo: staff,
          fase: phase,
          version: phase,
          inicio: phase ? "2030-01-02" : null,
          fin: phase ? "2030-01-04" : null,
          libres: phase >= 2 && phase <= 4 ? 0 : 1,
          hoy: "2030-01-01",
          base: phase >= 3 ? 100 : null,
          total: phase >= 3 ? 121 : null,
        },
      };
    },
  }),
};
const handler = loadModule("../../.local/ensayo-alquiler.cjs");
require.cache[path].exports = original;
process.env.AP_PREVIEW_MODE = "review-accounts";
async function request(
  lang = "es",
  body = "",
  origin = "https://nueva.andaluciaprops.es",
) {
  const req = Readable.from(body ? [body] : []);
  Object.assign(req, {
    method: body ? "POST" : "GET",
    url: "/ensayo?lang=" + lang,
    headers: {
      origin,
      host: "nueva.andaluciaprops.es",
      "content-type": "application/x-www-form-urlencoded",
    },
  });
  const res = {
    statusCode: 200,
    setHeader() {},
    writeHead(s) {
      this.statusCode = s;
    },
    end(html) {
      this.html = html;
    },
  };
  await handler(req, res);
  return res;
}
(async () => {
  user = false;
  assert.equal((await request()).statusCode, 401);
  user = true;
  assert.equal(
    (
      await request(
        "es",
        "accion=solicitar&version=0",
        "https://example.invalid",
      )
    ).statusCode,
    403,
  );
  assert.equal(actions.length, 0);
  for (const lang of [
    "es",
    "en",
    "ar",
    "zh",
    "it",
    "nl",
    "de",
    "fr",
    "pt",
    "ru",
  ]) {
    for (phase = 0; phase <= 5; phase++)
      for (staff of [false, true]) {
        const r = await request(lang);
        assert.equal(r.statusCode, 200);
        assert.ok(
          r.html.includes('dir="' + (lang === "ar" ? "rtl" : "ltr") + '"'),
        );
        assert.ok(!r.html.includes("undefined"));
        assert.equal(
          r.html.includes("<button>"),
          staff ? phase > 0 && phase < 5 : phase === 0 || phase === 5,
        );
        assert.equal(r.html.includes("121"), phase >= 3);
      }
  }
  phase = 0;
  staff = false;
  assert.equal(
    (
      await request(
        "es",
        "accion=solicitar&version=0&inicio=2030-01-02&fin=2030-01-04",
      )
    ).statusCode,
    303,
  );
  assert.equal(
    (await request("es", "accion=solicitar&version=2")).statusCode,
    409,
  );
  console.log("ENSAYO_OK: 120 vistas, sesión, origen, versión y redirección");
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
