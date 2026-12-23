import { expect, test } from "@playwright/test";

const tileAsset = "/editorial/azulejo-laceria.svg";
const fontSize = (el: Element) => parseFloat(getComputedStyle(el).fontSize);

test("la portada conserva el vídeo y la guía de alquiler junto al título", async ({page}) => {
  await page.goto("/");
  const hero = page.locator(".hero");
  await expect(hero.getByRole("heading", { name: "Cómo alquilar" })).toBeVisible();
  await expect(hero.locator("ol li")).toHaveCount(5);
  await expect(hero.locator("video source")).toHaveAttribute("src", "/video/portada.mp4");
  await page.evaluate(() => document.fonts.ready);
  const viewportHeight = page.viewportSize()!.height;
  expect((await hero.boundingBox())!.height).toBeCloseTo(viewportHeight, 0);
  const banner = page.locator('section[aria-labelledby="almacen-titulo"]');
  expect((await banner.boundingBox())!.y).toBeGreaterThanOrEqual(viewportHeight - 1);
  expect(await page.evaluate(path => performance.getEntriesByName(new URL(path, location.href).href).length, tileAsset)).toBe(0);
});

test("la guía equilibra los márgenes de la portada y contiene la confirmación", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const language of ["es", "ar"]) {
    await page.evaluate(lang => {
      localStorage.setItem("ap-language", lang);
      dispatchEvent(new Event("ap-language"));
    }, language);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1024, 1440, 1698]) {
      await page.setViewportSize({ width, height: 900 });
      const bounds = await page.locator(".hero").evaluate(hero => {
        const intro = hero.querySelector(".hero-intro")!.getBoundingClientRect();
        const guide = hero.querySelector(".hero-guide")!.getBoundingClientRect();
        const widths = Array.from(hero.querySelectorAll(".guide-text p"), p => {
          const range = document.createRange();
          range.selectNodeContents(p);
          return range.getBoundingClientRect().width;
        });
        const rtl = hero.matches(":dir(rtl)");
        return {
          copyEdge: rtl ? innerWidth - intro.right : intro.left,
          guideEdge: rtl ? guide.left : innerWidth - guide.right,
          confirmation: widths.pop()!, instructions: Math.max(...widths),
        };
      });
      expect(bounds.copyEdge).toBeCloseTo(bounds.guideEdge, 0);
      expect(bounds.confirmation).toBeLessThanOrEqual(bounds.instructions + 1);
    }
  }
});

test("en móvil el botón mantiene el margen del texto y el caballo asoma a su derecha", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.setViewportSize({ width: 412, height: 924 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const hero = page.locator(".hero");
  await expect(page.locator('script[data-home-entry="done"]')).toBeAttached();
  await expect(hero.locator(".herobutton")).toHaveCSS("transform", "none");
  await expect.poll(() => hero.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth)).toBeGreaterThan(0);
  for (const width of [412, 320, 540]) {
    await page.setViewportSize({ width, height: 844 });
    const framing = await hero.evaluate(el => {
      const video = el.querySelector("video")!;
      const frame = video.getBoundingClientRect();
      const link = el.querySelector(".herobutton")!.getBoundingClientRect();
      const intro = el.querySelector(".hero-intro")!.getBoundingClientRect();
      const guide = el.querySelector(".hero-guide")!.getBoundingClientRect();
      const filmWidth = frame.height * video.videoWidth / video.videoHeight;
      const position = getComputedStyle(video).objectPosition;
      const [percent, offset] = position.match(/[\d.]+/g)!.map(Number);
      const left = frame.left + (frame.width - filmWidth) * percent / 100 + offset;
      return {
        margin: link.left - intro.left,
        gap: left + filmWidth * .38 - link.right,
        nose: frame.right - (left + filmWidth * .424),
        head: frame.top + frame.height * .48 - link.top,
        buttonHeight: link.height,
        below: guide.top - (frame.top + frame.height * .52),
        floor: frame.bottom - el.getBoundingClientRect().bottom,
      };
    });
    expect(framing.margin).toBe(0);
    expect(framing.nose).toBeGreaterThan(0);
    expect(framing.gap).toBeGreaterThan(6);
    expect(framing.head).toBeGreaterThan(0);
    expect(framing.head).toBeLessThan(framing.buttonHeight);
    expect(framing.below).toBeGreaterThan(0);
    expect(framing.floor).toBeGreaterThanOrEqual(0);
  }
  const position = await hero.locator("video").evaluate(el => getComputedStyle(el).objectPosition);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(hero.locator(".heroimage")).toHaveCSS("object-position", position);
});

