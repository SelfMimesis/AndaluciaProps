import { expect, test } from "@playwright/test";

test("las rutas inexistentes muestran la 404 de la marca y permiten volver al catálogo", async ({ page }) => {
  for (const path of ["/pagina-no-encontrada", "/ruta-que-no-existe/otra", "/catalogo/pieza-inexistente-qa-404"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Pieza fuera de escena." })).toBeVisible();
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    const art = page.locator('section[aria-labelledby="missing-heading"] [aria-hidden="true"][data-ready]');
    await expect(art.locator("svg")).toBeVisible();
    const frames = await art.evaluate(async (el) => {
      const first = el.innerHTML;
      await new Promise((resolve) => setTimeout(resolve, 210));
      return el.innerHTML !== first;
    });
    expect(frames).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole("link", { name: "Explorar el catálogo" }).click();
  await expect(page).toHaveURL(/\/catalogo$/);
});

test("la página 404 permite salir al catálogo con JavaScript desactivado", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    const response = await page.goto("/pagina-no-encontrada");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Pieza fuera de escena." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Explorar el catálogo" })).toHaveAttribute("href", "/catalogo");
  } finally {
    await context.close();
  }
});

test("la 404 respeta el movimiento reducido y el idioma árabe", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("ap-language", "ar"));
  let loads = 0;
  page.on("request", (request) => { if (request.url().endsWith("/marca/botijo-blanco.json")) loads++; });
  await page.goto("/pagina-no-encontrada");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "هذه القطعة خارج المشهد." })).toBeVisible();
  await expect(page.getByRole("link", { name: "تصفح الكتالوج" })).toBeVisible();
  expect(loads).toBe(0);
});
