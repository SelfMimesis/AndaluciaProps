import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";

const headingFamily = "utreraSerif";
const firstHeadingFamily = new RegExp("^[^,]*" + headingFamily, "i");
const hasMdUi = existsSync("public/fonts/md-ui/faces.css");

test("la ficha de carga reserva el encuadre hasta que llega la fotografía", async ({ page }) => {
  let releasePhotos!: () => void;
  const pending = new Promise<void>(resolve => { releasePhotos = resolve; });
  await page.route("**/*", async route => {
    if (route.request().resourceType() === "image" && !route.request().url().includes("image-shimmer")) await pending;
    await route.continue();
  });
  const photo = page.locator("main [data-product-card] img").first();
  try {
    await page.goto("/catalogo", { waitUntil: "domcontentloaded" });
    await expect(photo).toHaveCSS("background-image", /image-shimmer/);
    await expect(photo).toHaveCSS("background-color", "rgb(228, 228, 228)");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(photo).toHaveCSS("background-image", "none");
    await expect(photo).toHaveCSS("background-color", "rgb(228, 228, 228)");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(photo).toHaveCSS("background-image", /image-shimmer/);
    const frame = await photo.boundingBox();
    expect(frame).not.toBeNull();
    releasePhotos();
    await expect(photo).not.toHaveAttribute("data-image-loading");
    await expect(photo).toHaveCSS("background-image", "none");
    const loaded = await photo.boundingBox();
    expect(loaded?.width).toBe(frame?.width);
    expect(loaded?.height).toBe(frame?.height);
    expect(await photo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  } finally {
    releasePhotos();
  }
});

test("el catálogo reúne estilo y época y permite abrir el filtro de género", async ({ page }) => {
  await page.goto("/catalogo?a.Estilo=Victoriano");
  await expect(page.locator("main .product").first()).toBeVisible();
  const rail = page.locator("main aside");
  const toggle = rail.getByRole("button", { name: /^Filtros/ });
  if (await toggle.isVisible()) await toggle.click();
  const headings = rail.locator("summary");
  await expect(headings.filter({ hasText: /^(Estilo|Época|Época \/ Estilo)$/ })).toHaveCount(0);
  const style = headings.filter({ hasText: /^Estilo \/ Época$/ });
  await style.click();
  await expect(rail.getByRole("link", { name: "Quitar Estilo / Época: Victoriano" })).toBeVisible();
  const genre = headings.filter({ hasText: /^Género cinematográfico$/ });
  await genre.click();
  const panel = rail.locator("details[open]");
  await expect(panel).toHaveCount(1);
  await expect(panel.locator("summary")).toHaveText("Género cinematográfico");
  await expect(panel.locator("p, a").first()).toBeVisible();
});

test("la barra de categorías conserva color, eje y arrastre si cambia el estilo nativo tras recargar", async ({ page }) => {
  await page.goto("/catalogo");
  await page.reload();
  const rail = page.locator("main aside");
  const toggle = rail.getByRole("button", {name: /^Filtros/});
  if (await toggle.isVisible()) await toggle.click();
  const list = rail.getByRole("navigation", {name: "Categorías del catálogo"});
  // Exercise the same overflow behaviour with the smaller QA inventory.
  await page.addStyleTag({content: 'nav[aria-label="Categorías del catálogo"] {max-height: 72px}'});
  const track = list.getByRole("scrollbar", {name: "Categorías"});
  await expect(track).toBeVisible();
  const thumb = track.locator("span");
  const initial = (await thumb.boundingBox())!;
  await page.addStyleTag({content: `
    nav[data-scroll-control] { scrollbar-width: auto !important; scrollbar-color: auto !important; }
    nav[data-scroll-control]::-webkit-scrollbar { display: block !important; width: 10px !important; }
    nav[data-scroll-control]::-webkit-scrollbar-thumb { background: #455a64 !important; }
    nav[data-scroll-control]::-webkit-scrollbar-track { background: #b0bec5 !important; }
  `});
  const arrow = (await rail.locator("details[open] summary svg").first().boundingBox())!;
  await expect(thumb).toHaveCSS("background-color", "rgb(32, 54, 42)");
  expect((await thumb.boundingBox())!.x).toBeCloseTo(initial.x, 0);
  expect(initial.x + initial.width / 2).toBeCloseTo(arrow.x + arrow.width / 2, 0);
  expect(await list.evaluate(n => n.getBoundingClientRect().right - n.parentElement!.getBoundingClientRect().right)).toBeGreaterThan(10);
  await track.press("End");
  await expect.poll(() => list.evaluate(n => n.scrollTop + n.clientHeight >= n.scrollHeight - 1)).toBe(true);
  await track.press("Home");
  await expect.poll(() => list.evaluate(n => n.scrollTop)).toBe(0);
  const bounds = (await track.boundingBox())!;
  const x = initial.x + initial.width / 2;
  await page.mouse.move(x, bounds.y + 3);
  await page.mouse.down();
  await page.mouse.move(x, bounds.y + bounds.height - 1, {steps: 4});
  await page.mouse.up();
  await expect.poll(() => list.evaluate(n => n.scrollTop)).toBeGreaterThan(0);
});

test("al cambiar de categoría desde abajo se ve el inicio del nuevo listado", async ({ page }) => {
  await page.goto("/catalogo");
  const rail = page.locator("main aside");
  const toggle = rail.getByRole("button", { name: /^Filtros/ });
  const category = rail.locator("nav a").filter({ hasText: /^Hospital$/ });
  await page.evaluate(() => window.scrollTo(0, 2000));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
  if (await toggle.isVisible()) await toggle.click();
  await category.click();
  await expect(category).toHaveAttribute("aria-current", "true");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  if (await toggle.isVisible() && await toggle.getAttribute("aria-expanded") === "true")
    await toggle.press("Escape");
  await expect(page.locator("main [data-product-card]").first()).toBeInViewport();
});

test("los filtros siguen bajo la cabecera mientras se recorren las piezas", async ({ page }) => {
  await page.goto("/catalogo");
  const rail = page.locator("main aside");
  const header = page.locator(".site-header");
  const toggle = rail.getByRole("button", {name: /^Filtros/});
  const mobile = await toggle.isVisible();
  const bounds = await rail.evaluate(el => ({
    start: el.getBoundingClientRect().top + scrollY,
    end: el.parentElement!.getBoundingClientRect().bottom + scrollY - el.getBoundingClientRect().height,
  }));
  const pinnedTop = (await header.boundingBox())!.height + (mobile ? 0 : 12);
  const offsets = [0.35, 0.65].map(fraction => Math.round(bounds.start - pinnedTop + (bounds.end - bounds.start) * fraction));
  for (const offset of offsets) {
    await page.evaluate(y => window.scrollTo({top:y, behavior:"instant"}), offset);
    const headerBox = await header.boundingBox();
    const railBox = await rail.boundingBox();
    expect(Math.abs(railBox!.y - (headerBox!.y + headerBox!.height + (mobile ? 0 : 12)))).toBeLessThan(2);
  }
  if (mobile) {
    const card = page.locator("main .product").first();
    const top = (await card.boundingBox())!.y;
    const box = (await toggle.boundingBox())!;
    // Tap the pinned control directly. Locator clicks scroll it to the document scroll-padding first.
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(rail.locator("summary").first()).toBeVisible();
    expect((await card.boundingBox())!.y).toBeCloseTo(top, 0);
    await toggle.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }
});
test("las galerías de portada se recorren por separado y conservan la selección rápida", async ({
  page,
}) => {
  await page.goto("/");
  const categories = page.locator("#categorias");
  const latest = page.locator("#ultimas-incorporaciones");
  const count = await latest.locator("li").count();
  const position = latest.getByRole("slider");
  await position.focus();
  await position.press("End");
  await expect(position).toHaveValue(String(count));
  await expect(categories.getByRole("slider")).toHaveValue("1");
  await position.press("Home");
  await latest
    .getByRole("button", { name: /Añadir .* a mi selección/ })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("button", { name: /Cerrar/ })
    .last()
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("las piezas relacionadas comparten los márgenes y las flechas de la portada", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 2542, height: 1267 });
  await page.addInitScript(() => localStorage.setItem("ap-essential-cookie-notice", "1"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const home = page.locator("#ultimas-incorporaciones");
  const homeRail = (await home.getByRole("list").boundingBox())!;
  await expect(home.getByRole("button", { name: "Pieza siguiente" })).toBeVisible();

  await page.goto("/catalogo/bandeja-rectangular-de-mimbre-trenzado-2");
  const related = page.locator("#piezas-relacionadas");
  const rail = related.getByRole("list");
  await expect(rail).toBeVisible();
  for (const element of [rail, related.locator("header")]) {
    const box = (await element.boundingBox())!;
    expect(box.x).toBeCloseTo(homeRail.x, 0);
    expect(box.width).toBeCloseTo(homeRail.width, 0);
  }
  const previous = related.getByRole("button", { name: "Pieza anterior" });
  const next = related.getByRole("button", { name: "Pieza siguiente" });
  if (await rail.evaluate(el => el.scrollWidth <= el.clientWidth + 1)) {
    await expect(next).toHaveCount(0);
    return;
  }
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(related.getByRole("slider")).toHaveValue("2");
  expect(await rail.evaluate(el => Math.abs(el.scrollLeft))).toBeGreaterThan(0);
  await previous.click();
  await expect(previous).toBeDisabled();
  await rail.press("End");
  await expect(next).toBeDisabled();
});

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
  const main = page.getByRole("main");
  await main.getByRole("searchbox", { name: "Nombre, material o estilo" }).fill("BUTACA-0003");
  await main
    .getByRole("button", { name: "Aplicar búsqueda", exact: true })
    .click();
  await expect(page).toHaveURL(/q=BUTACA-0003/);
  await expect(main.locator(".product").first()).toBeVisible();
  const count = await main.locator(".product").count();
  await expect(main.getByText(count + (count === 1 ? " pieza" : " piezas"), { exact: true })).toBeVisible();
  await expect(page.locator("#pie-de-pagina")).toBeVisible();
  await expect(main.locator(".product").filter({hasText:"BUTACA-0003"})).toHaveCount(0);
  await main
    .getByRole("heading", { level: 3, name: /Sillón victoriano/ })
    .getByRole("link")
    .click();
  await expect(page.getByRole("main").getByText(/REF\.\s*BUTACA-0003/i).first()).toBeVisible();
  await page.getByRole("button", { name: /Ampliar/ }).click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(page.locator("dialog")).not.toBeVisible();
  const calendar = page.getByRole("form", { name: "Disponibilidad" });
  await calendar.getByRole("button", { name: "Mes siguiente" }).click();
  await expect(
    calendar.getByRole("button", { name: /, Disponible$/ }).first(),
  ).toBeEnabled();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await calendar.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("calendario-ficha.png") });
  const units = page.getByLabel("Unidades");
  await units.click();
  await expect(units).toHaveCSS("outline-style", "none");
  await expect(units).not.toHaveCSS("box-shadow", "none");
  await units.fill("2");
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
  const category = page.locator("#categorias").getByRole("link", { name: "Exterior", exact: true });
  const destination = await category.getAttribute("href");
  await category.click();
  await expect(page).toHaveURL(new URL(destination!, page.url()).href);
  await expect(page.locator(".product").first()).toBeVisible();
  await page.goto("/admin/productos/nuevo");
  await expect(page).toHaveURL(/acceso\?panel=1/);
  await expect(page.locator("body")).not.toContainText("Notas internas");
});
test("muestra la rueda completa y vuelve arriba al cambiar el color desde abajo", async ({ page }) => {
  await page.goto("/catalogo");
  const consent = page.getByRole("button", { name: /rechazar|solo esenciales/i }).first();
  if (await consent.isVisible()) await consent.click();
  await page.evaluate(() => window.scrollTo({ top: 1000, behavior: "instant" }));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
  const rail = page.locator("main aside");
  const toggle = rail.getByRole("button", { name: /^Filtros/ });
  if (await toggle.isVisible()) await toggle.click();
  await rail.locator("summary").filter({ hasText: /^Color$/ }).click();
  const wheel = rail.getByRole("button", { name: "Rueda de color" });
  const fits = await wheel.evaluate(node => {
    const rect = node.getBoundingClientRect();
    const panel = node.closest("aside")!.querySelector("[data-open]")!;
    const start = panel.getBoundingClientRect().left + panel.clientLeft;
    return Math.abs(rect.width - rect.height) < 1 && rect.left >= start - 1
      && rect.right <= start + panel.clientWidth + 1 && panel.scrollWidth <= panel.clientWidth + 1;
  });
  expect(fits).toBe(true);
  await rail.locator('a[title="Antracita"]').click();
  await expect(page).toHaveURL(/a.Color=Antracita/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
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
  const groups = page.locator("details[data-filter-group]:visible");
  await expect(groups.first()).toHaveAttribute("open", "");
  await groups.locator("summary").filter({ hasText: /^Color$/ }).click();
  await expect(page.locator("details[data-filter-group][open]:visible")).toHaveCount(1);
  const originalDocument = await page.evaluate(() => performance.timeOrigin);
  const wheel = page.getByRole("button", { name: "Rueda de color" });
  const chips = page.locator("details[open] a[title] > span");
  await expect(chips).toHaveCount(10);
  const samples = await chips.evaluateAll(nodes => nodes.map(node => {
    const { top, width, height } = node.getBoundingClientRect();
    const name = node.closest("a")!.title;
    return { top: Math.round(top), width, height, metallic: /^(plateado|dorado|nácar|cobre)$/i.test(name) };
  }));
  const row = (metallic: boolean) => [...new Set(samples.filter(s => s.metallic === metallic).map(s => s.top))];
  const normalRow = row(false);
  const specialRow = row(true);
  expect(normalRow).toHaveLength(1);
  expect(specialRow).toHaveLength(1);
  expect(specialRow[0]).toBeGreaterThan(normalRow[0]);
  for (const sample of samples) {
    expect(sample.width).toBeGreaterThan(0);
    expect(sample.width).toBeLessThanOrEqual(16);
    expect(sample.height).toBeCloseTo(sample.width, 1);
  }
  await page.getByRole("link", { name: "Filtrar por Color: Antracita", exact: true }).click();
  await expect(page).toHaveURL(/a.Color=Antracita/);
  await wheel.click({position:{x:50,y:45}});
  await expect(page).toHaveURL(/a.Color=%23/i);
  await expect(page.getByText("Color seleccionado", {exact:false}).first()).toBeVisible();
  await page.getByLabel("Elegir color por nombre").selectOption("Rosa");
  await expect(page).toHaveURL(/a.Color=Rosa/);
  expect(new URL(page.url()).searchParams.getAll("a.Color")).toEqual(["Rosa"]);
  await expect(page.getByText("Por similitud de color")).toBeVisible();
  await groups.locator("summary").filter({ hasText: /^Etiquetas$/ }).click();
  await expect(wheel).toBeHidden();
  await page.getByRole("link", {name:"Filtrar por etiqueta: Floral",exact:true}).click();
  await expect(page).toHaveURL(/etiqueta=Floral/);
  await page.getByRole("link", {name:"Quitar color seleccionado"}).click();
  await expect(page).not.toHaveURL(/a.Color=/);
  await expect(page).toHaveURL(/etiqueta=Floral/);
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(originalDocument);
  await expect(page.locator(".product .piece-name").first()).toHaveCSS("text-overflow","ellipsis");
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
    name: /29 de febrero de 2096, Disponible/,
  });
  await expect(leap).toBeEnabled();
  await leap.click();
  // A complete range starts again on the next day click.
  await leap.click();
  await dialog.getByRole("button", { name: "Mes siguiente" }).click();
  await dialog
    .getByRole("button", { name: /1 de marzo de 2096, Disponible/ })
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
      "Hay disponibilidad para todo el intervalo.",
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
    form.getByRole("button", { name: /, Disponible$/ }).first(),
  ).toBeEnabled();
});
test("el calendario conserva las fuentes del catálogo y navega en árabe", async ({page}) => {
  await page.addInitScript(() => localStorage.setItem("ap-language", "ar"));
  await page.goto("/catalogo/sillon-victoriano-de-madera-con-respaldo-de-rejilla-y-asiento-tapizado-2");
  const form = page.locator("form").filter({has: page.locator('input[name="pickup"]')}).first();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveCSS("font-family", firstHeadingFamily);
  const next = form.getByRole("button", {name: "الشهر التالي", exact:true});
  await expect(next).toBeVisible();
  const month = form.locator('span[aria-live="polite"]');
  await expect(month).toHaveCSS("font-family", hasMdUi ? /^"MD UI",/ : /^manrope/i);
  const previous = await month.innerText();
  await next.click();
  await expect(month).not.toHaveText(previous);
  await expect(form.locator('button[data-state="available"]').first()).toHaveAttribute("aria-label", /متاح$/);
  expect(await form.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
test("sirve fotografías, redirige la URL antigua y evita desbordamientos", async ({
  page,
  request,
}, info) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const heading = page.getByRole("heading", { level: 1 });
  const appearance = await heading.evaluate((el, expectedFamily) => ({
    family: getComputedStyle(el).fontFamily,
    normal: [el, ...el.querySelectorAll("*")].every(
      (node) => getComputedStyle(node).fontStyle === "normal",
    ),
    loaded: [...document.fonts].some(
      (font) =>
        font.family.toLowerCase().includes(expectedFamily.toLowerCase()) &&
        font.style === "normal" &&
        font.status === "loaded",
    ),
  }), headingFamily);
  expect(appearance.family).toMatch(firstHeadingFamily);
  await expect(page.locator(".header-brand .wordmark").first()).toHaveCSS("font-family", /^[^,]*junicode/i);
  if (hasMdUi) {
    await expect(page.locator(".hero-intro")).toHaveCSS("font-family", /^"MD UI XL",/);
    await expect(page.locator(".hero .eyebrow")).toHaveCSS("font-family", /^"MD UI XS",/);
  }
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

test("el catálogo añade la siguiente tanda sin cambiar de página y la conserva al volver de una ficha", async ({page}) => {
  await page.setViewportSize({width: page.viewportSize()!.width, height: 620});
  await page.goto("/catalogo?orden=nombre");
  const cards = page.locator("main .product:visible h3 a");
  await expect(cards.first()).toBeVisible();
  const total = parseInt(await page.locator("main header h1 + span:visible").innerText(), 10);
  test.skip(total <= 48, "El inventario de este entorno cabe en una tanda.");
  await expect(cards).toHaveCount(48);
  await expect(page.locator("#pie-de-pagina")).toBeHidden();
  const first = await cards.first().getAttribute("href");
  const origin = await page.evaluate(() => performance.timeOrigin);
  let releaseBatch!: () => void;
  const pending = new Promise<void>(resolve => { releaseBatch = resolve; });
  await page.route("**/api/catalogo?**", async route => { await pending; await route.continue(); });
  try {
    await cards.nth(47).scrollIntoViewIfNeeded();
    const skeletons = page.locator("main div[data-image-loading]");
    await expect(skeletons).toHaveCount(6);
    await expect(skeletons.first()).toHaveCSS("background-image", /image-shimmer/);
  } finally { releaseBatch(); }
  await expect(cards).toHaveCount(Math.min(total,72));
  const links = await cards.evaluateAll(els => els.map(el => el.getAttribute("href")));
  expect(new Set(links).size).toBe(links.length);
  expect(links[0]).toBe(first);
  await expect(page).toHaveURL(/\/catalogo\?orden=nombre$/);
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin);
  const piece = cards.nth(Math.min(50, total - 1));
  const name = await piece.innerText();
  await piece.click();
  await expect(page.getByRole("heading", {name,exact:true,level:1})).toBeVisible();
  await page.getByRole("link",{name:/Catálogo/}).filter({hasText:"← Catálogo"}).click();
  await expect(cards.filter({hasText:name}).first()).toBeVisible();
});
