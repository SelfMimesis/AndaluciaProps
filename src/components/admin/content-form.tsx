"use client";
import { useEffect, useState, useTransition } from "react";
import { uploadPopupPhoto } from "@/app/(admin)/admin/actions";
import { savePopup } from "@/app/(admin)/admin/contenidos/actions";
import { canonicalPopupPage, popupPages } from "@/features/editorial/popup-pages";
import {
  emptyPopup,
  type Popup,
  type SavedPopup,
} from "@/features/editorial/popup";
import { PopupCard } from "@/components/public/news-popup";
import s from "./popup-editor.module.css";

export function ContentForm({ entry }: { entry?: SavedPopup }) {
  const [item, setItem] = useState<Popup>(entry ?? emptyPopup);
  const [small, setSmall] = useState(false);
  const [message, setMessage] = useState("");
  const [upload, setUpload] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadFailed, setUploadFailed] = useState(false);
  const [localPhoto, setLocalPhoto] = useState("");
  useEffect(
    () => () => {
      if (localPhoto) URL.revokeObjectURL(localPhoto);
    },
    [localPhoto],
  );
  const [busy, start] = useTransition();
  function field<K extends keyof Popup>(key: K, value: Popup[K]) {
    setItem((previous) => ({ ...previous, [key]: value }));
  }
  return (
    <div className={s.editor}>
      <form
        className={s.fields}
        onSubmit={(event) => {
          event.preventDefault();
          if (upload || uploadFailed || busy) return;
          start(async () => {
            setMessage(
              await savePopup(entry?.id ?? "", entry?.updated_at ?? "", item),
            );
          });
        }}
      >
        <fieldset>
          <legend>Presentación</legend>
          <label>
            Página del anuncio emergente
            <select
              value={canonicalPopupPage(item.popup_page)}
              onChange={(e) => field("popup_page", e.target.value)}
            >
              {popupPages.map(([path, label]) => (
                <option key={path} value={path}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Formato
            <select
              value={item.format}
              onChange={(e) =>
                field("format", e.target.value as Popup["format"])
              }
            >
              <option value="modal">Central con desenfoque</option>
              <option value="corner">Esquina inferior derecha</option>
            </select>
          </label>
          <label>
            Fondo
            <select
              value={item.theme}
              onChange={(e) => field("theme", e.target.value as Popup["theme"])}
            >
              <option value="paper">Marfil</option>
              <option value="white">Blanco</option>
              <option value="green">Verde</option>
            </select>
          </label>
        </fieldset>
        <fieldset>
          <legend>Mensaje</legend>
          <label>
            Título
            <input
              required
              maxLength={240}
              value={item.title}
              onChange={(e) => field("title", e.target.value)}
            />
          </label>
          <label>
            Texto
            <textarea
              rows={3}
              maxLength={20000}
              value={item.body}
              onChange={(e) => field("body", e.target.value)}
            />
          </label>
          <label>
            Fotografía
            <input
              type="file"
              accept="image/gif,.gif,image/jpeg,image/png,image/webp,image/avif,.heic,.heif"
              disabled={upload || busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                e.target.value = "";
                setLocalPhoto(URL.createObjectURL(file));
                setUpload(true);
                setUploadFailed(false);
                setUploadMessage("Subiendo fotografía…");
                try {
                  const data = new FormData();
                  data.set("file", file);
                  const result = await uploadPopupPhoto(data);
                  setUploadFailed(!result.path);
                  if (result.path) field("cover_path", result.path);
                  setUploadMessage(
                    result.error || "Fotografía lista para guardar.",
                  );
                } catch {
                  setUploadFailed(true);
                  setUploadMessage("No se pudo subir la fotografía.");
                } finally {
                  setLocalPhoto("");
                  setUpload(false);
                }
              }}
            />
          </label>
          {item.cover_path && (
            <button
              className="textlink"
              type="button"
              onClick={() => field("cover_path", null)}
            >
              Quitar portada
            </button>
          )}
          {uploadMessage && (
            <small role={uploadFailed ? "alert" : "status"}>
              {uploadMessage}
            </small>
          )}
          {uploadFailed && (
            <button
              className="textlink"
              type="button"
              onClick={() => {
                setUploadFailed(false);
                setUploadMessage("");
              }}
            >
              Descartar esta subida
            </button>
          )}
          {item.cover_path && (
            <label>
              Disposición de la foto
              <select
                value={item.photo_position}
                onChange={(e) =>
                  field(
                    "photo_position",
                    e.target.value as Popup["photo_position"],
                  )
                }
              >
                <option value="left">Izquierda</option>
                <option value="right">Derecha</option>
                <option value="top">Arriba</option>
                <option value="bottom">Abajo</option>
              </select>
            </label>
          )}
        </fieldset>
        <fieldset>
          <legend>Enlace y boletín</legend>
          <label>
            Texto del botón
            <input
              maxLength={70}
              value={item.link_label}
              required={!!item.link_url}
              onChange={(e) => field("link_label", e.target.value)}
            />
          </label>
          <label>
            Destino del enlace
            <input
              placeholder="/catalogo"
              maxLength={2048}
              required={!!item.link_label}
              value={item.link_url}
              onChange={(e) => field("link_url", e.target.value)}
            />
          </label>
          <label className={s.check}>
            <input
              type="checkbox"
              checked={item.newsletter}
              onChange={(e) => field("newsletter", e.target.checked)}
            />{" "}
            Incluir suscripción al boletín
          </label>
        </fieldset>
        <fieldset>
          <legend>Publicación</legend>
          <label>
            Estado
            <select
              value={item.status}
              onChange={(e) =>
                field("status", e.target.value as Popup["status"])
              }
            >
              <option value="draft">Borrador</option>
              <option value="published">Publicado</option>
              <option value="archived">Archivado</option>
            </select>
          </label>
          <button
            disabled={busy || upload || uploadFailed}
            className="darkbutton"
          >
            Guardar ventana
          </button>
          {message && <p role="alert">{message}</p>}
        </fieldset>
      </form>
      <section className={s.preview} aria-label="Vista previa">
        <header>
          <h2>Vista previa</h2>
          <button
            className="textlink"
            type="button"
            aria-pressed={small}
            onClick={() => setSmall(!small)}
          >
            {small ? "Ver escritorio" : "Ver móvil"}
          </button>
        </header>
        <div
          className={s.viewport}
          data-small={small}
          data-format={item.format}
        >
          <div className={s.scene} aria-hidden="true">
            <span className="wordmark">
              andalucía<i>props.</i>
            </span>
          </div>
          <div className={s.overlay}>
            <div className={s.example} inert>
              <PopupCard item={item} previewPhoto={localPhoto} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
