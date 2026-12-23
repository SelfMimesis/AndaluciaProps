import { expect, test } from "@playwright/test";

test("la entrada directa al proceso descubre el contenido en su posición", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches("[data-section-reveal]") && this.querySelector("#service-heading")) {
        performance.mark("process-reveal", { detail: frames });
      }
      return original.call(this, frames, options);
    };
  });
  await page.goto("/nosotros#como-trabajamos");
  await expect(page.locator("#service-heading")).toBeInViewport();
  await expect(page.locator("[data-editorial-aperture]")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => performance.getEntriesByName("process-reveal").length)).toBe(1);
  const frames = await page.evaluate(() => (performance.getEntriesByName("process-reveal")[0] as PerformanceMark).detail as Keyframe[]);
  expect(frames).toEqual([{ opacity: 0 }, { opacity: 1 }]);
  await page.locator("#equipo").scrollIntoViewIfNeeded();
  await page.locator("#service-heading").scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => performance.getEntriesByName("process-reveal").length)).toBe(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator("#service-heading")).toBeInViewport();
  await expect(page.locator("[data-editorial-aperture]")).toBeHidden();
  expect(await page.evaluate(() => performance.getEntriesByName("process-reveal").length)).toBe(0);
});

test.skip("el salto de Nosotros a Vestuario abre la página sin un fotograma de carga claro", async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("ap-brand-entrance", "1");
    document.addEventListener("animationstart", event => {
      if (location.pathname !== "/vestuario" || event.animationName !== "content-arrival" ||
          !(event.target instanceof HTMLHeadingElement) || event.target.tagName !== "H1") return;
      const animation = event.target.getAnimations().find(effect => effect instanceof CSSAnimation && effect.animationName === event.animationName);
      if (animation?.effect instanceof KeyframeEffect)
        performance.mark("editorial-first-opacity", { detail: Number(animation.effect.getKeyframes()[0].opacity) });
    });
    const observer = new MutationObserver(() => {
      if (location.pathname === "/vestuario" && document.querySelector("main section[aria-busy=true]")) {
        performance.mark("editorial-placeholder");
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto("/nosotros");
  const header = page.getByRole("banner");
  if (isMobile) await header.getByRole("button", { name: "Abrir navegación" }).click();
  await header.getByRole("link", { name: "Vestuario" }).click();
  await expect(page).toHaveURL(/\/vestuario$/);
  await expect(page.locator("main h1")).toContainText("Vestuario");
  await expect(page.locator("[data-editorial-aperture]")).toBeHidden();
  expect(await page.evaluate(() => performance.getEntriesByName("editorial-placeholder").length)).toBe(0);
  await expect.poll(() => page.evaluate(() => (performance.getEntriesByName("editorial-first-opacity")[0] as PerformanceMark)?.detail)).toBeGreaterThan(0);
});

test("cada recarga revela las líneas de Nosotros y conserva la navegación habitual", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.goto("/nosotros");
  const title = page.locator("#about-heading");
  await expect(title).toHaveCSS("animation-name", "content-arrival");
  for (let reload = 0; reload < 2; reload++) {
    await page.reload({ waitUntil: "domcontentloaded" });
    const lines = title.locator(":scope > span");
    await expect(lines.first()).toHaveCSS("animation-name", "reload-lines");
    await expect(lines.last()).toHaveCSS("animation-delay", "0.14s");
    await expect(page.locator("[data-arrival-copy]").first()).toHaveCSS("animation-delay", "0.215s");
    await expect(page.locator("[data-arrival-backdrop]")).toHaveCSS("animation-name", "reload-image");
    await expect(lines.first()).toHaveCSS("translate", "none");
    await expect(lines.last()).toHaveCSS("mask-image", "none");
  }
  await page.getByRole("link", { name: "Contactar con el equipo" }).click();
  await expect(page.locator("#contact-heading")).toHaveCSS("animation-name", "content-arrival");
});

test("la portada coordina la guía y el vídeo en dos recargas seguidas", async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.matches(".hero-video")) performance.mark("video-ready", { detail: this.readyState });
      return play.call(this);
    };
    function sample() {
      const first = document.querySelector<HTMLElement>(".hero-title-line > span");
      if (first && getComputedStyle(first).transform !== "none" && !performance.getEntriesByName("title-moving").length)
        performance.mark("title-moving", { detail: [getComputedStyle(first.parentElement!).overflow,
          getComputedStyle(first).maskImage, document.documentElement.classList.contains("lenis")] });
      const icons = document.querySelectorAll<HTMLElement>(".guide-icon");
      icons.forEach((icon, index) => {
        if (icon.closest("#contenido") && document.querySelector('script[data-home-entry="playing"]') &&
            Number(getComputedStyle(icon).opacity) > 0 && !performance.getEntriesByName("step-" + index).length)
          performance.mark("step-" + index);
      });
      if (!document.querySelector('script[data-home-entry="done"]')) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await page.goto("/");
  for (let visit = 0; visit < 3; visit++) {
    if (visit) await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator('script[data-home-entry="done"]')).toBeAttached();
    const marks = await page.evaluate(() => {
      const detail = (name: string) => (performance.getEntriesByName(name)[0] as PerformanceMark)?.detail;
      return {
        title: detail("title-moving"), video: detail("video-ready"),
        steps: performance.getEntriesByType("mark").filter(m => m.name.startsWith("step-")).map(m => m.name),
      };
    });
    expect(marks.title).toEqual(["clip", "none", false]);
    expect(marks.video).toBeGreaterThanOrEqual(2);
    expect(marks.steps).toEqual(["step-0", "step-1", "step-2", "step-3", "step-4"]);
    await expect(page.locator(".hero-title-line > span").first()).toHaveCSS("transform", "none");
    await expect(page.locator(".hero-guide .guide-line")).toHaveCount(4);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator("script[data-home-entry]")).toHaveCount(0);
  await expect(page.locator(".hero-video")).toHaveJSProperty("paused", true);
  await expect(page.locator(".hero-guide li:last-child p")).toBeVisible();
});

