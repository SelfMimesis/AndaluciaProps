"use client";
import { useActionState, useState } from "react";
import { saveCategory } from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import { CategoryImage } from "./category-image";
type Category = {
  image_path: string | null;
  id: string;
  name: string;
  slug: string;
  position: number;
  parent_id: string | null;
  description: string | null;
};
export function Categories({ rows }: { rows: Category[] }) {
  const [id, choose] = useState("");
  const row = rows.find((r) => r.id === id);
  const [message, act, busy] = useActionState(saveCategory, "");
  return (
    <div className="stack">
      <label>
        Categoría que quieres editar
        <select value={id} onChange={(e) => choose(e.target.value)}>
          <option value="">Crear categoría</option>
          {rows.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      <form className="stack" action={act} key={row?.id || "new"}>
        <input type="hidden" name="id" value={id} />
        <label>
          Nombre
          <input required name="name" defaultValue={row?.name} />
        </label>
        <label>
          Slug
          <input required name="slug" defaultValue={row?.slug} />
        </label>
        <label>
          Categoría superior
          <select name="parent" defaultValue={row?.parent_id || ""}>
            <option value="">Raíz</option>
            {rows
              .filter((r) => r.id !== id)
              .map((r) => (
                <option value={r.id} key={r.id}>
                  {r.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Posición
          <input
            type="number"
            name="position"
            defaultValue={row?.position ?? 0}
          />
        </label>
        <label>
          Descripción
          <textarea name="description" defaultValue={row?.description || ""} />
        </label>
        <CategoryImage initial={row?.image_path || null} />
        <Button disabled={busy}>Guardar categoría</Button>
        <p role="status">{message}</p>
      </form>
    </div>
  );
}
