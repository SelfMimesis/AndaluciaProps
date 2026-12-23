"use client";

import {
  type DragEvent, type MouseEvent, type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState,
} from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import styles from "./gallery-rail.module.css";

function preferredScroll(): ScrollBehavior {
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

export function useGalleryRail<T extends HTMLElement>(count: number, { glideOnRelease = false } = {}) {
  const rail = useRef<T>(null);
  const slider = useRef<HTMLInputElement>(null);
  const stops = useRef<number[]>([]);
  const drag = useRef<{ x: number; left: number; lastX: number; time: number; velocity: number } | null>(null);
  const dragged = useRef(false);
  const [position, setPosition] = useState(0);
  const [overflow, setOverflow] = useState<boolean | null>(null);

  const readPosition = useCallback(() => {
    const el = rail.current;
    if (!el || !stops.current.length) return;
    const points = stops.current;
    const left = Math.min(Math.abs(el.scrollLeft), points[points.length - 1]);
    const end = points.findIndex(stop => stop >= left);
    const start = Math.max(0, end - 1);
    const distance = points[end] - points[start];
    let index = start;
    if (points[end] - left < 1) index = end;
    else if (left - points[start] >= 1 && distance > 0) index += (left - points[start]) / distance;
    // Let the thumb follow every pixel without rendering the poster list on every scroll event.
    if (slider.current && !slider.current.matches(":active")) slider.current.value = String(index + 1);
    setPosition(Math.round(index));
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el || !count) return;
    const measure = () => {
      const style = getComputedStyle(el);
      const items = Array.from(el.children) as HTMLElement[];
      const offsets = items.map(item =>
        style.direction === "rtl" ? -item.offsetLeft - item.offsetWidth : item.offsetLeft);
      const span = offsets[offsets.length - 1] - offsets[0];
      const travel = el.scrollWidth - el.clientWidth;
      const inset = parseFloat(style.paddingInlineStart) + parseFloat(style.paddingInlineEnd);
      const share = (el.clientWidth - inset) / Math.max(1, el.scrollWidth - inset);
      el.parentElement?.style.setProperty("--visible-share", Math.min(1, share) * 100 + "%");
      // Distribute all photographs over the usable travel, including those near the far edge.
      stops.current = offsets.map(left => span ? (left - offsets[0]) / span * travel : 0);
      setOverflow(travel > 1);
      readPosition();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    measure();
    return () => observer.disconnect();
  }, [count, readPosition]);

  function goTo(index: number, behavior: ScrollBehavior = "instant") {
    const el = rail.current;
    const target = Math.max(0, Math.min(count - 1, index));
    const start = Math.floor(target);
    const from = stops.current[start];
    if (!el || from === undefined) return;
    const to = stops.current[Math.ceil(target)];
    const stop = from + (to - from) * (target - start);
    const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: sign * stop, behavior });
    if (behavior === "instant") setPosition(Math.round(target));
  }

  function showFrame(index: number) {
    goTo(index, preferredScroll());
  }

  function finishDrag(e: PointerEvent<T>) {
    const pointer = drag.current;
    drag.current = null;
    e.currentTarget.removeAttribute("data-dragging");
    if (glideOnRelease && dragged.current && pointer && e.type === "pointerup" &&
        e.timeStamp - pointer.time < 80 && preferredScroll() === "smooth") {
      const coast = Math.max(-160, Math.min(160, pointer.velocity * 110));
      e.currentTarget.scrollBy({ left: coast, behavior: "smooth" });
    }
  }

  const railEvents = {
    onScroll: readPosition,
    onDragStart: (e: DragEvent<T>) => e.preventDefault(),
    onPointerDown(e: PointerEvent<T>) {
      drag.current = null;
      dragged.current = false;
      if (!overflow || e.pointerType !== "mouse" || e.button !== 0 || e.ctrlKey || e.metaKey ||
          (e.target as Element).closest("button")) return;
      const left = e.currentTarget.scrollLeft;
      if (glideOnRelease) e.currentTarget.scrollTo({ left, behavior: "instant" });
      drag.current = { x: e.clientX, left, lastX: e.clientX, time: e.timeStamp, velocity: 0 };
    },
    onPointerMove(e: PointerEvent<T>) {
      if (!drag.current || e.buttons !== 1) return;
      const delta = e.clientX - drag.current.x;
      if (!dragged.current) {
        if (Math.abs(delta) < 6) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.setAttribute("data-dragging", "");
        dragged.current = true;
      }
      const elapsed = e.timeStamp - drag.current.time;
      if (elapsed > 0) drag.current.velocity = (drag.current.lastX - e.clientX) / elapsed;
      drag.current.time = e.timeStamp;
      drag.current.lastX = e.clientX;
      e.currentTarget.scrollLeft = drag.current.left - delta;
    },
    onPointerUp: finishDrag,
    onPointerCancel: finishDrag,
    onLostPointerCapture: finishDrag,
    onClickCapture(e: MouseEvent<T>) {
      if (dragged.current && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
        dragged.current = false;
      }
    },
  };
  return { rail, slider, position, overflow, goTo, showFrame, railEvents };
}

type RailControl = { controls: string; position: number; count: number; onSeek: (index: number) => void };

type SliderProps = Omit<RailControl, "onSeek"> & {
  label: string;
  continuousRef?: RefObject<HTMLInputElement | null>;
  onSeek: (index: number, behavior?: ScrollBehavior) => void;
};

export function GallerySlider({ controls, label, position, count, onSeek, continuousRef }: SliderProps) {
  const dragging = useRef(false);
  return (
    <input className={styles.slider} type="range" min={1} max={count} ref={continuousRef}
      {...(continuousRef ? { step: "any", defaultValue: 1 } : { value: position + 1 })}
      aria-controls={controls} aria-label={label} aria-valuetext={`${position + 1} / ${count}`}
      onPointerDown={() => { dragging.current = false; }}
      onPointerMove={event => { dragging.current = event.buttons === 1; }}
      onKeyDown={event => {
        if (!continuousRef || event.altKey || event.ctrlKey || event.metaKey) return;
        const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
        const targets: Record<string, number> = {
          Home: 0, End: count - 1, ArrowLeft: position - forward, ArrowRight: position + forward,
          ArrowUp: position + 1, ArrowDown: position - 1,
        };
        if (event.key in targets) {
          event.preventDefault();
          onSeek(targets[event.key], preferredScroll());
        }
      }}
      onChange={event => onSeek(event.currentTarget.valueAsNumber - 1,
        continuousRef && !dragging.current ? preferredScroll() : "instant")} />
  );
}

export function GalleryArrows({ controls, previousLabel, nextLabel, position, count, onSeek }:
  RailControl & { previousLabel: string; nextLabel: string }) {
  return (
    <div className={styles.arrows}>
      <button type="button" aria-label={previousLabel} aria-controls={controls}
        disabled={position === 0} onClick={() => onSeek(position - 1)}><ArrowLeft size={19} aria-hidden="true" /></button>
      <button type="button" aria-label={nextLabel} aria-controls={controls}
        disabled={position >= count - 1} onClick={() => onSeek(position + 1)}><ArrowRight size={19} aria-hidden="true" /></button>
    </div>
  );
}
