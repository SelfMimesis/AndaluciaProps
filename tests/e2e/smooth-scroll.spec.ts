import { expect, test } from "@playwright/test";

test("al invertir la rueda cerca del pie se descarta la inercia pendiente", async ({ page, isMobile }) => {
  test.skip(isMobile, "La pantalla táctil utiliza scroll nativo.");
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\blenis\b/);
  const rail = page.locator("#ultimas-incorporaciones ol");
  await rail.scrollIntoViewIfNeeded();
  await rail.hover();
  await page.mouse.wheel(0, 900);
  await expect(page.locator("html")).toHaveClass(/lenis-smooth/);
  const before = await page.evaluate(() => {
    const y = window.scrollY;
    document.querySelector("#ultimas-incorporaciones ol")!.dispatchEvent(
      new WheelEvent("wheel", { deltaY: -120, bubbles: true, cancelable: true }),
    );
    return y;
  });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(before - 40);
});

test("una posición nativa prevalece sobre la rueda al llegar al pie", async ({ page, isMobile }) => {
  test.skip(isMobile, "La pantalla táctil utiliza scroll nativo.");
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\blenis\b/);
  await page.mouse.move(600, 420);
  await page.mouse.wheel(0, 800);
  await expect(page.locator("html")).toHaveClass(/lenis-smooth/);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(page.locator(".site-header")).toHaveAttribute("data-over-footer", "");
  await expect(page.locator("html")).not.toHaveClass(/lenis-smooth/);
  expect(await page.evaluate(() => Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY))).toBeLessThan(2);
});

test("el catálogo usa scroll nativo y mantiene estables las fotos hasta detenerse", async ({ page, isMobile }) => {
  await page.goto("/catalogo");
  const grid = page.locator("[data-catalog-grid]");
  const photo = grid.locator("[data-product-card] img").first();
  await expect(photo).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  await expect(grid.locator("[data-section-reveal]")).toHaveCount(0);
  if (!isMobile) {
    await photo.hover();
    await expect(photo).not.toHaveCSS("transform", "none");
  }
  const moving = grid.evaluate(root => new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (!root.hasAttribute("data-scrolling")) return;
      observer.disconnect();
      const style = getComputedStyle(root.querySelector("img")!);
      resolve([style.transform, style.filter, style.transitionDuration]);
    });
    observer.observe(root, { attributes: true });
    window.scrollBy(0, 25);
  }));
  expect(await moving).toEqual(["none", "none", "0s"]);
  await expect(grid).not.toHaveAttribute("data-scrolling", "");
  if (!isMobile) await expect(photo).not.toHaveCSS("transform", "none");
});

test("la rueda avanza con inercia en portada y nosotros sin arrastrar el menú", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const path of ["/", "/nosotros"]) {
    await page.goto(path);
    if (isMobile) {
      await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
      continue;
    }
    await expect(page.locator("html")).toHaveClass(/\blenis\b/);
    const positions = page.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
          const samples: number[] = [];
          function record() {
            samples.push(window.scrollY);
            if (window.scrollY < 356) return;
            window.removeEventListener("scroll", record);
            resolve(samples);
          }
          window.addEventListener("scroll", record);
        }),
    );
    await page.mouse.move(600, 420);
    await page.mouse.wheel(0, 420);
    const samples = await positions;
    expect(samples.length).toBeGreaterThan(2);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(357);
  }
  await page.setViewportSize({ width: 390, height: 760 });
  await page.getByRole("button", { name: "Abrir navegación" }).click();
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.move(180, 250);
  await page.mouse.wheel(0, 240);
  await expect(page.locator("html")).not.toHaveClass(/lenis-smooth/);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
});
