import { requireStaff } from "@/lib/supabase";
import { Categories } from "@/components/admin/categories";
export default async function Page() {
  const { data, error } = await (
    await requireStaff()
  )
    .from("categories")
    .select("id,name,slug,position,parent_id,description,image_path")
    .order("position")
    .order("name");
  if (error) throw Error("Error al leer categorías.");
  return (
    <>
      <h1>Categorías</h1>
      <Categories rows={data} />
    </>
  );
}
