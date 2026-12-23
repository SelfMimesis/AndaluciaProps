import { expect, test } from "@playwright/test";
import sharp from "sharp";

test("la franja verde queda detrás del cristal interior y sale de la vista al bajar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const bar = page.locator(".site-header .mainnav");
  const band = page.locator("#inicio-pagina");
  for (const route of ["/nosotros", "/contacto", "/seleccion", "/catalogo"]) {
    await page.goto(route);
    await expect(bar).toHaveCSS("backdrop-filter", "blur(16px)");
    const underlay = await band.evaluate(el => {
      const style = getComputedStyle(el, "::after");
      return { color: style.backgroundColor, height: parseFloat(style.height) };
    });
    expect(underlay.color).toBe("rgb(32, 54, 42)");
    expect(underlay.height).toBe((await bar.boundingBox())!.height);
  }
  const sample = async () => {
    const pixel = await sharp(await page.screenshot({ scale: "css" }))
      .extract({ left: 8, top: 26, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
    return pixel[1];
  };
  const top = await sample();
  await page.evaluate(() => window.scrollTo({ top: 320, behavior: "instant" }));
  expect(await band.evaluate(el => el.getBoundingClientRect().top + parseFloat(getComputedStyle(el, "::after").height))).toBeLessThan(0);
  expect((await bar.boundingBox())!.y).toBe(0);
  expect(await sample() - top).toBeGreaterThan(15);
  await page.goto("/");
  expect(await band.evaluate(el => getComputedStyle(el, "::after").content)).toBe("none");
});

test.skip("la cabecera de los talleres pasa del verde al vídeo sin mostrar el papel", async ({ page, isMobile }) => {
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  for (const route of ["/decorados", "/vestuario"]) {
    await page.goto(route);
    const track = page.locator("[data-film-track]");
    await expect(track.locator("[data-film-stage]")).toHaveAttribute("data-ready", "");
    await page.evaluate(() => document.fonts.ready);
    if (!isMobile) await expect(track).toHaveAttribute("data-pinned");
    const distance = await track.evaluate(el => el.getBoundingClientRect().height - el.querySelector("header")!.getBoundingClientRect().height);
    const height = await page.locator(".site-header").evaluate(el => el.getBoundingClientRect().height);
    const sample = async (top: number) => {
      await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), top);
      // The side margin shows the glass without text, icons or outlines.
      const clip = { x: 8, y: Math.floor(height / 2), width: 1, height: 1 };
      return [...await sharp(await page.screenshot({ clip, scale: "css" })).removeAlpha().raw().toBuffer()];
    };
    const green = await sample(0);
    expect(green).toEqual([32, 54, 42]);
    if (distance > 0) {
      expect(await sample(height / 2)).toEqual(green);
      expect(await sample(distance / 2)).toEqual(green);
      expect(await sample(Math.floor(distance))).toEqual(green);
    }
    const overlay = await sample(distance + height + 10);
    expect(overlay).not.toEqual(green);
    expect(overlay[0]).toBeLessThan(45);
    await expect(page.locator(".mainnav")).toHaveCSS("backdrop-filter", "blur(16px)");
    expect(await sample(Math.floor(distance / 2))).toEqual(green);
  }
});

test("el cristal es continuo al pasar por las categorías desplegadas", async ({ page, isMobile }) => {
  test.skip(isMobile, "El desplegable horizontal pertenece al menú de escritorio.");
  await page.goto("/catalogo");
  const header = page.getByRole("banner");
  const toggle = header.getByRole("button", { name: "Catálogo", exact: true });
  await toggle.press("Enter");
  const category = header.locator(".menulinks a:visible").nth(1);
  await category.hover();
  await expect(header.locator(".navdrop")).toHaveCSS("backdrop-filter", "blur(16px)");
  await expect(category).toHaveCSS("background-size", "100% 1px");
  const edge = await header.locator(".mainnav").evaluate(el => Math.round(el.getBoundingClientRect().bottom));
  // Sample the empty side margin across the join, clear of text and focus rings.
  const strip = await sharp(await page.screenshot({ scale: "css" }))
    .extract({ left: 8, top: edge - 20, width: 1, height: 40 }).removeAlpha().raw().toBuffer();
  const jumps = strip.subarray(3).map((value, i) => Math.abs(value - strip[i]));
  expect(Math.max(...jumps)).toBeLessThanOrEqual(3);
  await toggle.click();
  await expect(category).toHaveCount(0);
});

