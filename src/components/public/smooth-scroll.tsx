"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const motion = gsap.matchMedia();
    motion.add(
      "(any-pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        gsap.registerPlugin(ScrollTrigger);
        const scroll = new Lenis({
          lerp: 0.08,
          wheelMultiplier: 0.85,
          syncTouch: false,
          allowNestedScroll: true,
          prevent: (node) =>
            node.matches(
              "input, select, textarea, [contenteditable=true]",
            ),
          virtualScroll: ({ deltaX, deltaY, event }) =>
            !document.getElementById("mobile-navigation") &&
            !document.querySelector("dialog:modal") &&
            !(
              event instanceof WheelEvent &&
              (event.shiftKey ||
                event.metaKey ||
                event.defaultPrevented ||
                Math.abs(deltaX) > Math.abs(deltaY))
            ),
        });
        const tick = (seconds: number) => scroll.raf(seconds * 1000);
        const interrupt = () => {
          if (scroll.isScrolling === "smooth")
            scroll.scrollTo(window.scrollY, { immediate: true });
        };
        scroll.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(tick);
        // Hand control back immediately to links, the scrollbar and keyboard navigation.
        window.addEventListener("pointerdown", interrupt, true);
        window.addEventListener("keydown", interrupt, true);
        window.addEventListener("popstate", interrupt);
        return () => {
          window.removeEventListener("pointerdown", interrupt, true);
          window.removeEventListener("keydown", interrupt, true);
          window.removeEventListener("popstate", interrupt);
          gsap.ticker.remove(tick);
          scroll.destroy();
        };
      },
    );
    return () => motion.revert();
  }, [pathname]);

  return null;
}
