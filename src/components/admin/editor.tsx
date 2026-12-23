"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { saveProduct } from "@/app/(admin)/admin/actions";
import { attributeValues } from "@/features/catalog/model";
import { filmGenre, stylePeriod } from "@/features/catalog/classification";
import {
  editorialSlug,
  type ProductInput,
} from "@/features/catalog/editor-schema";
export function Editor({
  initial,
  categories,
}: {
  initial: ProductInput;
  categories: { id: string; name: string }[];
}) {
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { isSubmitting },
  } = useForm<ProductInput>({ defaultValues: initial });
  const [images, photo] = useState(initial.images),
    [message, note] = useState(""),
    [uploading, upload] = useState(false);
  const [attrs, attributes] = useState(
    Object.entries(initial.attributes)
      .filter(([name]) => !["Material", "Color", stylePeriod, filmGenre].includes(name))
      .map(([k, v]) => k + " = " + v.join(", "))
      .join("\n"),
  );
  const [colors, setColors] = useState(
    (initial.attributes.Color || []).join(", "),
  );
  const [materials, setMaterials] = useState(
    (initial.attributes.Material || []).join(", "),
  );
  const [styles, setStyles] = useState((initial.attributes[stylePeriod] || []).join(", "));
  const [genres, setGenres] = useState((initial.attributes[filmGenre] || []).join(", "));
  const router = useRouter();
  function move(from: number, to: number) {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    next.splice(to, 0, next.splice(from, 1)[0]);
    photo(next);
  }
  return (
    <form
      className="stack"
      onSubmit={handleSubmit(async (v) => {
        const mapped: Record<string, string[]> = {};
        for (const line of attrs.split("\n").filter((s) => s.trim())) {
          const n = line.indexOf("=");
          if (n < 1 || !line.slice(n + 1).trim()) {
            note("Usa Nombre = valor en cada línea de atributos.");
            return;
          }
          mapped[line.slice(0, n).trim()] = line
            .slice(n + 1)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        }
        for (const [key, value] of [
          ["Color", colors],
          ["Material", materials],
          [stylePeriod, styles],
          [filmGenre, genres],
        ]) {
          const list = attributeValues(value.replace(/[،，、]/g, ","));
          if (list.length)
            mapped[key] = [...new Set([...(mapped[key] || []), ...list])];
        }
        try {
          const r = await saveProduct({
            ...v,
            images,
            attributes: mapped,
            categories: Array.isArray(v.categories) ? v.categories : [],
          });
          if (r.error) {
            note(r.error);
            return;
          }
          router.push("/admin/productos");
          router.refresh();
        } catch {
          note("Error de conexión al guardar.");
        }
      })}
    >
      <label>
        Nombre
        <input
          required
          maxLength={240}
          {...register("name", {
            onBlur: (e) => {
              if (!getValues("slug"))
                setValue("slug", editorialSlug(e.target.value));
            },
          })}
        />
      </label>
      <div className="fields">
        <label>
          Slug de la ficha
          <input
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            {...register("slug")}
          />
        </label>
        <label>
          Referencia
          <input {...register("sku")} />
        </label>
        <label>
          Estado
          <select {...register("status")}>
            <option value="draft">Borrador</option>
            <option value="published">Publicado</option>
            <option value="archived">Archivado</option>
          </select>
        </label>
      </div>
      <label>
        Descripción pública
        <textarea {...register("description")} />
      </label>
      <fieldset>
        <legend>Categorías</legend>
        {categories.map((c) => (
          <label className="checklabel" key={c.id}>
            <input type="checkbox" value={c.id} {...register("categories")} />
            {c.name}
          </label>
        ))}
      </fieldset>
      <div className="fields">
        <label>
          Colores del catálogo
          <input
            value={colors}
            onChange={(e) => setColors(e.target.value)}
            placeholder="Verde, marrón"
          />
        </label>
        <label>
          Materiales del catálogo
          <input
            value={materials}
            onChange={(e) => setMaterials(e.target.value)}
            placeholder="Madera, metal"
          />
        </label>
      </div>
      <label>
        {stylePeriod}
        <input value={styles} onChange={e => setStyles(e.target.value)} placeholder="Art Déco, Victoriano" />
      </label>
      <label>
        {filmGenre}
        <input value={genres} onChange={e => setGenres(e.target.value)} placeholder="Drama, Comedia" />
        <small>Separa los géneros por comas.</small>
      </label>
      <label>
        Otros atributos{" "}
        <small>Una línea por atributo. Por ejemplo, Acabado = Mate</small>
        <textarea value={attrs} onChange={(e) => attributes(e.target.value)} />
      </label>
      <label>
        Etiquetas separadas por comas
        <input
          defaultValue={initial.tags.join(", ")}
          onChange={(e) =>
            setValue(
              "tags",
              e.target.value
                .split(",")
                .map((v) => v.trim())
                .filter(Boolean),
            )
          }
        />
      </label>
      <fieldset>
        <legend>Fotografías</legend>
        <label>
          Subir fotografías
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={uploading || isSubmitting}
            onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              e.target.value = "";
              upload(true);
              note("");
              const errors: string[] = [];
              const known = new Set(images.map(image => image.path));
              try {
                for (const f of files) {
                  try {
                    const response = await fetch("/api/catalogo/fotografias", {
                      method: "POST", headers: { "X-Catalog-Upload": "1" }, body: f, redirect: "manual",
                    });
                    if (response.type === "opaqueredirect" || response.status === 401 || response.status === 403) {
                      errors.push("Vuelve a iniciar sesión en el panel para subir fotografías.");
                      break;
                    }
                    const result = await response.json();
                    if (!response.ok || !result.path) {
                      errors.push(f.name + " · " + (result.error || "Error de subida."));
                    } else if (known.has(result.path)) {
                      errors.push(f.name + " · Esta fotografía ya está en la galería.");
                    } else {
                      known.add(result.path);
                      photo(old => [...old, { path: result.path, alt: "" }]);
                    }
                  } catch {
                    errors.push(f.name + " · La subida se ha interrumpido.");
                  }
                }
                note(errors.join(" "));
              } finally {
                upload(false);
              }
            }}
          />
        </label>
        {images.map((i, n) => (
          <div
            key={i.path}
            className="photoeditor"
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/plain", String(n))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const index = Number(e.dataTransfer.getData("text/plain"));
              if (
                Number.isInteger(index) &&
                index >= 0 &&
                index < images.length
              )
                move(index, n);
            }}
          >
            <Image
              unoptimized
              src={"/media/" + i.path}
              alt=""
              width={52}
              height={45}
            />
            <span>{n === 0 ? "Principal" : n + 1}</span>
            <input
              aria-label={"Texto alternativo " + (n + 1)}
              value={i.alt}
              onChange={(e) =>
                photo(
                  images.map((p, j) =>
                    j === n ? { ...p, alt: e.target.value } : p,
                  ),
                )
              }
            />
            <button
              type="button"
              aria-label="Mover antes"
              onClick={() => move(n, n - 1)}
            >
              ↑
            </button>
            <button
              type="button"
              aria-label="Mover después"
              onClick={() => move(n, n + 1)}
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => photo(images.filter((_, j) => j !== n))}
            >
              Quitar
            </button>
          </div>
        ))}
      </fieldset>
      <fieldset className="stack">
        <legend>Datos internos del almacén</legend>
        <div className="fields">
          <label>
            Unidades inventariadas
            <input
              type="number"
              min="0"
              {...register("quantity", {
                setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
              })}
            />
          </label>
          <label>
            Ubicación física
            <input {...register("location")} />
          </label>
        </div>
        <label>
          <span className="checklabel">
            <input type="checkbox" {...register("verified")} />
            Existencias verificadas para el calendario público
          </span>
          <small>
            Marca esta opción después del recuento físico para que el calendario
            calcule las unidades libres. Hasta entonces, la pieza aparece disponible
            para solicitar una unidad en fechas libres.
          </small>
        </label>
        <label>
          Notas internas
          <textarea {...register("notes")} />
        </label>
      </fieldset>
      <Button disabled={isSubmitting || uploading}>
        {uploading ? "Subiendo imágenes…" : "Guardar producto"}
      </Button>
      <p aria-live="polite">{message}</p>
    </form>
  );
}
