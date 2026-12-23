"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, X } from "lucide-react";
import { scheduleMovement } from "@/app/(admin)/admin/calendario/actions";
import type { RentalMovement } from "@/features/calendar/model";
import { useLanguage } from "@/features/i18n/client";
import styles from "./movement-time-editor.module.css";

type Props = {
  movement: RentalMovement;
  close: () => void;
  refresh: () => void;
};

export function MovementTimeEditor({ movement, close, refresh }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const language = useLanguage();
  const date = new Intl.DateTimeFormat(language, {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(movement.day + "T12:00:00Z"));

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const time = String(new FormData(e.currentTarget).get("time"));
    setBusy(true);
    setFailed(false);
    try {
      if (await scheduleMovement(movement.source_id, movement.kind, movement.day, time, movement.at_time)) close();
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      refresh();
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="movement-title"
      onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
      <form onSubmit={save}>
        <header className={styles.head}>
          <h2 id="movement-title">{movement.kind === "recogida" ? "Recogida de material" : "Devolución al almacén"}</h2>
          <button type="button" className={styles.close} aria-label="Cerrar editor" onClick={close} disabled={busy}><X size={20} /></button>
        </header>
        <div className={styles.body}>
          <p className={styles.date}><CalendarDays size={17} aria-hidden="true" /><time dateTime={movement.day}>{date}</time></p>
          <label className={styles.field}>
            Hora de Madrid
            <input type="time" name="time" required autoFocus disabled={busy} defaultValue={movement.at_time?.slice(0, 5) ?? ""} />
          </label>
          {failed && <p role="alert">No se pudo guardar la hora. Cierra y vuelve a abrir la cita.</p>}
        </div>
        <div className={styles.actions}>
          {movement.request_id && <Link href={"/admin/solicitudes/" + movement.request_id}>Abrir solicitud <ArrowUpRight size={15} aria-hidden="true" /></Link>}
          <button className={styles.save} disabled={busy}>{busy ? "Guardando…" : "Guardar hora"}</button>
        </div>
      </form>
    </dialog>
  );
}
