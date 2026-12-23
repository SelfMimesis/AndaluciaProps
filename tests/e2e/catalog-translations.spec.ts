import { expect, test } from "@playwright/test";
import { languages } from "../../src/features/i18n/languages";

const enabled = process.env.AP_QA_IDIOMAS === "1";
test.skip(!enabled, "Prueba de la copia local autenticada con diccionarios");
if (enabled) {
  const origin = new URL(process.env.E2E_BASE_URL ?? "");
  const password = process.env.AP_PREVIEW_PASSWORD;
  if (origin.hostname !== "127.0.0.1" || !password) throw Error("Falta la revisión local");
  test.use({ httpCredentials: { username: "revision", password, origin: origin.origin } });
}

test("traduce catálogo, atributos y ficha sin cambiar enlaces ni referencias", async ({ page }) => {
  test.setTimeout(120000);
  const failed: number[] = [];
  const missing = new Set<string>();
  const checks: Promise<void>[] = [];
  page.on("response", response => {
    if (!response.url().endsWith("/api/traduccion") || response.status() !== 200) return;
    const {texts} = response.request().postDataJSON();
    checks.push(response.json().then(({missing: indices}) => {
      for (const index of indices) {
        if (!(texts[index] in languages)) missing.add(texts[index]);
      }
    }, () => { /* An interrupted navigation can discard an old batch. */ }));
  });
  page.on("response", response => {
    if (response.url().endsWith("/api/traduccion") && response.status() !== 200)
      failed.push(response.status());
  });
  const switchTo = async (lang: string) => {
    await page.evaluate(code => {
      localStorage.setItem("ap-language", code);
      window.dispatchEvent(new Event("ap-language"));
    }, lang);
    await expect(page.locator("html")).toHaveAttribute("lang", lang === "zh" ? "zh-Hans" : lang);
    await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/catalogo");
  const card = page.locator("[data-product-card]").first();
  const link = card.locator(".piece-name a");
  await expect(link).toBeVisible();
  const title = (await link.textContent())!.trim();
  const url = await link.getAttribute("href");
  if (!url) throw Error("Falta el enlace de ficha");
  const titles = new Map<string,string>();
  const codes = Object.keys(languages).filter(code => code !== "es");
  for (const code of codes) {
    await switchTo(code);
    await expect(link).not.toHaveText(title);
    const translated = (await link.textContent())!.trim();
    titles.set(code, translated);
    await expect(link).toHaveAttribute("href", url);
    await expect(card.locator(".piece-name")).toHaveAttribute("title", translated);
    await expect(card.locator("img").first()).toHaveAttribute("alt", translated);
    await expect(card.locator("button[aria-label]").first()).toHaveAttribute("aria-label", new RegExp(
      translated.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    ));
  }
  await switchTo("es");
  await expect(link).toHaveText(title);
  await page.goto(url);
  const heading = page.locator("h1").first();
  const description = page.locator("p[data-reload-copy]").first();
  await expect(heading).toHaveText(title);
  const source = (await description.textContent())!.trim();
  const originalRef = await page.locator("span").filter({hasText:/^Ref\. /}).first().textContent();
  const sku = originalRef!.replace(/^Ref\. /, "").trim();
  expect(sku).toBeTruthy();
  for (const code of codes) {
    await switchTo(code);
    await expect(heading).toHaveText(titles.get(code)!);
    await expect(description).not.toHaveText(source);
    await expect(page.locator("span").filter({hasText:sku}).first()).toBeVisible();
    if (code === "ar") await expect(description).toHaveText(/\p{Script=Arabic}/u);
    if (code === "zh") await expect(description).toHaveText(/\p{Script=Han}/u);
  }
  await switchTo("es");
  await expect(heading).toHaveText(title);
  await expect(description).toHaveText(source);
  expect(failed).toEqual([]);
  await Promise.all(checks);
  expect([...missing], "Textos ausentes en el catálogo o ficha").toEqual([]);
});

test("filtrar por material conserva el valor y permite quitarlo en inglés", async ({page, isMobile}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("ap-language", "en"));
  await page.goto("/catalogo");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  async function reveal() {
    const show = page.getByRole("button", {name:/^Filters/}).first();
    if (isMobile && (await show.getAttribute("aria-expanded")) === "false") await show.click();
    const group = page.locator("[data-filter-group]").filter({has:page.locator("summary", {hasText:"Material"})}).first();
    if (await group.getAttribute("open") === null) await group.locator("summary").click();
  }
  await reveal();
  const choose = page.locator('a[aria-label="Filter by Material: Wood"]').first();
  await expect(choose).toHaveText("Wood");
  await expect(choose).toHaveAttribute("href", /Madera/);
  await choose.click();
  await expect(page).toHaveURL(/Madera/);
  await reveal();
  const remove = page.locator('a[aria-label="Remove Material: Wood"]').first();
  await expect(remove).toHaveAttribute("data-selected", "true");
  await remove.click();
  await expect(page).not.toHaveURL(/Madera/);
  await expect(choose).toHaveAttribute("data-selected", "false");
});
