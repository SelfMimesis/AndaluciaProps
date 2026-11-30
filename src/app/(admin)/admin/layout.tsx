import Link from "next/link";
import { requireStaff } from "@/lib/supabase";
import { signOut } from "@/app/(public)/acceso/actions";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireStaff();
  return (
    <div className="adm">
      <aside>
        <Link className="wordmark" href="/">
          andalucía<i>props.</i>
        </Link>
        <nav aria-label="Administración">
          {[
            ["Resumen", "/admin"],
            ["Productos", "/admin/productos"],
            ["Categorías", "/admin/categorias"],
            ["Solicitudes", "/admin/solicitudes"],
            ["Agenda de alquileres", "/admin/alquileres"],
            ["Descuentos", "/admin/descuentos"],
            ["Contenidos", "/admin/contenidos"],
            ["Datos de la empresa", "/admin/ajustes"],
          ].map(([name, url]) => (
            <Link key={url} href={url}>
              {name}
            </Link>
          ))}
        </nav>
        <form action={signOut}>
          <button>Cerrar sesión</button>
        </form>
      </aside>
      <main className="adminbody" id="contenido">
        {children}
      </main>
    </div>
  );
}
