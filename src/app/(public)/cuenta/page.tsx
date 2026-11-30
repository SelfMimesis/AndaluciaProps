import Link from "next/link";
import { RequestList } from "@/components/rental/list";
import { clientSession } from "@/features/rental/desk";
import { signOut } from "../acceso/actions";
export const metadata = { title: "Mis solicitudes" };
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; estado?: string }>;
}) {
  const { user, db } = await clientSession();
  const { data: staff } = await db.rpc("is_staff");
  return (
    <section className="account-shell">
      <p className="eyebrow">Mi cuenta</p>
      <h1>Mis solicitudes</h1>
      <div className="desk-tools">
        <span>{user.email}</span>
        <form action={signOut}>
          <button className="textlink">Cerrar sesión</button>
        </form>
        {staff && <Link href="/admin">Panel del almacén ↗</Link>}
      </div>
      <RequestList staff={false} params={await searchParams} />
      <Link className="darkbutton" href="/catalogo">
        Elegir piezas del catálogo
      </Link>{" "}
      <Link className="lightbutton" href="/cuenta/visita">
        Pedir cita en el almacén
      </Link>
    </section>
  );
}
