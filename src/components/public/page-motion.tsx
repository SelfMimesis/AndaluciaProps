"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function allowMotion() {
  const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection;
  return !document.hidden && !connection?.saveData && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Keep the current page readable until the destination commits.
export function NavigationMotion() {
  const path = usePathname();
  const marker = useRef<HTMLScriptElement>(null);
  useLayoutEffect(() => {
    if (marker.current && marker.current.dataset.entryPath !== location.pathname)
      delete marker.current.dataset.entryPath;
    if (marker.current && path !== "/") delete marker.current.dataset.homeEntry;
  }, [path]);
  // Select the entrance before first paint. Leave history restoration and section links alone.
  return <script ref={marker} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
    (() => {
      const type = performance.getEntriesByType('navigation')[0]?.type;
      const home = location.pathname === '/';
      if (home && location.hash) return;
      if (type !== 'reload' && !(home && type === 'navigate')) return;
      if (document.hidden || navigator.connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const marker = document.currentScript;
      if (!home) marker.dataset.entryPath = location.pathname;
      else {
        marker.dataset.homeEntry = 'pending';
        // Never leave server-rendered content hidden if React fails to hydrate.
        setTimeout(() => {
          if (marker.dataset.homeEntry === 'pending') marker.dataset.homeEntry = 'done';
        }, 2000);
      }
    })();
  ` }} />;
}

// This marker starts the CSS fade with the server-rendered content, before hydration.
export function PageArrival({ path }: { path: string }) {
  return <span hidden data-page-arrival={path.startsWith("/catalogo") ? "catalog" : "editorial"} />;
}

// Below-the-fold work can wait unless the visitor skips the entrance.
export function afterHomeEntry(start: () => void) {
  const marker = document.querySelector('script:is([data-home-entry="pending"], [data-home-entry="playing"])');
  if (!marker) {
    start();
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (marker.getAttribute("data-home-entry") === "playing") return;
    observer.disconnect();
    start();
  });
  observer.observe(marker, { attributes: true, attributeFilter: ["data-home-entry"] });
  return () => observer.disconnect();
}

export function SectionReveals({ path }: { path: string }) {
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const main = marker.current?.closest("main");
    if (!main || !allowMotion() || !window.IntersectionObserver) return;
    const active = new Map<Animation, Element>();
    const seen = new WeakSet<Element>();
    const selector = "[data-section-reveal]";
    let firstReloadBatch = !!document.querySelector("script[data-entry-path]") &&
      performance.getEntriesByType("navigation").some(entry => (entry as PerformanceNavigationTiming).type === "reload");
    function reveal(element: Element, duration: number, delay = 0, rise = false) {
      if (element.matches(":focus-visible, :has(:focus-visible)")) return;
      const frames = rise
        ? [{ opacity: 0, translate: "0 18px" }, { opacity: 1, translate: "0 0" }]
        : [{ opacity: 0 }, { opacity: 1 }];
      const effect = element.animate(frames, {
        duration, delay, easing: "ease-out", fill: "backwards",
      });
      active.set(effect, element);
      effect.oncancel = effect.onfinish = () => active.delete(effect);
    }
    const observer = new IntersectionObserver(entries => {
      let index = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        seen.add(target);
        reveal(target, firstReloadBatch ? 680 : 460, Math.min(index++, 3) * 55, firstReloadBatch);
      }
      firstReloadBatch = false;
    });
    function watch(element: Element) {
      if (!seen.has(element)) observer.observe(element);
    }
    // A slow photo can arrive after its card or hero has already finished fading.
    function imageLoaded(event: Event) {
      const image = event.target;
      if (!(image instanceof HTMLImageElement)) return;
      const card = image.closest(selector);
      if (!image.hasAttribute("data-arrival-image") && !card) return;
      if (card && (!seen.has(card) || card.getAnimations().length)) return;
      if (image.getAnimations().length) return;
      const box = image.getBoundingClientRect();
      if (box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth)
        reveal(image, 240);
    }
    function showFocused(event: FocusEvent) {
      const focused = event.target;
      if (!(focused instanceof Element) || !focused.matches(":focus-visible")) return;
      for (const [effect, element] of active) {
        if (element.contains(focused) || focused.contains(element)) effect.cancel();
      }
    }
    // New catalog batches join the same observer as the initial server-rendered cards.
    const additions = new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(selector)) watch(node);
        node.querySelectorAll(selector).forEach(watch);
      }
    });
    const cancelStart = afterHomeEntry(() => {
      main.querySelectorAll(selector).forEach(watch);
      additions.observe(main, { childList: true, subtree: true });
    });
    const stop = () => {
      cancelStart();
      additions.disconnect();
      observer.disconnect();
      main.removeEventListener("load", imageLoaded, true);
      main.removeEventListener("focusin", showFocused);
      for (const effect of active.keys()) effect.cancel();
      active.clear();
    };
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    preference.addEventListener("change", stop);
    main.addEventListener("load", imageLoaded, true);
    main.addEventListener("focusin", showFocused);
    return () => {
      stop();
      preference.removeEventListener("change", stop);
    };
  }, [path]);
  return <span hidden ref={marker} />;
}
