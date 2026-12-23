"use client";
import { ContentImage } from "@/components/public/content-image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";
import type { Product } from "@/features/catalog/model";

export function Gallery({ images, name }: { images: Product["images"]; name: string }) {
  const [selected, setSelected] = useState(0);
  const index = Math.min(selected, images.length - 1);
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const wheelMove = useRef(-Infinity);

  function move(delta: number) {
    stage.current?.removeAttribute("data-zoom");
    setSelected(current => Math.max(0, Math.min(images.length - 1, current + delta)));
  }

  useEffect(() => {
    const gallery = root.current;
    if (!gallery || images.length < 2) return;
    let accumulated = 0, last = 0;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const rtl = document.documentElement.dir === "rtl";
      let delta = horizontal ? event.deltaX * (rtl ? -1 : 1) : event.deltaY;
      if (event.deltaMode === 1) delta *= 16;
      if (event.deltaMode === 2) delta *= window.innerHeight;
      if (!delta || (delta < 0 && index === 0) || (delta > 0 && index === images.length - 1)) return;
      event.preventDefault();
      const now = performance.now();
      if (now - last > 180 || Math.sign(delta) !== Math.sign(accumulated)) accumulated = 0;
      last = now;
      accumulated += delta;
      if (Math.abs(accumulated) < 32 || now - wheelMove.current < 260) return;
      wheelMove.current = now;
      accumulated = 0;
      stage.current?.removeAttribute("data-zoom");
      setSelected(index + Math.sign(delta));
    }
    gallery.addEventListener("wheel", wheel, { passive: false });
    return () => gallery.removeEventListener("wheel", wheel);
  }, [index, images.length]);

  function zoom(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const frame = event.currentTarget;
    const image = frame.querySelector("img");
    if (!image?.naturalWidth) return;
    const rect = frame.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    const fit = Math.min(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
    const inside = Math.abs(x - rect.width / 2) <= image.naturalWidth * fit / 2
      && Math.abs(y - rect.height / 2) <= image.naturalHeight * fit / 2;
    frame.toggleAttribute("data-zoom", inside);
    if (inside) image.style.transformOrigin = x + "px " + y + "px";
  }

  function controls() {
    if (images.length < 2) return null;
    return <div className="photo-controls">
      <span aria-live="polite" aria-atomic="true"><bdi>{index + 1} / {images.length}</bdi></span>
      <button type="button" aria-label="Fotografía anterior" disabled={index === 0} onClick={() => move(-1)}><ArrowLeft /></button>
      <button type="button" aria-label="Fotografía siguiente" disabled={index === images.length - 1} onClick={() => move(1)}><ArrowRight /></button>
    </div>;
  }
  if (!images.length) return <div className="gallerymain">Fotografía pendiente</div>;
  const img = images[index];
  return <div ref={root} className="piece-gallery"
    onTouchStart={e => {
      swiped.current = false;
      touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    }}
    onTouchCancel={() => { touch.current = null; }}
    onTouchEnd={e => {
      const start = touch.current;
      touch.current = null;
      if (!start || images.length < 2) return;
      const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return;
      swiped.current = true;
      move(Math.sign(dx) * (document.documentElement.dir === "rtl" ? 1 : -1));
    }}>
    <button className="gallerymain" type="button" aria-label={"Ampliar " + name}
      onClick={e => { if (!swiped.current || e.detail === 0) dialog.current?.showModal(); swiped.current = false; }}>
      <ContentImage data-arrival-image unoptimized src={img.src} alt={img.alt || name} fill sizes="(max-width: 750px) 100vw, 50vw" priority />
      <Expand size={20} />
    </button>
    {controls()}
    <dialog id="piece-zoom" className="lightbox" ref={dialog} aria-label={"Fotografía ampliada de " + name}
      onClose={() => stage.current?.removeAttribute("data-zoom")}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      onKeyDown={e => {
        if (images.length < 2 || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        move((e.key === "ArrowRight" ? 1 : -1) * (document.documentElement.dir === "rtl" ? -1 : 1));
      }}>
      <button className="icon photo-close" type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}><X /></button>
      <div className="photo-stage" ref={stage} onPointerMove={zoom} onPointerLeave={e => e.currentTarget.removeAttribute("data-zoom")}>
        <ContentImage unoptimized src={img.src} alt={img.alt || name} fill sizes="95vw" />
      </div>
      {controls()}
    </dialog>
  </div>;
}