test("en móvil la guía completa y la flecha caben en la primera pantalla", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('script[data-home-entry="done"]')).toBeAttached();
  await expect(page.locator(".hero-down")).toHaveCSS("transform", "none");
  for (const [width, height] of [[320, 568], [375, 667], [360, 740], [390, 844], [412, 924]]) {
    await page.setViewportSize({ width, height });
    const guide = page.locator(".hero-guide");
    const last = await guide.locator("li").last().boundingBox();
    const arrow = await page.locator(".hero-down").boundingBox();
    expect(last!.y + last!.height).toBeLessThanOrEqual(arrow!.y);
    expect(arrow!.y - last!.y - last!.height).toBeLessThanOrEqual(12);
    const lines = await guide.locator("li:last-child p").evaluate(el => {
      const text = el.firstChild!;
      const range = document.createRange();
      const rows = new Map<number, string[]>();
      for (const word of text.textContent!.matchAll(/\S+/g)) {
        range.setStart(text, word.index);
        range.setEnd(text, word.index + word[0].length);
        const top = range.getBoundingClientRect().top;
        if (!rows.has(top)) rows.set(top, []);
        rows.get(top)!.push(word[0]);
      }
      return [...rows.values()].map(words => words.join(" "));
    });
    expect(lines).toEqual(["Las piezas solo se reservan cuando", "el almacén acepta tu solicitud."]);
    expect(arrow!.y + arrow!.height).toBeLessThanOrEqual(height);
    expect((await page.locator(".hero").boundingBox())!.height).toBeCloseTo(height, 0);
    const tracking = await guide.locator("h2").evaluate(el => {
      const style = getComputedStyle(el);
      return parseFloat(style.letterSpacing) / parseFloat(style.fontSize);
    });
    expect(tracking).toBeCloseTo(-.03, 3);
    expect(await page.locator("#almacen-titulo").evaluate(fontSize)).toBeLessThanOrEqual(await page.locator(".hero h1").evaluate(fontSize));
  }
});

