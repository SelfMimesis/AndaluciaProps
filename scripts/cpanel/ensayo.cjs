const loadModule = process.getBuiltinModule("node:module").createRequire(__filename);
// Packaged only for the password-protected review. The SQL function owns all transitions.
const {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} = loadModule("@supabase/ssr");
const { randomBytes } = loadModule("node:crypto");
const labels = loadModule("./ensayo-text.json");
const origin = "https://nueva.andaluciaprops.es";
const actions = [
  "solicitar",
  "aceptar",
  "presupuestar",
  "entregar",
  "devolver",
  "solicitar",
];
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function render(row, lang, nonce, failed) {
  const t = labels[lang];
  const money = (n) =>
    new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(
      n,
    );
  const date = (d) =>
    new Intl.DateTimeFormat(lang, {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(d));
  const link = '<a href="/acceso">' + t[25] + "</a>";
  let body =
    "<h1>" + t[17] + "</h1>" + link + ' · <a href="/admin">' + t[24] + "</a>";
  if (row) {
    const i = row.fase;
    const mayAct = row.equipo ? i >= 1 && i <= 4 : i === 0 || i === 5;
    const form = mayAct
      ? `<form method="post" action="/ensayo?lang=${lang}">
    <input type="hidden" name="accion" value="${actions[i]}"><input type="hidden" name="version" value="${row.version}">
    ${
      !row.equipo
        ? `<div class="dates"><label>${t[19]}<input type="date" required min="${escape(row.hoy)}" name="inicio"></label>
    <label>${t[20]}<input type="date" required min="${escape(row.hoy)}" name="fin"></label></div>`
        : ""
    }
    ${i === 2 ? `<label>${t[21]} (€)<input type="number" step="0.01" min="0.01" max="999999" name="base" required></label>` : ""}
    <button>${t[[22, 10, 11, 12, 13, 22][i]]}</button></form>`
      : "";
    body = `<p class="role">${row.equipo ? t[18] : t[2]} · <bdi>${escape(row.ref)}</bdi></p>
    <h1>${t[4 + i]}</h1>
    <dl><dt>${t[3]}</dt><dd>${row.libres} / 1</dd>
    ${row.inicio ? `<dt>${t[19]}</dt><dd>${date(row.inicio)}</dd><dt>${t[20]}</dt><dd>${date(row.fin)}</dd>` : ""}
    ${row.base != null ? `<dt>${t[21]}</dt><dd>${money(row.base)}</dd><dt>${t[14]}</dt><dd>${money(row.total)}</dd>` : ""}</dl>
    ${failed ? '<p role="alert">' + t[16] + "</p>" : ""}${form}
    <footer><a href="/ensayo?lang=${lang}">${t[15]}</a><a href="${row.equipo ? "/admin" : "/cuenta"}">${row.equipo ? t[24] : t[23]}</a></footer>`;
  }
  return `<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${t[0]} · Andalucía Props</title><link rel="stylesheet" href="/tipos/season.css">
  <style nonce="${nonce}">*{box-sizing:border-box}body{margin:0;background:#f9f8f2;color:#253f2e;font:16px/1.5 system-ui,sans-serif}
  main{max-width:680px;margin:6vh auto;padding:24px}header,footer,.dates{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
  header{border-bottom:1px solid;padding-bottom:20px}a{color:inherit;text-underline-offset:4px}small,.role{font-size:.875rem}.role{margin-top:42px}
  h1{font:400 clamp(2.4rem,6vw,4rem)/1.1 "Season Mix Trial",Georgia,serif;margin:18px 0 32px;overflow-wrap:anywhere}
  dl{display:grid;grid-template-columns:1fr auto;gap:12px}dd{margin:0;text-align:end}form,footer{margin-top:32px}footer{font-size:.9rem}
  label{display:block;flex:1 1 200px;min-width:0}input,button{display:block;font:inherit;width:100%;margin-top:8px;padding:12px 14px;border:1px solid #718477;border-radius:4px;color:inherit;background:transparent}
  button{background:#253f2e;color:white;cursor:pointer;margin-top:22px}button:hover{background:#435e48}[role=alert]{color:#96331c}
  </style><main><header><a href="/">Andalucía Props</a><strong>${t[0]}</strong></header><p><small>${t[1]}</small></p>${body}</main>
  <script nonce="${nonce}">try{const l=localStorage.getItem('ap-language');if(${JSON.stringify(Object.keys(labels))}.includes(l)&&l!==document.documentElement.lang&&!location.search)location.replace('/ensayo?lang='+l)}catch{}</script></html>`;
}
module.exports = async function ensayo(req, res) {
  const nonce = randomBytes(16).toString("base64");
  res.setHeader(
    "Content-Security-Policy",
    `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'self' 'nonce-${nonce}'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`,
  );
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const stop = (status) => {
    res.statusCode = status;
    res.end();
  };
  try {
    if (
      process.env.AP_PREVIEW_MODE !== "review-accounts" ||
      req.headers.host !== "nueva.andaluciaprops.es"
    )
      return stop(404);
    const code = new URL(req.url, origin).searchParams.get("lang");
    const lang = Object.hasOwn(labels, code) ? code : "es";
    const post = req.method === "POST";
    if (!post && req.method !== "GET") return stop(405);
    if (
      post &&
      (req.headers.origin !== origin ||
        req.headers["content-type"]?.split(";")[0] !==
          "application/x-www-form-urlencoded")
    )
      return stop(403);
    const cookies = parseCookieHeader(req.headers.cookie || "");
    const db = createServerClient(
      process.env.AP_SUPABASE_URL,
      process.env.AP_SUPABASE_PUBLISHABLE_KEY,
      {
        cookieOptions: {
          httpOnly: true,
          secure: true,
          sameSite: "lax",
          path: "/",
        },
        cookies: {
          getAll: () => cookies,
          setAll: (items) =>
            res.setHeader(
              "Set-Cookie",
              items.map(({ name, value, options }) =>
                serializeCookieHeader(name, value, {
                  ...options,
                  httpOnly: true,
                  secure: true,
                  sameSite: "lax",
                  path: "/",
                }),
              ),
            ),
        },
      },
    );
    if (!(await db.auth.getUser()).data.user) {
      res.statusCode = 401;
      return res.end(render(null, lang, nonce));
    }
    const call = (
      accion,
      version = null,
      inicio = null,
      fin = null,
      base = null,
    ) => db.rpc("ap_ensayo_alquiler", { accion, version, inicio, fin, base });
    if (post) {
      let body = "";
      for await (const part of req) {
        body += part;
        if (body.length > 1024) return stop(413);
      }
      const f = new URLSearchParams(body);
      if (
        !actions.includes(f.get("accion")) ||
        !/^\d{1,9}$/.test(f.get("version"))
      )
        return stop(400);
      const result = await call(
        f.get("accion"),
        Number(f.get("version")),
        f.get("inicio"),
        f.get("fin"),
        f.get("base"),
      );
      if (!result.error && result.data) {
        res.writeHead(303, { Location: "/ensayo?lang=" + lang });
        return res.end();
      }
    }
    const { data, error } = await call("ver");
    if (error || !data) res.statusCode = error?.code === "42501" ? 403 : 503;
    else if (post) res.statusCode = 409;
    res.end(render(data, lang, nonce, post));
  } catch {
    stop(503);
  }
};
