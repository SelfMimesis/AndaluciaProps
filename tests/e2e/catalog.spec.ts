import { test, expect } from "@playwright/test";
test("una selección anterior conserva sus fechas y permite editar cada pieza por separado", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "andalucia-selection",
      JSON.stringify({
        submission: crypto.randomUUID(),
        production: "Ensayo de selección",
        pickup: "2042-06-03",
        due: "2042-06-06",
        transport: false,
        notes: "",
        items: ["A", "B"].map((id) => ({
          id,
          name: "Pieza de prueba " + id,
          slug: "prueba-" + id,
          quantity: 1,
          image: null,
        })),
      }),
    ),
  );
  await page.goto("/seleccion");
  const a = page.getByRole("region", { name: "Pieza de prueba A" });
  const b = page.getByRole("region", { name: "Pieza de prueba B" });
  await expect(a.getByLabel("Recogida")).toHaveValue("2042-06-03");
  await b.getByLabel("Devolución").fill("2042-06-20");
  await b.getByLabel("Recogida").fill("2042-06-18");
  await page.reload();
  await expect(b.getByLabel("Recogida")).toHaveValue("2042-06-18");
  await expect(a.getByLabel("Devolución")).toHaveValue("2042-06-06");
  await a.getByRole("button", { name: /Eliminar/ }).click();
  await expect(b.getByLabel("Devolución")).toHaveValue("2042-06-20");
});
test("recorre el catálogo, amplía una foto y conserva la selección", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /Objetos con.*historia/,
  );
  await expect(page.locator(".heroimage")).toBeVisible();
  await page
    .getByRole("link", { name: "Explorar el catálogo", exact: true })
    .click();
  await page.getByLabel("Buscar por nombre o referencia").fill("BUTACA-0003");
  await page
    .getByRole("button", { name: "Aplicar búsqueda", exact: true })
    .click();
  await expect(page).toHaveURL(/q=BUTACA-0003/);
  const main = page.getByRole("main");
  await expect(main.getByText("1 pieza", { exact: true })).toBeVisible();
  await main
    .getByRole("heading", { level: 3, name: /Sillón Victoriano/ })
    .getByRole("link")
    .click();
  await page.getByRole("button", { name: /Ampliar/ }).click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(page.locator("dialog")).not.toBeVisible();
  const calendar = page.getByRole("form", { name: "Disponibilidad" });
  await calendar.getByRole("button", { name: "Mes siguiente" }).click();
  await expect(
    calendar.getByRole("button", { name: /, Por confirmar$/ }).first(),
  ).toBeEnabled();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await calendar.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("calendario-ficha.png") });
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
test("combina colores y etiquetas, conserva la consulta y permite quitar filtros", async ({
  page,
}, info) => {
  await page.goto("/catalogo");
  const toggle = page.getByRole("button", { name: /^Filtros/ });
  const expand = async () => {
    if (
      (await toggle.isVisible()) &&
      (await toggle.getAttribute("aria-expanded")) === "false"
    )
      await toggle.click();
  };
  await expand();
  await page
    .getByRole("link", { name: "Filtrar por Color: Verde", exact: true })
    .click();
  await expect(page).toHaveURL(/a.Color=Verde/);
  await expand();
  await page
    .getByRole("link", { name: "Filtrar por Color: Rosa", exact: true })
    .click();
  await expect(page).toHaveURL(/a.Color=Verde&a.Color=Rosa/);
  await expand();
  await page
    .getByRole("link", { name: "Filtrar por etiqueta: Floral", exact: true })
    .click();
  await expect(page).toHaveURL(/etiqueta=Floral/);
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 3 })).toContainText(
    "Pantalla de lámpara",
  );
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Quitar filtro Rosa", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Quitar filtro Rosa", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Sin piezas en esta búsqueda" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Limpiar filtros", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Catálogo", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath("catalogo.png") });
});
test("elige un alquiler entre dos meses desde el calendario rápido", async ({
  page,
}, info) => {
  await page.goto("/catalogo?categoria=Sillas");
  await page.locator(".quickadd").first().click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Disponibilidad" }),
  ).toBeVisible();
  await dialog.getByLabel("Recogida", { exact: true }).fill("2096-02-28");
  const leap = dialog.getByRole("button", {
    name: /29 de febrero de 2096, Por confirmar/,
  });
  await expect(leap).toBeEnabled();
  await leap.click();
  // A complete range starts again on the next day click.
  await leap.click();
  await dialog.getByRole("button", { name: "Mes siguiente" }).click();
  await dialog
    .getByRole("button", { name: /1 de marzo de 2096, Por confirmar/ })
    .first()
    .click();
  await expect(dialog.getByLabel("Recogida", { exact: true })).toHaveValue(
    "2096-02-29",
  );
  await expect(dialog.getByLabel("Devolución", { exact: true })).toHaveValue(
    "2096-03-01",
  );
  await expect(
    dialog.getByText(
      "El almacén confirmará estas fechas al revisar tu solicitud.",
    ),
  ).toBeVisible();
  expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
    true,
  );
  await dialog.screenshot({ path: info.outputPath("calendario-rapido.png") });
  await dialog.getByRole("button", { name: "Añadir a mi selección" }).click();
  await expect(dialog).not.toBeVisible();
  await page.goto("/seleccion");
  await expect(page.getByLabel("Recogida", { exact: true })).toHaveValue(
    "2096-02-29",
  );
  await expect(page.getByLabel("Devolución", { exact: true })).toHaveValue(
    "2096-03-01",
  );
});
test("permite reintentar el calendario al recuperar la conexión", async ({
  page,
}) => {
  const availability = "**/api/disponibilidad/**";
  await page.route(availability, (route) => route.abort("connectionfailed"));
  await page.goto(
    "/catalogo/sillon-victoriano-de-madera-con-respaldo-de-rejilla-y-asiento-tapizado-2",
  );
  const form = page.getByRole("form", { name: "Disponibilidad" });
  await expect(
    form.getByText("No se ha podido consultar la disponibilidad."),
  ).toBeVisible();
  await expect(
    form.getByRole("button", { name: /, Sin consultar$/ }).first(),
  ).toBeDisabled();
  await page.unroute(availability);
  await form.getByRole("button", { name: "Reintentar" }).click();
  await expect(
    form.getByRole("button", { name: /, Por confirmar$/ }).first(),
  ).toBeEnabled();
});
test("sirve fotografías, redirige la URL antigua y evita desbordamientos", async ({
  page,
  request,
}, info) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const heading = page.getByRole("heading", { level: 1 });
  const appearance = await heading.evaluate((el) => ({
    family: getComputedStyle(el).fontFamily,
    normal: [el, ...el.querySelectorAll("*")].every(
      (node) => getComputedStyle(node).fontStyle === "normal",
    ),
    loaded: [...document.fonts].some(
      (font) =>
        font.family.toLowerCase().includes("editorial") &&
        font.style === "normal" &&
        font.status === "loaded",
    ),
  }));
  expect(appearance.family).toContain("editorial");
  expect(appearance.normal && appearance.loaded).toBe(true);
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
