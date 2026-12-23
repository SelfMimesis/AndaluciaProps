"use client";

import { useEffect, useId, useRef } from "react";
import type { AnimationItem } from "lottie-web";

export function useRotatingBotijo(playerMedia = "all") {
  const ref = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLSpanElement>(null);
  const drawingId = useId();
  useEffect(() => {
    const element = ref.current;
    const host = drawing.current;
    if (!element || !host) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const player = matchMedia(playerMedia);
    const request = new AbortController();
    const copies = element.querySelectorAll<SVGPathElement>("path[data-botijo-copy]");
    let lastOutline: string | null = null;
    function syncCopies() {
      if (!copies.length) return;
      // Each frame of the white botijo is one compound path in a visible layer.
      // Paint the copies directly, including when the original has scrolled off screen.
      const outline = host?.querySelector('g[style*="display: block"] > path')?.getAttribute("d");
      if (!outline || outline === lastOutline) return;
      lastOutline = outline;
      copies.forEach(copy => copy.setAttribute("d", outline));
    }
    let animation: AnimationItem | undefined;
    let started = false;
    let inView = false;
    const update = () => {
      const visible = inView && !document.hidden;
      element.dataset.visible = String(visible);
      if (!visible || reduced.matches || !player.matches) {
        animation?.pause();
        return;
      }
      if (animation) {
        if (animation.isLoaded) animation.play();
        return;
      }
      if (started) return;
      started = true;
      Promise.all([
        import("lottie-web/build/player/lottie_light"),
        fetch("/marca/botijo-blanco.json", { signal: request.signal }).then(
          (response) => {
            if (!response.ok)
              throw new Error("No se pudo cargar el giro del botijo");
            return response.json();
          },
        ),
      ])
        .then(([{ default: lottie }, animationData]) => {
          if (request.signal.aborted) return;
          animation = lottie.loadAnimation({
            container: host,
            renderer: "svg",
            animationData,
            autoplay: false,
            loop: true,
            rendererSettings: {
              viewBoxOnly: true,
              progressiveLoad: true,
              focusable: false,
            },
          });
          animation.setSubframe(false);
          if (copies.length) animation.addEventListener("drawnFrame", syncCopies);
          animation.addEventListener("DOMLoaded", () => {
            if (request.signal.aborted) return;
            const svg = host.querySelector("svg");
            if (!svg) return;
            svg.id = drawingId;
            syncCopies();
            element.setAttribute("data-ready", "");
            update();
          });
        })
        .catch(() => {
          // Keep the static drawing if the animation is unavailable.
          started = false;
        });
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    reduced.addEventListener("change", update);
    player.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      request.abort();
      observer.disconnect();
      reduced.removeEventListener("change", update);
      player.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      element.removeAttribute("data-ready");
      animation?.destroy();
    };
  }, [drawingId, playerMedia]);
  return { ref, drawing, drawingId };
}
