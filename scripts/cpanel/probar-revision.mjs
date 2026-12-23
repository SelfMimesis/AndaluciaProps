import {spawn} from "node:child_process";
import {randomBytes} from "node:crypto";
import assert from "node:assert/strict";
import {setTimeout as delay} from "node:timers/promises";
import {readFile} from "node:fs/promises";

const password = randomBytes(32).toString("hex");
const port = 41000 + Math.floor(Math.random()*10000);
const child = spawn(process.execPath, ["inicio.cjs"], {
  stdio: ["ignore","ignore","inherit"],
  env: { ...process.env, PORT:String(port), AP_PREVIEW_PASSWORD:password,
    NEXT_PUBLIC_SITE_URL:"https://nueva.andaluciaprops.es", ENABLE_INDEXING:"false" }
});
const authorization = "Basic "+Buffer.from("revision:"+password).toString("base64");
async function check(path, status=200, body) {
  const origin = "http://127.0.0.1:" + port;
  const headers = status===401 ? {} : {authorization};
  if (body) Object.assign(headers, {origin, "content-type":"application/json"});
  const r = await fetch("http://127.0.0.1:"+port+path, {
    headers, redirect:"manual", signal:AbortSignal.timeout(25000),
    method:body ? "POST" : "GET", body:body ? JSON.stringify(body) : undefined,
  });
  assert.equal(r.status,status,path+" HTTP "+r.status);
  assert.match(r.headers.get("cache-control")||"",/no-store/);
  return r;
}
try {
  for(let n=0;n<60;n++){
    if(child.exitCode!==null) throw Error("Fallo de inicio");
    try { await check("/",401);break; }
    catch(error) {if(n===59 || error.code==="ERR_ASSERTION") throw error;await delay(400);}
  }
  if (process.argv.includes('--season')) {
    for (const name of ["season.css", "SeasonMix-TRIAL-Regular.woff2", "SeasonMix-TRIAL-RegularItalic.woff2"]) {
      await check("/tipos/"+name,401);
      const r = await check("/tipos/"+name);
      assert.ok((await r.arrayBuffer()).byteLength > 500);
    }
    assert.ok((await (await check("/")).text()).includes("/tipos/season.css"));
    const css = await (await check("/tipos/season.css")).text();
    assert.doesNotMatch(css, /Medium|SemiBold|font-weight:\s*[5-9]00/);
    assert.match(css, /font-weight:\s*400/);
    console.log("SEASON_OK");
  }
  await check("/api/catalogo",401);
  const api=await (await check("/api/catalogo")).json();
  assert.equal(api.products.length,24);
  const product=api.products.find(p=>p.images.length);
  if (process.argv.includes("--idiomas")) {
    const {checkLanguages} = await import("./probar-idiomas.mjs");
    await checkLanguages(check);
  }
  if (process.argv.includes("--accounts")) {
    for (const [path, target] of [["/admin","/acceso?panel=1"],["/cuenta","/acceso"]]) {
      await check(path,401);
      assert.equal((await check(path,307)).headers.get("location"),target);
    }
    for (const [path, label] of [["/acceso?panel=1","Acceder al panel"],["/acceso?alta=1","Crear cuenta"],["/seleccion","Mi selección"]]) {
      const html=await (await check(path)).text();
      assert.ok(html.includes(label) && !html.includes("iniciar.cmd"),path);
    }
    const dates=await (await check("/api/disponibilidad/"+product.slug+"?from=2099-01-03&to=2099-01-05&units=1&view=range")).json();
    assert.equal(dates[0].state,"unknown");
    console.log("CUENTAS_OK");
  }
  const photo=product.images[0].src;
  await check(photo,401);
  const image=await check(photo);
  assert.equal(image.headers.get("content-type"),"image/webp");
  const full = (await image.arrayBuffer()).byteLength;
  assert.ok(full>100);
  await check(photo+"?size=card",401);
  const card = (await (await check(photo+"?size=card")).arrayBuffer()).byteLength;
  assert.ok(card>100 && card<full);
  await check("/media/migration/aaa.webp?size=card",404);
  await check("/media/migration/aaa.webp",404);
  const rows=JSON.parse(await readFile("../revision-2212/catalogo.json","utf8"));
  assert.equal(rows.length,1808);
  const second=await (await check("/api/catalogo?pagina=2")).json();
  assert.equal(second.products.length,24);
  assert.ok(!second.products.some(p=>api.products.some(x=>x.id===p.id)));
  const last=await (await check("/api/catalogo?pagina=76")).json();
  const workshops = process.argv.includes("--talleres");
  assert.equal(last.products.length,workshops ? 4 : 8);
  if (workshops) {
    for (const slug of ["tarifas-de-reserva","dua-vat-valuation-4","dua-vat-valuation-10","dua-vat-valuation-21"]) {
      await check("/catalogo/"+slug,404);
      assert.equal((await (await check("/api/catalogo?q="+slug.replaceAll("-","+"))).json()).products.some(p=>p.slug===slug),false);
    }
  }
  const filtered=await (await check("/api/catalogo?q=ajedrez")).json();
  assert.ok(filtered.products.length>0);
  for(const path of ["/","/catalogo","/catalogo/"+product.slug]){
    const html=await (await check(path)).text();
    assert.ok(html.includes(product.slug),path);
    assert.ok(!/href="\/(decorados|vestuario|construccion)"/.test(html));
    assert.ok(!html.includes("x-ap-revision"));
    if (path === "/catalogo") assert.ok(html.includes(photo+"?size=card"));
    if (path === "/catalogo/"+product.slug)
      assert.ok(html.includes('href="/catalogo/'+api.products[1].slug+'"'));
  }
  const boundary = await (await check("/catalogo/"+api.products.at(-1).slug)).text();
  assert.ok(boundary.includes('href="/catalogo/'+second.products[0].slug+'?pagina=2"'));
  const byTerm = await (await check("/catalogo/"+filtered.products[0].slug+"?q=ajedrez")).text();
  assert.ok(byTerm.includes('href="/catalogo/'+filtered.products[1].slug+'?q=ajedrez"'));
  console.log("TARJETA_OK",full,card);
  for(const path of ["/decorados","/vestuario","/video/construccion/caballe-original.mp4","/video/vestuario/taller-boomerang.mp4"]){
    await check(path,401);
    const r=await check(path,workshops?200:404);
    if(workshops) {
      assert.match(r.headers.get("x-robots-tag")||"",/noindex/);
      if(path.startsWith("/video/"))assert.match(r.headers.get("content-type")||"",/video\/mp4/);
      else assert.match(await r.text(),/departamento-titulo/);
    }
  }
  console.log("REVISION_OK",rows.length,filtered.products.length);
} finally {
  child.kill();
}
