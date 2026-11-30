import Link from "next/link";
import { ContentForm } from "@/components/admin/content-form";
import { requireStaff } from "@/lib/supabase";
export default async function Contents({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; pagina?: string }>;
}) {
  const p = await searchParams,
    kind = p.tipo === "news" ? "news" : "projects",
    page = Math.max(1, parseInt(p.pagina || "1") || 1),
    db = await requireStaff(),
    { data, error, count } = await db
      .from(kind)
      .select("id,title,slug,body,cover_path,status,updated_at", {
        count: "exact",
      })
      .order("updated_at", { ascending: false })
      .range((page - 1) * 25, page * 25 - 1);
  if (error) throw Error("Error al cargar publicaciones.");
  return (
    <>
      <p className="eyebrow">Web pública</p>
      <h1>Contenidos</h1>
      <div className="desk-tools">
        <Link
          className={kind === "projects" ? "darkbutton" : "lightbutton"}
          href="?tipo=projects"
        >
          Proyectos
        </Link>
        <Link
          className={kind === "news" ? "darkbutton" : "lightbutton"}
          href="?tipo=news"
        >
          Novedades
        </Link>
      </div>
      <section className="desk-section">
        <details>
          <summary>
            {kind === "projects" ? "Crear proyecto" : "Crear novedad"}
          </summary>
          <ContentForm key={kind} kind={kind} />
        </details>
      </section>
      {data?.map((e) => (
        <details key={e.id} className="desk-section">
          <summary>
            {e.title} ·{" "}
            {
              {
                draft: "Borrador",
                published: "Publicado",
                archived: "Archivado",
              }[e.status as string]
            }
          </summary>
          <ContentForm entry={e} kind={kind} />
        </details>
      ))}
      <div className="pagination">
        {page > 1 && (
          <Link href={"?tipo=" + kind + "&pagina=" + (page - 1)}>Anterior</Link>
        )}
        {page * 25 < (count || 0) && (
          <Link href={"?tipo=" + kind + "&pagina=" + (page + 1)}>
            Siguiente
          </Link>
        )}
      </div>
    </>
  );
}
