"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";
import type { ArchivePhoto } from "@/features/editorial/archive";
import styles from "@/features/editorial/editorial.module.css";

export function SceneGallery({ photos }: { photos: ArchivePhoto[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const current = index === null ? null : photos[index];
  useEffect(() => {
    if (index !== null && !dialog.current?.open) dialog.current?.showModal();
  }, [index]);
  function move(step: number) {
    setIndex((i) =>
      i === null ? null : (i + step + photos.length) % photos.length,
    );
  }
  return (
    <>
      <div className={styles.gallery}>
        {photos.map((photo, i) => (
          <figure className={styles.scene} key={photo.src}>
            <a
              className={styles.sceneLink}
              href={photo.src}
              aria-label={"Ampliar fotografía: " + photo.caption}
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
              <Image
                src={photo.src}
                fill
                alt={photo.alt}
                sizes={
                  i === 0
                    ? "(max-width:700px) 94vw, (max-width:1850px) 55vw, 1000px"
                    : "(max-width:700px) 94vw, (max-width:1850px) 46vw, 800px"
                }
                preload={i === 0}
              />
              <span className={styles.expand}>
                <Expand size={17} />
              </span>
            </a>
            <figcaption className={styles.caption}>{photo.caption}</figcaption>
          </figure>
        ))}
      </div>
      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-label="Visor de fotografías del portfolio"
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
            move(e.key === "ArrowLeft" ? -1 : 1);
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
              <Image fill src={current.src} alt={current.alt} sizes="95vw" />
            </div>
            <div className={styles.viewerControls}>
              <p aria-live="polite">
                <small>
                  {index + 1} / {photos.length}
                </small>{" "}
                {current.caption}
              </p>
              <div>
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
    </>
  );
}
