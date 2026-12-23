"use client";
import { ContentImage } from "@/components/public/content-image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";
import { gsap } from "gsap";
import type { ArchivePhoto } from "@/features/editorial/archive";
import styles from "@/features/editorial/editorial.module.css";
import { GalleryArrows, GallerySlider, useGalleryRail } from "./gallery-rail";

export function SceneGallery({ photos }: { photos: ArchivePhoto[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const { rail, slider, position: active, overflow, goTo, showFrame, railEvents } = useGalleryRail<HTMLDivElement>(photos.length, { glideOnRelease: true });
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const current = index === null ? null : photos[index];
  useEffect(() => {
    const el = rail.current;
    const region = el?.parentElement;
    if (!el || !region) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const glide = gsap.quickTo(el, "scrollLeft", { duration: .22, ease: "power2.out" });
    const stop = () => { glide.tween.pause(); };
    let target = el.scrollLeft;
    const wheel = (event: WheelEvent) => {
      if (!event.cancelable || event.defaultPrevented || reduced.matches ||
          event.ctrlKey || event.metaKey || event.altKey) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!horizontal && !event.shiftKey) return;
      const rtl = getComputedStyle(el).direction === "rtl";
      const units = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? el.clientWidth : 1;
      const delta = units * (horizontal ? event.deltaX : (rtl ? -event.deltaY : event.deltaY));
      const left = el.scrollLeft;
      // Start a reversed gesture at the visible poster.
      if (!glide.tween.isActive() || delta * (target - left) <= 0) target = left;
      const travel = el.scrollWidth - el.clientWidth;
      target = gsap.utils.clamp(rtl ? -travel : 0, rtl ? 0 : travel, target + delta);
      if (target === left) { stop(); return; }
      event.preventDefault();
      glide(target, left);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    region.addEventListener("pointerdown", stop, true);
    region.addEventListener("keydown", stop, true);
    reduced.addEventListener("change", stop);
    return () => {
      glide.tween.kill();
      el.removeEventListener("wheel", wheel);
      region.removeEventListener("pointerdown", stop, true);
      region.removeEventListener("keydown", stop, true);
      reduced.removeEventListener("change", stop);
    };
  }, [rail]);
  useEffect(() => {
    if (index !== null && !dialog.current?.open) dialog.current?.showModal();
  }, [index]);
  function move(step: number) {
    setIndex((i) =>
      i === null ? null : (i + step + photos.length) % photos.length,
    );
  }
  function arrowStep(key: string) {
    const rtl = document.documentElement.dir === "rtl";
    return (key === "ArrowRight") !== rtl ? 1 : -1;
  }
  return (
    <div className={styles.archiveGallery} role="region" aria-label="Archivo fotográfico de Andalucía Props">
      <p className={styles.archiveLabel}>Carteles de cine y series</p>
      <div data-section-reveal="image" className={styles.gallery} ref={rail} id="scene-rail" data-scroll-control={overflow || undefined} {...railEvents}
        onKeyDown={event => {
          if (event.altKey || event.ctrlKey || event.metaKey ||
              !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const focusedFrame = (event.target as Element).closest("figure");
          const focusedIndex = Array.from(event.currentTarget.children).findIndex(frame => frame === focusedFrame);
          const from = focusedIndex >= 0 ? focusedIndex : active;
          const last = photos.length - 1;
          const next = event.key === "Home" ? 0 : event.key === "End" ? last
            : Math.max(0, Math.min(from + arrowStep(event.key), last));
          rail.current?.children[next]?.querySelector("a")?.focus({ preventScroll: true });
          showFrame(next);
        }}>
        {photos.map((photo, i) => (
          <figure className={styles.scene} key={photo.src} data-active={active === i || undefined}
            style={{ "--photo-ratio": photo.width / photo.height } as CSSProperties}>
            <a
              className={styles.sceneLink}
              href={photo.original ?? photo.src}
              aria-label={photo.original ? undefined : "Ampliar fotografía: " + photo.caption}
              aria-labelledby={photo.original ? `poster-open-${i} poster-title-${i}` : undefined}
              onClick={(event) => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                trigger.current = event.currentTarget;
                setIndex(i);
              }}
            >
              <ContentImage
                src={photo.src}
                width={photo.width}
                height={photo.height}
                loading={photo.original ? "lazy" : "eager"}
                fetchPriority="low"
                alt={photo.alt}
                translate={photo.original ? "no" : undefined}
                sizes="(max-width: 699px) 80vw, (max-width: 999px) 47vw, min(29vw, 450px)"
                quality={85}
              />
              {photo.original && <span id={`poster-open-${i}`} className="sr-only">Ampliar cartel</span>}
              <span className={styles.expand} aria-hidden="true">
                <Expand size={16} />
              </span>
            </a>
            <figcaption className={styles.caption}>
              <span aria-hidden="true" dir="ltr">{String(i + 1).padStart(2, "0")}</span>
              {photo.original ? <bdi id={`poster-title-${i}`} translate="no">{photo.caption}</bdi> : photo.caption}
            </figcaption>
          </figure>
        ))}
      </div>
      {(overflow ?? photos.length > 1) && (
        <div className={styles.galleryControls} data-pending={overflow === null || undefined}>
          <GallerySlider controls="scene-rail" label="Recorrer el archivo fotográfico"
            position={active} count={photos.length} onSeek={goTo} continuousRef={slider} />
          <span className={styles.counter} dir="ltr" aria-live="polite" aria-atomic="true">
            {String(active + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
          </span>
          <GalleryArrows controls="scene-rail" previousLabel="Fotografía anterior" nextLabel="Fotografía siguiente"
            position={active} count={photos.length} onSeek={showFrame} />
        </div>
      )}
      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-label="Visor de fotografías"
        onClose={() => {
          setIndex(null);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            move(arrowStep(e.key));
          }
        }}
      >
        {current && index !== null && (
          <div className={styles.viewerContent}>
            <button
              autoFocus
              type="button"
              className={styles.close}
              aria-label="Cerrar fotografía"
              onClick={() => dialog.current?.close()}
            >
              <X size={22} />
            </button>
            <div className={styles.viewerPhoto}>
              <ContentImage src={current.src} alt={current.alt} translate={current.original ? "no" : undefined} width={current.width}
                height={current.height} unoptimized />
            </div>
            <div className={styles.viewerControls}>
              <p aria-live="polite">
                <small>
                  {index + 1} / {photos.length}
                </small>{" "}
                {current.original ? <bdi translate="no">{current.caption}</bdi> : current.caption}
              </p>
              <div>
                {current.original && <a className={styles.originalLink} href={current.original} download>Descargar cartel</a>}
                <button
                  type="button"
                  aria-label="Fotografía anterior"
                  onClick={() => move(-1)}
                >
                  <ArrowLeft size={20} />
                </button>
                <button
                  type="button"
                  aria-label="Fotografía siguiente"
                  onClick={() => move(1)}
                >
                  <ArrowRight size={20} />
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
