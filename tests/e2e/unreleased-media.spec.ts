import { expect, test } from "@playwright/test";
import { languages } from "../../src/features/i18n/languages";

const privatePaths = /\/(?:decorados|vestuario|video\/construccion|video\/vestuario|editorial\/caballe\/|editorial\/del-plano-al-rodaje)/;

test("los talleres no aparecen en los menús ni en el pie en ningún idioma", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/nosotros");
  for (const lang of Object.keys(languages)) {
    await page.evaluate(code => {
      localStorage.setItem("ap-language", code);
      window.dispatchEvent(new Event("ap-language"));
    }, lang);
    await expect(page.locator("html")).toHaveAttribute("lang", lang === "zh" ? "zh-Hans" : lang);
    await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    if (isMobile) await page.locator("button.mobile-menu").click();
    const menu = page.locator(isMobile ? "#mobile-navigation" : ".primary-nav");
    await expect(menu.locator('a[href="/nosotros"]')).toBeVisible();
    await expect(page.locator('footer a[href="/catalogo"]')).toHaveCount(1);
    await expect(page.locator('a[href="/decorados"], a[href="/vestuario"]')).toHaveCount(0);
    if (isMobile) {
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
    }
  }
});

test("las rutas y los archivos retirados no se sirven ni se anuncian", async ({ request }) => {
  test.skip(process.env.AP_QA_TALLERES === "1", "Copia de revisión con acceso directo");
  for (const path of ["/decorados", "/vestuario", "/video/construccion/caballe-original.mp4",
    "/video/vestuario/taller-boomerang.mp4", "/editorial/caballe/teatro.webp",
    "/editorial/del-plano-al-rodaje.jpg",
    "/_next/image?url=%2Feditorial%2Fcaballe%2Fteatro.webp&w=640&q=75"]) {
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
  }
  for (const path of ["/sitemap.xml", "/ai", "/llms.txt", "/llms-full.txt", "/index.md"]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    expect(await response.text(), path).not.toMatch(privatePaths);
  }
});

test("los enlaces privados abren ambos talleres sin anunciarlos", async ({page,request}) => {
  test.skip(process.env.AP_QA_TALLERES !== "1", "Solo en la copia privada");
  await page.emulateMedia({reducedMotion:"reduce"});
  for (const route of ["/decorados","/vestuario"]) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("article h1")).toBeVisible();
    await expect(page.locator('meta[name=robots]').first()).toHaveAttribute("content", /noindex/);
    await expect(page.locator('footer a, header nav a').filter({hasText:/Construcción|Vestuario|Decorados/})).toHaveCount(0);
    await expect(page.locator("#cuaderno h3")).toHaveCount(3);
    // Include alternate layouts and off-screen slides that the browser defers.
    const broken = await page.locator("article img").evaluateAll(async elements => {
      const failures: string[] = [];
      for (const image of elements as HTMLImageElement[]) {
        image.loading = "eager";
        try { await image.decode(); } catch { failures.push(image.currentSrc || image.src); }
      }
      return failures;
    });
    expect(broken).toEqual([]);
  }
  for (const path of ["/sitemap.xml", "/ai", "/llms.txt", "/llms-full.txt", "/index.md"]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    expect(await response.text(), path).not.toMatch(privatePaths);
  }
});
