"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { afterHomeEntry } from "./page-motion";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/catalogo") return;
    const motion = gsap.matchMedia();
    const cancelStart = afterHomeEntry(() => motion.add(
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
          virtualScroll: ({ deltaX, deltaY, event }) => {
            if (document.getElementById("mobile-navigation") || document.querySelector("dialog:modal"))
              return false;
            if (event instanceof WheelEvent) {
              if (event.shiftKey || event.metaKey || event.defaultPrevented || Math.abs(deltaX) > Math.abs(deltaY))
                return false;
              // Reverse from the visible position, even when the previous gesture queued a long glide.
              if (deltaY * (scroll.targetScroll - window.scrollY) < 0) interrupt();
            }
            return true;
          },
        });
        const tick = (seconds: number) => {
          // A native scrollbar drag can move the page without dispatching pointerdown to the DOM.
          if (Math.abs(window.scrollY - scroll.animatedScroll) > 1) interrupt();
          scroll.raf(seconds * 1000);
        };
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
    ));
    return () => { cancelStart(); motion.revert(); };
  }, [pathname]);

  return null;
}
