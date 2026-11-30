import { expect, test } from "@playwright/test";

test("el fondo del menú móvil se despliega desde arriba detrás de la marca fija", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/catalogo");
  const bar = page.locator(".mainnav");
  const trigger = bar.getByRole("button", { name: "Abrir navegación" });
  const menu = page.getByRole("navigation", { name: "Menú principal" });
  await page.evaluate(() => document.fonts.ready);
  const brand = bar.locator(".wordmark");
  const light = await brand.evaluate((el) => getComputedStyle(el).color);
  await expect(bar.locator("a:visible, button:visible")).toHaveCount(3);
  const y = await page.evaluate(() => {
    window.scrollTo({ top: 550, behavior: "instant" });
    return window.scrollY;
  });
  // Tap the visible sticky bar without the locator scrolling its layout box into view.
  const box = await trigger.boundingBox();
  if (!box) throw new Error("No se ve el botón del menú");
  const brandBox = await brand.boundingBox();
  const barBox = await bar.boundingBox();
  if (!barBox) throw new Error("No se ve la cabecera");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(menu).toBeVisible();
  await expect(page.locator(".site-header .wordmark")).toHaveCount(1);
  expect(await brand.boundingBox()).toEqual(brandBox);
  await expect(brand).toHaveCSS("color", "rgb(32, 54, 42)");
  expect(await menu.boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 390,
    height: 780,
  });
  const accountBox = await menu.getByRole("link").first().boundingBox();
  expect(accountBox?.y).toBeGreaterThanOrEqual(barBox.height);
  expect(
    await bar.locator(".mobile-menu").evaluate((button) => {
      const box = button.getBoundingClientRect();
      return button.contains(
        document.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2,
        ),
      );
    }),
  ).toBe(true);
  await expect(menu.getByRole("link", { name: "Contacto" })).toBeVisible();
  await expect(
    menu.getByRole("link", { name: "Mi cuenta y solicitudes" }),
  ).toHaveAttribute("href", "/cuenta");
  await expect(menu.getByRole("link").first()).toHaveText("Mi cuenta");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(brand).toHaveCSS("color", light);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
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
