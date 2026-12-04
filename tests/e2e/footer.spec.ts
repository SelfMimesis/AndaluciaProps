import { expect, test } from "@playwright/test";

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
  await expect(menu.getByRole("link")).toHaveCount(3);
  await expect(footer.getByRole("link", { name: "Novedades" })).toHaveAttribute(
    "href",
    "/novedades",
  );
  await expect(
    footer.getByRole("link", { name: "Contacto y visitas al almacén" }),
  ).toHaveAttribute("href", "/contacto");
  const layout = await footer.evaluate((el) => {
    const top = (element: Element) =>
      element.getBoundingClientRect().top / window.innerHeight;
    const [menu, news, contact] = el.firstElementChild!.children;
    return {
      desktop: matchMedia("(min-width: 851px) and (min-height: 501px)").matches,
      menu: top(menu),
      news: top(news),
      contact: top(contact),
      marquee: top(el.querySelector("[data-visible]")!),
      credits: top(el.lastElementChild!),
    };
  });
  expect(layout.menu).toBeCloseTo(layout.news, 2);
  if (layout.desktop) {
    expect(layout.menu).toBeCloseTo(0.25, 1);
    expect(layout.contact).toBeCloseTo(layout.menu, 2);
    expect(layout.marquee).toBeGreaterThan(0.55);
    expect(layout.marquee).toBeLessThan(0.6);
    expect(layout.credits).toBeGreaterThan(0.85);
  } else {
    expect(layout.contact).toBeGreaterThan(layout.menu);
    expect(layout.marquee).toBeGreaterThan(layout.contact);
  }
});

test("el pie encaja bajo la cabecera y la firma recorre el ancho con su botijo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const asset = page.waitForResponse((response) =>
    response.url().endsWith("/marca/botijo-blanco.json"),
  );
  await page.goto("/");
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
      header.getByRole("textbox", { name: "Buscar piezas" }),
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
  await expect(footer.getByRole("button")).toHaveCount(0);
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
  const pose = () =>
    marquee.evaluate((element) =>
      Array.from(element.querySelectorAll("svg[id] path"))
        .filter((p) => !p.closest('defs, [style*="display: none"]'))
        .map((p) => p.getAttribute("d"))
        .join(""),
    );
  const originalPose = await pose();
  expect(originalPose).toContain("C");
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
  await expect.poll(() => requests).toBe(1);
  await expect(band).not.toHaveAttribute("data-ready", "");
  await expect(jug).toHaveCSS("background-image", /botijo-blanco\.svg/);
});
