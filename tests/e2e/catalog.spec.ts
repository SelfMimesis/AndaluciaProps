import { test, expect } from "@playwright/test";
test("recorre el catálogo, amplía una foto y conserva la selección", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /Objetos con.*historia/,
  );
  await expect(page.locator(".heroimage")).toBeVisible();
  await page
    .getByRole("link", { name: "Explorar el catálogo", exact: true })
    .click();
  await page.getByLabel("Buscar por nombre o referencia").fill("BUTACA-0003");
  await page.getByRole("button", { name: "Aplicar" }).click();
  await expect(page.locator(".results")).toContainText("1 pieza");
  await page.locator(".product h3 a").click();
  await page.getByRole("button", { name: /Ampliar/ }).click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.getByLabel("Unidades").fill("2");
  await page.getByRole("button", { name: "Añadir a mi selección" }).click();
  await page.locator("a.bag").click();
  await expect(page.locator(".cartrow input")).toHaveValue("2");
  await page.reload();
  await expect(page.locator(".cartrow input")).toHaveValue("2");
  await page.getByRole("button", { name: /Eliminar / }).click();
  await expect(page.getByRole("status").first()).toHaveText(
    "Tu selección está vacía.",
  );
});
test("filtra por una categoría real y protege el panel", async ({ page }) => {
  await page.goto("/");
  await page.locator(".categorycard").first().click();
  await expect(page).toHaveURL(/categoria=Sillas/);
  await expect(page.locator(".product")).toHaveCount(1);
  await page.goto("/admin/productos/nuevo");
  await expect(page).toHaveURL(/acceso\?panel=1/);
  await expect(page.locator("body")).not.toContainText("Notas internas");
});
test("sirve fotografías, redirige la URL antigua y evita desbordamientos", async ({
  page,
  request,
}, info) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator(".heroimage")
        .evaluate((e) => (e as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({ path: info.outputPath("portada.png") });
  const res = await request.get(
    "/tienda/ambientacion/ambientacion-recursos/bandeja-rectangular-de-mimbre-trenzado-2",
    { maxRedirects: 0 },
  );
  expect(res.status()).toBe(301);
});
