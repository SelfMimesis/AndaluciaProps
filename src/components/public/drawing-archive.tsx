"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Maximize2, Plus, X } from "lucide-react";
import type { DepartmentPhoto } from "@/features/editorial/departments";
import { ContentImage } from "./content-image";
import styles from "./department-page.module.css";

type Sheet = { title: string; photo: DepartmentPhoto };

export function DrawingArchive({ sheets }: { sheets: Sheet[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = index === null ? null : sheets[index];
  useEffect(() => {
    if (index !== null && !dialog.current?.open) dialog.current?.showModal();
  }, [index]);
  function move(delta: number) {
    setIndex(i => i === null ? null : (i + delta + sheets.length) % sheets.length);
  }
  function tile(sheet: Sheet, i: number) {
    return <a key={sheet.photo.src} href={sheet.photo.src} className={styles.tile} aria-haspopup="dialog"
      onClick={e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        e.preventDefault();
        e.currentTarget.focus({ preventScroll: true });
        setIndex(i);
      }}>
      <div className={styles.thumb}><ContentImage src={sheet.photo.src} alt="" width={sheet.photo.width} height={sheet.photo.height}
        sizes="(max-width: 760px) 45vw, 23vw" /><Maximize2 size={15} aria-hidden="true" /></div>
      <span className={styles.sheetName}><small aria-hidden="true">{String(i + 1).padStart(2, "0")}</small>{sheet.title}</span>
    </a>;
  }
  return <section className={styles.archive} id="archivo-caballe" aria-labelledby="archivo-titulo">
    <div className={styles.archiveHeading}><h2 id="archivo-titulo">Archivo de Caballé</h2><span>12 láminas</span></div>
    <div className={styles.tiles}>{sheets.slice(0, 4).map(tile)}</div>
    <details className={styles.moreSheets}>
      <summary><span className={styles.whenClosed}>Ver todas las láminas</span><span className={styles.whenOpen}>Recoger el archivo</span><Plus size={20} aria-hidden="true" /></summary>
      <div className={styles.tiles}>{sheets.slice(4).map((sheet, i) => tile(sheet, i + 4))}</div>
    </details>
    <dialog ref={dialog} className={styles.viewer} aria-labelledby="lamina-titulo" onClose={() => setIndex(null)}
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      onKeyDown={e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        move((e.key === "ArrowRight") !== (document.documentElement.dir === "rtl") ? 1 : -1);
      }}>
      {current && index !== null && <div className={styles.viewerInner}>
        <button type="button" className={styles.close} aria-label="Cerrar" onClick={() => dialog.current?.close()}><X /></button>
        <ContentImage src={current.photo.src} alt={current.photo.alt} width={current.photo.width} height={current.photo.height}
          sizes="(max-width: 760px) 96vw, 90vw" />
        <div className={styles.viewerFoot}><bdi>{index + 1} / {sheets.length}</bdi><p id="lamina-titulo">{current.title}</p>
          <button type="button" aria-label="Lámina anterior" onClick={() => move(-1)}><ArrowLeft /></button>
          <button type="button" aria-label="Lámina siguiente" onClick={() => move(1)}><ArrowRight /></button>
        </div>
      </div>}
    </dialog>
  </section>;
}
