import { test, expect } from "@playwright/test";

const sections = [
  { url: "/nosotros", title: /Una casa de atrezzo en Utrera/, photos: 4 },
  { url: "/contacto", title: /Hablemos de tu producción/, photos: 1 },
  { url: "/portfolio", title: /Nuestros proyectos/, photos: 6 },
];
test("las tres páginas editoriales conservan texto e imágenes legibles", async ({
  page,
}, info) => {
  if (info.project.name === "desktop")
    await page.setViewportSize({ width: 2547, height: 1267 });
  for (const section of sections) {
    const response = await page.goto(section.url);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      section.title,
    );
    const main = page.getByRole("main"),
      photos = main.getByRole("img");
    await expect(photos).toHaveCount(section.photos);
    const intro = main.locator("h1").locator("..").locator("p").last();
    const measure =
      section.url === "/portfolio"
        ? main.locator("h1").locator("../..").locator("p").last()
        : intro;
    expect((await measure.boundingBox())?.width).toBeGreaterThan(260);
    for (const photo of await photos.all()) {
      await photo.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          photo.evaluate((img) => (img as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(100);
    }
    expect((await photos.first().boundingBox())?.width).toBeGreaterThan(
      info.project.name === "desktop" ? 600 : 275,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: info.outputPath(section.url.slice(1) + ".png"),
      animations: "disabled",
    });
  }
});
test("equipo, visita al almacén y controles del archivo", async ({ page }) => {
  await page.goto("/nosotros");
  await page.getByRole("link", { name: "Conoce al equipo" }).click();
  for (const name of ["Sergio Mauriño", "Nuria", "Vanesa de la Haza"])
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  await page.goto("/contacto");
  const main = page.getByRole("main");
  await expect(
    main.getByRole("link", { name: /Teléfono del equipo/ }),
  ).toHaveAttribute("href", "tel:+34686940662");
  await expect(
    main.getByRole("link", { name: /Correo electrónico/ }),
  ).toHaveAttribute("href", "mailto:info@andaluciaprops.es");
  await expect(main.getByRole("link", { name: /Cómo llegar/ })).toHaveAttribute(
    "href",
    /destination=37\.175944%2C-5\.766639/,
  );
  await page.goto("/portfolio");
  const photo = page.getByRole("link", { name: /Ampliar fotografía/ }).first();
  await photo.click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toBeVisible();
  await expect(viewer).toContainText("1 / 6");
  await viewer.getByRole("button", { name: "Fotografía siguiente" }).click();
  await expect(viewer).toContainText("2 / 6");
  await page.keyboard.press("ArrowLeft");
  await expect(viewer).toContainText("1 / 6");
  await page.keyboard.press("Escape");
  await expect(viewer).not.toBeVisible();
  await expect(photo).toBeFocused();
});
