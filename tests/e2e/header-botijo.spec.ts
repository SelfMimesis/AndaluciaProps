import { expect, test, type Page } from "@playwright/test";

async function scrollToY(page: Page, top: number) {
  await page.evaluate(
    (y) => window.scrollTo({ top: y, behavior: "instant" }),
    top,
  );
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(top);
}

test("el botijo gira con el scroll, se detiene y recupera su orientación", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/catalogo");
  const logo = page.locator(".header-botijo");
  await expect(logo).toHaveAttribute("data-ready", "");
  const pose = () =>
    logo.locator("path").evaluateAll((paths) =>
      paths
        .filter((p) => !p.closest('[style*="display: none"]'))
        .map((p) => p.getAttribute("d"))
        .join(" "),
    );
  const first = await pose();
  expect(first).toContain("C");
  await expect(logo.locator("image")).toHaveCount(0);
  await scrollToY(page, 256);
  await expect.poll(pose).not.toBe(first);
  const turned = await pose();
  await page.evaluate(
    () =>
      new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      ),
  );
  expect(await pose()).toBe(turned);
  await scrollToY(page, 512);
  await expect.poll(pose).toBe(first);
  await scrollToY(page, 256);
  await expect.poll(pose).toBe(turned);
});

test("el movimiento reducido conserva el SVG de reposo y las dimensiones", async ({
  page,
}) => {
  let downloads = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/marca/botijo.json") downloads++;
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/catalogo");
  const logo = page.locator(".header-botijo");
  await expect(logo).toHaveCSS("background-image", /botijo-reposo\.svg/);
  const size = () => logo.evaluate((el) => [el.clientWidth, el.clientHeight]);
  const original = await size();
  await scrollToY(page, 128);
  expect(downloads).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(logo).toHaveAttribute("data-ready", "");
  expect(await size()).toEqual(original);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(logo.locator("svg")).toHaveCount(0);
  await expect(logo).toHaveCSS("background-image", /botijo-reposo\.svg/);
});
