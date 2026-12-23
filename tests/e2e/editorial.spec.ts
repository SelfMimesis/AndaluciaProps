import { test, expect } from "@playwright/test";
import { companyCopy } from "../../src/features/i18n/company-copy";

const sections = [
  { url: "/nosotros", title: /Del taller a escena\./, photos: 17 },
  { url: "/contacto", title: /Hablemos de tu producción/, photos: 0 },
];

test("Novedades alinea la cabecera y las primeras piezas y conserva la selección rápida", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ap-essential-cookie-notice", "1"));
  await page.goto("/novedades");
  const main = page.getByRole("main");
  const title = main.getByRole("heading", { name: "Novedades", exact: true });
  const gallery = main.locator("#ultimas-incorporaciones");
  const first = gallery.locator("[data-product-card]").first();
  await expect(title).toBeVisible();
  const heading = (await title.boundingBox())!;
  const photo = (await first.locator("img").boundingBox())!;
  expect(Math.abs(heading.x - photo.x)).toBeLessThan(3);
  expect(photo.y).toBeLessThan(page.viewportSize()!.height / 2);
  await expect(gallery.getByRole("link", { name: "Ver todo el catálogo" })).toHaveAttribute("href", "/catalogo");
  const slider = gallery.getByRole("slider");
  await gallery.getByRole("button", { name: "Pieza siguiente" }).click();
  await expect(slider).toHaveValue("2");
  await slider.press("Home");
  await first.getByRole("button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.evaluate(() => {
    localStorage.setItem("ap-language", "ar");
    window.dispatchEvent(new Event("ap-language"));
  });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(main.getByText(companyCopy.news.ar, { exact: true })).toBeVisible();
  await gallery.getByRole("button", { name: "القطعة التالية" }).click();
  await expect(slider).toHaveAccessibleName(/^تصفح (أحدث الإضافات|مختارات الأرشيف)$/);
  await expect(slider).toHaveValue("2");
});

