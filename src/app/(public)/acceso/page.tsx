import Link from "next/link";
import { SignIn } from "@/components/public/sign-in";
import { configured } from "@/lib/supabase";
export const metadata = { title: "Acceso" };
export default async function Access({
  searchParams,
}: {
  searchParams: Promise<{
    panel?: string;
    denegado?: string;
    alta?: string;
    next?: string;
  }>;
}) {
  const p = await searchParams,
    staff = !!(p.panel || p.denegado),
    register = !staff && p.alta === "1",
    next =
      p.next === "seleccion"
        ? "seleccion"
        : p.next === "visita"
          ? "visita"
          : "cuenta";
  return (
    <section className="login">
      <p className="eyebrow">
        {staff ? "Almacén de Utrera" : "Área de cliente"}
      </p>
      <h1>
        {staff ? "Acceso al panel" : register ? "Crear cuenta" : "Mi cuenta"}
      </h1>
      {p.denegado && (
        <p className="notice">Esta cuenta carece de permisos para el panel.</p>
      )}
      {!staff && (
        <p className="desk-muted">
          {next === "seleccion"
            ? "Tu selección seguirá guardada cuando vuelvas."
            : "Consulta tus solicitudes, presupuestos y conversaciones con el equipo."}
        </p>
      )}
      {configured ? (
        <SignIn
          key={String(register) + String(staff)}
          staff={staff}
          register={register}
          next={next}
          inbox={process.env.AP_LOCAL_INBOX}
        />
      ) : (
        <p className="notice">
          Abre iniciar.cmd para arrancar el almacén local y el servicio de
          cuentas.
        </p>
      )}
      {staff && process.env.AP_LOCAL_INBOX && (
        <details className="notice">
          <summary>Primer acceso del administrador en este equipo</summary>
          <p>
            Abre configurar-administrador.cmd en la carpeta del proyecto y elige
            tu correo y contraseña. Después podrás gestionar el almacén desde
            este panel.
          </p>
        </details>
      )}
      <Link className="textlink" href={staff ? "/cuenta" : "/admin"}>
        {staff ? "Ir a mi cuenta de cliente" : "Acceso del equipo"}
      </Link>
    </section>
  );
}
