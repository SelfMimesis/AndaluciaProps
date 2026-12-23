"use client";

import { useEffect } from "react";
import { gsap } from "gsap";

export function HoverUnderlines() {
  useEffect(() => {
    const motion = gsap.matchMedia();
    motion.add("(any-hover: hover) and (prefers-reduced-motion: no-preference)", () => {
      const selector = "[data-product-card], [data-menu-ink] :is(a,button)";
      function hover(event: PointerEvent) {
        if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
        const owner = event.target.closest<HTMLElement>(selector);
        if (!owner || (event.relatedTarget instanceof Node && owner.contains(event.relatedTarget))) return;
        const label = owner.querySelector<HTMLElement>(".piece-name, [data-ink-label]") ?? owner;
        gsap.to(label, {
          "--ink-width": event.type === "pointerover" ? "100%" : "0%",
          duration: 0.26,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
      document.addEventListener("pointerover", hover);
      document.addEventListener("pointerout", hover);
      return () => {
        document.removeEventListener("pointerover", hover);
        document.removeEventListener("pointerout", hover);
      };
    });
    return () => motion.revert();
  }, []);
  return null;
}
