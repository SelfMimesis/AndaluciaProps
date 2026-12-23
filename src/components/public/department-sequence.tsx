"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { StoryChapter } from "@/features/editorial/departments";
import { ContentImage } from "./content-image";
import styles from "./department-page.module.css";

export function DepartmentSequence({ chapters }: { chapters: readonly StoryChapter[] }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const root = list.current;
    if (!root) return;
    const motion = matchMedia("(min-height: 640px) and (prefers-reduced-motion: no-preference)");
    const items = Array.from(root.querySelectorAll<HTMLElement>("li"));
    const notes = items.map(item => item.querySelector<HTMLElement>("h3")!);
    const frames = items.map(item => item.querySelector<HTMLElement>("figure")!);
    const header = document.querySelector<HTMLElement>(".site-header");
    let raf = 0;
    let nearby = false;
    function paint() {
      raf = 0;
      if (!root || !motion.matches) return;
      const top = header?.offsetHeight ?? 64;
      const pinnedBottom = top + frames[0].offsetHeight;
      const line = matchMedia("(max-width: 760px)").matches
        ? pinnedBottom + (innerHeight - pinnedBottom) * .44
        : top + (innerHeight - top) * .50;
      const fade = Math.min(175, innerHeight * .20);
      const positions = notes.map(note => note.getBoundingClientRect().top);
      let active = 0;
      positions.forEach((y, i) => {
        const opacity = i === 0 ? 1 : Math.max(0, Math.min(1, .5 + (line - y) / fade));
        frames[i].style.opacity = String(opacity);
        if (opacity >= .5) active = i;
      });
      items.forEach((item, i) => item.toggleAttribute("data-current", i === active));
    }
    const queue = () => { if (!raf && nearby && motion.matches) raf = requestAnimationFrame(paint); };
    const layout = () => {
      root.toggleAttribute("data-pinned", motion.matches);
      if (motion.matches) paint();
      else frames.forEach(frame => frame.style.removeProperty("opacity"));
    };
    const observer = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) {
        if (motion.matches) root.querySelectorAll<HTMLImageElement>('figure img[loading="lazy"]').forEach(img => { img.loading = "eager"; });
        queue();
      }
    }, { rootMargin: "400px 0px" });
    const size = new ResizeObserver(queue);
    size.observe(root);
    layout();
    observer.observe(root);
    motion.addEventListener("change", layout);
    window.addEventListener("resize", queue);
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      observer.disconnect();
      size.disconnect();
      cancelAnimationFrame(raf);
      motion.removeEventListener("change", layout);
      window.removeEventListener("resize", queue);
      window.removeEventListener("scroll", queue);
      root.removeAttribute("data-pinned");
      frames.forEach(frame => frame.style.removeProperty("opacity"));
    };
  }, []);

  return <ol className={styles.sequence} ref={list} style={{ "--total": chapters.length } as CSSProperties}>
    {chapters.map(({ title, body, photo, caption, detail }, i) => (
      <li key={title} style={{ "--row": i + 1 } as CSSProperties}>
        <figure className={styles.plate}>
          <div className={styles.mount} style={{ "--detail-x": detail.x + "%", "--detail-y": detail.y + "%" } as CSSProperties}>
            <div className={styles.print}>
              <ContentImage src={photo.src} alt={photo.alt} width={photo.width} height={photo.height}
                sizes="(max-width: 760px) 94vw, 61vw" />
              {detail.label && <span className={styles.callout} aria-hidden="true">{detail.label}</span>}
            </div>
            {!detail.label && <div className={styles.swatch} aria-hidden="true">
              <ContentImage src={photo.src} alt="" width={photo.width} height={photo.height} sizes="(max-width: 760px) 94vw, 61vw" />
              <span>Detalle</span>
            </div>}
          </div>
          <figcaption><span>{caption}</span><bdi aria-hidden="true">{i + 1} / {chapters.length}</bdi></figcaption>
        </figure>
        <div className={styles.chapter} id={`escena-${i + 1}`}>
          <span className={styles.folio} aria-hidden="true">0{i + 1}</span>
          <h3>{title}</h3>
          <p>{body}</p>
        </div>
      </li>
    ))}
  </ol>;
}
