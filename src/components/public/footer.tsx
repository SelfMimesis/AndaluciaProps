import Link from "next/link";
import { CookieSettings } from "@/features/measurement/consent";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { FooterMarquee } from "./footer-marquee";
import { navigationLinks } from "./navigation-links";
import styles from "./footer.module.css";

type Props = { company: { email: string; phone: string; instagram: string }; recordable?: boolean };

export function Footer({ company, recordable }: Props) {
  const dot = company.email.lastIndexOf(".");
  return (
    <footer id="pie-de-pagina" className={styles.footer} aria-label="Andalucía Props">
      <div className={styles.directory}>
        <div className={styles.contact}>
          <a href={recordable ? "/contactar/correo" : "mailto:" + company.email}>{dot < 0 ? company.email : <>{company.email.slice(0, dot)}<span className={styles.emailDot}>.</span>{company.email.slice(dot + 1)}</>}</a>
          <a href={recordable ? "/contactar/telefono" : "tel:" + company.phone.replace(/[^\d+]/g, "")}>
            {company.phone}
          </a>
          <Link href="/contacto" aria-label="Contacto y visitas al almacén">
            Contacto <ArrowUpRight aria-hidden="true" size={14} />
          </Link>
        </div>
        <nav className={styles.index} aria-label="Menú" data-menu-ink>
          {navigationLinks.map(([name, href]) => (
            <Link key={href} href={href}>{name}</Link>
          ))}
          <a href={company.instagram}>Instagram <ArrowUpRight aria-hidden="true" size={14} /></a>
        </nav>
      </div>
      <FooterMarquee />
      <div className={styles.base}>
        <p translate="no"><bdi>© {new Date().getFullYear()} Andalucía Props</bdi></p>
        <nav aria-label="Información y acceso">
          <Link href="/cuenta">Mi cuenta y solicitudes</Link>
          <Link href="/admin">Panel del almacén</Link>
          <Link href="/privacidad">Privacidad</Link>
          <CookieSettings />
          <Link href="/legal">Legal</Link>
          <a href="#inicio-pagina" className={styles.backToTop}>
            Volver arriba <ArrowUp aria-hidden="true" size={14} />
          </a>
        </nav>
      </div>
    </footer>
  );
}
