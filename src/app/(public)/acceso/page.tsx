import Link from "next/link";
import { SignIn } from "@/components/public/sign-in";
import { configured } from "@/lib/supabase";
export const metadata = { title: "Acceso" };
export default async function Access({
  searchParams,
}: {
  searchParams: Promise<{ panel?: string; denegado?: string }>;
}) {
  const p = await searchParams;
  const staff = !!(p.panel || p.denegado);
  return (
    <section className="login">
      <p className="eyebrow">ÁREA PRIVADA</p>
      <h1>{staff ? "Acceso al panel" : "Verifica tu correo"}</h1>
      {p.denegado && (
        <p className="notice">Tu cuenta carece de permisos para el panel.</p>
      )}
      {configured ? (
        <SignIn staff={staff} />
      ) : (
        <p className="notice">
          Este entorno local muestra el catálogo de muestra. El acceso privado
          estará disponible al conectar Supabase.
        </p>
      )}
      <Link className="textlink" href={staff ? "/catalogo" : "/acceso?panel=1"}>
        {staff ? "Volver al catálogo" : "Acceso del equipo"}
      </Link>
    </section>
  );
}
