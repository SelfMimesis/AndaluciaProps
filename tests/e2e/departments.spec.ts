import { expect, test } from "@playwright/test";

test.skip(true, "Los talleres están retirados hasta que se autorice publicar las imágenes.");

for (const [label, route, title, footerLabel = label] of [
  ["Construcción", "/decorados", "Construcción y realización de decorados", "Decorados"],
  ["Vestuario", "/vestuario", "Vestuario, sastrería y estilismo"],
]) {
  test(`${label} se abre desde la navegación y muestra los servicios del taller`, async ({ page, isMobile }) => {
    if (!isMobile) await page.setViewportSize({ width: 961, height: 900 });
    await page.goto("/nosotros");
    if (isMobile) await page.getByRole("button", { name: "Abrir navegación" }).click();
    const nav = page.getByRole("navigation", { name: isMobile ? "Menú principal" : "Principal", exact: true });
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(route + "$"));
    const article = page.getByRole("article");
    await expect(article.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(article.locator("#cuaderno-titulo")).toBeVisible();
    if (route === "/decorados") {
      const banner = article.locator("#cuaderno > div").first();
      await expect(banner.getByRole("heading")).toHaveText("Decorados a medida");
      await expect(banner).toContainText("Entre bastidores");
      await expect(banner.locator("img")).toHaveAttribute("src", /del-plano-al-rodaje/);
      await expect(banner.locator('svg[aria-hidden="true"]')).toHaveCount(1);
      await expect(banner).toHaveCSS("background-image", "none");
    }
    await expect(article.locator("#cuaderno h3")).toHaveCount(3);
    await expect(article.locator('section[aria-labelledby="taller-titulo"] h3')).toHaveCount(2);
    await expect(article.getByRole("link", { name: "Contactar con el equipo" })).toHaveAttribute("href", "/contacto");
    await expect(page.locator("footer").getByRole("link", { name: footerLabel, exact: true })).toHaveAttribute("href", route);
    for (const image of await article.getByRole("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("el banner de Construcción integra la foto y el alzado en la retícula del taller", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/decorados");
  await page.evaluate(() => document.fonts.ready);
  const banner = page.locator("#cuaderno > div").first();
  const image = banner.locator("img");
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const board = (await banner.boundingBox())!;
  expect(await image.boundingBox()).toEqual(board);
  const copy = (await banner.locator("h2").boundingBox())!;
  const plan = (await banner.locator("svg").boundingBox())!;
  expect(plan.y).toBeGreaterThan(copy.y + copy.height);
  expect(plan.x).toBeCloseTo(copy.x, 0);
  expect(plan.y + plan.height).toBeLessThan(board.y + board.height);
  if (isMobile) expect(copy.y - board.y).toBeGreaterThan(200);
  else expect(plan.x + plan.width).toBeLessThan(board.x + board.width / 2);
  for (const selector of ["#taller-titulo", "#archivo-titulo"]) {
    expect((await page.locator(selector).boundingBox())!.x).toBeCloseTo(board.x, 0);
  }
  const workshop = (await page.locator('section[aria-labelledby="taller-titulo"] figure').boundingBox())!;
  const drawing = (await page.locator("#cuaderno ol figure").first().boundingBox())!;
  expect(drawing.x).toBeCloseTo(workshop.x, 0);
  expect(drawing.width).toBeCloseTo(workshop.width, 0);
  expect(workshop.x + workshop.width).toBeCloseTo(board.x + board.width, 0);
});

test("los dibujos se funden con el scroll y se pueden recorrer en sentido inverso", async ({ page }) => {
  await page.goto("/decorados");
  const sequence = page.locator("#cuaderno ol");
  const frame = sequence.locator("figure").nth(1);
  await expect(sequence).toHaveAttribute("data-pinned");
  const alignSecond = async (delta: number) => {
    await sequence.evaluate((el, offset) => {
      const top = document.querySelector<HTMLElement>(".site-header")!.offsetHeight;
      const bottom = top + el.querySelector("figure")!.offsetHeight;
      const line = innerWidth <= 760 ? bottom + (innerHeight - bottom) * .44 : top + (innerHeight - top) / 2;
      const y = el.querySelectorAll("h3")[1].getBoundingClientRect().top;
      window.scrollBy({top: y - line + offset, behavior: "instant"});
    }, delta);
  };
  await alignSecond(0);
  await expect.poll(() => frame.evaluate(el => Number(getComputedStyle(el).opacity))).toBeCloseTo(.5, 1);
  await expect(frame).toHaveCSS("position", "sticky");
  await alignSecond(140);
  await expect(frame).toHaveCSS("opacity", "1");
  await alignSecond(-140);
  await expect(frame).toHaveCSS("opacity", "0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(sequence).not.toHaveAttribute("data-pinned");
  await expect(frame).toHaveCSS("opacity", "1");
  const positions = await sequence.locator("figure").evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
  expect(positions[1]).toBeGreaterThan(positions[0]);
  expect(positions[2]).toBeGreaterThan(positions[1]);
});

test("el archivo permite ampliar las doce láminas y devuelve el foco al cerrar", async ({ page }) => {
  await page.goto("/decorados#archivo-caballe");
  const archive = page.locator("#archivo-caballe");
  await expect(archive.getByRole("link")).toHaveCount(4);
  await archive.locator("summary").click();
  await expect(archive.getByRole("link")).toHaveCount(12);
  const last = archive.getByRole("link", { name: "Camerino" });
  await last.click();
  const viewer = archive.getByRole("dialog");
  await expect(viewer).toHaveAccessibleName("Camerino");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toHaveAccessibleName("Teatro");
  await page.keyboard.press("ArrowLeft");
  await expect(viewer).toHaveAccessibleName("Camerino");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(last).toBeFocused();
});

test("el cuaderno y el visor respetan la dirección árabe", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ap-language", "ar"));
  await page.goto("/decorados#archivo-caballe");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("#cuaderno h3").first()).toHaveText("تحديد المقياس");
  await page.locator("#archivo-caballe a").first().click();
  const viewer = page.getByRole("dialog");
  await page.keyboard.press("ArrowLeft");
  await expect(viewer).toHaveAccessibleName("Plaça de Catalunya");
  await expect(viewer.locator("img")).not.toHaveAttribute("alt", "Plaza nocturna pintada en el escenario");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("el boceto de Construcción ya tiene el encuadre del vídeo antes de cargar los scripts", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1920, height: 980 });
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/*.js*", async route => {
    if (route.request().resourceType() === "script") await gate;
    await route.continue();
  });
  await page.goto("/decorados", { waitUntil: "commit" });
  const stage = page.locator("[data-film-stage]");
  const poster = stage.locator("img");
  await expect(poster).toBeVisible();
  await poster.evaluate((img: HTMLImageElement) => img.decode());
  const start = (await poster.boundingBox())!;
  release();
  await expect(stage).toHaveAttribute("data-ready", "");
  const film = (await stage.locator("video").boundingBox())!;
  expect(start.width).toBeGreaterThan(page.viewportSize()!.width);
  expect(Math.abs(start.width - film.width)).toBeLessThan(2);
  expect(Math.abs(start.x - film.x)).toBeLessThan(2);
  expect(Math.abs(start.y - film.y)).toBeLessThan(2);
});

test("el alzado y la foto de Decorados a medida siguen el scroll y respetan movimiento reducido", async ({ page }) => {
  await page.goto("/decorados");
  const board = page.locator("#cuaderno > div").first();
  const photo = board.locator("img");
  const move = (progress: number) => board.evaluate((el, fraction) => {
    const box = el.getBoundingClientRect();
    scrollBy({ top: box.top - innerHeight + fraction * (innerHeight + box.height), behavior: "instant" });
  }, progress);
  const dimension = board.locator("svg path").last();
  await move(.23);
  await expect(dimension).toHaveCSS("stroke-dashoffset", "1px");
  const first = await photo.evaluate(el => getComputedStyle(el).translate);
  await move(.82);
  await expect(dimension).toHaveCSS("stroke-dashoffset", "0px");
  await expect(photo).not.toHaveCSS("translate", first);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(photo).toHaveCSS("translate", "none");
  await expect(dimension).toHaveCSS("animation-name", "none");
});

test("Construcción reproduce el original en bucle y respeta el movimiento reducido", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.goto("/decorados");
  const track = page.locator("[data-film-track]");
  const hero = track.locator("header"), video = hero.locator("video");
  const stage = hero.locator("[data-film-stage]");
  await expect(hero.locator("[data-arrival-copy]")).toContainText("taller de carpintería");
  await expect(stage).toHaveAttribute("data-ready", "");
  await expect(video).toHaveAttribute("src", "/video/construccion/caballe-original.mp4");
  expect(await video.evaluate((v: HTMLVideoElement) => v.loop && v.muted && !v.paused)).toBe(true);
  await video.evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - .2; });
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeLessThan(1.5);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(video).not.toHaveAttribute("src");
  await expect(track).not.toHaveAttribute("data-pinned");
  await expect(hero.locator("[data-film-framing]")).toHaveCSS("transform", "none");
  await expect(hero.locator("img[data-arrival-image]")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("en móvil la cantante queda sobre el título y solo las letras tienen paralaje", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.goto("/decorados");
  const track = page.locator("[data-film-track]");
  const hero = track.locator("header");
  await expect(hero.locator("[data-film-stage]")).toHaveAttribute("data-ready", "");
  await page.evaluate(() => document.fonts.ready);
  await expect(track).not.toHaveAttribute("data-pinned");
  await expect(hero.getByRole("button")).toHaveCount(0);
  const composition = () => hero.evaluate(el => {
    const film = el.querySelector("video")!.getBoundingClientRect();
    const stage = el.querySelector("[data-film-stage]")!.getBoundingClientRect();
    const title = el.querySelector("h1")!.getBoundingClientRect();
    return {
      bottom: stage.bottom + scrollY,
      top: stage.top + scrollY,
      width: film.width,
      left: film.left,
      offset: Math.round(film.top - stage.top),
      singerX: film.left + film.width * .394,
      clearance: title.top - (film.top + film.height * .41),
      frame: getComputedStyle(el, "::after").transform,
    };
  });
  const start = await composition();
  expect(start.bottom).toBe(844);
  expect(start.top).toBe(await page.locator(".site-header").evaluate(el => el.getBoundingClientRect().height));
  expect(start.singerX).toBeCloseTo(195, 0);
  expect(start.frame).toBe("none");
  await page.evaluate(() => scrollTo({ top: 280, behavior: "instant" }));
  await expect.poll(async () => (await composition()).clearance).toBeLessThan(start.clearance - 10);
  const end = await composition();
  expect(end.clearance).toBeGreaterThan(0);
  expect(end).toEqual({ ...start, clearance: end.clearance });
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(composition).toEqual(start);
});

test("en escritorio el paralaje de Construcción descubre las ruedas y mueve el marco", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.goto("/decorados");
  const track = page.locator("[data-film-track]");
  const hero = track.locator("header"), video = hero.locator("video");
  await expect(hero.locator("[data-film-stage]")).toHaveAttribute("data-ready", "");
  const composition = () => hero.evaluate(el => {
    const film = el.querySelector("video")!.getBoundingClientRect();
    const scene = el.querySelector("[data-film-stage]")!.getBoundingClientRect();
    return {
      // Landmarks on the full 1920 × 1080 source, including its painted margin.
      floor: film.top + film.height * .959 - scene.bottom,
      nearWheel: film.left + film.width * .173 - scene.left,
      farWheel: scene.right - (film.left + film.width * .353),
      letters: new DOMMatrix(getComputedStyle(el.querySelector("h1")!.parentElement!).transform).f,
      frame: new DOMMatrix(getComputedStyle(el, "::after").transform).f,
    };
  });
  const start = await composition();
  expect(start.floor).toBeGreaterThan(30);
  const scroll = (progress: number) => track.evaluate((el, fraction) => {
    const header = el.querySelector("header")!;
    const start = scrollY + el.getBoundingClientRect().top - document.querySelector<HTMLElement>(".site-header")!.offsetHeight;
    const distance = el.hasAttribute("data-pinned") ? el.getBoundingClientRect().height - header.offsetHeight :
      el.querySelector<HTMLElement>("[data-film-stage]")!.offsetHeight * .45;
    scrollTo({top:start + fraction * distance, behavior:"instant"});
  }, progress);
  await scroll(.5);
  await expect.poll(async () => (await composition()).floor).toBeLessThan(start.floor - 10);
  expect((await composition()).floor).toBeGreaterThan(0);
  await scroll(1);
  await expect.poll(async () => (await composition()).floor).toBeLessThanOrEqual(0);
  const end = await composition();
  expect(Math.min(end.nearWheel, end.farWheel)).toBeGreaterThan(0);
  expect(end.letters).toBeLessThan(start.letters);
  expect(end.frame).toBeGreaterThan(start.frame);
  await scroll(0);
  await expect.poll(composition).toEqual(start);
  await expect(page.locator("article header button")).toHaveCount(0);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
});
for (const department of ["decorados", "vestuario"]) {
  test(`si falla la película de ${department}, se ve el boceto y se puede seguir hasta el taller`, async ({ page }) => {
    await page.route("**/video/**/*.mp4", route => route.abort());
    await page.goto("/" + department);
    const track = page.locator("[data-film-track]");
    await expect(track.locator("img[data-arrival-image]")).toBeVisible();
    await expect(track.locator("video")).toHaveCSS("opacity", "0");
    await page.locator("#taller-titulo").scrollIntoViewIfNeeded();
    await expect(page.locator("#taller-titulo")).toBeInViewport();
    await expect(track).not.toHaveAttribute("data-pinned");
  });
}

