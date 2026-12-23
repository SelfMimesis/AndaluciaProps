import { test, expect, type Page } from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServerClient } from "@supabase/ssr";
import { spawnSync } from "node:child_process";
async function signInOwner(admin: Page, owner: string, pw: string) {
  const setup = spawnSync(process.execPath, ["scripts/local/owner.mjs"], {
    env: { ...process.env, AP_STACK_TEST: "1" },
    input: JSON.stringify({ email: owner, password: pw }),
    encoding: "utf8",
  });
  expect(setup.status, setup.stderr).toBe(0);
  await admin.goto("/admin");
  await admin.getByLabel("Correo electrónico").fill(owner);
  await admin.getByLabel("Contraseña").fill(pw);
  await admin.getByRole("button", { name: "Acceder al panel" }).click();
  await admin.getByRole("button", { name: "Vincular autenticador" }).click();
  const qr = admin.getByRole("img", { name: "QR", exact: true });
  await expect(qr).toBeVisible();
  await expect.poll(() => qr.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const secret = await admin
    .getByLabel("Clave para tu aplicación de autenticación")
    .inputValue();
  const bits = [...secret]
    .map((ch) =>
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
        .indexOf(ch)
        .toString(2)
        .padStart(5, "0"),
    )
    .join("");
  const seed = Buffer.from(
    (bits.match(/[01]{8}/g) || []).map((byte) => parseInt(byte, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const mac = createHmac("sha1", seed).update(counter).digest();
  const otpValue =
    (mac.readUInt32BE(mac[mac.length - 1] & 15) & 0x7fffffff) % 1000000;
  await admin
    .getByLabel("Código del autenticador")
    .fill(String(otpValue).padStart(6, "0"));
  await admin.getByRole("button", { name: "Verificar y entrar" }).click();
  await expect(
    admin.getByRole("heading", { name: "Panel del almacén" }),
  ).toBeVisible();
}

test("vincula el autenticador con un QR local y entra en el panel", async ({ page, baseURL }, info) => {
  test.skip(process.env.AP_STACK_TEST !== "1", "Requiere el almacén aislado.");
  expect(baseURL).toBe("http://127.0.0.1:3084");
  await signInOwner(page, "almacen-qa-" + randomUUID().slice(0, 12) + "@example.test", randomUUID() + "!a");
  await expect(page).toHaveURL(/\/admin(?:[/?#]|$)/);
  await page.goto("/cuenta");
  const warehouseLink = page.locator(".account-shell").getByRole("link", {name: "Panel del almacén", exact:true});
  const notice = page.getByRole("button", {name:"Entendido", exact:true});
  if (await notice.isVisible()) await notice.click();
  await expect(warehouseLink).toBeInViewport({ratio: 1});
  await page.screenshot({path: info.outputPath("mi-cuenta-almacen.png"), scale: "css"});
  await warehouseLink.click();
  await expect(page.getByRole("heading", {name:"Panel del almacén", exact:true})).toBeVisible();
});

test("abre el cuaderno privado y descarga sus recursos", async ({page,request,baseURL}, info) => {
  test.skip(process.env.AP_STACK_TEST !== "1", "Requiere el almacén aislado.");
  expect(baseURL).toBe("http://127.0.0.1:3084");
  const asset = "/admin/identidad/recursos/tarjeta.pdf";
  expect((await request.get(asset,{maxRedirects:0})).status()).toBe(307);
  const font = "/admin/identidad/recursos/SeasonMix-TRIAL-Regular.woff2";
  expect((await request.get(font,{maxRedirects:0})).status()).toBe(307);
  await signInOwner(page,"identidad-"+randomUUID()+"@example.test",randomUUID()+"!a");
  await page.getByRole("link",{name:"Cuaderno de identidad"}).click();
  await expect(page.locator(".logo-page")).toHaveCount(18);
  if (info.project.use.isMobile) {
    await page.getByRole("button", { name: "Pase de diapositivas" }).click();
    await expect(page.locator(".book.mode-pase")).toBeVisible();
  }
  await page.getByRole("button", { name: "Índice", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Comparar tipografías/ }).click();
  await expect(page.locator('.frame[data-active="true"] .brand-comparar')).toBeVisible();
  const reference = page.locator(".type-options select").last();
  if (process.env.AP_IDENTITY_REFERENCE_DIR) await expect(reference).toBeEnabled();
  if (await reference.isEnabled()) {
    await expect(reference).toHaveValue("season");
    const response = await page.request.get(font);
    expect(response.headers()["content-type"]).toBe("font/woff2");
    expect(response.headers()["cache-control"]).toContain("no-store");
    const loaded = await page.evaluate(async () => {
      const faces = Array.from(document.fonts).filter(face => face.family === "SeasonReference");
      await Promise.all(faces.map(face => face.load()));
      return faces.filter(face => face.status === "loaded").length;
    });
    expect(loaded).toBe(12);
    await page.locator("#type-weight").fill("680");
    await page.getByLabel("Cursiva").check();
    await expect(page.locator(".type-pair h3").last()).toHaveText("Season Mix · Bold Italic · 700");
    await reference.selectOption("newsreader");
  }
  await expect(page.locator(".type-pair h3").last()).toContainText("Newsreader");
  const links = await page.locator("a[download]").evaluateAll(nodes=>nodes.map(node=>node.getAttribute("href")!));
  expect(links).toContain(asset);
  for (const href of new Set(links)) {
    expect(href).toMatch(/^\/admin\/identidad\/recursos\//);
    const response = await page.request.get(href,{maxRedirects:0});
    expect(response.status(),href).toBe(200);
    expect((await response.body()).length).toBeGreaterThan(0);
  }
  await page.getByRole("link",{name:"Panel del almacén"}).click();
  await expect(page.getByRole("heading",{name:"Panel del almacén"})).toBeVisible();
});

test("registro, conversación y alquiler completo con dos cuentas", async ({
  browser,
  page,
  request,
  baseURL,
}, info) => {
  test.skip(
    process.env.AP_STACK_TEST !== "1",
    "Solo contra el almacén de pruebas aislado.",
  );
  test.setTimeout(180000);
  expect(baseURL).toBe("http://127.0.0.1:3084");
  const key = randomUUID().slice(0, 8),
    email = "cliente-" + key + "@example.test",
    owner = "almacen-" + key + "@example.test",
    pw = randomUUID() + "!a";
  const admin = await browser.newPage({
    baseURL,
    viewport: page.viewportSize() ?? { width: 1440, height: 960 },
  });
  try {
    await signInOwner(admin, owner, pw);
    const jar = await admin.context().cookies();
    const sessionCookies = jar.filter((c) => c.name.startsWith("sb-"));
    expect(sessionCookies.length).toBeGreaterThan(0);
    expect(
      sessionCookies.every((c) => c.httpOnly && c.sameSite === "Lax"),
    ).toBe(true);
    if (info.project.name === "desktop") {
      const api = process.env.AP_SUPABASE_URL!;
      const db = createServerClient(
        api,
        process.env.AP_SUPABASE_PUBLISHABLE_KEY!,
        {
          cookies: { getAll: () => sessionCookies, setAll() {} },
        },
      );
      const { data } = await db.auth.getSession();
      const race = spawnSync(
        process.execPath,
        ["tests/supabase/concurrency.mjs"],
        {
          env: {
            ...process.env,
            NEXT_PUBLIC_SUPABASE_URL: api,
            TEST_STAFF_ACCESS_TOKEN: data.session?.access_token,
          },
          encoding: "utf8",
          timeout: 15000,
        },
      );
      expect(race.status, race.stderr).toBe(0);
    }
    await admin.screenshot({ path: info.outputPath("panel.png") });
    expect(
      await admin.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await admin.getByRole("link", { name: /Añadir un prop/ }).click();
    await admin.locator("[name=name]").fill("Pieza QA " + key);
    await admin.locator("[name=sku]").focus();
    await expect(admin.locator("[name=slug]")).toHaveValue("pieza-qa-" + key);
    await admin.locator("[name=sku]").fill("QA-" + key);
    await admin.getByLabel("Estilo / Época").fill("Art Déco");
    await admin.getByLabel(/Género cinematográfico/).fill("Drama, Misterio");
    await admin.locator("[name=status]").selectOption("published");
    await admin.getByLabel("Unidades inventariadas").fill("1");
    await admin
      .getByLabel(/Existencias verificadas para el calendario/)
      .check();
    await admin
      .locator("input[type=file]")
      .setInputFiles("data/sample-media/26313-01.webp");
    await expect(admin.locator(".photoeditor img")).toBeVisible();
    await admin.getByRole("button", { name: "Guardar producto" }).click();
    await expect(admin).toHaveURL(/\/admin\/productos$/);
    await admin.goto("/admin/productos?q=" + key);
    await admin.getByRole("link", { name: "Pieza QA " + key, exact: true }).click();
    await admin.getByLabel("Subir fotografías").setInputFiles([
      "public/marca/proyectos-muestra.jpg", "public/editorial/interior.webp"
    ]);
    await expect(admin.locator(".photoeditor img")).toHaveCount(3);
    await admin.getByRole("button", { name: "Guardar producto" }).click();
    await expect(admin).toHaveURL(/\/admin\/productos$/);
    await admin.goto("/admin/productos/nuevo");
    await admin.locator("[name=name]").fill("Segunda pieza QA " + key);
    await admin.locator("[name=sku]").fill("QA-B-" + key);
    await admin.locator("[name=status]").selectOption("published");
    await admin.getByLabel("Unidades inventariadas").fill("1");
    await admin.getByRole("button", { name: "Guardar producto" }).click();
    await expect(admin).toHaveURL(/\/admin\/productos$/);
    await admin.goto("/admin/descuentos");
    await expect(admin).toHaveURL(/\/admin$/);
    await page.goto("/catalogo/pieza-qa-" + key);
    const counter = page.locator(".piece-gallery > .photo-controls span");
    const firstPhoto = await page.locator(".gallerymain img").getAttribute("src");
    await expect(counter).toHaveText("1 / 3");
    await page.getByRole("button", {name: "Fotografía siguiente"}).click();
    await expect(counter).toHaveText("2 / 3");
    await page.locator(".gallerymain").hover();
    await page.mouse.wheel(0, 100);
    await expect(counter).toHaveText("3 / 3");
    await expect.poll(() => page.locator(".gallerymain img").evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await page.locator(".gallerymain").click();
    const viewer = page.locator("#piece-zoom");
    await expect(viewer).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(viewer.locator(".photo-controls span")).toHaveText("2 / 3");
    await page.keyboard.press("ArrowRight");
    await expect(viewer.locator(".photo-controls span")).toHaveText("3 / 3");
    await viewer.locator(".photo-stage").hover();
    await expect(viewer.locator(".photo-stage img")).toHaveCSS("transform", "matrix(2, 0, 0, 2, 0, 0)");
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
    await expect(page.locator(".gallerymain img")).not.toHaveAttribute("src", firstPhoto!);
    if (info.project.use.isMobile) {
      await page.locator(".gallerymain").evaluate(el => {
        const point = (x: number) => new Touch({identifier: 1, target: el, clientX: x, clientY: 100});
        el.dispatchEvent(new TouchEvent("touchstart", {bubbles: true, touches: [point(70)]}));
        el.dispatchEvent(new TouchEvent("touchend", {bubbles: true, changedTouches: [point(180)]}));
      });
      await expect(counter).toHaveText("2 / 3");
    }
    const specs = page.locator('dl[aria-label="Ficha técnica"]');
    if (!info.project.use.isMobile) {
      await page.setViewportSize({ width: 1280, height: 800 });
      const action = page.getByRole("button", { name: "Añadir a mi selección" });
      await expect(action).toBeVisible();
      const bounds = await action.boundingBox();
      const photo = await page.locator(".gallerymain").boundingBox();
      const actionBottom = bounds!.y + bounds!.height;
      expect(actionBottom).toBeLessThanOrEqual(776);
      expect(Math.abs(actionBottom - photo!.y - photo!.height)).toBeLessThanOrEqual(1);
    }
    await expect(specs.getByText("Estilo / Época", { exact: true })).toBeVisible();
    const genres = specs.locator("div").filter({ has: page.getByText("Género cinematográfico", { exact: true }) });
    await expect(genres).toContainText("Drama");
    await expect(genres).toContainText("Misterio");
    await expect(
      page.getByRole("button", { name: /, Disponible$/ }).first(),
    ).toBeEnabled();
    await page.getByLabel("Unidades", { exact: true }).fill("2");
    await expect(
      page.getByRole("button", { name: /, Sin disponibilidad$/ }).first(),
    ).toBeDisabled();
    await page.getByLabel("Unidades", { exact: true }).fill("1");
    await page.getByRole("button", { name: "Añadir a mi selección" }).click();
    await page.goto("/seleccion");
    await page.getByLabel("Nombre del proyecto").fill("Ensayo aislado " + key);
    await page.getByLabel("Recogida", { exact: true }).fill("2035-02-01");
    await page.getByLabel("Devolución", { exact: true }).fill("2035-02-03");
    await page.goto("/catalogo/segunda-pieza-qa-" + key);
    await page.getByLabel("Recogida", { exact: true }).fill("2035-02-08");
    await page.getByLabel("Devolución", { exact: true }).fill("2035-02-09");
    await page.getByRole("button", { name: "Añadir a mi selección" }).click();
    await expect(page.getByText("Pieza añadida a tu selección.")).toBeVisible();
    await page.goto("/seleccion");
    const lines = page.locator(".selection-line");
    await expect(lines).toHaveCount(2);
    await expect(lines.first().getByLabel("Recogida",{exact:true})).toHaveValue(
      "2035-02-01",
    );
    await expect(lines.last().getByLabel("Recogida",{exact:true})).toHaveValue("2035-02-08");
    await expect(page.getByRole("option",{name:"Solicitar transporte"})).toHaveCount(0);
    await lines.first().getByLabel("Hora de recogida").fill("08:30");
    await lines.first().getByLabel("Hora de devolución").fill("17:30");
    await lines.first().getByRole("button",{name:"Aplicar la fecha de recogida a todas las piezas"}).click();
    await expect(lines.last().getByLabel("Recogida",{exact:true})).toHaveValue("2035-02-01");
    await expect(lines.last().getByLabel("Devolución",{exact:true})).toHaveValue("2035-02-09");
    await lines.first().getByRole("button",{name:"Aplicar la fecha de devolución a todas las piezas"}).click();
    await expect(lines.last().getByLabel("Hora de devolución")).toHaveValue("17:30");
    await lines.last().getByLabel("Recogida",{exact:true}).fill("2035-02-08");
    await lines.last().getByLabel("Devolución",{exact:true}).fill("2035-02-09");
    await expect(page.getByLabel("Código de descuento")).toHaveCount(0);
    await page.getByRole("link", { name: "Crear cuenta para enviar" }).click();
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill(pw);
    await page.getByRole("button", { name: "Crear mi cuenta" }).click();
    await expect(page.getByLabel("Código de verificación")).toBeVisible();
    const inbox = "http://127.0.0.1:55585/api/v1";
    const headers = {
      authorization:
        "Basic " +
        Buffer.from(
          (await readFile(".tools/rental-qa/mailpit.auth", "utf8")).trim(),
        ).toString("base64"),
    };
    let otp = "";
    await expect
      .poll(
        async () => {
          const list = await (
            await request.get(
              inbox + "/search?query=" + encodeURIComponent("to:" + email),
              { headers },
            )
          ).json();
          if (!list.messages?.length) return false;
          const mail = await (
            await request.get(inbox + "/message/" + list.messages[0].ID, {
              headers,
            })
          ).json();
          otp =
            (String(mail.Text) + " " + String(mail.HTML)).match(
              /\b\d{6,10}\b/,
            )?.[0] ?? "";
          return !!otp;
        },
        { timeout: 18000 },
      )
      .toBeTruthy();
    await page.getByLabel("Código de verificación").fill(otp);
    await page.getByRole("button", { name: "Verificar y continuar" }).click();
    await expect(
      page.getByRole("button", { name: "Enviar solicitud" }),
    ).toBeVisible();
    const savedSelection = await page.evaluate(() => localStorage.getItem("andalucia-selection")!);
    await page.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(page).toHaveURL(/cuenta\/solicitudes\/[a-f0-9-]+/);
    const ticket = page.url().split("/").pop();
    await expect(page.locator(".ticket-head .desk-badge")).toHaveCSS("background-color", "rgb(255, 228, 135)");
    await page.evaluate(saved => localStorage.setItem("andalucia-selection", saved), savedSelection);
    await page.goto("/seleccion");
    const projectInput = page.getByRole("combobox", { name: "Nombre del proyecto" });
    await projectInput.fill(key);
    await expect(page.getByRole("option", {name: "Ensayo aislado " + key})).toBeVisible();
    await page.evaluate(() => { document.documentElement.dir = "rtl"; });
    const optionBox = await page.getByRole("option", {name: "Ensayo aislado " + key}).boundingBox();
    expect(optionBox!.x).toBeGreaterThanOrEqual(0);
    expect(optionBox!.x + optionBox!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await projectInput.press("ArrowDown");
    await projectInput.press("Enter");
    await expect(projectInput).toHaveValue("Ensayo aislado " + key);
    await page.evaluate(() => { document.documentElement.dir = "ltr"; });
    await page.evaluate(() => localStorage.removeItem("andalucia-selection"));
    await page.goto("/cuenta/solicitudes/" + ticket);
    expect((await request.get(inbox + "/info")).status()).toBe(401);
    await expect
      .poll(
        async () => {
          const response = await request.get(
            inbox + "/search?query=" + encodeURIComponent("to:" + email),
            { headers },
          );
          return Number(
            (await response.json()).messages?.filter((m: { Subject: string }) =>
              m.Subject.startsWith("Hemos recibido"),
            ).length,
          );
        },
        { timeout: 45000 },
      )
      .toBe(1);
    await page
      .getByLabel("Tu mensaje")
      .fill("Necesitamos recogida por la mañana.");
    await page.getByLabel("Adjuntar imagen").setInputFiles("public/editorial/interior.webp");
    await page.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(page.locator(".msg p").last()).toHaveText(
      "Necesitamos recogida por la mañana.",
    );
    await admin.goto("/admin/solicitudes/" + ticket);
    await expect(admin.locator(".msg p").last()).toContainText("recogida");
    const attached = admin.getByRole("img",{name:"Imagen adjunta"}).last();
    await expect.poll(()=>attached.evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const privatePath = await attached.getAttribute("src");
    const anonymous = await browser.newContext({baseURL});
    try { expect((await anonymous.request.get(privatePath!)).status()).toBe(404); }
    finally { await anonymous.close(); }
    await admin.getByLabel("Tu mensaje").fill("Podéis recogerlo a las diez.");
    await admin.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(admin.locator(".msg-staff")).toContainText("a las diez");
    const checkStock = async (state: "available" | "unavailable") => {
      const response = await request.get(
        "/api/disponibilidad/pieza-qa-" + key +
          "?view=range&units=1&from=2035-02-01&to=2035-02-03",
      );
      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual([{ day: "2035-02-01", state }]);
    };
    await expect.poll(async () => {
      const query = "to:almacen@andaluciaprops.local " + ticket;
      const response = await request.get(inbox + "/search?query=" + encodeURIComponent(query), { headers });
      return (await response.json()).messages.filter((m: { Subject: string }) =>
        m.Subject.startsWith("Nueva solicitud de presupuesto"),
      ).length;
    }, { timeout: 45000 }).toBe(1);
    await checkStock("available");
    await admin.getByRole("button", { name: "Aceptar solicitud" }).click();
    await expect(admin.getByRole("button", {name: "Registrar entrega"})).toBeVisible();
    await checkStock("unavailable");
    await admin
      .getByLabel(/Precio por unidad/)
      .first()
      .fill("80");
    await admin
      .getByLabel(/Precio por unidad/)
      .last()
      .fill("20");
    await admin.getByLabel("Impuesto (%)").fill("21");
    await expect(admin.getByLabel("Válido hasta")).toHaveCount(0);
    await admin
      .getByRole("button", { name: "Enviar presupuesto al cliente" })
      .click();
    await expect(admin.locator(".offer h2")).toContainText("121,00");
    await page.reload();
    await expect(page.locator(".msg-staff")).toContainText("a las diez");
    const payment = page.getByRole("complementary", { name: "Pago del alquiler" });
    await expect(payment).toContainText("fuera de la web");
    await expect(payment.locator('a[href^="mailto:"]')).toBeVisible();
    const warehouseEmail = payment.locator('a[href^="mailto:"]');
    const warehousePhone = payment.locator('a[href^="tel:"]');
    await expect(warehouseEmail).toHaveAttribute("href", "mailto:" + await warehouseEmail.innerText());
    await expect(warehousePhone).toHaveAttribute("href", "tel:" + (await warehousePhone.innerText()).replace(/[^\d+]/g, ""));
    const printable = page.getByRole("link", { name: /Versión para imprimir/ });
    await printable.click();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".quote-sheet .quote-payment")).toContainText("fuera de la web");
    await expect(page.locator(".quote-sheet")).not.toContainText("Válido hasta");
    await expect(page.locator(".quote-sheet .quote-payment a")).toHaveCount(2);
    await expect(page.locator(".quote-sheet .quote-payment")).toBeVisible();
    await expect(page.locator('[aria-labelledby="cookie-heading"]')).toBeHidden();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.pdf({path: info.outputPath("presupuesto-qa.pdf"), preferCSSPageSize: true, printBackground: true});
    await page.emulateMedia({ media: "screen" });
    await page.goBack();
    await expect(page.locator(".ticket-head .desk-badge")).toHaveText("Confirmada");
    await expect(page.locator(".ticket-head .desk-badge")).toHaveCSS("background-color", "rgb(204, 232, 205)");
    await admin.reload();
    await expect(
      admin.getByRole("button", { name: "Registrar entrega" }),
    ).toBeVisible();
    await admin.goto("/admin/alquileres?desde=2035-02-01&hasta=2035-02-03");
    await expect(admin).toHaveURL(
      /\/admin\/calendario\?desde=2035-02-01&hasta=2035-02-03/,
    );
    await expect(admin.locator(".fc-view")).toHaveCount(1);
    // Repeated QA runs share this date range. Each page contains up to 50 projects.
    const reservations = admin.locator("#reservas");
    const project = reservations.getByRole("heading", { name: "Ensayo aislado " + key });
    const nextPage = reservations.getByRole("button", { name: "Siguiente", exact: true });
    const firstProject = reservations.locator(".project-group h3").first();
    await expect(firstProject).toBeVisible();
    while (!(await project.count()) && await nextPage.isVisible()) {
      const previous = await firstProject.innerText();
      await nextPage.click();
      await expect(firstProject).toBeVisible();
      await expect(firstProject).not.toHaveText(previous);
      await expect(reservations).toHaveAttribute("aria-busy", "false");
    }
    await expect(project).toBeVisible();
    await expect(
      admin
        .getByRole("navigation", { name: "Administración" })
        .getByRole("link", { name: "Agenda de alquileres" }),
    ).toHaveCount(0);
    await expect(
      admin
        .locator(".project-group")
        .getByText("Segunda pieza QA " + key, { exact: false }),
    ).toHaveCount(0);
    await admin.getByRole("button", { name: "Filtros" }).click();
    const piece = admin.locator('select[name="pieza"]');
    await piece.selectOption({ label: "QA-" + key + " · Pieza QA " + key });
    await admin.getByRole("button", { name: "Consultar fechas" }).click();
    await expect(admin.locator(".cal-stock")).toHaveCount(0);
    for (const [kind, time] of [["recogida","09:15"], ["entrega","17:45"]]) {
      const event = admin.locator('.cal-event-copy[data-kind="' + kind + '"]').filter({hasText: "Ensayo aislado " + key});
      await event.click();
      if (kind === "recogida") {
        const original = admin.viewportSize()!;
        const dialog = admin.getByRole("dialog");
        for (const width of [original.width, 320]) {
          await admin.setViewportSize({ width, height: original.height });
          const heading = await dialog.getByRole("heading").boundingBox();
          const close = await dialog.getByRole("button", { name: "Cerrar editor" }).boundingBox();
          expect(close!.x).toBeGreaterThanOrEqual(heading!.x + heading!.width);
          expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
          await dialog.screenshot({path: info.outputPath("horario-" + width + ".png")});
        }
        await admin.setViewportSize(original);
      }
      await admin.getByLabel("Hora de Madrid").fill(time);
      await admin.getByRole("button",{name:"Guardar hora"}).click();
      await expect(admin.locator("tr.fc-list-event").filter({has: event})).toContainText(time);
    }
    const publicPiece = await browser.newPage({ baseURL });
    try {
      await publicPiece.goto("/catalogo/pieza-qa-" + key);
      await publicPiece
        .getByLabel("Recogida", { exact: true })
        .fill("2035-01-31");
      await publicPiece
        .getByLabel("Devolución", { exact: true })
        .fill("2035-02-04");
      await expect(
        publicPiece.getByRole("button", {
          name: /lunes, 5 de febrero de 2035, Disponible/,
        }),
      ).toBeEnabled();
      await expect(
        publicPiece
          .getByRole("button", {
            name: /3 de febrero de 2035, Sin disponibilidad/,
          })
          .first(),
      ).toBeDisabled();
      await expect(
        publicPiece.getByText(/Faltan unidades en el intervalo/),
      ).toBeVisible();
      await publicPiece
        .getByRole("button", { name: "Añadir a mi selección" })
        .click();
      await expect(
        publicPiece.getByText("No hay suficientes unidades para esas fechas."),
      ).toBeVisible();
    } finally {
      await publicPiece.close();
    }
    await expect(
      admin.getByRole("heading", { name: "Ensayo aislado " + key }),
    ).toBeVisible();
    await admin.goto("/admin/solicitudes/" + ticket);
    await admin.getByRole("button", { name: "Registrar entrega" }).click();
    await expect(admin.getByRole("button", { name: "Registrar devolución" })).toBeVisible();
    await checkStock("unavailable");
    await admin.getByRole("button", { name: "Registrar devolución" }).click();
    await expect(admin.locator(".ticket-head")).toContainText("Devuelta");
    await checkStock("available");
    await page.getByRole("link", { name: /Versión para imprimir/ }).click();
    await expect(
      page.getByRole("heading", { name: "Presupuesto de alquiler" }),
    ).toBeVisible();
    await expect(page.locator(".quote-sheet")).toContainText("121,00");
    await expect(page.locator(".quote-sheet .period-note")).toHaveCount(2);
    await page.goto("/contacto");
    await page.getByRole("link", { name: /Pedir cita en la web/ }).click();
    await page.getByLabel("Día de la visita").fill("2035-02-07");
    await expect(page.getByLabel("Hora de la visita (Madrid)")).toHaveJSProperty("required", true);
    await page.getByLabel("Hora de la visita (Madrid)").fill("10:45");
    await page
      .getByLabel("¿Qué te gustaría consultar?")
      .fill("Revisar una pieza antes del rodaje.");
    await page
      .getByRole("button", { name: "Enviar solicitud de cita" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Visita al almacén" }),
    ).toBeVisible();
    const visit = page.url().split("/").pop();
    await expect(page.locator(".desk-facts")).toContainText("10:45");
    await admin.goto("/admin/solicitudes/" + visit);
    await expect(admin.locator(".desk-facts")).toContainText("10:45");
    await admin.getByRole("button", { name: "Confirmar cita" }).click();
    await expect(admin.locator(".ticket-head")).toContainText(
      "Cita confirmada",
    );
    await admin.goto("/admin/ajustes");
    const profile = admin.getByLabel("Presentación de Contacto");
    const previous = await profile.inputValue();
    await profile.fill("Presentación de prueba " + key);
    await admin.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(admin.getByRole("status")).toHaveText(
      "Información actualizada.",
    );
    await page.goto("/contacto");
    await expect(page.getByText("Presentación de prueba " + key)).toBeVisible();
    await profile.fill(previous);
    await admin.getByRole("button", { name: "Guardar ajustes" }).click();
    await page.goto("/cuenta");
    await expect(
      page.getByRole("heading", { name: "Ensayo aislado " + key }),
    ).toBeVisible();
    await page.screenshot({path: info.outputPath("mi-cuenta-con-solicitudes.png"), scale: "css"});
    await page.goto("/admin");
    await expect(
      page.getByText("Esta cuenta carece de permisos para el panel."),
    ).toBeVisible();
  } finally {
    await admin.close();
  }
});

test("publica y retira ventanas independientes con vista previa y boletín", async ({browser,page,baseURL}, info) => {
  test.skip(process.env.AP_STACK_TEST !== "1","Solo contra el almacén de pruebas aislado.");
  expect(baseURL).toBe("http://127.0.0.1:3084");
  const key=randomUUID();
  const admin=await browser.newPage({baseURL,viewport:page.viewportSize()});
  try {
    await signInOwner(admin,"ventana-"+key+"@example.test",randomUUID()+"!a");
    await admin.goto("/admin/contenidos");
    const corner=info.project.name==="mobile";
    await admin.getByLabel("Título",{exact:true}).fill("QA "+key);
    await admin.getByLabel("Texto",{exact:true}).fill("Invitación del almacén.");
    await admin.getByLabel("Fotografía",{exact:true}).setInputFiles(corner ? "public/editorial/interior.webp" : "public/marca/botijo.gif");
    const previewPhoto = admin.locator('[aria-label="Vista previa"] img');
    await expect.poll(()=>previewPhoto.evaluateAll(images=>images.some(img=>(img as HTMLImageElement).naturalWidth>0))).toBe(true);
    const position = corner ? "bottom" : "right";
    await admin.getByRole("combobox",{name:"Disposición de la foto"}).selectOption(position);
    await admin.getByRole("combobox",{name:"Formato",exact:true}).selectOption(corner?"corner":"modal");
    await admin.getByRole("combobox",{name:"Página del anuncio emergente"}).selectOption("/nosotros");
    await admin.getByLabel("Texto del botón").fill("Ver catálogo");
    await admin.getByLabel("Destino del enlace").fill("/catalogo");
    await admin.getByLabel("Incluir suscripción al boletín").check();
    await expect(admin.locator('[aria-label="Vista previa"] h2').last()).toHaveText("QA "+key);
    await admin.locator('[aria-label="Vista previa"]').screenshot({path:info.outputPath("editor.png")});
    await admin.getByRole("combobox",{name:"Estado",exact:true}).selectOption("published");
    await admin.getByRole("button",{name:"Guardar ventana"}).click();
    await expect(admin.getByText("Ventana guardada.",{exact:true})).toBeVisible();
    await admin.reload();
    await expect(admin.getByRole("combobox",{name:"Disposición de la foto"})).toHaveValue(position);
    await expect.poll(()=>previewPhoto.evaluateAll(images=>images.some(img=>(img as HTMLImageElement).naturalWidth>0))).toBe(true);
    await page.goto("/novedades");
    await expect(page.getByText("QA "+key)).toHaveCount(0);
    await page.getByRole("button",{name:"Entendido"}).click();
    await page.goto("/nosotros");
    const popup=page.locator(corner?'aside[aria-labelledby="popup-title"]':'dialog[data-popup]');
    await expect(popup).toBeVisible();
    await expect(popup.locator("[data-position]")).toHaveAttribute("data-position",position);
    await expect.poll(()=>popup.locator("img").evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect(popup.getByRole("button",{name:"Cerrar anuncio"})).toHaveCSS("outline-style","none");
    const close = popup.getByRole("button",{name:"Cerrar anuncio"});
    await close.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
    await expect(close.locator("svg")).toHaveCSS("border-bottom-width","0px");
    await popup.screenshot({path:info.outputPath("ventana.png")});
    await expect(popup.getByRole("link",{name:"Ver catálogo"})).toHaveAttribute("href","/catalogo");
    await popup.getByRole("textbox").fill(key+"@example.test");
    await popup.getByRole("checkbox").check();
    await popup.getByRole("button",{name:"Suscribirme"}).click();
    await expect(popup.getByText("Gracias por suscribirte.")).toBeVisible();
    await page.evaluate(()=>{localStorage.setItem("ap-language","ar");window.dispatchEvent(new Event("ap-language"));});
    await expect(popup).toHaveCSS("direction","rtl");
    await page.evaluate(()=>{localStorage.setItem("ap-language","es");window.dispatchEvent(new Event("ap-language"));});
    await popup.getByRole("button",{name:"Cerrar anuncio"}).click();
    await page.reload();
    await expect(popup).toHaveCount(0);
    await admin.getByRole("combobox",{name:"Estado",exact:true}).selectOption("archived");
    await admin.getByRole("button",{name:"Guardar ventana"}).click();
    await expect(admin.getByRole("link",{name:new RegExp(key)})).toContainText("Archivado");
    await admin.getByRole("combobox",{name:"Estado",exact:true}).selectOption("published");
    await admin.getByRole("button",{name:"Guardar ventana"}).click();
    const remove = admin.getByRole("button",{name:"Borrar ventana · QA "+key,exact:true});
    admin.once("dialog", dialog => dialog.dismiss());
    await remove.click();
    await expect(remove).toBeVisible();
    admin.once("dialog", dialog => dialog.accept());
    await remove.click();
    await expect(remove).toHaveCount(0);
    await admin.reload();
    await expect(admin.getByRole("link",{name:new RegExp(key)})).toHaveCount(0);
    await page.evaluate(()=>sessionStorage.clear());
    await page.reload();
    await expect(page.getByRole("heading",{name:"QA "+key})).toHaveCount(0);
    const csv = await admin.request.get("/admin/contenidos/suscripciones");
    expect(await csv.text()).toContain(key+"@example.test");
  } finally {await admin.close()}
});
