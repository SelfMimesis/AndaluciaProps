"use client";

import { useEffect, useId, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "@/features/editorial/editorial.module.css";

const artwork = "/editorial/azulejo-laceria.svg";
const cell = { width: 780.79, height: 450.94 };
const centre = [372.79, 209.29];
const centres = [
  [372.79, -241.65], [-17.605, -16.18], [763.185, -16.18],
  centre,
  [-17.605, 434.76], [763.185, 434.76], [372.79, 660.23],
];
const planes = [
  { id: "lattice", opacity: .63, blur: .85 },
  { id: "petals", opacity: .88, blur: .18 },
  { id: "star", opacity: 1, blur: 0 },
] as const;

export function AboutTile() {
  const sheetRef = useRef<HTMLDivElement>(null);
  const centreRef = useRef<SVGSVGElement>(null);
  const id = useId();

  useEffect(() => {
    const sheet = sheetRef.current;
    const focal = centreRef.current;
    const cover = sheet?.closest("section");
    if (!sheet || !focal || !cover) return;

    const media = gsap.matchMedia();
    const start = () => media.add({
      motion: "(prefers-reduced-motion: no-preference)", phone: "(max-width: 699px)",
    }, ({ conditions }) => {
      if (!conditions?.motion) return;
      const patterns = sheet.querySelectorAll("pattern");
      // Register each printed layer with the single botijo, only when the viewport changes.
      const fit = () => {
        const style = getComputedStyle(focal);
        const scale = parseFloat(style.width) / cell.width;
        const x = parseFloat(style.left);
        const y = parseFloat(style.top);
        for (const pattern of patterns) {
          pattern.setAttribute("patternTransform", `matrix(${scale} 0 0 ${scale} ${x} ${y})`);
        }
      };
      const size = new ResizeObserver(fit);
      fit();
      size.observe(sheet);

      const header = document.querySelector<HTMLElement>(".site-header");
      const edge = () => header?.offsetHeight ?? 0;
      gsap.registerPlugin(ScrollTrigger);
      const travel = gsap.timeline({
        defaults: { duration: 1, ease: "none" },
        scrollTrigger: {
          trigger: cover,
          start: () => `top ${edge()}px`,
          end: () => `bottom ${edge()}px`,
          scrub: true,
        },
      });
      const phone = conditions.phone;
      // CSS transforms move entire painted layers. The repeated SVG and its filters stay static.
      travel.to(sheet, { scale: phone ? 1.34 : 1.20 }, 0)
        .to(sheet.querySelector('[data-plane="lattice"]'), {
          rotation: phone ? -4 : -2, scale: .97, opacity: .68,
        }, 0)
        .to(sheet.querySelector('[data-plane="petals"]'), { scale: phone ? 1.075 : 1.045 }, 0);

      let active = true;
      const image = new Image();
      image.src = artwork;
      void image.decode().then(() => {
        if (active) sheet.setAttribute("data-parallax", "");
      }).catch(() => { /* Keep the static print if the sprite cannot be decoded. */ });

      return () => {
        active = false;
        size.disconnect();
        sheet.removeAttribute("data-parallax");
      };
    }, sheet);
    const view = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      view.disconnect();
      start();
    });
    view.observe(cover);
    return () => {
      view.disconnect();
      media.revert();
    };
  }, []);

  return (
    <div data-arrival-backdrop className={styles.tile} aria-hidden="true">
      <div className={styles.tileSheet} ref={sheetRef}>
        {planes.map(plane => {
          const key = `${id}-${plane.id}`;
          return (
            <div className={styles.tileField} data-plane={plane.id} key={plane.id}>
              <svg width="100%" height="100%" focusable="false">
                <defs>
                  {plane.blur > 0 && (
                    <filter id={`${key}-focus`} colorInterpolationFilters="sRGB">
                      <feGaussianBlur stdDeviation={plane.blur} />
                    </filter>
                  )}
                  <pattern id={key} patternUnits="userSpaceOnUse" width={cell.width} height={cell.height}>
                    {centres.map(([x, y]) => (
                      <g key={`${x}/${y}`} transform={`translate(${x} ${y})`}>
                        <use href={`${artwork}#${plane.id}`} opacity={plane.opacity}
                          filter={plane.blur ? `url(#${key}-focus)` : undefined} />
                      </g>
                    ))}
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill={`url(#${key})`} />
              </svg>
            </div>
          );
        })}
        <svg ref={centreRef} className={styles.tileCentre} viewBox={`0 0 ${cell.width} ${cell.height}`} focusable="false">
          <g transform={`translate(${centre.join(" ")})`}>
            <g data-emblem=""><use href={`${artwork}#botijo`} /></g>
          </g>
        </svg>
      </div>
    </div>
  );
}