test("la portada sigue disponible con el vídeo bloqueado y al interrumpir la entrada", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("ap-brand-entrance", "1"));
  await page.route("**/video/portada.mp4", route => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('script[data-home-entry="playing"]')).toBeAttached();
  await expect(page.locator(".hero-media")).toHaveCSS("opacity", "1");
  await expect(page.locator(".hero-video")).toHaveCSS("opacity", "0");
  await page.locator(".herobutton").focus();
  await expect(page.locator('script[data-home-entry="done"]')).toBeAttached();
  await expect(page.locator(".heroimage")).toBeVisible();
  await expect(page.locator(".hero-media")).toHaveCSS("opacity", "1");
  await expect(page.locator(".guide-icon").last()).toHaveCSS("opacity", "1");
});

test.skip("la foto lenta del departamento aparece por opacidad en el espacio reservado", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("ap-brand-entrance", "1");
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches("img[data-arrival-image]")) performance.mark("photo-loaded", { detail: frames });
      return animate.call(this, frames, options);
    };
  });
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/escenario-original(?:%2E|\.)webp/i, async route => { await gate; await route.continue(); });
  try {
    await page.goto("/decorados", { waitUntil: "domcontentloaded" });
    const image = page.locator("img[data-arrival-image]");
    await expect(image).toBeVisible();
    await expect(image).toHaveCSS("background-image", /image-shimmer/);
    // The CSS entrance can finish before hydration installs the late-image listener.
    await expect(page.locator("[data-motion] [data-film-stage]")).toBeAttached();
    const dimensions = () => image.evaluate(node => [node.clientWidth, node.clientHeight]);
    const reserved = await dimensions();
    expect(Math.min(...reserved)).toBeGreaterThan(0);
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
    release();
    await expect(image).toHaveCSS("background-image", "none");
    await expect.poll(() => page.evaluate(() => (performance.getEntriesByName("photo-loaded")[0] as PerformanceMark)?.detail))
      .toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect(await dimensions()).toEqual(reserved);
  } finally { release(); }
});

test("las piezas de Inicio aparecen una sola vez cuando entran en la ventana", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("ap-brand-entrance", "1");
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches("#ultimas-incorporaciones li:first-child")) performance.mark("first-visible-piece");
      return animate.call(this, frames, options);
    };
  });
  await page.goto("/");
  const first = page.locator("#ultimas-incorporaciones li").first();
  await expect(first).not.toBeInViewport();
  const reveals = () => page.evaluate(() => performance.getEntriesByName("first-visible-piece").length);
  expect(await reveals()).toBe(0);
  await first.scrollIntoViewIfNeeded();
  await expect.poll(reveals).toBe(1);
  await page.locator(".hero").scrollIntoViewIfNeeded();
  await first.scrollIntoViewIfNeeded();
  expect(await reveals()).toBe(1);
});

for (const reduced of [false, true]) {
  test("entrada en ficha y vuelta al catálogo con movimiento " + (reduced ? "reducido" : "normal"), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
    await page.goto("/catalogo");
    const card = page.locator("main [data-product-card] a").first();
    const href = await card.getAttribute("href");
    await card.click();
    await expect(page).toHaveURL(url => url.pathname === href);
    await expect(page.locator("button.gallerymain img")).toBeVisible();
    const photo = page.locator("button.gallerymain img");
    await expect(photo).toHaveCSS("animation-name", reduced ? "none" : "content-arrival");
    if (!reduced) await expect(photo).toHaveCSS("animation-duration", "0.145s");
    await page.locator("button.gallerymain").click();
    await expect(page.locator("#piece-zoom")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goBack();
    await expect(card).toBeVisible();
    await expect(page).toHaveURL(/\/catalogo$/);
  });
}

test.skip("al abrir Construcción desde el pie de Inicio, la portada entra sin superponer el pie anterior", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("ap-brand-entrance", "1");
    window.addEventListener("pagereveal", async ({ viewTransition }) => {
      if (location.pathname !== "/decorados") return;
      await viewTransition?.ready;
      const oldPageIsFading = document.getAnimations().some(({ effect }) =>
        effect instanceof KeyframeEffect && effect.pseudoElement === "::view-transition-old(root)");
      performance.mark("previous-page-fade", { detail: oldPageIsFading });
    });
  });
  await page.goto("/#pie-de-pagina");
  const link = page.locator('footer a[href="/decorados"]');
  await expect(link).toBeInViewport();
  await link.click();
  await expect(page.getByRole("heading", { name: "Construcción y realización de decorados", level: 1 })).toBeInViewport();
  await expect(page.locator("footer")).not.toBeInViewport();
  await expect.poll(() => page.evaluate(() =>
    (performance.getEntriesByName("previous-page-fade")[0] as PerformanceMark)?.detail)).toBe(false);
  await expect(page.locator("img[data-arrival-image]")).toHaveCSS("animation-name", "content-arrival");
  await expect(page.locator("img[data-arrival-image]")).toHaveCSS("clip-path", "none");
});