test("el banner reserva el primer sector para la frase y el segundo para la visita", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.goto("/");
  const title = page.locator("#almacen-titulo");
  const section = page.locator('section[aria-labelledby="almacen-titulo"]');
  await expect(section).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(section.locator(":scope > div > :first-child > h2")).toHaveCount(1);
  await expect(section.locator("img, svg:not(a svg), canvas")).toHaveCount(0);
  await expect(section.locator(":scope > div > :last-child > p + a")).toHaveAttribute("href", "/contacto");
  await expect(title).toHaveAccessibleName("Tenemos el atrezo que necesitas. Si no existe, te lo buscamos, lo construimos o lo confeccionamos.");
  await expect(title.locator(":scope > span").first()).toHaveText("Tenemos el atrezo que necesitas.");
  await expect(section).toContainText("más de diez mil piezas");
  await expect(section).toContainText("fabrica atrezo, construye decorados y confecciona vestuario a medida");
  await expect(title).toHaveCSS("text-align", "start");
  await expect(title).toHaveCSS("text-transform", "none");
  await expect(title).toHaveCSS("font-family", await page.locator(".hero h1").evaluate(el => getComputedStyle(el).fontFamily));
  await page.evaluate(() => document.fonts.ready);
  expect(await title.evaluate(fontSize)).toBeLessThanOrEqual(await page.locator(".hero h1").evaluate(fontSize));
  const words = title.locator("span > span > span");
  await expect(words).toHaveText(["buscamos.", "construimos.", "confeccionamos."]);
  const grid = await section.evaluate(el => {
    const banner = el.firstElementChild!;
    const footer = document.querySelector("#pie-de-pagina")!.firstElementChild!;
    const columns = (grid: Element) => Array.from(grid.children, child => {
      const { left, right } = child.getBoundingClientRect();
      return [left, right];
    });
    return { banner: columns(banner), footer: columns(footer) };
  });
  expect(grid.banner).toEqual(grid.footer);
  const left = grid.footer[0][0];
  if (page.viewportSize()!.width > 750) expect(grid.banner[1][0]).toBeGreaterThan(left);
  else expect(grid.banner[1][0]).toBe(left);
  await section.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(title.locator("[data-playing]")).toHaveCount(1);
  await expect(words.first()).toHaveCSS("opacity", "1");
  await expect(title.getByText("Si no existe, te lo", { exact: true })).toHaveCSS("color", "rgb(32, 54, 42)");
  const largeType = await title.evaluate(fontSize) >= 24;
  await expect(words.first()).toHaveCSS("color", largeType ? "rgb(132, 144, 92)" : "rgb(100, 115, 75)");
  const frames = await title.evaluate(el => {
    const animations = el.getAnimations({ subtree: true });
    const text = el.querySelector("[data-playing] > span")!;
    return [0, 2800, 5600].map(time => {
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = time;
      }
      const visible = [...el.querySelectorAll("span > span > span")]
        .filter(word => Number(getComputedStyle(word).opacity) > .9);
      return {
        words: visible.map(word => word.textContent),
        start: text.getBoundingClientRect().left,
        end: visible[0].getBoundingClientRect().right,
        lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)),
      };
    });
  });
  expect(frames.map(frame => frame.words)).toEqual([["buscamos."], ["construimos."], ["confeccionamos."]]);
  for (const frame of frames) {
    expect(frame.lines).toBe(2);
    expect(frame.start).toBeCloseTo(frames[0].start, 0);
    expect(frame.start).toBeGreaterThanOrEqual(left);
    expect(frame.end).toBeLessThanOrEqual(grid.banner[0][1]);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(words.first()).toHaveCSS("animation-name", "none");
  await expect(words.first()).toHaveCSS("opacity", "1");
  await expect(words.last()).toHaveCSS("opacity", "0");
  for (const [width, height] of [[320, 568], [412, 924], [540, 360], [640, 360], [750, 900], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const fit = await title.evaluate(el => {
      const line = el.firstElementChild!;
      return {
        lines: el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight),
        widthUsed: line.getBoundingClientRect().width / el.clientWidth,
      };
    });
    expect(fit.lines).toBeCloseTo(2, 1);
    expect(fit.widthUsed).toBeGreaterThan(.8);
    expect(fit.widthUsed).toBeLessThanOrEqual(1);
    if (width <= 750 && (height > 500 || width < 640)) {
      const paragraph = section.locator("p");
      const headingBox = (await title.boundingBox())!;
      const paragraphBox = (await paragraph.boundingBox())!;
      expect(paragraphBox.x).toBeCloseTo(headingBox.x, 1);
      expect(paragraphBox.width).toBeCloseTo(headingBox.width, 1);
      await expect(paragraph).toHaveCSS("text-wrap", "pretty");
    }
  }
});

