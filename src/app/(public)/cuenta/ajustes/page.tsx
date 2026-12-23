import { clientSession } from "@/features/rental/desk";
import { AccountPanel } from "../account-panel";
import { ContactForm } from "./forms";
import styles from "../account-panel.module.css";

export const metadata = { title: "Datos de contacto" };

export default async function AccountSettings() {
  const session = await clientSession();
  const { data: contact, error } = await session.db.from("customers")
    .select("name, company, mobile").eq("user_id", session.user.id).maybeSingle();

  return <AccountPanel current="/cuenta/ajustes" session={session}>
    <section className={styles.surface} aria-labelledby="account-contact">
      <h2 id="account-contact">Datos de contacto</h2>
      <p className={styles.intro}>El equipo puede usar tu móvil para confirmar la disponibilidad y coordinar la recogida o la entrega.</p>
      {error ? <p role="alert">No se han podido cargar los datos de contacto.</p> : <ContactForm contact={contact} />}
    </section>
  </AccountPanel>;
}
