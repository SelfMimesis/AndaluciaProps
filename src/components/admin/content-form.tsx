"use client";
import { useState, useActionState } from "react";
import { uploadPhoto } from "@/app/(admin)/admin/actions";
import { saveContent } from "@/app/(admin)/admin/contenidos/actions";
export type Entry = {
  id: string;
  title: string;
  slug: string;
  body: string | null;
  cover_path: string | null;
  updated_at: string;
  status: string;
};
export function ContentForm({
  entry,
  kind,
}: {
  entry?: Entry;
  kind: "news" | "projects";
}) {
  const [cover, setCover] = useState(entry?.cover_path || ""),
    [imageMsg, setMsg] = useState(""),
    [upload, wait] = useState(false),
    [msg, action, busy] = useActionState(saveContent, "");
  return (
    <form className="stack" action={action}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={entry?.id || ""} />
      <input type="hidden" name="version" value={entry?.updated_at || ""} />
      <label>
        Título
        <input
          name="title"
          required
          maxLength={240}
          defaultValue={entry?.title}
        />
      </label>
      <label>
        Identificador de URL
        <input
          name="slug"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          defaultValue={entry?.slug}
        />
      </label>
      <label>
        Texto
        <textarea
          name="body"
          rows={4}
          maxLength={20000}
          defaultValue={entry?.body || ""}
        />
      </label>
      <input type="hidden" name="cover_path" value={cover} />
      <label>
        Fotografía de portada
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            wait(true);
            try {
              const f = new FormData();
              f.set("file", file);
              const result = await uploadPhoto(f);
              if (result.path) setCover(result.path);
              setMsg(result.error || "Fotografía lista para guardar.");
            } catch {
              setMsg("No se pudo subir la fotografía.");
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      {cover && (
        <button type="button" className="textlink" onClick={() => setCover("")}>
          Quitar portada
        </button>
      )}
      <small role="status">{imageMsg}</small>
      <label>
        Estado
        <select name="status" defaultValue={entry?.status || "draft"}>
          <option value="draft">Borrador</option>
          <option value="published">Publicado</option>
          <option value="archived">Archivado</option>
        </select>
      </label>
      <button className="darkbutton" disabled={busy || upload}>
        Guardar publicación
      </button>
      <p role="status">{msg}</p>
    </form>
  );
}
