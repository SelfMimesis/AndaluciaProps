"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { removePublishedPopup } from "@/app/(admin)/admin/contenidos/actions";
import { useLanguage } from "@/features/i18n/client";
import { interfaceText } from "@/features/i18n/interface";
import s from "./popup-editor.module.css";

export function RemovePopup({ id, version, title }: { id: string; version: string; title: string }) {
  const language = useLanguage();
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const translate = (text: string) => language === "es" ? text : interfaceText(text, language) ?? text;
  const label = translate("Borrar ventana");
  return <>
    <button className={s.remove} type="button" disabled={pending}
      aria-label={label + " · " + title} title={label}
      onClick={() => {
        if (!window.confirm(translate("¿Borrar esta ventana publicada?") + "\n" + title)) return;
        start(async () => {
          try { setFailed(!await removePublishedPopup(id, version)); }
          catch { setFailed(true); }
        });
      }}><X size={15} aria-hidden="true" /></button>
    {failed && <small role="alert">No se pudo borrar. Actualiza el panel.</small>}
  </>;
}
