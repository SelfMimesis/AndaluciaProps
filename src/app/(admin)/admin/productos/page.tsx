import Link from "next/link";
import { requireStaff } from "@/lib/supabase";
import { ProductsTable } from "@/components/admin/products-table";
export default async function Products({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; q?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Math.min(100000, Number(params.pagina) || 1));
  const db = await requireStaff();
  const owner = (await db.rpc("is_owner")).data === true;
  let q = db
    .from("products")
    .select("id,name,sku,status", { count: "exact" })
    .order("name")
    .order("id")
    .range((page - 1) * 40, page * 40 - 1);
  if (params.q) q = q.ilike("name", "%" + params.q.slice(0, 120) + "%");
  const { data, error, count } = await q;
  if (error) throw Error("Error al cargar productos.");
  const paging = (p: number) =>
    "?" + new URLSearchParams({ pagina: String(p), q: params.q || "" });
  return (
    <>
      <h1>Productos</h1>
      <div className="actions">
        <Link className="darkbutton" href="/admin/productos/nuevo">
          Crear producto
        </Link>
        {owner && <a download className="textlink" href="/admin/productos/exportar">
          Exportar CSV
        </a>}
        <Link href="/admin/productos/importar" className="textlink">
          Importar CSV
        </Link>
      </div>
      <form className="fields">
        <label>
          Buscar por nombre
          <input name="q" defaultValue={params.q} />
        </label>
        <button className="lightbutton">Buscar</button>
      </form>
      <ProductsTable rows={data} />
      <div className="pagination">
        {page > 1 && <Link href={paging(page - 1)}>Anterior</Link>}
        <span>{count} productos</span>
        {(count || 0) > page * 40 && (
          <Link href={paging(page + 1)}>Siguiente</Link>
        )}
      </div>
    </>
  );
}
