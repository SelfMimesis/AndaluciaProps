// GET checks only. Run from the private build directory, before activation.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
const origin = process.env.AP_SUPABASE_URL;
const apikey = process.env.AP_SUPABASE_PUBLISHABLE_KEY;
assert.ok(/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(origin || ""));
assert.ok(/^sb_publishable_[a-zA-Z0-9_-]+$/.test(apikey || ""));
const read = async (path) => {
  const res = await fetch(origin + path, { redirect: "error", signal: AbortSignal.timeout(10000),
    headers: { apikey, Prefer: "count=exact" } });
  assert.equal(res.status, 200, path + " HTTP " + res.status);
  return res;
};
const auth = await (await read("/auth/v1/settings")).json();
assert.equal(auth.external.email, true);
assert.equal(auth.disable_signup, false);
assert.equal(auth.mailer_autoconfirm, false);
const products = await read("/rest/v1/catalog_entries?select=slug&limit=1");
console.log("Catálogo visible", products.headers.get("content-range"));
const password = randomBytes(32).toString("hex");
const port = 41000 + Math.floor(Math.random()*10000);
const child = spawn(process.execPath, ["inicio.cjs"], {
  stdio: ["ignore","ignore","inherit"],
  env: { ...process.env, PORT: String(port), AP_PREVIEW_PASSWORD: password,
    NEXT_PUBLIC_SITE_URL: "https://nueva.andaluciaprops.es",
    ENABLE_INDEXING: "false", AP_PREVIEW_MODE: "warehouse" }
});
async function check(path, status) {
  const res = await fetch("http://127.0.0.1:" + port + path, {
    headers: status === 401 ? {} : { authorization: "Basic " + Buffer.from("revision:"+password).toString("base64") },
    redirect: "manual", signal: AbortSignal.timeout(12000)
  });
  assert.equal(res.status, status, path + " HTTP " + res.status);
  assert.match(res.headers.get("cache-control") || "", /no-store/);
  return res;
}
try {
  for (let n=0; n<50; n++) {
    if (child.exitCode !== null) throw Error("Fallo de inicio");
    try { await check("/",401); break; }
    catch (error) { if (n===49 || error.cause?.code !== "ECONNREFUSED") throw error; await pause(300); }
  }
  for (const [path, target] of [["/admin","/acceso?panel=1"],["/cuenta","/acceso"]]) {
    await check(path,401);
    const redirect = await check(path,307);
    assert.equal(redirect.headers.get("location"),target);
  }
  for (const [path, text] of [["/acceso?panel=1","Acceder al panel"],["/acceso?alta=1","Crear cuenta"],["/seleccion","Mi selección"]]) {
    const html = await (await check(path,200)).text();
    assert.ok(html.includes(text) && !html.includes("iniciar.cmd"), path);
  }
  console.log("Accesos y selección verificados sin iniciar sesión");
} finally { child.kill(); }
