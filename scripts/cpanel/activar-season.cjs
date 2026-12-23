/* Run inside a separate copy of the authenticated review only. */
const fs = process.getBuiltinModule("node:fs");
const assert = process.getBuiltinModule("node:assert/strict");
const file = "src/app/site-document.tsx";
const source = fs.readFileSync(file, "utf8");
const server = fs.readFileSync("inicio.cjs", "utf8");
assert.match(server, /AP_PREVIEW_PASSWORD/);
assert.match(server, /timingSafeEqual/);
assert.match(server, /return revision\(req, res, handle\)/);
assert.equal(source.split("<head>").length, 2);
assert.ok(!source.includes("/tipos/season.css"));
assert.ok(source.includes('variable: "--font-utrera-serif",'));
const faces = ["Regular", "RegularItalic"].map((name, i) => {
  const filename = "SeasonMix-TRIAL-" + name + ".woff2";
  assert.equal(fs.readFileSync("tipos/"+filename).toString("ascii",0,4),"wOF2");
  return '@font-face{font-family:"Season Mix Trial";src:url("/tipos/' + filename +
    '") format("woff2");font-weight:400' +
    ';font-style:' + (i===1 ? "italic" : "normal") + ';font-display:swap}';
});
fs.writeFileSync("tipos/season.css", faces.join("\n") + "\n" +
  fs.readFileSync("scripts/local/season-review.css","utf8"), {flag:"wx"});
fs.writeFileSync(file, source.replace("<head>", '<head><link rel="preload" href="/tipos/SeasonMix-TRIAL-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /><link rel="stylesheet" href="/tipos/season.css" />')
  .replace('variable: "--font-utrera-serif",', 'variable: "--font-utrera-serif", preload: false,'));
fs.writeFileSync("inicio.cjs", server.replace("return revision(req, res, handle);", `
    if (req.url.startsWith("/tipos/")) {
      if (!["nueva.andaluciaprops.es", "127.0.0.1:" + process.env.PORT].includes(req.headers.host) ||
          !["GET","HEAD"].includes(req.method) ||
          !/^\\/tipos\\/(season\\.css|SeasonMix-TRIAL-(Regular|RegularItalic)\\.woff2)$/.test(req.url)) {
        res.writeHead(404);
        return res.end();
      }
      res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
      res.setHeader("Content-Type", req.url.endsWith(".css") ? "text/css" : "font/woff2");
      return res.end(process.getBuiltinModule("node:fs").readFileSync(__dirname + req.url));
    }
    return revision(req, res, handle);`));

