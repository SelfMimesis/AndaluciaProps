import { expect, test } from "@playwright/test";
import { languages } from "../../src/features/i18n/languages";

test("la firma compacta mantiene el dibujo y espaciado de Junicode", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/catalogo");
  const mark = page.locator(".header-brand .wordmark").first();
  await expect(mark).toHaveCSS("font-family", /junicodeWordmark/i);
  await page.evaluate(() => document.fonts.ready);
  const compact = await mark.screenshot();
  await page.addStyleTag({ content: ".header-brand .wordmark { font-family: var(--font-junicode) !important; }" });
  await expect(mark).toHaveCSS("font-family", /^['"]?junicode(?!Wordmark)/i);
  await page.evaluate(() => document.fonts.ready);
  expect((await mark.screenshot()).equals(compact)).toBe(true);
});

test("la secuencia de portada termina aunque no llegue el JavaScript de Next", async ({page}) => {
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, route => route.abort());
  await page.route("**/video/portada.mp4", route => route.abort());
  await page.addInitScript(() => {
    sessionStorage.setItem("ap-brand-entrance", "1");
    document.addEventListener("animationstart", event => {
      if (event.animationName === "hero-rise") performance.mark("entrada");
    });
  });
  await page.goto("/", {waitUntil:"domcontentloaded"});
  await expect(page.locator('script[data-home-entry="done"]')).toBeAttached();
  expect(await page.evaluate(() => performance.getEntriesByName("entrada").length)).toBeGreaterThan(0);
  await expect(page.locator(".hero-copy")).toHaveCSS("opacity","1");
  await expect(page.locator(".herobutton")).toBeInViewport();
});

test.describe("revisión local con el catálogo completo", () => {
  test.skip(process.env.AP_E2E_REVIEW !== "1", "Requiere la copia local privada");

  test("los diez idiomas caben en la portada y en la lista", async ({page}) => {
    await page.emulateMedia({reducedMotion:"reduce"});
    for (const path of ["/", "/catalogo"]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      for (const lang of Object.keys(languages)) {
        await page.evaluate(code => {
          localStorage.setItem("ap-language", code);
          dispatchEvent(new Event("ap-language"));
        },lang);
        const html = page.locator("html");
        await expect(html).toHaveAttribute("lang", lang === "zh" ? "zh-Hans" : lang);
        await page.evaluate(() => document.fonts.ready);
        expect(await html.evaluate(el => getComputedStyle(el).direction)).toBe(lang === "ar" ? "rtl" : "ltr");
        expect(await html.evaluate(el => el.scrollWidth - el.clientWidth), path+" "+lang).toBeLessThanOrEqual(1);
      }
    }
  });

  test("Season respeta los títulos, la foto original y las filas de móvil", async ({page, isMobile}, info) => {
    const categories: string[] = [];
    page.on("request", request => {
      const url = new URL(request.url());
      if (url.pathname === "/catalogo" && url.searchParams.has("categoria")) categories.push(url.search);
    });
    await page.goto("/");
    await expect(page.locator('script[data-home-entry="done"]')).toBeAttached();
    const cookies = page.getByRole("button", {name:"Entendido"});
    if (await cookies.isVisible()) await cookies.click();
    await page.evaluate(() => document.fonts.ready);
    const title = page.locator(".hero h1");
    await expect(title).toHaveCSS("font-family", /Season Mix Trial/);
    await expect(title).toHaveCSS("font-weight", "400");
    const faces = await page.evaluate(() => Array.from(document.fonts)
      .filter(face => face.status === "loaded").map(face => face.family.replaceAll('"', '')));
    expect(faces).toContain("junicodeWordmark");
    expect(faces).not.toContain("junicode");
    expect(faces).toContain("Season Mix Trial");
    await expect(page.locator(".hero-guide h2")).toHaveCSS("font-weight", "500");
    expect(await page.evaluate(() => document.fonts.check('400 40px "Season Mix Trial"'))).toBe(true);
    await page.screenshot({path:info.outputPath("portada.png")});
    await page.locator(".herobutton").click();
    const cards = page.locator("[data-catalog-grid] article");
    await expect(cards).toHaveCount(48);
    await expect(cards.first().locator("h3")).toHaveCSS("font-weight","600");
    const image = cards.first().locator("img");
    await expect(image).toHaveAttribute("src", /\?size=card$/);
    await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await page.evaluate(() => document.fonts.ready);
    await page.locator("main h1").evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)));
    if (isMobile) {
      const box = (await cards.first().boundingBox())!;
      expect((await cards.nth(1).boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height - 1);
    }
    await page.screenshot({path:info.outputPath("catalogo.png")});
    expect(categories).toEqual([]);
    const full = (await image.getAttribute("src"))!.split("?")[0];
    const second = await cards.nth(1).locator("h3").innerText();
    await image.click();
    await expect(page.locator(".gallerymain img").first()).toHaveAttribute("src", full);
    await expect(page.locator("main h1")).toHaveCSS("font-weight","500");
    await page.getByText("Pieza siguiente", {exact:true}).click();
    await expect(page.locator("main h1")).toHaveText(second);
    await page.locator("main h1").evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)));
    await page.screenshot({path:info.outputPath("ficha.png")});
  });

  test("mantiene la búsqueda y el orden al cruzar el lote 48 y regresar", async ({page}) => {
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.goto("/catalogo?q=madera&orden=nombre");
    const cards = page.locator("[data-catalog-grid] article");
    await cards.nth(47).scrollIntoViewIfNeeded();
    await expect(cards.nth(48)).toBeAttached();
    const next = await cards.nth(48).locator("h3").textContent();
    const position = await page.evaluate(() => scrollY);
    await cards.nth(47).locator("img").click();
    await expect(page).toHaveURL(/q=madera&orden=nombre&pagina=2$/);
    await page.getByText("Pieza siguiente", {exact:true}).click();
    await expect(page).toHaveURL(/q=madera&orden=nombre&pagina=3$/);
    await expect(page.locator("main h1")).toHaveText(next!);
    await page.getByText("← Catálogo", {exact:true}).click();
    await expect(page).toHaveURL(/catalogo\?q=madera&orden=nombre$/);
    await expect(cards.nth(48)).toBeAttached();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(position, -1);
  });
});