test("Vestuario abre el plano del taller y mantiene el título del proceso a escala", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1948, height: 960 });
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.goto("/vestuario");
  const track = page.locator("[data-film-track]");
  const video = track.locator("video");
  await expect(track.locator("[data-arrival-copy]")).toContainText("tres sastras");
  await expect(track.locator("[data-film-stage]")).toHaveAttribute("data-ready", "");
  await expect(video).toHaveAttribute("src", "/video/vestuario/taller-boomerang.mp4");
  expect(await video.evaluate((v: HTMLVideoElement) => [v.duration, v.playbackRate])).toEqual([10, 1]);
  expect(await video.evaluate((v: HTMLVideoElement) => v.loop && v.muted && !v.paused)).toBe(true);
  const shot = () => video.evaluate(el => {
    const film = el.getBoundingClientRect();
    const stage = el.closest("[data-film-stage]")!.getBoundingClientRect();
    const title = document.querySelector("article h1")!.getBoundingClientRect();
    const face = film.left + film.width * .35;
    return {
      width: film.width,
      visible: face > stage.left && film.left + film.width * .66 < stage.right &&
        film.top + film.height * .11 > stage.top && (title.right < face || title.top >= stage.bottom),
    };
  });
  const start = await shot();
  expect(start.visible).toBe(true);
  await track.evaluate(el => scrollBy({ top: el.clientHeight - el.querySelector("header")!.offsetHeight, behavior: "instant" }));
  await expect.poll(async () => (await shot()).width).toBeLessThan(start.width);
  expect((await shot()).visible).toBe(true);
  await page.getByRole("button", { name: "Pausar vídeo" }).click();
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(video).not.toHaveAttribute("src");
  await expect(track).not.toHaveAttribute("data-pinned");
  await expect(track.locator("img[data-arrival-image]")).toBeVisible();
  const headings = await page.locator("article h2").evaluateAll(nodes =>
    nodes.map(el => parseFloat(getComputedStyle(el).fontSize)));
  expect(headings[1]).toBe(headings[0]);
  expect(headings[1]).toBeLessThanOrEqual(76);
});
