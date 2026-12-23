"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import s from "./catalog.module.css";

export function CategoryScroll({ children }: { children: ReactNode }) {
  const id = useId();
  const viewport = useRef<HTMLElement>(null);
  const items = useRef<HTMLDivElement>(null);
  const grab = useRef(0);
  const [size, setSize] = useState({ height: 0, max: 0 });
  const [top, setTop] = useState(0);

  useLayoutEffect(() => {
    const list = viewport.current!;
    const measure = () => {
      const height = list.clientHeight;
      const max = height ? list.scrollHeight - height : 0;
      setSize((previous) =>
        previous.height === height && previous.max === max
          ? previous
          : { height, max },
      );
      setTop(list.scrollTop);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(items.current!);
    return () => observer.disconnect();
  }, []);

  const thumb = size.max
    ? Math.min(
        size.height,
        Math.max(24, size.height ** 2 / (size.max + size.height)),
      )
    : size.height;
  const travel = size.height - thumb;
  const position = Math.max(0, Math.min(top, size.max));
  const offset = size.max ? (position / size.max) * travel : 0;

  function move(clientY: number, track: HTMLDivElement) {
    if (travel > 0)
      viewport.current!.scrollTop =
        ((clientY - track.getBoundingClientRect().top - grab.current) /
          travel) *
        size.max;
  }
  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const track = event.currentTarget;
    const withinThumb =
      event.clientY - track.getBoundingClientRect().top - offset;
    grab.current =
      withinThumb >= 0 && withinThumb <= thumb ? withinThumb : thumb / 2;
    track.setPointerCapture(event.pointerId);
    move(event.clientY, track);
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const list = viewport.current!;
    const positions: Record<string, number> = {
      ArrowDown: list.scrollTop + 32,
      ArrowUp: list.scrollTop - 32,
      PageDown: list.scrollTop + list.clientHeight,
      PageUp: list.scrollTop - list.clientHeight,
      Home: 0,
      End: list.scrollHeight,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    list.scrollTop = positions[event.key];
  }

  return (
    <div className={s.categoryClip}>
      <nav
        ref={viewport}
        id={id}
        aria-label="Categorías del catálogo"
        className={s.categories}
        data-scroll-control={size.max > 0 || undefined}
        onScroll={(event) => setTop(event.currentTarget.scrollTop)}
      >
        {size.max > 0 && (
          <div className={s.categoryPin}>
            <div
              className={s.categoryTrack}
              role="scrollbar"
              tabIndex={0}
              aria-label="Categorías"
              aria-controls={id}
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={size.max}
              aria-valuenow={Math.round(position)}
              style={{ height: size.height }}
              onKeyDown={navigate}
              onPointerDown={start}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId))
                  move(event.clientY, event.currentTarget);
              }}
            >
              <span
                className={s.categoryThumb}
                style={{ height: thumb, transform: `translateY(${offset}px)` }}
              />
            </div>
          </div>
        )}
        <div ref={items} className={s.categoryItems}>
          {children}
        </div>
      </nav>
    </div>
  );
}
