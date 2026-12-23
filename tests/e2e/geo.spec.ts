import { expect, test } from "@playwright/test";

test("la ficha y las fuentes de texto comparten los datos públicos sin JavaScript", async ({ browser, baseURL, request }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto("/ai");
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
    const org = schema.mainEntity;
    expect(org.makesOffer).toHaveLength(3);
    expect(org.makesOffer.map(({ itemOffered }: { itemOffered: { url?: string } }) => itemOffered.url))
      .toEqual([new URL("/catalogo", schema.url).href, undefined, undefined]);
    await expect(page.locator("h1")).toHaveText(org.name);
    await expect(page.locator("article > p").nth(1)).toHaveText(org.description);
    expect(org.description).toMatch(/Sevilla, Andalucía.*Almería o Málaga/);
    await expect(page.locator("address")).toContainText(org.email);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", schema.url);
    const policy = await page.locator("ol li").last().innerText();
    expect(policy).toContain("el almacén acepta");
    for (const file of ["llms.txt", "llms-full.txt", "index.md"]) {
      const response = await request.get("/" + file);
      expect(response.ok()).toBe(true);
      expect(response.headers()["content-type"]).toContain(file.endsWith(".md") ? "text/markdown" : "text/plain");
      const body = await response.text();
      expect(body).toContain(org.email);
      expect(body).toContain(org.description);
      expect(body).toContain(policy);
      for (const { itemOffered } of org.makesOffer) {
        expect(body).toContain(itemOffered.name);
        if (itemOffered.url) expect(body).toContain(itemOffered.url);
      }
      expect(body).not.toMatch(/\/(admin|cuenta|seleccion|api)\b/);
    }
    expect(await (await request.get("/sitemap.xml")).text()).toContain("<loc>" + schema.url + "</loc>");
  } finally {
    await page.close();
  }
});

test("el botijo ASCII gira y se detiene con movimiento reducido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/ai");
  const canvas = page.locator("canvas");
  const image = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const first = await image();
  await expect.poll(async () => (await image()) !== first).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const still = await image();
  await page.waitForTimeout(300);
  expect((await image()) === still).toBe(true);
  await page.evaluate(() => {
    localStorage.setItem("ap-language", "ar");
    dispatchEvent(new Event("ap-language"));
  });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("article > p").first()).toHaveText("نبذة عن الشركة");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
