import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
test("registro, conversación, cupón y alquiler completo con dos cuentas", async ({
  browser,
  page,
  request,
  baseURL,
}, info) => {
  test.skip(
    process.env.AP_STACK_TEST !== "1",
    "Solo contra el almacén de pruebas aislado.",
  );
  test.setTimeout(120000);
  expect(baseURL).toBe("http://127.0.0.1:3084");
  const key = randomUUID().slice(0, 8),
    email = "cliente-" + key + "@example.test",
    owner = "almacen-" + key + "@example.test",
    pw = randomUUID() + "!a";
  const setup = spawnSync(process.execPath, ["scripts/local/owner.mjs"], {
    env: { ...process.env, AP_STACK_TEST: "1" },
    input: JSON.stringify({ email: owner, password: pw }),
    encoding: "utf8",
  });
  expect(setup.status, setup.stderr).toBe(0);
  const admin = await browser.newPage({
    baseURL,
    viewport: page.viewportSize() ?? { width: 1440, height: 960 },
  });
  try {
    await admin.goto("/admin");
    await admin.getByLabel("Correo electrónico").fill(owner);
    await admin.getByLabel("Contraseña").fill(pw);
    await admin.getByRole("button", { name: "Acceder al panel" }).click();
    await expect(
      admin.getByRole("heading", { name: "Panel del almacén" }),
    ).toBeVisible();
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
    await admin.locator("[name=status]").selectOption("published");
    await admin.getByLabel("Unidades inventariadas").fill("1");
    await admin
      .getByLabel(/Existencias verificadas para el calendario/)
      .check();
    await admin
      .locator("input[type=file]")
      .setInputFiles("public/sample/26313-01.webp");
    await expect(admin.locator(".photoeditor img")).toBeVisible();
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
    const newCoupon = admin
      .getByRole("button", { name: "Crear descuento" })
      .locator("xpath=ancestor::form");
    await newCoupon.getByLabel("Código", { exact: true }).fill("QA" + key);
    await newCoupon.getByLabel("Valor del descuento").fill("10");
    await newCoupon.getByRole("button", { name: "Crear descuento" }).click();
    await expect(
      admin.locator("summary").filter({ hasText: ("QA" + key).toUpperCase() }),
    ).toBeVisible();
    await page.goto("/catalogo/pieza-qa-" + key);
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
    await expect(lines.first().getByLabel("Recogida")).toHaveValue(
      "2035-02-01",
    );
    await expect(lines.last().getByLabel("Recogida")).toHaveValue("2035-02-08");
    await page.getByLabel("Código de descuento").fill("QA" + key);
    await page.getByRole("link", { name: "Crear cuenta para enviar" }).click();
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill(pw);
    await page.getByRole("button", { name: "Crear mi cuenta" }).click();
    await expect(page.getByLabel("Código de verificación")).toBeVisible();
    const inbox = "http://127.0.0.1:55585/api/v1";
    let otp = "";
    await expect
      .poll(
        async () => {
          const list = await (
            await request.get(
              inbox + "/search?query=" + encodeURIComponent("to:" + email),
            )
          ).json();
          if (!list.messages?.length) return false;
          const mail = await (
            await request.get(inbox + "/message/" + list.messages[0].ID)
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
    await page.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(page).toHaveURL(/cuenta\/solicitudes\/[a-f0-9-]+/);
    const ticket = page.url().split("/").pop();
    await page
      .getByLabel("Tu mensaje")
      .fill("Necesitamos recogida por la mañana.");
    await page.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(page.locator(".msg p").last()).toHaveText(
      "Necesitamos recogida por la mañana.",
    );
    await admin.goto("/admin/solicitudes/" + ticket);
    await expect(admin.locator(".msg p").last()).toContainText("recogida");
    await admin.getByLabel("Tu mensaje").fill("Podéis recogerlo a las diez.");
    await admin.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(admin.locator(".msg-staff")).toContainText("a las diez");
    await admin.getByRole("button", { name: "Aceptar solicitud" }).click();
    await admin
      .getByLabel(/Precio por unidad/)
      .first()
      .fill("80");
    await admin
      .getByLabel(/Precio por unidad/)
      .last()
      .fill("20");
    await admin.getByLabel("Impuesto (%)").fill("21");
    await admin.getByLabel("Válido hasta").fill("2035-01-31");
    await admin
      .getByRole("button", { name: "Enviar presupuesto al cliente" })
      .click();
    await expect(admin.locator(".offer h2")).toContainText("108,90");
    await page.reload();
    await expect(page.locator(".msg-staff")).toContainText("a las diez");
    await page.getByRole("button", { name: "Aceptar presupuesto" }).click();
    await expect(page.locator(".offer")).toContainText("Aceptado");
    await admin.reload();
    await admin
      .getByRole("button", { name: "Confirmar reserva y comprobar stock" })
      .click();
    await expect(
      admin.getByRole("button", { name: "Registrar entrega" }),
    ).toBeVisible();
    await admin.goto("/admin/alquileres?desde=2035-02-01&hasta=2035-02-03");
    await expect(
      admin
        .locator(".project-group")
        .getByText("Segunda pieza QA " + key, { exact: false }),
    ).toHaveCount(0);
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
    await admin.getByRole("button", { name: "Registrar devolución" }).click();
    await expect(admin.locator(".ticket-head")).toContainText("Devuelta");
    await page.getByRole("link", { name: /Versión para imprimir/ }).click();
    await expect(
      page.getByRole("heading", { name: "Presupuesto de alquiler" }),
    ).toBeVisible();
    await expect(page.locator(".quote-sheet")).toContainText("108,90");
    await expect(page.locator(".quote-sheet .period-note")).toHaveCount(2);
    await page.goto("/contacto");
    await page.getByRole("link", { name: /Pedir cita en la web/ }).click();
    await page.getByLabel("Día de la visita").fill("2035-02-07");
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
    await admin.goto("/admin/solicitudes/" + visit);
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
    await admin.goto("/admin/contenidos?tipo=news");
    await admin.getByText("Crear novedad", { exact: true }).click();
    const newEntry = admin.locator("details").first();
    await newEntry.getByLabel("Título").fill("Novedad QA " + key);
    await newEntry.getByLabel("Identificador de URL").fill("noticia-" + key);
    await newEntry
      .getByLabel("Texto", { exact: true })
      .fill("Novedad del almacén de prueba.");
    await newEntry.getByLabel("Estado").selectOption("published");
    await newEntry.getByRole("button", { name: "Guardar publicación" }).click();
    await expect(
      admin.locator("summary").filter({ hasText: "Novedad QA " + key }),
    ).toBeVisible();
    await page.goto("/novedades");
    await expect(
      page.getByRole("heading", { name: "Novedad QA " + key }),
    ).toBeVisible();
    await page.goto("/cuenta");
    await expect(
      page.getByRole("heading", { name: "Ensayo aislado " + key }),
    ).toBeVisible();
    await page.goto("/admin");
    await expect(
      page.getByText("Esta cuenta carece de permisos para el panel."),
    ).toBeVisible();
  } finally {
    await admin.close();
  }
});
