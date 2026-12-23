import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { interfaceText } from "../../src/features/i18n/interface";
import { isLanguage } from "../../src/features/i18n/languages";

// Local design review. The only browser target is the public home on this computer.
async function main() {
  const width = 412, height = 924;
  const lang = process.argv[2] ?? "es";
  if (!isLanguage(lang)) throw Error("Idioma desconocido.");
  const template = await readFile(new URL("./encuadre-portada.html", import.meta.url), "utf8");
  const html = template.replaceAll("{{lang}}", lang).replaceAll("{{dir}}", lang === "ar" ? "rtl" : "ltr")
    .replace(/\{\{([^{}]+)\}\}/g, (_, key: string) => lang === "es" ? key : interfaceText(key, lang) ?? key);
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.addInitScript(language => {
      localStorage.setItem("ap-language", language);
      localStorage.setItem("ap-essential-cookie-notice", "1");
      sessionStorage.setItem("ap-brand-entrance", "1");
    }, lang);
    await page.goto("http://127.0.0.1:3001/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(language => document.documentElement.lang.startsWith(language) &&
      (document.querySelector<HTMLVideoElement>(".hero-video")?.readyState ?? 0) >= 2, lang);
    await page.evaluate(async () => {
      await document.fonts.ready;
      const video = document.querySelector<HTMLVideoElement>(".hero-video")!;
      video.pause();
      if (video.currentTime > 0) {
        await new Promise<void>(resolve => {
          video.addEventListener("seeked", () => resolve(), { once: true });
          video.currentTime = 0;
        });
      }
      const still = document.createElement("canvas");
      still.width = video.videoWidth;
      still.height = video.videoHeight;
      still.getContext("2d")!.drawImage(video, 0, 0);
      const frame = video.parentElement!;
      const layer = document.createElement("div");
      layer.id = "preview-still";
      const cover = Math.max(frame.clientWidth / still.width, frame.clientHeight / still.height);
      Object.assign(layer.style, {
        position: "absolute", inset: "0", backgroundRepeat: "no-repeat",
        backgroundImage: `url(${still.toDataURL()})`,
        backgroundPosition: getComputedStyle(video).objectPosition,
      });
      // Start from the site's cover crop, including its mobile offset and RTL rule.
      layer.dataset.x = layer.style.backgroundPositionX;
      layer.dataset.y = layer.style.backgroundPositionY;
      layer.dataset.width = String(cover * still.width);
      layer.dataset.height = String(cover * still.height);
      frame.replaceChildren(layer);
    });

    // A single frozen tab serves all requests. Never capture between another request's edits.
    let pending = Promise.resolve();
    const server = createServer((request, response) => {
      response.setHeader("Cache-Control", "no-store");
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (request.method !== "GET") { response.writeHead(405).end(); return; }
      if (url.pathname === "/") {
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(html);
        return;
      }
      if (url.pathname !== "/portada.png") { response.writeHead(404).end(); return; }
      const values = { zoom: 100, x: 0, y: 0, shade: 0 };
      const limits = { zoom: [40, 250], x: [-500, 500], y: [-650, 650], shade: [0, 80] };
      for (const key of Object.keys(values) as (keyof typeof values)[]) {
        const value = Number(url.searchParams.get(key) ?? values[key]);
        const [min, max] = limits[key];
        if (!Number.isInteger(value) || value < min || value > max) { response.writeHead(400).end(); return; }
        values[key] = value;
      }
      pending = pending.then(async () => {
        if (response.destroyed) return;
        await page.locator("#preview-still").evaluate((layer: HTMLElement, { zoom, x, y, shade }) => {
          const base = layer.dataset;
          layer.style.backgroundSize = `${Number(base.width) * zoom / 100}px ${Number(base.height) * zoom / 100}px`;
          layer.style.backgroundPositionX = `calc(${base.x} + ${x}px)`;
          layer.style.backgroundPositionY = `calc(${base.y} + ${y}px)`;
          layer.style.filter = `brightness(${1 - shade / 100})`;
        }, values);
        const png = await page.screenshot({ animations: "disabled" });
        response.writeHead(200, { "Content-Type": "image/png" }).end(png);
      }).catch(() => { response.writeHead(503).end(); });
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.once("close", resolve);
      server.listen(3105, "127.0.0.1", () => console.log("Encuadre de portada: http://127.0.0.1:3105/"));
    });
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
