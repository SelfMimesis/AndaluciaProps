import { expect, test } from "@playwright/test";

test("el botón de la derecha se transforma, cierra el menú y conserva el foco", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/catalogo");
  const bar = page.locator(".mainnav");
  const header = page.locator(".site-header");
  const trigger = header.getByRole("button", { name: "Abrir navegación" });
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await page.evaluate(() => document.fonts.ready);
  const brand = bar.locator(".wordmark");
  const bagBox = await bar.locator(".bag").boundingBox();
  const narrowMenu = await trigger.boundingBox();
  expect(bagBox!.x + bagBox!.width).toBeLessThanOrEqual(narrowMenu!.x);
  await page.setViewportSize({ width: 390, height: 780 });
  const light = await brand.evaluate((el) => getComputedStyle(el).color);
  await expect(header.locator("a:visible, button:visible")).toHaveCount(4);
  const y = await page.evaluate(() => {
    window.scrollTo({ top: 550, behavior: "instant" });
    return window.scrollY;
  });
  // Tap the visible sticky bar without the locator scrolling its layout box into view.
  const box = await trigger.boundingBox();
  if (!box) throw new Error("No se ve el botón del menú");
  const barBox = await bar.boundingBox();
  if (!barBox) throw new Error("No se ve la cabecera");
  const logoBox = await brand.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(menu).toBeVisible();
  await expect(page.locator(".site-header .wordmark")).toHaveCount(1);
  const dismiss = header.getByRole("button", { name: "Cerrar menú principal" });
  const closeBox = await dismiss.boundingBox();
  expect(closeBox).toEqual(box);
  expect(box.x + box.width).toBeGreaterThan(355);
  expect(box.y).toBeLessThan(20);
  await expect(dismiss.locator("i").nth(1)).toHaveCSS("opacity", "0");
  await expect(dismiss).toBeFocused();
  await expect(brand).toBeVisible();
  await expect(brand).toHaveCSS("color", await menu.evaluate((el) => getComputedStyle(el).color));
  expect(await brand.boundingBox()).toEqual(logoBox);
  expect(await brand.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return el.closest("a")?.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  })).toBe(true);
  expect(await menu.boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 390,
    height: 780,
  });
  const accountBox = await menu.getByRole("link").first().boundingBox();
  expect(accountBox?.y).toBeGreaterThanOrEqual(barBox.height);
  await expect(dismiss).toBeVisible();
  await expect(menu.getByRole("link", { name: "Contacto" })).toBeVisible();
  await expect(
    menu.getByRole("link", { name: "Mi cuenta y solicitudes" }),
  ).toHaveAttribute("href", "/cuenta");
  await expect(menu.getByRole("link").first()).toHaveText("Mi cuenta");
  await dismiss.click();
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(brand).toHaveCSS("color", light);
  expect(await brand.boundingBox()).toEqual(logoBox);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  await trigger.click();
  await expect(dismiss).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await menu.getByRole("searchbox").fill("BUTACA-0003");
  await menu.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page).toHaveURL(/catalogo\?q=BUTACA-0003/);
  await expect(menu).toHaveCount(0);

  await trigger.click();
  await page.setViewportSize({ width: 1200, height: 780 });
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeHidden();
  await expect(
    bar.getByRole("navigation", { name: "Principal" }),
  ).toBeVisible();
  await expect(
    bar.getByRole("button", { name: "Buscar en el catálogo" }),
  ).toBeVisible();
});
