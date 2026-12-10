import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase";
import {
  blankProduct,
  type ProductInput,
} from "@/features/catalog/editor-schema";
import { Editor } from "@/components/admin/editor";
import { groupClassifications } from "@/features/catalog/classification";
export default async function ProductEditor({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ duplicar?: string }>;
}) {
  const { id } = await params;
  const copy = (await searchParams).duplicar === "1";
  const db = await requireStaff();
  const { data: categories, error } = await db
    .from("categories")
    .select("id,name")
    .order("name");
  if (error) throw Error("Error al cargar categorías");
  let initial: ProductInput = { ...blankProduct };
  let log: { action: string; created_at: string }[] = [];
  if (id !== "nuevo") {
    if (!z.uuid().safeParse(id).success) notFound();
    const result = await db
      .from("products")
      .select(
        "*, inventory(quantity,verified,location,notes), product_images(storage_path,alt,position), product_categories(category_id),product_attributes(attribute_values(value,attributes(name)))",
      )
      .eq("id", id)
      .maybeSingle();
    if (result.error) throw Error("Error al leer la ficha.");
    if (!result.data) notFound();
    const p = result.data;
    const parse = z
      .object({
        name: z.string(),
        sku: z.string().nullable(),
        slug: z.string(),
        updated_at: z.string(),
        status: z.enum(["draft", "published", "archived"]),
        description: z.string().nullable(),
        tags: z.array(z.string()),
        inventory: z
          .object({
            quantity: z.number().nullable(),
            verified: z.boolean(),
            location: z.string().nullable(),
            notes: z.string().nullable(),
          })
          .nullable(),
        product_images: z.array(
          z.object({
            storage_path: z.string(),
            alt: z.string().nullable(),
            position: z.number(),
          }),
        ),
        product_categories: z.array(z.object({ category_id: z.string() })),
        product_attributes: z.array(
          z.object({
            attribute_values: z.object({
              value: z.string(),
              attributes: z.object({ name: z.string() }),
            }),
          }),
        ),
      })
      .parse(p);
    const attrs: Record<string, string[]> = {};
    parse.product_attributes.forEach(({ attribute_values: v }) =>
      (attrs[v.attributes.name] ??= []).push(v.value),
    );
    initial = {
      ...blankProduct,
      id: copy ? null : id,
      updated_at: copy ? null : parse.updated_at,
      name: parse.name + (copy ? " (copia)" : ""),
      sku: copy ? "" : parse.sku || "",
      slug: copy ? "" : parse.slug,
      status: copy ? "draft" : parse.status,
      description: parse.description || "",
      tags: parse.tags,
      categories: parse.product_categories.map((c) => c.category_id),
      attributes: groupClassifications(attrs),
      quantity: copy ? null : (parse.inventory?.quantity ?? null),
      verified: !copy && !!parse.inventory?.verified,
      location: parse.inventory?.location || "",
      notes: parse.inventory?.notes || "",
      images: parse.product_images
        .sort((a, b) => a.position - b.position)
        .map((i) => ({ path: i.storage_path, alt: i.alt || "" })),
    };
    if (!copy) {
      const r = await db
        .from("audit_logs")
        .select("action,created_at")
        .eq("entity", "products")
        .eq("entity_id", id)
        .order("created_at", { ascending: false })
        .limit(15);
      if (r.error) throw Error("Error al leer el historial");
      log = r.data;
    }
  }
  return (
    <>
      <h1>
        {id === "nuevo"
          ? "Nuevo producto"
          : copy
            ? "Duplicar producto"
            : "Editar producto"}
      </h1>
      {id !== "nuevo" && !copy && (
        <Link className="textlink" href={"/admin/calendario?pieza=" + id}>
          Ver fechas de alquiler de esta pieza ↗
        </Link>
      )}
      <Editor initial={initial} categories={categories} />
      {log.length > 0 && (
        <details>
          <summary>Historial de modificaciones</summary>
          <ul>
            {log.map((l, i) => (
              <li key={i}>
                {l.created_at} · {l.action}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
