import Link from "next/link";
import { CalendarDays, PackageSearch } from "lucide-react";
import { RequestList } from "@/components/rental/list";
import { clientSession } from "@/features/rental/desk";
import { AccountPanel } from "./account-panel";
import styles from "./account-panel.module.css";
export const metadata = { title: "Mis solicitudes" };
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; estado?: string; contacto?: string }>;
}) {
  const session = await clientSession();
  const params = await searchParams;
  return (
    <AccountPanel current="/cuenta" session={session}>
      <section className={styles.surface} aria-labelledby="account-requests">
        <h2 id="account-requests">Mis solicitudes</h2>
        {params.contacto === "guardado" && <p className={styles.notice} role="status">Datos de contacto guardados.</p>}
        <RequestList staff={false} params={params} />
      </section>
      <section className={styles.newRequest} aria-labelledby="account-new">
        <h2 id="account-new">Nueva solicitud</h2>
        <div className={styles.actions}>
          <Link className="darkbutton" href="/catalogo"><PackageSearch size={18} aria-hidden="true" /><span>Elegir piezas del catálogo</span></Link>
          <Link className="lightbutton" href="/cuenta/visita"><CalendarDays size={18} aria-hidden="true" /><span>Pedir cita en el almacén</span></Link>
        </div>
      </section>
    </AccountPanel>
  );
}
