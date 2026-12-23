import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { accountText } from "../../src/features/i18n/account-text";

test("una cuenta guarda su contacto y vuelve a entrar con su nueva contraseña", async ({ page, request, baseURL }, info) => {
  test.skip(process.env.AP_STACK_TEST !== "1", "Requiere Auth y Mailpit de pruebas.");
  expect(baseURL).toBe("http://127.0.0.1:3084");
  test.setTimeout(90000);
  const email = "contacto-qa-" + randomUUID().slice(0, 12) + "@example.test";
  const original = randomUUID(), replacement = randomUUID();
  await page.goto("/cuenta/ajustes");
  await expect(page).toHaveURL(/\/acceso$/);
  await page.getByRole("link", { name: "Crear una cuenta" }).click();
  await expect(page.getByRole("heading", { name: "Crear cuenta" })).toBeVisible();
  const cookies = page.getByRole("button", { name: "Entendido", exact: true });
  if (await cookies.isVisible()) await cookies.click();
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(original);
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await expect(page.getByLabel("Código de verificación")).toBeVisible();
  const inbox = "http://127.0.0.1:55585/api/v1";
  const headers = { authorization: "Basic " + Buffer.from((await readFile(".tools/rental-qa/mailpit.auth", "utf8")).trim()).toString("base64") };
  let code = "";
  await expect.poll(async () => {
    const result = await request.get(inbox + "/search?query=" + encodeURIComponent("to:" + email), { headers });
    const mail = (await result.json()).messages?.[0];
    if (!mail) return false;
    const body = await (await request.get(inbox + "/message/" + mail.ID, { headers })).json();
    code = (String(body.Text) + " " + String(body.HTML)).match(/\b\d{6,10}\b/)?.[0] ?? "";
    return !!code;
  }, { timeout: 20000 }).toBe(true);
  await page.getByLabel("Código de verificación").fill(code);
  await page.getByRole("button", { name: "Verificar y continuar" }).click();

  const navigation = page.getByRole("navigation", {name: "Mi cuenta", exact: true});
  const settings = navigation.getByRole("link", { name: "Datos de contacto", exact: true });
  const security = navigation.getByRole("link", { name: "Seguridad", exact: true });
  await expect(navigation.getByRole("link", {name: "Mis solicitudes"})).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".account-shell").getByRole("link", {name: "Panel del almacén"})).toHaveCount(0);
  const requests = page.getByRole("region", {name: "Mis solicitudes", exact: true});
  await expect(requests.getByText("Todavía no has enviado ninguna solicitud.")).toBeVisible();
  await page.screenshot({path: info.outputPath("mi-cuenta.png"), scale: "css"});
  const originalViewport = page.viewportSize()!;
  if (info.project.name === "desktop") {
    for (const [width, height] of [[820, 1180], [320, 568]]) {
      await page.setViewportSize({width, height});
      await expect(navigation.getByRole("link")).toHaveCount(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({path: info.outputPath(`mi-cuenta-${width}.png`), scale: "css"});
    }
    await page.setViewportSize(originalViewport);
  }
  await requests.getByLabel("Estado").selectOption("closed");
  await requests.getByRole("button", {name: "Filtrar"}).click();
  await expect(requests.getByText("No hay solicitudes con este estado.")).toBeVisible();
  await expect(page.getByRole("region", {name:"Nueva solicitud"}).getByRole("link")).toHaveCount(2);
  await page.getByRole("link", {name:"Pedir cita en el almacén"}).click();
  await expect(page.getByRole("heading", {name:"Pedir una cita"})).toBeVisible();
  await page.locator(".account-shell").getByRole("link", {name:"Mis solicitudes"}).click();
  await settings.click();
  await expect(settings).toHaveAttribute("aria-current", "page");
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await page.getByLabel("Nombre", { exact: true }).fill("Nombre de prueba QA");
  await page.getByLabel("Empresa (opcional)").fill("Empresa de prueba QA");
  await page.getByLabel("Móvil (opcional)").fill("abc");
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await expect(page.getByRole("status").filter({hasText: "Introduce un número de móvil válido."})).toBeVisible();
  await page.getByLabel("Móvil (opcional)").fill("+34 600 000 000");
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await expect(page.getByText("Datos de contacto guardados.")).toBeVisible();
  await settings.click();
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Nombre de prueba QA");
  await expect(page.getByLabel("Empresa (opcional)")).toHaveValue("Empresa de prueba QA");
  await expect(page.getByLabel("Móvil (opcional)")).toHaveValue("+34 600 000 000");
  await page.locator(".account-shell").screenshot({path: info.outputPath("datos-de-contacto.png"), scale: "css"});
  await security.focus();
  await page.keyboard.press("Enter");
  await expect(security).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", {name: "Seguridad", exact:true})).toBeVisible();
  await page.locator(".account-shell").screenshot({path: info.outputPath("seguridad.png"), scale: "css"});
  await page.getByLabel("Nueva contraseña").fill(replacement);
  await page.getByLabel("Confirmar contraseña").fill(original);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("Las contraseñas no coinciden.")).toBeVisible();
  await page.getByLabel("Nueva contraseña").fill(replacement);
  await page.getByLabel("Confirmar contraseña").fill(replacement);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("Contraseña actualizada.")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(baseURL! + "/");
  await page.goto("/cuenta/seguridad");
  await expect(page).toHaveURL(/\/acceso$/);
  const login = async (password: string) => {
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
  };
  await login(original);
  await expect(page.getByText("No se pudo completar el acceso. Revisa tus datos.")).toBeVisible();
  await login(replacement);
  await settings.click();

  const contactLabel = accountText.find(([spanish]) => spanish === "Datos de contacto")!;
  const languages = ["en", "fr", "de", "it", "nl", "pt", "ru", "ar", "zh"];
  for (const [index, language] of languages.entries()) {
    await page.evaluate(lang => { localStorage.setItem("ap-language", lang); window.dispatchEvent(new Event("ap-language")); }, language);
    await expect(page.getByRole("navigation").getByRole("link", {name:contactLabel[index + 1], exact:true})).toHaveAttribute("aria-current", "page");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.evaluate(() => { localStorage.setItem("ap-language", "ar"); window.dispatchEvent(new Event("ap-language")); });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "بيانات الاتصال" })).toBeVisible();
  await expect(page.getByLabel("الاسم", { exact: true })).toHaveValue("Nombre de prueba QA");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("navigation", {name:"حسابي", exact:true}).getByRole("link", {name:"طلباتي"}).click();
  await expect(page.getByRole("link", {name:"طلباتي", exact:true})).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("لم ترسل أي طلب بعد.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
