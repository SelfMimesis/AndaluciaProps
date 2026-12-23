// Run after empaquetar-contactos.ts. No calls to Supabase or mail.
const loadModule = process
  .getBuiltinModule("node:module")
  .createRequire(__filename);
const fs = loadModule("node:fs"),
  assert = loadModule("node:assert/strict");
const dir = fs.mkdtempSync(".local/qa-avisos-");
fs.mkdirSync(dir + "/cpanel/private", { recursive: true });
const file = dir + "/cpanel/private/contactos.json";
fs.writeFileSync(file, "[]");
fs.writeFileSync(dir + "/cpanel/private/estado.json", '{"clientes":false}');
fs.copyFileSync(".local/contactos.cjs", dir + "/contactos.cjs");
fs.copyFileSync("scripts/mail-policy.mjs", dir + "/mail-policy.mjs");
process.env.AP_PREVIEW_MODE = "review-accounts";
let user = false,
  owner = false;
const ssr = loadModule("@supabase/ssr");
require.cache[require.resolve("@supabase/ssr")].exports = {
  ...ssr,
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user } }) },
    rpc: async (name) => ({ data: name === "is_owner" && owner }),
  }),
};
const handler = loadModule("../../" + dir + "/contactos.cjs");
const host = "nueva.andaluciaprops.es";
async function request(
  code,
  body = "",
  lang = "es",
  origin = "https://" + host,
) {
  const req = Object.assign(loadModule("node:stream").Readable.from([body]), {
    url: "/admin/avisos?lang=" + lang,
    headers: {
      host,
      origin,
      "content-type": "application/x-www-form-urlencoded",
    },
    method: body ? "POST" : "GET",
  });
  const res = {
    statusCode: 200,
    setHeader() {},
    writeHead(s) {
      this.statusCode = s;
    },
    end(h) {
      this.html = h;
    },
  };
  await handler(req, res);
  assert.equal(res.statusCode, code);
  return res.html;
}
(async () => {
  await request(303);
  user = true;
  await request(303);
  owner = true;
  await request(403, "x=1", "es", "https://example.invalid");
  for (const lang of [
    "es",
    "en",
    "fr",
    "de",
    "it",
    "nl",
    "pt",
    "ru",
    "ar",
    "zh",
  ]) {
    const html = await request(200, "", lang);
    assert(
      html.includes(
        'lang="' + lang + '" dir="' + (lang === "ar" ? "rtl" : "ltr") + '"',
      ),
      lang,
    );
    assert(!html.includes("undefined"));
  }
  const rev = async () =>
    (await request(200)).match(/name="rev" value="(\w+)"/)[1];
  const address = "qa@example.invalid",
    post =
      "address=" + address + "&evento=on&clientes=true&rev=" + (await rev());
  await request(303, post);
  await request(409, post);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)), [
    { address, evento: true, recogida: false, entrega: false },
  ]);
  assert((await request(200)).includes("Solo administración"));
  await request(303, "address=" + address + "&remove=1&rev=" + (await rev()));
  assert.equal(fs.readFileSync(file, "utf8"), "[]");
  console.log("Contactos OK");
})();