test("Mi selección une la cabecera al borde del pie aunque el pie no quepa entero", async ({ page }) => {
  await page.goto("/seleccion");
  const header = page.getByRole("banner");
  const footer = page.locator("#pie-de-pagina");
  await footer.evaluate(el => {
    el.style.minHeight = "120vh";
    window.scrollBy({ top: el.getBoundingClientRect().top - document.querySelector(".site-header")!.getBoundingClientRect().bottom - 1, behavior: "instant" });
  });
  await expect(header).toHaveAttribute("data-over-footer", "");
  const edge = await header.evaluate(el => Math.round(el.getBoundingClientRect().bottom));
  await expect.poll(async () => {
    const strip = await sharp(await page.screenshot({ scale: "css" }))
      .extract({ left: 8, top: edge - 2, width: 1, height: 9 }).removeAlpha().raw().toBuffer();
    const footerColor = strip.subarray(-3);
    return Math.max(...strip.map((channel, i) => Math.abs(channel - footerColor[i % 3])));
  }).toBeLessThanOrEqual(3); // Allow subpixel antialiasing against the same green.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(header).not.toHaveAttribute("data-over-footer", "");
});

test("el enlace directo al pie alinea el directorio, la firma y los créditos", async ({
  page,
}) => {
  await page.goto("/#pie-de-pagina");
  const footer = page.getByRole("contentinfo", { name: "Andalucía Props" });
  await expect(page.getByRole("banner")).toHaveAttribute(
    "data-over-footer",
    "",
  );
  const menu = footer.getByRole("navigation", { name: "Menú" });
  await expect(menu.getByRole("link")).toHaveText(["Catálogo", "Nosotros", "Novedades", "Instagram"]);
  await expect(footer.getByRole("link", { name: "Novedades" })).toHaveAttribute(
    "href",
    "/novedades",
  );
  await expect(
    footer.getByRole("link", { name: "Contacto y visitas al almacén" }),
  ).toHaveAttribute("href", "/contacto");
  const contact = footer.locator('a[href="/contacto"]');
  const contactBox = await contact.boundingBox();
  const menuBox = await menu.boundingBox();
  const edges = await footer.evaluate((el) => {
    const grid = el.firstElementChild!.getBoundingClientRect();
    const brand = document.querySelector(".header-brand")!.getBoundingClientRect();
    const control = document.querySelector(
      matchMedia("(max-width: 960px)").matches ? ".mobile-menu" : ".mainnav .bag",
    )!.getBoundingClientRect();
    return [Math.abs(grid.left - brand.left), Math.abs(grid.right - control.right)];
  });
  expect(Math.max(...edges)).toBeLessThanOrEqual(1);
  await expect(footer.locator('a[href="#inicio-pagina"]')).toHaveCSS("color", "rgb(233, 217, 194)");
  expect(contactBox).toBeTruthy();
  expect(menuBox).toBeTruthy();
  if (page.viewportSize()!.width > 750) {
    expect(menuBox!.x).toBeGreaterThan(contactBox!.x + contactBox!.width);
  } else {
    expect(menuBox!.y).toBeGreaterThan(contactBox!.y);
  }
  await expect(menu.getByRole("link", { name: "Instagram" })).toBeVisible();

});

