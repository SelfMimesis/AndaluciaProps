"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import s from "./home-gallery.module.css";

const number = (value: number) => String(value).padStart(2, "0");

export function HomeGallery({
  id,
  title,
  catalogLink,
  children,
}: {
  id: string;
  title: string;
  catalogLink: string;
  children: ReactNode[];
}) {
  const rail = useRef<HTMLOListElement>(null);
  const stops = useRef<number[]>([]);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const dragged = useRef(false);
  const [position, setPosition] = useState(0);
  const [overflow, setOverflow] = useState<boolean | null>(null);
  const count = children.length;

  const readPosition = useCallback(() => {
    const el = rail.current;
    if (!el || !stops.current.length) return;
    const left = el.scrollLeft;
    let nearest = 0;
    for (let i = 1; i < stops.current.length; i++) {
      if (
        Math.abs(stops.current[i] - left) <
        Math.abs(stops.current[nearest] - left)
      )
        nearest = i;
    }
    setPosition(nearest);
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const measure = () => {
      const items = Array.from(
        el.children,
        (item) => (item as HTMLElement).offsetLeft,
      );
      const span = items.at(-1)! - items[0];
      const max = el.scrollWidth - el.clientWidth;
      const gutters = 2 * (getComputedStyle(el).direction === "rtl" ? el.clientWidth - items[0] - (el.firstElementChild?.getBoundingClientRect().width || 0) : items[0]);
      const share = (el.clientWidth - gutters) / (el.scrollWidth - gutters);
      el.parentElement?.style.setProperty(
        "--visible-share",
        Math.min(1, share) * 100 + "%",
      );
      // Distribute the stops across the available travel so the final photo stays on screen.
      stops.current = items.map((left) =>
        span !== 0 ? ((left - items[0]) / Math.abs(span)) * max : 0,
      );
      setOverflow(max > 1);
      readPosition();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const item of el.children) observer.observe(item);
    measure();
    return () => observer.disconnect();
  }, [count, readPosition]);

  function go(index: number) {
    const target = Math.max(0, Math.min(count - 1, index));
    rail.current?.scrollTo({
      left: stops.current[target],
      behavior: "instant",
    });
    setPosition(target);
  }
  if (!count) return null;
  return (
    <section id={id} className={s.gallery} aria-labelledby={id + "-titulo"}>
      <header className={s.heading}>
        <h2 id={id + "-titulo"}>
          {title}
          <sup aria-label={count + " elementos"}>{count}</sup>
        </h2>
        <Link href="/catalogo">{catalogLink}</Link>
      </header>
      <ol
        className={s.rail}
        ref={rail}
        aria-label={title}
        tabIndex={overflow ? 0 : -1}
        onScroll={readPosition}
        onKeyDown={(e) => {
          if (e.target !== rail.current || e.altKey || e.ctrlKey || e.metaKey)
            return;
          const targets: Record<string, number> = {
            ArrowLeft: position - 1,
            ArrowRight: position + 1,
            Home: 0,
            End: count - 1,
          };
          if (e.key in targets) {
            e.preventDefault();
            go(targets[e.key]);
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          dragged.current = false;
          if (
            !overflow ||
            e.pointerType !== "mouse" ||
            e.button !== 0 ||
            e.ctrlKey ||
            e.metaKey ||
            (e.target as Element).closest("button")
          )
            return;
          drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft };
        }}
        onPointerMove={(e) => {
          if (!drag.current || e.buttons !== 1) return;
          const delta = e.clientX - drag.current.x;
          if (!dragged.current && Math.abs(delta) < 6) return;
          if (!dragged.current) e.currentTarget.setPointerCapture(e.pointerId);
          dragged.current = true;
          e.currentTarget.scrollLeft = drag.current.left - delta;
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (dragged.current && e.detail > 0) {
            e.preventDefault();
            e.stopPropagation();
            dragged.current = false;
          }
        }}
      >
        {children}
      </ol>
      {(overflow ?? count > 1) && (
        <div className={s.controls} style={overflow === null ? { visibility: "hidden" } : undefined}>
          <input
            type="range"
            min={1}
            max={count}
            value={position + 1}
            aria-label={"Recorrer " + title.toLocaleLowerCase("es")}
            aria-valuetext={position + 1 + " de " + count}
            onChange={(e) => go(e.currentTarget.valueAsNumber - 1)}
          />
          <span aria-hidden="true">
            {number(position + 1)} / {number(count)}
          </span>
        </div>
      )}
    </section>
  );
}