test("los verbos ocultos no ensanchan la página al cambiar de idioma", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("ap-brand-entrance", "1");
    localStorage.setItem("ap-language", "ru");
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const title = page.locator("#almacen-titulo");
  await expect(title).toHaveAccessibleName(/сошьём/);
  await title.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(title.getByText("найдём.", { exact: true })).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.evaluate(() => {
    localStorage.setItem("ap-language", "ar");
    dispatchEvent(new Event("ap-language"));
  });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(title).toHaveAccessibleName(/نخيطها/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("el mosaico de Nosotros responde al desplazamiento", async ({page}) => {
  await page.goto("/nosotros");
  const cover = page.locator("section[aria-labelledby=about-heading]");
  await expect(cover.locator("img")).toHaveCount(0);
  await expect(cover.locator("h1")).toHaveText("Del taller a escena.");
  await expect(cover.locator("[data-parallax]")).toHaveCount(1);
  const plane = cover.locator('[data-plane="lattice"]');
  const ribbons = cover.locator('[data-plane="petals"]');
  const opening = () => ribbons.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a);
  const emblemPoint = () => cover.locator("[data-emblem]").evaluate(el => {
    const matrix = (el as SVGGElement).getScreenCTM()!;
    return { x: matrix.e + scrollX, y: matrix.f + scrollY };
  });
  const centre = await emblemPoint();
  const resting = await plane.evaluate(el => getComputedStyle(el).transform);
  const repaints = await cover.evaluateHandle(el => {
    const records: MutationRecord[] = [];
    const observer = new MutationObserver(batch => records.push(...batch));
    observer.observe(el.querySelector("[data-parallax]")!, {
      subtree: true, attributes: true, attributeFilter: ["stdDeviation", "transform"],
    });
    return { observer, records };
  });
  await page.evaluate(() => window.scrollTo({top: 180, behavior: "instant"}));
  await expect.poll(() => plane.evaluate(el => getComputedStyle(el).transform)).not.toBe(resting);
  await expect.poll(opening).toBeGreaterThan(1.001);
  const movedCentre = await emblemPoint();
  expect(Math.abs(movedCentre.x - centre.x)).toBeLessThan(1);
  expect(Math.abs(movedCentre.y - centre.y)).toBeLessThan(1);
  await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
  await expect.poll(opening).toBeCloseTo(1, 3);
  expect(await repaints.evaluate(({ observer, records }) => {
    observer.disconnect();
    return records.length;
  })).toBe(0);
  await repaints.dispose();
  const accent = cover.locator("h1 > span").last();
  await expect(accent).toHaveCSS("font-style", "normal");
  await expect(accent).toHaveCSS("color", "rgb(230, 229, 199)");
  await expect(accent).toHaveAttribute("data-drawn", "");
  await expect.poll(() => accent.locator("svg").evaluate(mark =>
    mark.getAnimations().some(animation => animation.playState === "finished")
  )).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(accent.locator("svg")).toHaveCSS("animation-name", "none");
  const box = (await cover.boundingBox())!;
  expect(Math.abs(box.y + box.height - await page.evaluate(() => innerHeight))).toBeLessThan(3);
  const chapterRow = await cover.locator("nav a").evaluateAll(links => links.map(link => {
    const r = link.getBoundingClientRect();
    return { top: r.top, height: r.height, width: r.width, left: r.left, right: r.right };
  }));
  expect(chapterRow).toHaveLength(3);
  for (const link of chapterRow) {
    expect(link.top).toBeCloseTo(chapterRow[0].top, 0);
    expect(link.height).toBeGreaterThanOrEqual(44);
    expect(link.width).toBeGreaterThanOrEqual(44);
    expect(link.left).toBeGreaterThanOrEqual(0);
    expect(link.right).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
});

test.describe("sin JavaScript", () => {
  test.use({javaScriptEnabled: false});
  test("Nosotros conserva el mosaico y los enlaces de capítulos", async ({page}) => {
    await page.goto("/nosotros");
    const cover = page.locator("section[aria-labelledby=about-heading]");
    await expect(cover.locator('[data-emblem] use')).toHaveAttribute("href", tileAsset + "#botijo");
    await expect(cover.getByRole("link").first()).toHaveAttribute("href", "#equipo");
  });
});

test("el paralaje y el desenfoque siguen el scroll y respetan el movimiento reducido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const title = page.locator(".hero h1");
  const media = page.locator(".hero-media");
  const video = media.locator("video");
  await expect(page.locator(".hero").getByRole("button", { name: /(?:Pausar|Reproducir) vídeo/i })).toHaveCount(0);
  await expect(video).toBeVisible();
  await expect(video).toHaveJSProperty("muted", true);
  await expect(page.getByRole("link", { name: "Explorar categorías", exact: true })).toHaveAttribute("href", "#categorias");
  await expect(title).toHaveCSS("filter", "blur(0px)");
  await page.evaluate(() => document.fonts.ready);
  const range = await title.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const header = document.querySelector(".site-header")!.getBoundingClientRect();
    return {
      start: Math.max(0, rect.top - header.height - rect.height * 0.45),
      end: rect.bottom - header.height,
    };
  });
  const scroll = (y: number) => page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), y);
  const blur = () => title.evaluate(el => Number.parseFloat(getComputedStyle(el).filter.slice(5)));
  await scroll((range.start + range.end) / 2);
  await expect.poll(blur).toBeGreaterThan(1);
  const middle = await blur();
  expect(middle).toBeLessThan(7);
  const offset = await media.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
  expect(offset).toBeGreaterThan(0);
  expect(offset).toBeLessThan(await page.evaluate(() => window.scrollY));
  await scroll(range.end + 2);
  await expect.poll(blur).toBeGreaterThan(middle);
  await scroll(0);
  await expect(title).toHaveCSS("filter", "blur(0px)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(video).toBeHidden();
  await expect(video).toHaveJSProperty("paused", true);
  await expect(media.locator(".heroimage")).toBeVisible();
  await scroll(range.end);
  await expect(title).toHaveCSS("filter", "none");
  await expect(media).toHaveCSS("transform", "none");
});
