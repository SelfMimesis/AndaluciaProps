"use client";

import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";
import { gsap } from "gsap";

const pixelsPerTurn = 512;

export function HeaderBotijo() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const icon = ref.current;
    if (!icon) return;

    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const request = new AbortController();
      let animation: AnimationItem | undefined;
      let previousFrame = -1;

      function draw() {
        if (!animation?.isLoaded) return;
        const offset = Math.max(0, window.scrollY) % pixelsPerTurn;
        const frame = Math.floor(
          (offset * animation.totalFrames) / pixelsPerTurn,
        );
        if (frame !== previousFrame) {
          animation.goToAndStop(frame, true);
          previousFrame = frame;
        }
      }

      Promise.all([
        import("lottie-web/build/player/lottie_light"),
        fetch("/marca/botijo.json", { signal: request.signal }).then(
          (response) => {
            if (!response.ok) throw new Error("No se pudo cargar el botijo");
            return response.json();
          },
        ),
      ])
        .then(([{ default: lottie }, animationData]) => {
          if (request.signal.aborted) return;
          animation = lottie.loadAnimation({
            container: icon,
            animationData,
            renderer: "svg",
            rendererSettings: { progressiveLoad: true, focusable: false },
            autoplay: false,
            loop: true,
          });
          animation.addEventListener("DOMLoaded", () => {
            if (request.signal.aborted) return;
            draw();
            icon.setAttribute("data-ready", "");
            window.addEventListener("scroll", draw, { passive: true });
          });
        })
        .catch(() => {
          // The server-rendered logo also covers connection and chunk failures.
        });

      return () => {
        request.abort();
        window.removeEventListener("scroll", draw);
        icon.removeAttribute("data-ready");
        animation?.destroy();
      };
    });
    return () => motion.revert();
  }, []);

  return <span className="header-botijo" aria-hidden="true" ref={ref} />;
}
