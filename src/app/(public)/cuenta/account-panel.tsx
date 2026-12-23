import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, FolderOpen, LogOut, ShieldCheck, UserRound, Warehouse } from "lucide-react";
import type { clientSession } from "@/features/rental/desk";
import { signOut } from "../acceso/actions";
import styles from "./account-panel.module.css";

const sections = [
  { href: "/cuenta", label: "Mis solicitudes", icon: FolderOpen },
  { href: "/cuenta/ajustes", label: "Datos de contacto", icon: UserRound },
  { href: "/cuenta/seguridad", label: "Seguridad", icon: ShieldCheck },
] as const;

export async function AccountPanel({ current, session, children }: {
  current: (typeof sections)[number]["href"];
  session: Awaited<ReturnType<typeof clientSession>>;
  children: ReactNode;
}) {
  const { data: staff } = await session.db.rpc("is_staff");
  return <section className={`account-shell ${styles.shell}`} aria-labelledby="account-title">
    <div className={styles.masthead}>
      <h1 id="account-title">Mi cuenta</h1>
      <div className={styles.identity}>
        <span className={styles.avatar}><UserRound size={20} aria-hidden="true" /></span>
        <div><span>Sesión iniciada con</span><bdi translate="no">{session.user.email}</bdi></div>
      </div>
    </div>
    <div className={styles.layout}>
      <nav className={styles.navigation} aria-label="Mi cuenta">
        {sections.map(({ href, label, icon: Icon }) =>
          <Link key={href} href={href} aria-current={current === href ? "page" : undefined}>
            <Icon size={20} aria-hidden="true" /><span>{label}</span>
            <ChevronRight className={styles.chevron} size={16} aria-hidden="true" />
          </Link>)}
      </nav>
      <div className={styles.utilities}>
        {staff && <Link href="/admin"><Warehouse size={18} aria-hidden="true" /><span>Panel del almacén</span>
          <ArrowUpRight size={15} aria-hidden="true" /></Link>}
        <form action={signOut}><button type="submit"><LogOut size={18} aria-hidden="true" /><span>Cerrar sesión</span></button></form>
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  </section>;
}
