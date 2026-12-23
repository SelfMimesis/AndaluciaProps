import {expect, test} from "@playwright/test";

test("el comparador mantiene ambas muestras sincronizadas sin cambiar de lámina", async ({page}) => {
  const response = await page.goto("/rebranding#comparar");
  if (response?.status() === 404) {
    expect((await page.request.get("/rebranding/recursos/SeasonMix-TRIAL-Regular.woff2")).status()).toBe(404);
    return;
  }
  const slide = page.locator('.brand-comparar');
  await expect(slide).toBeVisible();
  const fontLink = slide.locator('a[download][href$="Utrera-Serif-1.208.zip"]');
  await expect(fontLink).toBeVisible();
  await expect(slide.locator("..")).toHaveAttribute("data-active", "true");
  await expect(slide.locator("h2")).toHaveCSS("font-family", /utreraSerif/i);
  const samples = slide.locator(".type-pair p");
  await expect(samples).toHaveText(["Andalucía Props", "Andalucía Props"]);
  await slide.getByLabel("Texto de muestra").selectOption("d c s");
  await expect(samples).toHaveText(["d c s", "d c s"]);
  const copy = slide.getByLabel("Editar texto");
  await copy.fill("Café de Utrera");
  await copy.press("Home");
  await copy.press("ArrowRight");
  await expect(copy).toBeFocused();
  await slide.getByLabel("Peso").press("ArrowRight");
  await expect(samples.first()).toHaveCSS("font-weight", "401");
  for (const weight of ["500", "600", "700", "800"]) {
    await slide.getByLabel("Peso").fill(weight);
    await expect(samples.first()).toHaveCSS("font-weight", weight);
    await expect(samples.first()).toHaveCSS("font-synthesis", "none");
  }
  await slide.getByLabel("Cursiva").check();
  await expect(samples.last()).toHaveCSS("font-style", "italic");
  await slide.getByLabel("Tamaño óptico").fill("36");
  await expect(samples.first()).toHaveCSS("font-variation-settings", '"opsz" 36');
  await page.locator("select.lang").selectOption("ar");
  await expect(slide.locator("h2")).toHaveText("مقارنة الخطوط");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(fontLink).toContainText("تنزيل الخط");
  await expect(samples).toHaveText(["Café de Utrera", "Café de Utrera"]);
  await slide.getByRole("button", {name: "إعادة ضبط"}).click();
  await expect(samples).toHaveText(["Andalucía Props", "Andalucía Props"]);
  await expect(samples.first()).toHaveCSS("font-weight", "400");
  await expect(samples.first()).toHaveCSS("font-style", "normal");
  const [fontDownload] = await Promise.all([page.waitForEvent("download"), fontLink.click()]);
  expect(fontDownload.suggestedFilename()).toBe("Utrera-Serif-1.208.zip");
  expect(await fontDownload.failure()).toBeNull();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("la presentación muestra la firma y las aplicaciones para Instagram", async ({page,request,isMobile}) => {
  const response=await page.goto("/rebranding");
  const asset="/rebranding/recursos/avatar.png";
  if(response?.status()===404){expect((await request.get(asset)).status()).toBe(404);return;}
  expect((await request.get(asset)).status()).toBe(200);
  expect((await request.get("/rebranding/recursos/original.png")).status()).toBe(404);
  await expect(page.locator(".logo-page")).toHaveCount(18);
  await expect(page.locator(".corner-signature")).toHaveCount(18);
  await expect(page.locator(".logo-page").nth(15)).toContainText("Informe de UX y SEO");
  await expect(page.locator(".logo-page").nth(16)).toContainText("GEO y búsquedas con IA");
  await expect(page.locator(".geo-preview")).toHaveAttribute("href", "/ai");
  await expect(page.locator(".corner-signature").first()).toHaveAttribute("src", /letras-blanca\.svg/);
  if(isMobile) await page.getByRole("button",{name:"Pase de diapositivas"}).click();
  await page.getByRole("button",{name:"Índice",exact:true}).click();
  await page.getByRole("dialog").getByRole("button",{name:/Serie de stories/}).click();
  const series=page.locator(".brand-story");
  await expect(series.locator("picture")).toHaveCount(5);
  await expect(series.locator("picture img").last()).toHaveAttribute("src", /05-noticia\.svg/);
  await expect((await request.get("/rebranding/recursos/factura.docx")).status()).toBe(200);
  await series.getByRole("button",{name:"Ver giro"}).click();
  await expect(series.locator("source")).toHaveCount(2);
  await expect(series.locator("source").first()).toHaveAttribute("srcset", /04-contacto-giro\.svg$/);
  await expect(series.locator("source").last()).toHaveAttribute("srcset", /05-noticia-giro\.svg$/);
  await series.getByRole("button",{name:"Pausar giro"}).click();
  await expect(series.locator("source")).toHaveCount(0);
  await page.keyboard.press("End");
  const active=page.locator('.frame[data-active="true"]');
  await expect(active.getByRole("heading",{level:2})).toHaveText("Presupuesto de alojamiento");
  await expect(active).toContainText("25 USD");
  await expect(active).not.toContainText(/300 USD|doce meses|al año/i);
  await expect(active.getByRole("link")).toHaveAttribute("href","https://supabase.com/pricing");
  await expect(page.locator('.brand-documento a[href$="documento.docx"]')).toHaveAttribute("download","");
  await page.locator("select.lang").selectOption("ar");
  await expect(active.getByRole("heading",{level:2})).toHaveText("ميزانية الاستضافة");
  await expect(page.locator('.brand-documento a[href$="documento-ar.docx"]')).toHaveCount(1);
  await expect(page.locator("html")).toHaveAttribute("dir","rtl");
});
