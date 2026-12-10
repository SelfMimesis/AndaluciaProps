"use client";

import { useEffect, useId, useRef } from "react";
import type { AnimationItem } from "lottie-web";

export function useRotatingBotijo() {
  const ref = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLSpanElement>(null);
  const drawingId = useId();
  useEffect(() => {
    const element = ref.current;
    const host = drawing.current;
    if (!element || !host) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const request = new AbortController();
    let animation: AnimationItem | undefined;
    let started = false;
    let inView = false;
    const update = () => {
      const visible = inView && !document.hidden;
      element.dataset.visible = String(visible);
      if (!visible || reduced.matches) {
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
          animation.addEventListener("DOMLoaded", () => {
            if (request.signal.aborted) return;
            const svg = host.querySelector("svg");
            if (!svg) return;
            svg.id = drawingId;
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
    document.addEventListener("visibilitychange", update);
    return () => {
      request.abort();
      observer.disconnect();
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      element.removeAttribute("data-ready");
      animation?.destroy();
    };
  }, [drawingId]);
  return { ref, drawing, drawingId };
}
