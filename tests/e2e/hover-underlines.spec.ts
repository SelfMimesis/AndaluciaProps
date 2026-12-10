import { expect, test } from "@playwright/test";

test("Proyectos conserva una sola línea al entrar y al pasar el puntero", async ({page, isMobile}) => {
  await page.goto("/portfolio");
  if (isMobile) await page.getByRole("button", {name: "Abrir navegación"}).click();
  const active = page.locator("header a[aria-current=page]:visible").filter({hasText: "Proyectos"});
  const label = active.locator("[data-ink-label]");
  for (const hover of [false, true]) {
    if (hover) await active.hover();
    await expect(active).toHaveCSS("text-decoration-line", "none");
    await expect(active).toHaveCSS("background-image", "none");
    await expect(label).toHaveCSS("background-size", "100% 1px");
  }
});

test("dibuja el subrayado del menú y la pieza y respeta el movimiento reducido", async ({page, isMobile}) => {
  test.skip(isMobile, "El gesto hover requiere un puntero.");
  await page.goto("/catalogo");
  const menu = page.locator(".primary-nav a").first();
  const label = menu.locator("[data-ink-label]");
  const card = page.locator("[data-product-card]").first();
  const name = card.locator(".piece-name");
  await menu.hover();
  await expect(label).toHaveCSS("background-size", "100% 1px");
  await card.hover();
  await expect(name).toHaveCSS("background-size", "100% 1px");
  await expect(label).toHaveCSS("background-size", "0% 1px");
  await page.emulateMedia({reducedMotion: "reduce"});
  await menu.hover();
  await expect(label).toHaveCSS("background-size", "100% 1px");
  await page.locator("html").evaluate(el => el.setAttribute("dir", "rtl"));
  await expect(label).toHaveCSS("background-position-x", /^0(?:%|px)$/);
});
