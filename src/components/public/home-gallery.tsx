"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { GalleryArrows, GallerySlider, useGalleryRail } from "./gallery-rail";
import s from "./home-gallery.module.css";

const number = (value: number) => String(value).padStart(2, "0");
export type GalleryLayout = "standard" | "full-width" | "contained";

export function HomeGallery({
  id,
  title,
  catalogLink,
  layout = "standard",
  showPieceArrows = false,
  children,
}: {
  id: string;
  title: string;
  catalogLink: string;
  layout?: GalleryLayout;
  showPieceArrows?: boolean;
  children: ReactNode[];
}) {
  const count = children.length;
  const contained = layout === "contained";
  const { rail, position, overflow, goTo, showFrame, railEvents } = useGalleryRail<HTMLOListElement>(count);
  if (!count) return null;
  return (
    <section id={id} className={s.gallery} data-layout={layout} aria-labelledby={id + "-titulo"}>
      <header data-section-reveal className={s.heading}>
        <h2 id={id + "-titulo"}>
          {title}
          <sup aria-label={count + " elementos"}>{count}</sup>
        </h2>
        <Link href="/catalogo">{catalogLink}{contained && <ArrowUpRight size={15} aria-hidden="true" />}</Link>
      </header>
      <ol
        id={id + "-rail"}
        className={s.rail}
        ref={rail}
        aria-label={title}
        tabIndex={overflow ? 0 : -1}
        {...railEvents}
        onKeyDown={(e) => {
          if (e.target !== rail.current || e.altKey || e.ctrlKey || e.metaKey)
            return;
          const direction = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
          const targets: Record<string, number> = {
            ArrowLeft: position - direction,
            ArrowRight: position + direction,
            Home: 0,
            End: count - 1,
          };
          if (e.key in targets) {
            e.preventDefault();
            goTo(targets[e.key]);
          }
        }}
      >
        {children}
      </ol>
      {(overflow ?? count > 1) && (
        <div className={s.controls} style={overflow === null ? { visibility: "hidden" } : undefined}>
          <GallerySlider controls={id + "-rail"} label={"Recorrer " + title.toLocaleLowerCase("es")}
            position={position} count={count} onSeek={goTo} />
          <span aria-hidden="true" dir="ltr">
            {number(position + 1)} / {number(count)}
          </span>
          {showPieceArrows && <GalleryArrows controls={id + "-rail"} previousLabel="Pieza anterior" nextLabel="Pieza siguiente"
            position={position} count={count} onSeek={showFrame} />}
        </div>
      )}
    </section>
  );
}
