import { expect, test } from "@playwright/test";

test("la rueda avanza con inercia en portada y catálogo sin arrastrar el menú", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const path of ["/", "/catalogo"]) {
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
