import { cache } from "react";
import { configured, database } from "@/lib/supabase";
import data from "../../../data/sample.json";
export const featuredCategories = cache(async () => {
  if (!configured)
    return Object.entries(data.categoryImages).map(([name, image]) => ({
      name,
      src: image.src,
      alt: image.alt,
    }));
  const { data: rows, error } = await (
    await database()
  )
    .from("categories")
    .select("name,image_path")
    .is("parent_id", null)
    .order("position")
    .order("name")
    .limit(4);
  if (error) throw Error("Error al leer las categorías destacadas.");
  return rows.map((c) => ({
    name: String(c.name),
    src: c.image_path ? "/media/" + c.image_path : null,
    alt: String(c.name),
  }));
});
