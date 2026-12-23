import { expect, test } from "@playwright/test";

test("el botijo vuela hasta la cabecera una vez por pestaña", async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener("ap:entrance-start", () => {
      const jug = document.querySelector<SVGSVGElement>("[data-entered] [data-jug]")!;
      const target = document.querySelector(".header-brand .header-botijo")!.getBoundingClientRect();
      const flight = jug.getAnimations()[0];
      if (!flight?.effect) return;
      const start = flight.currentTime;
      flight.currentTime = Number(flight.effect.getComputedTiming().endTime);
      const landed = jug.getBoundingClientRect();
      flight.currentTime = start;
      if (Math.abs(landed.top - target.top) < 1 && Math.abs(landed.height - target.height) < 1 &&
          Math.abs(landed.left + landed.width / 2 - target.left - target.width / 2) < 1)
        performance.mark("test-brand-flight");
    });
  });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => performance.getEntriesByName("test-brand-flight").length)).toBe(1);
  await expect(page.locator("[data-jug]")).toBeHidden();
  await expect(page.locator("[data-signature-name]")).toHaveText("andalucíaprops.");
  await expect(page.locator(".header-brand .header-botijo")).toHaveCSS("opacity", "1");
  await page.reload();
  await expect(page.locator("[data-jug]")).toBeHidden();
  expect(await page.evaluate(() => performance.getEntriesByName("test-brand-flight").length)).toBe(0);
});

test("volver a Inicio mantiene la cabecera en su sitio y el cargador aparece una sola vez", async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener("ap:entrance-start", () => {
      sessionStorage.setItem("test-entrances", String(Number(sessionStorage.getItem("test-entrances")) + 1));
    });
  });
  await page.goto("/catalogo");
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("test-entrances"))).toBe("1");
  await expect(page.locator("[data-jug]")).toBeHidden();
  const header = page.locator(".site-header");
  for (const source of ["/catalogo", "/nosotros", "/"]) {
    if (source !== "/catalogo") await page.goto(source);
    await page.evaluate(() => window.scrollTo({ top: 460, behavior: "instant" }));
    const before = await header.boundingBox();
    await header.locator(".header-brand").click();
    await expect(page).toHaveURL(url => url.pathname === "/");
    await expect(page.locator(".hero h1")).toBeVisible();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    expect(await header.boundingBox()).toEqual(before);
    await expect(header.locator(".header-brand")).toHaveCSS("transform", "none");
    expect(await page.evaluate(() => sessionStorage.getItem("test-entrances"))).toBe("1");
  }
});

test("la entrada respeta movimiento reducido y los enlaces a secciones", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("[data-jug]")).toBeHidden();
  await page.locator(".header-brand:visible").click();
  await expect(page.locator(".hero-title-line").first()).toBeVisible();
  await expect(page.locator("[data-entered]")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/nosotros#proyectos");
  await expect(page.locator("[data-jug]")).toBeHidden();
  await expect(page.locator("[data-entered]")).toHaveCount(0);
});

test("el catálogo queda visible aunque no se descargue el JavaScript de la aplicación", async ({ page }) => {
  await page.route("**/_next/static/chunks/**/*.js", route => route.abort());
  await page.goto("/catalogo", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-jug]")).toBeAttached();
  // The gesture and the counter work even before React can hydrate.
  const pose = await page.locator(".header-brand [data-botijo-spout]").evaluate(spout => {
    const gesture = spout.getAnimations()[0];
    const lip = document.querySelector<SVGPathElement>("[data-lip]")!;
    const smile = lip.getAnimations()[0];
    const reel = document.querySelector<HTMLElement>("[data-count]")!;
    const advance = reel.getAnimations()[0];
    gesture.pause();
    smile.pause();
    const frame = 1000 / 24;
    gesture.currentTime = smile.currentTime = 7.1 * frame;
    const extended = getComputedStyle(spout).transform;
    const maxLength = lip.getTotalLength();
    gesture.currentTime = 7.9 * frame;
    const held = getComputedStyle(spout).transform === extended;
    gesture.currentTime = smile.currentTime = 12.1 * frame;
    const rebound = new DOMMatrix(getComputedStyle(spout).transform);
    const reboundLength = lip.getTotalLength();
    gesture.finish();
    smile.finish();
    const finalTransform = getComputedStyle(spout).transform;
    advance.finish();
    const last = reel.lastElementChild!.getBoundingClientRect();
    return {
      held,
      stretched: new DOMMatrix(extended).d > 1.1 && maxLength > lip.getTotalLength(),
      rebounded: rebound.d < 1 && reboundLength < lip.getTotalLength(),
      atRest: finalTransform === "none" || new DOMMatrix(finalTransform).isIdentity,
      percent: reel.lastElementChild!.textContent,
      aligned: Math.abs(last.top - reel.parentElement!.getBoundingClientRect().top) < 1,
    };
  });
  expect(pose).toEqual({ held: true, stretched: true, rebounded: true, atRest: true, percent: "100", aligned: true });
  await expect(page.locator("[data-jug]")).toBeHidden({ timeout: 2500 });
  await expect(page.getByRole("heading", { name: /Catálogo/, level: 1 })).toBeVisible();
});
