"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import styles from "./work-process.module.css";

type Step = { title: string; body: string; photograph: ReactNode };
const number = (index: number) => String(index + 1).padStart(2, "0");

export function WorkProcess({ steps, children }: { steps: Step[]; children: ReactNode }) {
  const track = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const range = useRef({ entry: 0, distance: 0 });
  const [presenting, setPresenting] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const region = track.current;
    const panel = pin.current;
    if (!region || !panel || steps.length < 2) return;
    const media = matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;
    let layoutFrame = 0;

    function readScroll() {
      frame = 0;
      const { entry, distance } = range.current;
      if (!distance) return;
      const progress = Math.max(0, Math.min(1, (entry - region!.getBoundingClientRect().top) / distance));
      // Each chapter gets a full interval, including the first and last while the panel is pinned.
      setActive(Math.min(steps.length - 1, Math.floor(progress * steps.length)));
    }
    function onScroll() {
      if (!frame && range.current.distance) frame = requestAnimationFrame(readScroll);
    }
    function fit() {
      layoutFrame = 0;
      const previousMargin = parseFloat(getComputedStyle(region!).scrollMarginBlockStart) || 0;
      const anchor = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const atAnchor = location.hash === `#${region!.id}`
        && Math.abs(region!.getBoundingClientRect().top - anchor - previousMargin) < 3;
      // Measure the actual translated panel. Large type and short windows get the full reading layout.
      region!.toggleAttribute("data-sync", media.matches);
      const top = parseFloat(getComputedStyle(panel!).top) || 0;
      const available = document.documentElement.clientHeight - top - panel!.offsetHeight;
      const fits = media.matches && available >= -1;
      region!.toggleAttribute("data-sync", fits);
      const margin = fits ? top - anchor : 0;
      region!.style.scrollMarginBlockStart = `${margin}px`;
      range.current = {
        entry: top,
        distance: fits ? region!.offsetHeight - panel!.offsetHeight : 0,
      };
      setPresenting(fits);
      if (atAnchor && margin !== previousMargin) region!.scrollIntoView({ block: "start", behavior: "instant" });
      if (frame) cancelAnimationFrame(frame);
      readScroll();
    }
    function queueFit() {
      if (!layoutFrame) layoutFrame = requestAnimationFrame(fit);
    }
    const size = new ResizeObserver(queueFit);
    size.observe(panel);
    const view = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        // Chrome defers clipped images until the reveal starts. Load the spread on approach.
        for (const image of region.querySelectorAll<HTMLImageElement>('figure img[loading="lazy"]')) {
          image.loading = "eager";
        }
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      } else {
        window.removeEventListener("scroll", onScroll);
      }
    }, { rootMargin: "400px 0px" });
    view.observe(region);
    media.addEventListener("change", queueFit);
    window.addEventListener("resize", queueFit);
    queueFit();
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(layoutFrame);
      size.disconnect();
      view.disconnect();
      media.removeEventListener("change", queueFit);
      window.removeEventListener("resize", queueFit);
      window.removeEventListener("scroll", onScroll);
      region.removeAttribute("data-sync");
      region.style.removeProperty("scroll-margin-block-start");
    };
  }, [steps.length]);

  function goTo(index: number) {
    const region = track.current;
    if (!region || !presenting || index === active) return;
    const { entry, distance } = range.current;
    const start = window.scrollY + region.getBoundingClientRect().top - entry;
    window.scrollTo({ top: start + distance * (index + .5) / steps.length, behavior: "smooth" });
  }

  return (
    <section className={styles.track} ref={track} id="como-trabajamos" aria-labelledby="service-heading"
      style={{ "--step-count": steps.length } as CSSProperties}>
      <div className={styles.pin} ref={pin}>
        <div data-section-reveal className={styles.heading}>
          <h2 id="service-heading">Cómo trabajamos</h2>
          <span className={styles.progress} aria-hidden="true" dir="ltr" translate="no">
            {number(active)} <span>/</span> {number(steps.length - 1)}
          </span>
        </div>
        <ol className={styles.steps} role="list" style={{ "--current-step": active + 1 } as CSSProperties}>
          {steps.map(({ title, body, photograph }, i) => {
            const current = i === active;
            const label = <><span className={styles.number} aria-hidden="true" translate="no">{number(i)}</span><span className={styles.labelText}>{title}</span></>;
            return (
              <li key={title} style={{ "--step": i + 1 } as CSSProperties}
                data-current={current || undefined} data-revealed={i <= active || undefined}>
                <div data-section-reveal="image" className={styles.visual} aria-hidden={presenting && !current || undefined}>{photograph}</div>
                <div className={styles.narration}>
                  <h3 data-section-reveal>{presenting ? (
                    <button className={styles.label} type="button" aria-expanded={current}
                      aria-controls={`texto-paso-${i + 1}`} onClick={() => goTo(i)}>{label}</button>
                  ) : <span className={styles.label}>{label}</span>}</h3>
                  <div className={styles.detail} id={`texto-paso-${i + 1}`} aria-hidden={presenting && !current || undefined}>
                    <span className={styles.compactTitle} aria-hidden="true">{title}</span>
                    <p>{body}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        {children}
      </div>
    </section>
  );
}