test("el pie encaja bajo la cabecera y la firma recorre el ancho con su botijo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const mobile = page.viewportSize()!.width <= 750;
  const asset = page.waitForResponse(response => response.url().endsWith(
    mobile ? "/marca/botijo-blanco-giro.webp" : "/marca/botijo-blanco.json",
  ));
  await page.goto("/");
  const poseOfHeader = () => page.locator(".header-botijo mask").innerHTML();
  const initialHeaderPose = await poseOfHeader();
  const footer = page.getByRole("contentinfo", { name: "Andalucía Props" });
  const header = page.getByRole("banner");
  const bar = header.locator(".mainnav");
  await page.locator("#ultimas-incorporaciones").scrollIntoViewIfNeeded();
  await expect(bar).toHaveCSS("backdrop-filter", "blur(16px)");
  await expect(header.locator(".wordmark")).toHaveText("andalucíaprops.");
  await expect(
    page.getByRole("heading", { name: /Del almacén a la escena/i }),
  ).toHaveCount(0);
  await expect(page.locator("main > :last-child")).toHaveAttribute(
    "id",
    "ultimas-incorporaciones",
  );
  await page.evaluate(() =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await expect(header).toHaveAttribute("data-over-footer", "");
  await expect.poll(poseOfHeader).toBe(initialHeaderPose);
  const principal = header.locator('nav[aria-label="Principal"]');
  await expect(principal).toBeHidden();
  await expect(principal).toHaveCSS("filter", "blur(6px)");
  await expect(bar).toHaveCSS("backdrop-filter", "none");
  await expect(header.locator(".header-brand")).toBeVisible();
  await expect(header.locator(".bag")).toBeVisible();
  expect(
    await footer.evaluate((el) => {
      const bar = document
        .querySelector(".site-header")!
        .getBoundingClientRect();
      return Math.abs(
        el.getBoundingClientRect().height + bar.height - window.innerHeight,
      );
    }),
  ).toBeLessThanOrEqual(1);
  const footerColor = await footer.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await expect(header.locator(".mainnav")).toHaveCSS(
    "background-color",
    footerColor,
  );
  if (
    await header.getByRole("button", { name: "Abrir navegación" }).isVisible()
  ) {
    await header.getByRole("button", { name: "Abrir navegación" }).click();
    await expect(
      header.getByRole("navigation", { name: "Menú principal" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      header.getByRole("navigation", { name: "Menú principal" }),
    ).toHaveCount(0);
  } else {
    await header.getByRole("button", { name: "Buscar en el catálogo" }).click();
    await expect(
      header.getByRole("textbox", { name: "Nombre, material o estilo" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await expect(footer.getByRole("link", { name: "Catálogo" })).toHaveAttribute(
    "href",
    "/catalogo",
  );
  await expect(
    footer.getByRole("link", { name: "Panel del almacén" }),
  ).toHaveAttribute("href", "/admin");
  const marquee = footer.locator("[aria-hidden='true'][data-visible]");
  await expect(marquee).toHaveAttribute("data-visible", "true");
  expect((await asset).ok()).toBe(true);
  if (!mobile) {
    await expect(marquee).toHaveAttribute("data-ready", "");
    const drawing = await (await asset).json();
    expect(drawing).toMatchObject({ fr: 24, ip: 0, op: 69 });
    expect(
      new Set(
        drawing.layers.map((layer: { shapes: unknown[] }) =>
          JSON.stringify(layer.shapes),
        ),
      ).size,
    ).toBe(69);
  }
  await expect(footer.getByRole("button", { name: "Configurar cookies" })).toBeVisible();
  const position = () =>
    marquee
      .locator(".wordmark")
      .first()
      .evaluate((el) => {
        const jug = el.previousElementSibling!;
        const word = el.getBoundingClientRect();
        const pot = jug.getBoundingClientRect();
        const nextPot =
          el.parentElement!.nextElementSibling!.firstElementChild!.getBoundingClientRect();
        return {
          x: pot.x,
          gap: word.left - pot.right,
          gapToNext: nextPot.left - word.right,
        };
      });
  const first = await position();
  expect(first.gap).toBeGreaterThan(0);
  expect(Math.abs(first.gap - first.gapToNext)).toBeLessThan(0.1);
  if (!mobile) {
    const pose = () =>
      marquee.evaluate((element) =>
        Array.from(element.querySelectorAll("svg[id] path"))
          .filter((p) => !p.closest('defs, [style*="display: none"]'))
          .map((p) => p.getAttribute("d"))
          .join(""),
      );
    const originalPose = await pose();
    expect(originalPose).toContain("C");
    const repeatedDrawing = marquee.locator("[data-botijo-copy]").first();
    await expect(repeatedDrawing).toHaveAttribute("d", /C/);
    const initialOutline = await repeatedDrawing.getAttribute("d");
    await expect.poll(() => repeatedDrawing.getAttribute("d")).not.toBe(initialOutline);
    await expect(marquee.locator("svg[id] path:visible").first()).toHaveCSS(
      "fill",
      "rgb(255, 255, 255)",
    );
    await expect
      .poll(async () => {
        const next = await pose();
        return next.includes("C") && next !== originalPose;
      })
      .toBe(true);
  } else {
    const jug = marquee.locator(".wordmark").first().locator("xpath=preceding-sibling::*");
    await expect(jug).toHaveCSS("background-image", /botijo-blanco-giro\.webp/);
    const frame = () => jug.evaluate(el => getComputedStyle(el).backgroundPositionX);
    const initial = await frame();
    await expect.poll(frame).not.toBe(initial);
  }
  await expect.poll(async () => (await position()).x).toBeLessThan(first.x - 2);
  expect((await position()).gap).toBeCloseTo(first.gap, 1);
  expect(
    await marquee.evaluate((el) => [
      el.getBoundingClientRect().left,
      el.clientWidth - document.documentElement.clientWidth,
    ]),
  ).toEqual([0, 0]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() =>
      marquee.evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(0);
  await expect(footer.locator(".wordmark:visible")).toHaveCount(1);
  await expect(marquee.locator("svg:visible")).toHaveCount(0);
  await expect(
    marquee.locator(".wordmark").first().locator("xpath=preceding-sibling::*"),
  ).toHaveCSS("background-image", /botijo-blanco\.svg/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollBy({ top: -48, behavior: "instant" }));
  await expect(header).not.toHaveAttribute("data-over-footer", "");
  if (await page.evaluate(() => matchMedia("(min-width:961px)").matches)) {
    await expect(principal).toBeVisible();
    await expect(principal).toHaveCSS("opacity", "1");
  }
  await footer.getByRole("link", { name: "Volver arriba" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(header).not.toHaveAttribute("data-over-footer", "");
  await page.goto("/#pie-de-pagina");
  await expect(header).toHaveAttribute("data-over-footer", "");
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        footer.evaluate((el) => ({
          extraHeight: el.scrollHeight - el.clientHeight,
          extraWidth: document.documentElement.scrollWidth - window.innerWidth,
          layoutHeight:
            el.clientHeight +
            document.querySelector<HTMLElement>(".mainnav")!.offsetHeight,
        })),
      )
      .toEqual({ extraHeight: 0, extraWidth: 0, layoutHeight: height });
  }
});

test("al pasar de escritorio a móvil gira la copia visible del botijo", async ({page, isMobile}) => {
  test.skip(isMobile, "Esta transición empieza en escritorio");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#pie-de-pagina");
  const band = page.locator("footer [data-visible]");
  await expect(band).toHaveAttribute("data-ready", "");
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setDeviceMetricsOverride", {
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
  });
  await band.scrollIntoViewIfNeeded();
  await expect(band).toHaveAttribute("data-visible", "true");
  const copy = band.locator("[data-botijo-copy]").first().locator("xpath=../..");
  await expect(copy).toHaveCSS("background-image", /botijo-blanco-giro\.webp/);
  // Hold only the travelling wordmark still so that a change in pixels measures rotation.
  await band.evaluate(el => {
    const travel = el.firstElementChild!.getAnimations()[0];
    travel.pause();
    travel.currentTime = 18000;
  });
  await expect(copy).toBeInViewport({ratio: .95});
  const frame = () => copy.screenshot({ scale: "css" });
  const first = await frame();
  await expect.poll(async () => !(await frame()).equals(first)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(band.locator(".wordmark:visible")).toHaveCount(1);
});

test("el botijo conserva las líneas blancas con movimiento reducido o sin conexión al Lottie", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/marca/botijo-blanco.json", (route) => {
    requests++;
    return route.abort();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#pie-de-pagina");
  const band = page.locator("footer [data-visible]");
  const jug = band
    .locator(".wordmark")
    .first()
    .locator("xpath=preceding-sibling::*");
  await expect(band).toHaveAttribute("data-visible", "true");
  await expect(jug).toHaveCSS("background-image", /botijo-blanco\.svg/);
  const bellyIsClear = await page.evaluate(async () => {
    const still = new Image();
    still.src = "/marca/botijo-blanco.svg";
    await still.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 512;
    const context = canvas.getContext("2d")!;
    context.drawImage(still, 0, 0, canvas.width, canvas.height);
    const belly = context.getImageData(120, 290, 158, 118).data;
    return belly.every((value, i) => i % 4 !== 3 || value === 0);
  });
  expect(bellyIsClear).toBe(true);
  expect(requests).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  if (page.viewportSize()!.width <= 750) {
    await expect(jug).toHaveCSS("background-image", /botijo-blanco-giro\.webp/);
    expect(requests).toBe(0);
    return;
  }
  await expect.poll(() => requests).toBe(1);
  await expect(band).not.toHaveAttribute("data-ready", "");
  await expect(jug).toHaveCSS("background-image", /botijo-blanco\.svg/);
});
