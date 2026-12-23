import Link from "next/link";
import { CookieSettings } from "@/features/measurement/consent";
import { measurementConfig } from "@/features/measurement/config";
import { LanguageSelect } from "@/features/i18n/language-select";
import { requireStaff } from "@/lib/supabase";
import { signOut } from "@/app/(public)/acceso/actions";
// Supabase can be configured at runtime, after the private build is compiled.
export const dynamic = "force-dynamic";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const db = await requireStaff();
  const owner = (await db.rpc("is_owner")).data === true;
  return (
    <div className="adm">
      <aside>
        <Link className="wordmark" href="/">
          andalucía<i>props.</i>
        </Link>
        <nav aria-label="Administración">
          <LanguageSelect />
          {measurementConfig(process.env) && <CookieSettings />}
          {[
            ["Resumen", "/admin"],
            ["Productos", "/admin/productos"],
            ["Categorías", "/admin/categorias"],
            ["Solicitudes", "/admin/solicitudes"],
            ["Calendario del equipo", "/admin/calendario"],
            ["Ventanas emergentes", "/admin/contenidos"],
            ["Cuaderno de identidad", "/admin/identidad"],
            ...(owner ? [["Datos de la empresa", "/admin/ajustes"]] : []),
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
