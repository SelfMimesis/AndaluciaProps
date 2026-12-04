import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("el idioma del catálogo se conserva y el español recupera el texto original", async ({ page }) => {
  await page.goto("/catalogo?categoria=Deportes");
  const heading = page.getByRole("heading", { level: 1 });
  const picker = page.locator('.site-header button[aria-haspopup="menu"]');
  const options = page.getByRole("menuitemradio");
  async function choose(code: string) {
    await picker.click();
    await expect(options).toHaveCount(10);
    await options.filter({ has: page.locator(`[lang="${code === "zh" ? "zh-Hans" : code}"]`) }).click();
    await expect(picker).toBeFocused();
  }
  const original = await heading.innerText();
  for (const [code, title] of Object.entries({
    en: "Catalogue", fr: "Catalogue", de: "Katalog", it: "Catalogo", nl: "Catalogus",
    pt: "Catálogo", ru: "Каталог", zh: "目录", ar: "الكتالوج",
  })) {
    await choose(code);
    await expect(heading).toHaveText(title);
    await expect(page.locator("html")).toHaveAttribute("lang", code === "zh" ? "zh-Hans" : code);
  }
  await page.reload();
  await expect(picker).toHaveText("AR");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const filters = page.locator("main aside summary");
  await expect(filters.filter({hasText: "الطراز / الحقبة"})).toHaveCount(1);
  await expect(filters.filter({hasText: "النوع السينمائي"})).toHaveCount(1);
  if ((page.viewportSize()?.width ?? 0) < 960) {
    const opener = page.locator(".mobile-menu");
    const position = await opener.boundingBox();
    await opener.click();
    const close = page.getByRole("button", { name: "إغلاق القائمة الرئيسية" });
    await expect(close).toBeFocused();
    await expect(page.locator("#mobile-navigation")).toHaveCSS("direction", "rtl");
    expect(await close.boundingBox()).toEqual(position);
    expect(position!.x).toBeGreaterThan((page.viewportSize()?.width ?? 0) / 2);
    await close.click();
    await expect(opener).toBeFocused();
  }
  await choose("es");
  await expect(heading).toHaveText(original);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("el globo comparte altura con la bolsa y el menú admite teclado y clic fuera", async ({ page }) => {
  await page.goto("/catalogo");
  const trigger = page.getByRole("button", {name: "Idioma · Español"});
  await page.evaluate(() => document.fonts.ready);
  const globe = await trigger.locator("svg").boundingBox();
  const code = await trigger.locator("span").boundingBox();
  expect(Math.abs(code!.y + code!.height / 2 - globe!.y - globe!.height / 2)).toBeLessThan(0.6);
  // The text box follows the capitals rather than including the font's descenders.
  expect(code!.height).toBeLessThan(globe!.height);
  const bag = await page.locator(".site-header .bag svg").boundingBox();
  expect(globe!.height).toBe(bag!.height);
  expect(Math.abs(globe!.y - bag!.y)).toBeLessThan(1);
  await trigger.click();
  const menu = page.getByRole("menu", {name:"Idioma"});
  await expect(menu.getByRole("menuitemradio", {name:"Español"})).toBeFocused();
  await expect(trigger).toHaveCSS("outline-style", "none");
  await page.keyboard.press("End");
  await expect(menu.getByRole("menuitemradio", {name:"Русский"})).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitemradio", {name:"العربية"})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.press("ArrowDown");
  await expect(menu).toBeVisible();
  await page.locator("main h1").click();
  await expect(menu).toHaveCount(0);
});

test("el motor local traduce un texto de inventario a los nueve idiomas de destino", async ({ request }, info) => {
  test.skip(info.project.name !== "desktop" || !existsSync(".tools/translator/model/model.bin"), "Requiere el modelo local");
  test.setTimeout(180000);
  const source = "Pequeña mesa redonda con dos cajones para guardar documentos.";
  for (const lang of ["ar","nl","en","fr","de","it","zh","pt","ru"]) {
    const res = await request.post("/api/traduccion", {data: {lang, texts:[source]}, timeout:60000});
    expect(res.ok()).toBe(true);
    const { texts } = await res.json();
    expect(texts).toHaveLength(1);
    expect(texts[0]).toBeTruthy();
    expect(texts[0]).not.toBe(source);
  }
});
