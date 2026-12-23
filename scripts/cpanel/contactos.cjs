// Private review only. Editing contacts cannot enable external deliveries.
const loadModule = process
  .getBuiltinModule("node:module")
  .createRequire(__filename);
const { createServerClient, parseCookieHeader, serializeCookieHeader } =
  loadModule("@supabase/ssr");
const { randomBytes, createHash } = process.getBuiltinModule("node:crypto");
const { readFileSync, writeFileSync, renameSync } =
  process.getBuiltinModule("node:fs");
const labels = loadModule("./mail-text.json");
const origin = "https://nueva.andaluciaprops.es";
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const types = ["evento", "recogida", "entrega"];
module.exports = async function contacts(req, res) {
  const nonce = randomBytes(16).toString("base64");
  const stop = (status) => {
    res.statusCode = status;
    res.end();
  };
  res.setHeader(
    "Content-Security-Policy",
    `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'self' 'nonce-${nonce}'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`,
  );
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  try {
    if (
      process.env.AP_PREVIEW_MODE !== "review-accounts" ||
      req.headers.host !== "nueva.andaluciaprops.es"
    )
      return stop(404);
    const url = new URL(req.url, origin),
      code = url.searchParams.get("lang"),
      lang = Object.hasOwn(labels, code) ? code : "es",
      t = labels[lang];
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
    if (
      !(await db.auth.getUser()).data.user ||
      (await db.rpc("is_owner")).data !== true
    ) {
      res.writeHead(303, { Location: "/admin" });
      return res.end();
    }
    const { activityRecipients, adminMailbox } =
      await import("./mail-policy.mjs");
    let body = "";
    if (post)
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) return stop(413);
      }
    const path = __dirname + "/cpanel/private/contactos.json";
    const raw = readFileSync(path, "utf8"),
      list = JSON.parse(raw);
    const rev = createHash("sha256").update(raw).digest("hex");
    const active = JSON.parse(
      readFileSync(__dirname + "/cpanel/private/estado.json", "utf8"),
    ).clientes;
    let failed = false;
    if (post) {
      const f = new URLSearchParams(body);
      const address = (f.get("address") || "").trim().toLowerCase(),
        index = list.findIndex((x) => x.address === address);
      const item = { address };
      for (const k of types) item[k] = f.get(k) === "on";
      if (f.get("rev") !== rev) return stop(409);
      if (f.get("remove") === "1" && index >= 0) list.splice(index, 1);
      else if (
        types.some((k) => activityRecipients(k, address, [item]).length === 2)
      ) {
        if (index === -1) list.push(item);
        else list[index] = item;
      } else failed = true;
      if (!failed) {
        const temp = path + "." + nonce.replaceAll("/", "_");
        writeFileSync(temp, JSON.stringify(list), { mode: 0o600, flag: "wx" });
        renameSync(temp, path);
        res.writeHead(303, {
          Location: "/admin/avisos?lang=" + lang + "&ok=1",
        });
        return res.end();
      }
    }
    const form = (
      item,
    ) => `<form method="post" action="/admin/avisos?lang=${lang}"><input type="hidden" name="rev" value="${rev}">
 <label>${t[3]}<input dir="ltr" type="email" required name="address" maxlength="254" value="${esc(item?.address || "")}" ${item ? "readonly" : ""}></label>
 <div>${types.map((k, i) => `<label><input type="checkbox" name="${k}" ${item?.[k] ? "checked" : ""}> ${t[[4, 10, 11][i]]}</label>`).join("")}</div>
 <div><button>${t[5]}</button>${item ? `<button name="remove" value="1">${t[6]}</button>` : ""}</div></form>`;
    res.end(`<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t[0]} · Andalucía Props</title>
 <link rel="stylesheet" href="/tipos/season.css"><style nonce="${nonce}">*{box-sizing:border-box}body{background:#f9f8f2;color:#253f2e;font:16px/1.5 system-ui,sans-serif;margin:0}main{max-width:740px;padding:24px;margin:4vh auto}a{color:inherit}h1,h2{font:400 clamp(2.4rem,6vw,4rem)/1.1 "Season Mix Trial",Georgia,serif}h2{font-size:2rem}aside{background:#e8eee1;padding:20px;overflow-wrap:anywhere}form{padding:24px 0;border-bottom:1px solid #718477}input,button{font:inherit;accent-color:#253f2e}input[type=email]{display:block;width:100%;margin-top:8px;padding:12px;border:1px solid #718477;background:#fff}div{display:flex;flex-wrap:wrap;gap:14px;margin-top:18px}button{border:1px solid #253f2e;border-radius:4px;padding:10px 16px;color:#fff;background:#253f2e;cursor:pointer}button[name=remove]{background:none;color:#253f2e}</style>
 <main><a href="/admin">${t[12]}</a><h1>${t[0]}</h1><aside><b>${active ? t[7] : t[1]}</b> · <bdi>${adminMailbox}</bdi>${active ? "" : "<br>" + t[2]}</aside>
 ${failed ? '<p role="alert">' + t[8] + "</p>" : url.searchParams.has("ok") ? '<p role="status">' + t[9] + "</p>" : ""}
 ${form(null)}<h2>${t[7]} (${list.length})</h2>${list.map(form).join("")}</main>
 <script nonce="${nonce}">try{const l=localStorage.getItem('ap-language');if(${JSON.stringify(Object.keys(labels))}.includes(l)&&l!==document.documentElement.lang&&!location.search)location.replace('/admin/avisos?lang='+l)}catch{}</script></html>`);
  } catch {
    stop(503);
  }
};
