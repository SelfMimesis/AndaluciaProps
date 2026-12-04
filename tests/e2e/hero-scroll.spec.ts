import { expect, test } from "@playwright/test";

test("el paralaje y el desenfoque siguen el scroll y respetan el movimiento reducido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const title = page.locator(".hero h1");
  const media = page.locator(".hero-media");
  const video = media.locator("video");
  await expect(page.locator(".hero").getByRole("button", { name: /(?:Pausar|Reproducir) vídeo/i })).toHaveCount(0);
  await expect(video).toBeVisible();
  await expect(video).toHaveJSProperty("muted", true);
  await expect(page.getByRole("link", { name: "Explorar categorías", exact: true })).toHaveAttribute("href", "#categorias");
  await expect(title).toHaveCSS("filter", "blur(0px)");
  await page.evaluate(() => document.fonts.ready);
  const range = await title.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const header = document.querySelector(".site-header")!.getBoundingClientRect();
    return {
      start: Math.max(0, rect.top - header.height - rect.height * 0.45),
      end: rect.bottom - header.height,
    };
  });
  const scroll = (y: number) => page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), y);
  const blur = () => title.evaluate(el => Number.parseFloat(getComputedStyle(el).filter.slice(5)));
  await scroll((range.start + range.end) / 2);
  await expect.poll(blur).toBeGreaterThan(1);
  const middle = await blur();
  expect(middle).toBeLessThan(7);
  const offset = await media.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
  expect(offset).toBeGreaterThan(0);
  expect(offset).toBeLessThan(await page.evaluate(() => window.scrollY));
  await scroll(range.end + 2);
  await expect.poll(blur).toBeGreaterThan(middle);
  await scroll(0);
  await expect(title).toHaveCSS("filter", "blur(0px)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(video).toBeHidden();
  await expect(video).toHaveJSProperty("paused", true);
  await expect(media.locator(".heroimage")).toBeVisible();
  await scroll(range.end);
  await expect(title).toHaveCSS("filter", "none");
  await expect(media).toHaveCSS("transform", "none");
});