test("la entrevista conserva la figura estática y anima solo el micrófono", async ({ page }) => {
  await page.goto("/contacto", { waitUntil: "domcontentloaded" });
  const scene = page.locator("svg:has(#contact-figure)");
  const positions = await scene.evaluate(svg => {
    const mic = svg.querySelector('image[href="/contacto-micro.webp"]') as SVGGraphicsElement;
    const animations = svg.getAnimations({ subtree: true });
    return [2200, 4700].map(time => {
      animations.forEach(a => { a.pause(); a.currentTime = time; });
      const { a, b, c, d, e, f } = mic.getScreenCTM()!;
      return [a, b, c, d, e, f];
    });
  });
  expect(positions[0]).not.toEqual(positions[1]);
  await expect(scene.locator("#contact-figure")).toHaveAttribute("href", "/contacto-silueta.svg");
  expect(await scene.locator("#contact-figure").evaluate(el => el.getAnimations().length)).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => scene.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test("la figura de contacto cabe completa bajo la cabecera", async ({ page }, info) => {
  const mobile = info.project.name === "mobile";
  const sizes = mobile ? [[320, 568], [375, 667], [390, 844]] : [[1440, 900], [1920, 1080], [1366, 680]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto("/contacto", { waitUntil: "domcontentloaded" });
    const stage = page.locator("section[aria-labelledby=contact-heading]");
    if (mobile) {
      const map = await stage.locator("section[aria-labelledby=visit-heading]").boundingBox();
      expect(Math.abs(map!.y - height)).toBeLessThan(2);
      await expect(stage.getByRole("link", { name: "Preparar una solicitud" }).locator("../..").locator("p")).toHaveCount(2);
    } else {
      const box = await stage.boundingBox();
      expect(Math.abs(box!.y + box!.height - height)).toBeLessThan(2);
    }
    const figure = await stage.locator("#contact-figure").boundingBox();
    expect(figure!.y + figure!.height).toBeLessThan(height - 10);
    expect(figure!.height).toBeLessThan(height * .61);
    await expect(stage.getByRole("link", { name: "Instagram" })).toBeVisible();
  }
});

test("los dos carruseles de Inicio respetan los márgenes de portada en español y árabe", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 2542, height: 1267 });
  await page.goto("/");
  const gutter = await page.locator(".hero").evaluate(el => parseFloat(getComputedStyle(el).paddingInlineStart));
  expect(gutter).toBeGreaterThan(0);
  for (const language of ["es", "ar"]) {
    if (language === "ar") {
      await page.evaluate(() => {
        localStorage.setItem("ap-language", "ar");
        window.dispatchEvent(new Event("ap-language"));
      });
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    }
    for (const id of ["categorias", "ultimas-incorporaciones"]) {
      const rail = page.locator("#" + id + "-rail");
      const margins = await rail.evaluate(el => {
        const { left, right } = el.getBoundingClientRect();
        return [left, document.documentElement.clientWidth - right];
      });
      for (const margin of margins) expect(Math.abs(margin - gutter)).toBeLessThanOrEqual(1);
      for (const key of ["Home", "End"]) {
        await rail.press(key);
        const distance = await rail.evaluate((el, first) => {
          const item = (first ? el.firstElementChild : el.lastElementChild)!.getBoundingClientRect();
          const leftEdge = first === (getComputedStyle(el).direction === "ltr");
          return leftEdge ? item.left : document.documentElement.clientWidth - item.right;
        }, key === "Home");
        expect(Math.abs(distance - gutter)).toBeLessThanOrEqual(1);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
});

test("las ocho escenas de portada enlazan con su familia, también en árabe", async ({ page }) => {
  const cards = [
    ["Arte sacro", "Arte Sacro"], ["Cuadros", "Cuadros y Espejos"], ["Exterior", "Exterior"],
    ["Decoración", "Decoración"], ["Hospitales", "Ambientación / Hospitales"],
    ["Mobiliario de oficina", "Mobiliario Oficina"], ["Sillones", "Sillones"], ["Banderas", "Decoración / Banderas"],
  ];
  await page.goto("/");
  const gallery = page.locator("#categorias");
  await expect(gallery.locator("h3")).toHaveText(cards.map(([label]) => label));
  for (const [label, category] of cards) {
    const link = gallery.getByRole("link", { name: label, exact: true });
    const url = new URL(await link.getAttribute("href") ?? "", page.url());
    expect([url.pathname, url.searchParams.get("categoria")]).toEqual(["/catalogo", category]);
    const photo = link.locator("img");
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
    const framing = await photo.evaluate((img: HTMLImageElement) => {
      const { width, height } = img.getBoundingClientRect();
      return { ratio: width / height, imageRatio: img.naturalWidth / img.naturalHeight, height };
    });
    expect(Math.abs(framing.ratio - framing.imageRatio)).toBeLessThan(0.02);
    expect(framing.height).toBeLessThanOrEqual(336);
    await expect(photo).toHaveCSS("object-fit", "contain");
  }
  await page.locator('.site-header button[aria-haspopup="menu"]').click();
  await page.getByRole("menuitemradio", {name: "العربية"}).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const flags = gallery.getByRole("link", {name: "الأعلام", exact: true});
  await expect(page.locator(".hero-intro")).toHaveText(companyCopy.home.ar);
  await expect(flags.locator("img")).toHaveAttribute("alt", "شخصان يمران أمام علم الولايات المتحدة");
  await flags.click();
  await expect(page).toHaveURL(url => url.searchParams.get("categoria") === "Decoración / Banderas");
});
test("las páginas editoriales conservan texto e imágenes legibles", async ({
  page,
}, info) => {
  if (info.project.name === "desktop")
    await page.setViewportSize({ width: 2547, height: 1267 });
  for (const section of sections) {
    const response = await page.goto(section.url);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      section.title,
    );
    const main = page.getByRole("main"),
      photos = main.locator("figure img, #equipo article img");
    await expect(photos).toHaveCount(section.photos);
    const intro = main.locator("h1").locator("..").locator("p").last();
    const measure =
      section.url === "/contacto" ? main.locator("section[aria-labelledby=contact-heading] > div").nth(1).locator("p").first() : intro;
    expect((await measure.boundingBox())?.width).toBeGreaterThan(260);
    for (const photo of await photos.all()) {
      await photo.scrollIntoViewIfNeeded();
      await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      const density = await photo.evaluate(async (img: HTMLImageElement) => {
        const bitmap = await createImageBitmap(await (await fetch(img.currentSrc)).blob());
        const {width, height} = img.getBoundingClientRect();
        const ratio = getComputedStyle(img).objectFit === "cover"
          ? Math.min(bitmap.width / width, bitmap.height / height)
          : bitmap.width / width;
        bitmap.close();
        // Full-column portraits are limited by the original 750 px photographs.
        const target = Math.min(window.devicePixelRatio, 3);
        const limit = img.closest("#equipo") ? Number(img.getAttribute("width")) / width : target;
        return { ratio, target: Math.min(target, Math.max(2, limit)) };
      });
      expect(density.ratio).toBeGreaterThanOrEqual(density.target - .05);
    }
    if (section.url === "/contacto") {
      expect((await main.locator("section > svg").first().boundingBox())!.width).toBeGreaterThan(
        info.project.name === "desktop" ? 600 : 110,
      );
    } else {
      const processPhotos = main.locator("#como-trabajamos ol figure img");
      await expect(processPhotos).toHaveCount(4);
      for (const print of await processPhotos.all()) {
        const width = (await print.boundingBox())!.width;
        expect(width).toBeGreaterThan(200);
        expect(width).toBeLessThanOrEqual(520);
      }
      for (const scene of await main.locator("#scene-rail a").all()) {
        const poster = (await scene.boundingBox())!;
        expect(poster.height).toBeGreaterThan(350);
        expect(poster.height).toBeLessThanOrEqual(600);
        expect(poster.width).toBeLessThan(main.page().viewportSize()!.width);
        await expect(scene.locator("img")).toHaveCSS("object-fit", "contain");
      }
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: info.outputPath(section.url.slice(1) + ".png"),
      animations: "disabled",
    });
  }
});
test("equipo, visita al almacén y controles del archivo", async ({ page }) => {
  await page.goto("/nosotros");
  await page.getByRole("link", { name: /^(Conoce al equipo|El equipo)$/ }).click();
  await expect(page).toHaveURL(/\/nosotros#equipo$/);
  await expect(page.locator("#team-heading")).toBeInViewport();
  for (const name of ["Sergio Mauriño", "Nuria", "Vanesa de la Haza"])
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  await page.goto("/contacto");
  const main = page.getByRole("main");
  await expect(
    main.getByRole("link", { name: /Llámanos y concierta una visita/ }),
  ).toHaveAttribute("href", "tel:+34686940662");
  await expect(
    main.getByRole("link", { name: /Correo electrónico/ }),
  ).toHaveAttribute("href", "mailto:info@andaluciaprops.es");
  await expect(main.getByRole("link", { name: /Cómo llegar/ })).toHaveAttribute(
    "href",
    /destination=37\.175944%2C-5\.766639/,
  );
  await page.goto("/portfolio");
  await expect(page).toHaveURL(/\/nosotros#proyectos$/);
  const photo = page.getByRole("link", { name: /Ampliar cartel Lo imposible/ }).first();
  await photo.click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toBeVisible();
  const original = viewer.getByRole("link", { name: "Descargar cartel" });
  const download = page.waitForEvent("download");
  await original.click();
  expect((await download).suggestedFilename()).toBe("lo-imposible.jpg");
  await expect(viewer).toContainText("1 / 10");
  await viewer.getByRole("button", { name: "Fotografía siguiente" }).click();
  await expect(viewer).toContainText("2 / 10");
  await page.keyboard.press("ArrowLeft");
  await expect(viewer).toContainText("1 / 10");
  await page.keyboard.press("Escape");
  await expect(viewer).not.toBeVisible();
  await expect(photo).toBeFocused();
});

test("los carteles admiten recorridos cortos entre dos posiciones", async ({ page, isMobile }) => {
  await page.goto("/nosotros#proyectos");
  const rail = page.locator("#scene-rail");
  const slider = page.locator('input[aria-controls="scene-rail"]');
  await expect(rail).toHaveAttribute("data-scroll-control", "true");
  await rail.scrollIntoViewIfNeeded();
  const left = () => rail.evaluate(el => Math.abs(el.scrollLeft));
  if (isMobile) {
    const box = (await rail.boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    const finger = { x: box.x + box.width * .7, y: box.y + box.height / 2 };
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    for (let i = 0; i < 8; i++) {
      finger.x -= 6;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [finger] });
    }
    // Hold the finger still before lifting to finish the short gesture without a fling.
    await page.waitForTimeout(140);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  } else {
    await rail.hover();
    const samples = rail.evaluate(el => new Promise<number[]>(resolve => {
      const positions: number[] = [];
      function record() {
        positions.push(el.scrollLeft);
        if (el.scrollLeft !== 57) return;
        el.removeEventListener("scroll", record);
        resolve(positions);
      }
      el.addEventListener("scroll", record);
    }));
    await page.mouse.wheel(57, 0);
    expect((await samples).length).toBeGreaterThan(2);
  }
  await expect.poll(left).toBeGreaterThan(0);
  const value = Number(await slider.inputValue());
  expect(value).toBeGreaterThan(1);
  expect(value).toBeLessThan(2);
  await expect(page.locator("#proyectos dialog")).not.toBeVisible();
  await slider.press("Home");
  await expect.poll(left).toBe(0);
});

test("el archivo y la franja de marcas se manejan desde Nosotros", async ({ page, isMobile }) => {
  const redirect = await page.request.get("/portfolio", { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toMatch(/\/nosotros#proyectos$/);
  await page.goto("/nosotros");
  await page.locator("a[href='#proyectos']").first().click();
  const archive = page.locator("#proyectos");
  const prompt = archive.getByText("¿Qué estás preparando?", { exact: true });
  await expect(prompt).toBeVisible();
  await expect(prompt).toHaveCSS("font-family", await archive.locator("#project-heading").evaluate(el => getComputedStyle(el).fontFamily));
  await expect(prompt).toHaveCSS("font-style", "italic");
  await expect(archive.getByRole("link", { name: "Contactar con el equipo" })).toHaveAttribute("href", "/contacto");
  await expect(archive.locator("#scene-rail a[href^='/editorial/carteles/']")).toHaveCount(10);
  const bar = archive.getByRole("slider", { name: "Recorrer el archivo fotográfico" });
  await expect(bar).toHaveAttribute("aria-controls", "scene-rail");
  if (!isMobile) {
    // Measure both edges in one frame while the chapter link scrolls into position.
    const difference = await bar.evaluate(slider => {
      const track = slider.getBoundingClientRect();
      const contact = slider.closest("#proyectos")!.querySelector('a[href="/contacto"]')!.getBoundingClientRect();
      return Math.abs(contact.bottom - (track.y + track.height / 2 + 0.5));
    });
    expect(difference).toBeLessThan(1);
  }
  await expect(page.locator("#scene-rail")).toHaveCSS("scrollbar-width", "none");
  const next = archive.getByRole("button", { name: "Fotografía siguiente" });
  await next.click();
  await expect(archive.locator("[aria-live=polite]").first()).toHaveText("02 / 10");
  const scene = page.locator("#scene-rail a").nth(1);
  await scene.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#scene-rail a").nth(2)).toBeFocused();
  await expect(archive.locator("[aria-live=polite]").first()).toHaveText("03 / 10");
  await page.locator("#scene-rail a").nth(3).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#scene-rail a").nth(4)).toBeFocused();
  await expect(archive.locator("[aria-live=polite]").first()).toHaveText("05 / 10");
  await expect(bar).toHaveValue("5");
  await bar.press("End");
  await expect(next).toBeDisabled();
  await expect(archive.locator("[aria-live=polite]").first()).toHaveText("10 / 10");
  await bar.press("Home");
  await expect(archive.getByRole("button", { name: "Fotografía anterior" })).toBeDisabled();
  await expect(archive.locator("[aria-live=polite]").first()).toHaveText("01 / 10");
  const brands = page.locator("#como-trabajamos #clientes");
  await expect(page.getByRole("heading", { name: "Nuestros clientes", level: 3 })).toHaveCount(1);
  await expect(brands.getByRole("img")).toHaveCount(10);
  if (isMobile) {
    await expect(brands.getByRole("button")).toHaveCount(0);
    await expect(brands.getByRole("heading")).toHaveCSS("font-size", "11px");
    const logo = await brands.getByRole("img", {name: "Netflix"}).boundingBox();
    expect(logo!.width).toBeGreaterThan(95);
  } else {
    await brands.getByRole("button", { name: "Pausar la franja de marcas" }).click();
    await expect(brands).toHaveAttribute("data-paused", "true");
    await brands.getByRole("button", { name: "Reanudar la franja de marcas" }).click();
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(brands.getByRole("button")).toHaveCount(0);
  await expect(brands.getByRole("img", {name: "Netflix"})).toBeVisible();
  await page.locator('.site-header button[aria-haspopup="menu"]').click();
  await page.getByRole("menuitemradio", {name: "العربية"}).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("#about-heading")).toHaveText("من الورشة إلى المشهد.");
  await expect(brands.getByRole("heading")).toHaveText("عملاؤنا");
  await expect(page.locator("#texto-paso-2 p")).toHaveText(companyCopy.rental.ar);
  await expect(page.locator("#texto-paso-4 p")).toHaveText(companyCopy.dressing.ar);
  const secondStep = page.locator("#como-trabajamos ol > li").nth(1);
  await expect(secondStep.locator("figcaption")).toHaveText("بين الصناديق والرفوف");
  await expect(secondStep.getByRole("img")).toHaveAccessibleName("شخصان بين الرفوف والصناديق الكرتونية في مشهد مضاء");
  const rtlNext = archive.getByRole("button", {name: "الصورة التالية"});
  await page.locator("#scene-rail").evaluate(el => el.scrollTo({left:0, behavior:"instant"}));
  await rtlNext.click();
  await expect(archive.locator("[aria-live=polite]").first()).toHaveText("02 / 10");
  await page.locator("#scene-rail").evaluate(el => el.scrollTo({left: -el.scrollWidth, behavior:"instant"}));
  await expect(archive.locator("[aria-live=polite]").first()).toHaveText("10 / 10");
  await expect(rtlNext).toBeDisabled();
  await expect(archive.getByRole("slider", {name: "تصفّح أرشيف الصور"})).toHaveValue("10");
  await expect(brands.getByRole("img", {name: "Zeta Studios"})).toHaveCount(1);
});

test("el equipo comparte márgenes con proceso y proyectos y alinea cada fila de los perfiles", async ({page, isMobile}) => {
  if (!isMobile) await page.setViewportSize({width: 2500, height: 1050});
  await page.emulateMedia({reducedMotion: "reduce"});
  await page.goto("/nosotros");
  await page.evaluate(() => document.fonts.ready);
  const team = page.locator("#equipo");
  const spread = (await team.boundingBox())!;
  for (const selector of ["#como-trabajamos > div", "#proyectos > div"]) {
    const next = (await page.locator(selector).first().boundingBox())!;
    expect(next.x).toBeCloseTo(spread.x, 0);
    expect(next.width).toBeCloseTo(spread.width, 0);
  }
  const people = team.locator("article");
  await expect(people.locator("bdi")).toHaveText(["01", "02", "03"]);
  const rows = await people.evaluateAll(articles => articles.map(el => {
    const rect = (selector: string) => el.querySelector(selector)!.getBoundingClientRect().toJSON();
    return { column: el.getBoundingClientRect().toJSON(), role: rect("bdi"), photo: rect("img"), name: rect("h3"), bio: rect("p") };
  }));
  expect(rows).toHaveLength(3);
  const title = (await team.locator("h2").boundingBox())!;
  const intro = (await team.locator("header p").boundingBox())!;
  expect(title.x).toBeCloseTo(rows[0].column.left, 0);
  expect(intro.x).toBeCloseTo(rows[1].column.left, 0);
  if (isMobile) expect(intro.y).toBeGreaterThan(title.y + title.height);
  else expect(intro.y + intro.height / 2).toBeCloseTo(title.y + title.height / 2, 0);

  for (const [i, { column, role, photo, name, bio }] of rows.entries()) {
    expect(photo.width).toBeCloseTo(column.width, 0);
    expect(photo.width / photo.height).toBeCloseTo(isMobile ? 4 / 3 : 5 / 4, 2);
    expect(photo.top).toBeGreaterThan(role.bottom);
    expect(name.top).toBeGreaterThan(photo.bottom);
    expect(bio.top).toBeGreaterThan(name.bottom);
    if (!i) continue;
    if (isMobile) expect(column.top).toBeGreaterThan(rows[i - 1].column.bottom);
    else {
      expect(column.left).toBeGreaterThan(rows[i - 1].column.right);
      for (const key of ["role", "photo", "name", "bio"] as const) {
        expect(rows[i][key].top).toBeCloseTo(rows[0][key].top, 0);
      }
    }
  }
});

test("el proceso sincroniza foto y narración al bajar y subir y permite leer los pasos sin movimiento", async ({page, isMobile}) => {
  await page.addInitScript(() => localStorage.setItem("ap-essential-cookie-notice", "1"));
  await page.goto("/nosotros#como-trabajamos");
  const process = page.locator("#como-trabajamos");
  const track = page.locator("#como-trabajamos[data-sync]");
  const steps = process.locator("ol > li");
  const brands = process.locator("#clientes");
  const exits = process.getByRole("navigation").getByRole("link");
  await expect(exits).toHaveCount(2);
  await expect(track).toHaveCount(1);
  const { start, interval, viewport } = await track.evaluate(el => {
    const pin = el.firstElementChild as HTMLElement;
    return {
      start: scrollY + el.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top),
      interval: (el.clientHeight - pin.offsetHeight) / el.querySelectorAll("ol > li").length,
      viewport: innerHeight,
    };
  });
  expect(interval).toBeGreaterThanOrEqual(viewport * .4);
  for (const position of [.1, .9, 1.1, 1.9, 2.5, 3.1, 3.9, 1.5]) {
    const index = Math.floor(position);
    await page.evaluate(top => scrollTo({top, behavior: "instant"}), start + interval * position);
    await expect(steps.nth(index).getByRole("button")).toHaveAttribute("aria-expanded", "true");
    await expect(steps.nth(index).getByRole("img")).toBeInViewport();
    await expect(steps.nth(index).getByRole("paragraph")).toBeInViewport();
    await expect(process.locator("ol").getByRole("img")).toHaveCount(1);
    await expect(brands).toBeInViewport({ratio: .98});
    for (const link of await exits.all()) {
      await expect(link).toBeInViewport({ratio: 1});
    }
    const margins = await track.evaluate(el => {
      const top = el.querySelector("h2")!.parentElement!.getBoundingClientRect().top;
      const bottom = el.querySelector("nav")!.getBoundingClientRect().bottom;
      const header = document.querySelector(".site-header")!.getBoundingClientRect().bottom;
      return { top: top - header, bottom: innerHeight - bottom };
    });
    if (isMobile) {
      expect(margins.bottom).toBeGreaterThanOrEqual(0);
      expect(margins.bottom).toBeLessThanOrEqual(8);
    } else {
      expect(Math.abs(margins.top - margins.bottom)).toBeLessThan(3);
    }
  }
  const spacing = await process.evaluate(el => {
    const steps = el.querySelector("ol")!.getBoundingClientRect();
    const clients = el.querySelector("#clientes")!.getBoundingClientRect();
    return clients.top - steps.bottom;
  });
  expect(spacing).toBeGreaterThanOrEqual(0);
  expect(spacing).toBeLessThanOrEqual(26);
  await steps.nth(3).getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(steps.nth(3).getByRole("button")).toHaveAttribute("aria-expanded", "true");
  await page.evaluate(top => scrollTo({top, behavior: "instant"}), start + interval * 4 + 160);
  await expect(page.locator("#proyectos")).toBeInViewport();
  if (isMobile) {
    await page.setViewportSize({width: 320, height: 568});
    const buttons = track.locator("ol button");
    await expect(buttons).toHaveCount(4);
    const rows = await buttons.evaluateAll(elements => elements.map(el => el.getBoundingClientRect().top));
    expect(Math.max(...rows) - Math.min(...rows)).toBeLessThan(1);
    await buttons.nth(1).click();
    await expect(buttons.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(steps.nth(1).getByRole("paragraph")).toBeInViewport({ ratio: 1 });
    await expect(brands).toBeInViewport({ ratio: .98 });
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCount(0);
  await expect(process.locator("ol").getByRole("img")).toHaveCount(4);
  await expect(process.locator("ol").getByRole("paragraph")).toHaveCount(4);
  await expect(process.locator("ol").getByRole("button")).toHaveCount(0);
  if (isMobile) {
    await process.evaluate(el => el.scrollIntoView({block: "start", behavior: "instant"}));
    await expect(exits.first()).not.toBeInViewport();
    await process.evaluate(el => el.scrollIntoView({block: "end", behavior: "instant"}));
  } else {
    await process.evaluate(el => el.scrollIntoView({block: "start", behavior: "instant"}));
  }
  for (const link of await exits.all()) await expect(link).toBeInViewport({ratio: 1});
});
