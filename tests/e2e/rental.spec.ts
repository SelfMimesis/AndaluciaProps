import { test, expect } from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServerClient } from "@supabase/ssr";
import { spawnSync } from "node:child_process";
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
    await admin.getByRole("button", { name: "Vincular autenticador" }).click();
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
    const specs = page.locator("dl.specs");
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
    await expect(lines.first().getByLabel("Recogida")).toHaveValue(
      "2035-02-01",
    );
    await expect(lines.last().getByLabel("Recogida")).toHaveValue("2035-02-08");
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
    await page.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(page).toHaveURL(/cuenta\/solicitudes\/[a-f0-9-]+/);
    const ticket = page.url().split("/").pop();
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
    await expect(page.locator(".quote-sheet .quote-payment a")).toHaveCount(2);
    await expect(page.locator(".quote-sheet .quote-payment")).toBeVisible();
    await page.emulateMedia({ media: "screen" });
    await page.goBack();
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
    await expect(admin).toHaveURL(
      /\/admin\/calendario\?desde=2035-02-01&hasta=2035-02-03/,
    );
    await expect(admin.locator(".fc-view")).toHaveCount(1);
    await expect(
      admin
        .locator("#reservas")
        .getByRole("heading", { name: "Ensayo aislado " + key }),
    ).toBeVisible();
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
    await expect(admin.locator(".cal-stock")).toHaveCount(3);
    await expect(admin.locator(".cal-stock").first()).toContainText(
      "1 unidad comprometida",
    );
    await expect(
      admin
        .locator(".cal-event-copy")
        .filter({ hasText: "Ensayo aislado " + key }),
    ).toHaveCount(2);
    await admin.locator(".cal-stock").nth(1).click();
    await expect(admin.getByLabel("Vista del calendario")).toHaveValue(
      "timeGridDay",
    );
    await expect(admin.locator("#reservas > p").first()).toContainText(
      "2 feb 2035",
    );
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
    await expect(page.locator(".quote-sheet")).toContainText("121,00");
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
