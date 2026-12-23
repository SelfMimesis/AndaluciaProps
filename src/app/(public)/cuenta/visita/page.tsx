import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { clientSession, today } from "@/features/rental/desk";
import { VisitForm } from "@/components/rental/visit";
import styles from "../account-panel.module.css";
export default async function Visit() {
  await clientSession("visita");
  return (
    <section className="account-shell">
      <Link className={styles.returnLink} href="/cuenta"><ChevronLeft size={16} aria-hidden="true" /><span>Mis solicitudes</span></Link>
      <p className="eyebrow">Almacén de Utrera</p>
      <h1>Pedir una cita</h1>
      <p>
        Elige el día y la hora para visitar el almacén. Podrás consultar la confirmación en tu cuenta.
      </p>
      <VisitForm min={today()} />
    </section>
  );
}
