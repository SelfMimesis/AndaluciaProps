"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { popupForPage } from "@/features/editorial/popup-pages";
import Image from "next/image";
import { X } from "lucide-react";
import { subscribePopup } from "@/features/editorial/subscribe";
import type { Popup, SavedPopup } from "@/features/editorial/popup";
import s from "./news-popup.module.css";

function Newsletter({ id, preview }: { id?: string; preview: boolean }) {
  const [message, action, busy] = useActionState(
    subscribePopup.bind(null, id || ""),
    "",
  );
  if (message === "Gracias por suscribirte.")
    return <p role="status">{message}</p>;
  return (
    <form
      className={s.signup}
      data-clarity-mask="true"
      action={preview ? undefined : action}
      onSubmit={preview ? (e) => e.preventDefault() : undefined}
    >
      <input
        type="email"
        name="email"
        autoComplete="email"
        required
        maxLength={254}
        aria-label="Correo electrónico"
        placeholder="Tu correo electrónico"
      />
      <label>
        <input type="checkbox" name="consent" required />{" "}
        <span>
          Quiero recibir el boletín.{" "}
          <a href="/privacidad" tabIndex={preview ? -1 : undefined}>
            Privacidad
          </a>
        </span>
      </label>
      <button disabled={busy} className={s.cta}>
        Suscribirme
      </button>
      {message && <small role="status">{message}</small>}
    </form>
  );
}
export function PopupCard({
  item,
  previewPhoto,
  id,
  onClose,
}: {
  item: Popup;
  previewPhoto?: string;
  id?: string;
  onClose?: () => void;
}) {
  const preview = !onClose;
  const photo =
    (preview && previewPhoto) ||
    (item.cover_path && "/media/" + item.cover_path);
  return (
    <div
      className={s.card}
      data-theme={item.theme}
      data-format={item.format}
      data-photo={!!photo}
      data-position={item.photo_position}
    >
      {photo && (
        <Image
          className={s.photo}
          src={photo}
          width={600}
          height={540}
          unoptimized
          loading="eager"
          alt=""
        />
      )}
      <div className={s.copy}>
        <button
          type="button"
          className={s.close}
          aria-label="Cerrar anuncio"
          onClick={onClose}
        >
          <X size={18} />
        </button>
        <h2 id={preview ? undefined : "popup-title"}>
          {item.title || "Título de la ventana"}
        </h2>
        {item.body && <p>{item.body}</p>}
        {item.newsletter && <Newsletter id={id} preview={preview} />}
        {item.link_label &&
          (preview ? (
            <span className={s.cta}>{item.link_label}</span>
          ) : (
            <a className={s.cta} href={item.link_url}>
              {item.link_label}
            </a>
          ))}
      </div>
    </div>
  );
}
export function PageAnnouncement({ news }: { news: SavedPopup[] }) {
  const path = usePathname();
  const match = popupForPage(news, path);
  return match ? (
    <Announcement key={match.id + match.updated_at} item={match} />
  ) : null;
}
function Announcement({ item }: { item: SavedPopup }) {
  const [visible, setVisible] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const dismissed = useRef(false);
  const edition = item.id + "/" + item.updated_at;
  const key = "ap-news-popup" + item.id;
  useEffect(() => {
    try {
      if (sessionStorage.getItem(key) === edition) return;
    } catch {}
    function sync() {
      const blocked = document.querySelector(
        "#cookie-heading,#mobile-navigation,dialog[open]:not([data-popup])",
      );
      setVisible(!dismissed.current && !blocked);
    }
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["open"],
    });
    return () => observer.disconnect();
  }, [key, edition]);
  useEffect(() => {
    const node = dialog.current;
    if (!visible || !node) return;
    node.showModal();
    return () => node.close();
  }, [visible]);
  function close() {
    dismissed.current = true;
    setVisible(false);
    try {
      sessionStorage.setItem(key, edition);
    } catch {}
  }
  if (!visible) return null;
  const card = <PopupCard item={item} id={item.id} onClose={close} />;
  if (item.format === "corner")
    return (
      <aside
        className={s.corner}
        aria-labelledby="popup-title"
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
        }}
      >
        {card}
      </aside>
    );
  return (
    <dialog
      data-popup=""
      ref={dialog}
      className={s.modal}
      aria-labelledby="popup-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {card}
    </dialog>
  );
}
