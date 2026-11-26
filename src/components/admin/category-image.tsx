"use client";
import { useState } from "react";
import Image from "next/image";
import { uploadPhoto } from "@/app/(admin)/admin/actions";
export function CategoryImage({ initial }: { initial: string | null }) {
  const [path, set] = useState(initial || ""),
    [message, note] = useState("");
  return (
    <div className="stack">
      <input type="hidden" value={path} name="image_path" />
      {path && (
        <div className="actions">
          <Image
            unoptimized
            src={"/media/" + path}
            alt="Fotografía de categoría"
            width={130}
            height={85}
          />
          <button type="button" onClick={() => set("")}>
            Quitar imagen
          </button>
        </div>
      )}
      <label>
        Fotografía de categoría
        <input
          type="file"
          accept="image/jpeg,image/png,image/avif,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            note("Subiendo…");
            const form = new FormData();
            form.set("file", file);
            try {
              const result = await uploadPhoto(form);
              if (result.path) {
                set(result.path);
                note("Imagen lista. Guarda la categoría.");
              } else note(result.error || "Error al subir.");
            } catch {
              note("Error de conexión.");
            }
          }}
        />
      </label>
      <small role="status">{message}</small>
    </div>
  );
}
