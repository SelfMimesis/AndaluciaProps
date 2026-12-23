import { clientSession } from "@/features/rental/desk";
import { AccountPanel } from "../account-panel";
import { PasswordForm } from "../ajustes/forms";
import styles from "../account-panel.module.css";

export const metadata = { title: "Seguridad" };

export default async function AccountSecurity() {
  const session = await clientSession();
  return <AccountPanel current="/cuenta/seguridad" session={session}>
    <section className={styles.surface} aria-labelledby="account-password">
      <h2 id="account-password">Seguridad</h2>
      <h3 className={styles.formTitle}>Cambiar contraseña</h3>
      <PasswordForm />
    </section>
  </AccountPanel>;
}
