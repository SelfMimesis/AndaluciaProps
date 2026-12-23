import { expect, test, type Page } from "@playwright/test";

async function scrollToY(page: Page, top: number) {
  await page.evaluate(
    (y) => window.scrollTo({ top: y, behavior: "instant" }),
    top,
  );
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(top);
}

const orientation = (page: Page) =>
  page.locator(".header-botijo mask").evaluate((mask) => mask.innerHTML);

test("el botijo del menú gira con el scroll, se detiene y recupera su orientación", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/catalogo");
  const logo = page.locator(".header-botijo");
  await expect(logo).toHaveAttribute("fill", "currentColor");
  const pose = () => orientation(page);
  const first = await pose();
  await expect(logo.locator("image")).toHaveCount(0);
  const barHeight =
    (await page.evaluate(() => innerWidth)) <= 700 ? "56px" : "64px";
  await expect(page.locator(".mainnav")).toHaveCSS("height", barHeight);
  const handleWidth = () =>
    logo
      .locator("mask g path")
      .first()
      .evaluate((handle) => (handle as SVGPathElement).getBBox().width);
  const faceOn = await handleWidth();
  const turn = (await page.evaluate(() => innerWidth)) <= 960 ? 1024 : 512;
  for (const offset of [turn / 4, 3 * turn / 4]) {
    await scrollToY(page, offset);
    await expect.poll(handleWidth).toBeLessThan(faceOn);
    expect(await handleWidth()).toBeGreaterThanOrEqual(faceOn * 0.75);
    await expect(logo.locator("mask use").last()).toHaveAttribute(
      "href",
      offset === turn / 4 ? /-spout$/ : /-mouth$/,
    );
  }
  await scrollToY(page, turn / 2);
  await expect.poll(handleWidth).toBe(faceOn);
  await expect.poll(pose).not.toEqual(first);
  const turned = await pose();
  await page.evaluate(
    () =>
      new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      ),
  );
  expect(await pose()).toEqual(turned);
  await scrollToY(page, turn);
  await expect.poll(pose).toEqual(first);
  await scrollToY(page, turn / 2);
  await expect.poll(pose).toEqual(turned);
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
  await expect(logo).toBeVisible();
  await expect(logo.locator("rect[mask]")).toHaveCount(1);
  const resting = await orientation(page);
  const size = () => logo.evaluate((el) => [el.clientWidth, el.clientHeight]);
  const original = await size();
  await scrollToY(page, 128);
  expect(await orientation(page)).toEqual(resting);
  expect(downloads).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(() => orientation(page)).not.toEqual(resting);
  expect(await size()).toEqual(original);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => orientation(page)).toEqual(resting);
  expect(downloads).toBe(0);
});
