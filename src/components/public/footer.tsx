import Link from "next/link";
import { CookieSettings } from "@/features/measurement/consent";
import { measurementConfig } from "@/features/measurement/config";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { FooterMarquee } from "./footer-marquee";
import { newsLink, primaryLinks } from "./navigation-links";
import styles from "./footer.module.css";

type Props = { company: { email: string; phone: string; instagram: string }; recordable?: boolean };

export function Footer({ company, recordable }: Props) {
  return (
    <footer
      id="pie-de-pagina"
      className={styles.footer}
      aria-label="Andalucía Props"
    >
      <div className={styles.directory}>
        <nav className={styles.column} aria-labelledby="footer-menu" data-menu-ink>
          <h2 id="footer-menu" className={styles.label}>
            Menú
          </h2>
          {primaryLinks.map(([name, href]) => (
            <Link key={href} href={href}>
              {name}
            </Link>
          ))}
        </nav>
        <div className={styles.column}>
          <h2 className={styles.label}>Actualidad</h2>
          <a href={company.instagram}>
            Instagram <ArrowUpRight aria-hidden="true" />
          </a>
          <Link href={newsLink[1]}>{newsLink[0]}</Link>
        </div>
        <div className={`${styles.column} ${styles.contact}`}>
          <h2 className={styles.label}>
            <Link href="/contacto" aria-label="Contacto y visitas al almacén">
              Contacto <ArrowUpRight aria-hidden="true" />
            </Link>
          </h2>
          <a href={recordable ? "/contactar/correo" : "mailto:" + company.email}>{company.email}</a>
          <a href={recordable ? "/contactar/telefono" : "tel:" + company.phone.replace(/[^\d+]/g, "")}>
            {company.phone}
          </a>
        </div>
      </div>
      <FooterMarquee />
      <div className={styles.base}>
        <p>
          © {new Date().getFullYear()} Andalucía Props{" "}
          <span>Alquiler de mobiliario y atrezzo · Utrera, Sevilla</span>
        </p>
        <nav aria-label="Información y acceso">
          <Link href="/cuenta">Mi cuenta y solicitudes</Link>
          <Link href="/admin">Panel del almacén</Link>
          <Link href="/privacidad">Privacidad</Link>
          {measurementConfig(process.env) && <CookieSettings />}
          <Link href="/legal">Legal</Link>
          <a href="#inicio-pagina">
            Volver arriba <ArrowUp aria-hidden="true" size={14} />
          </a>
        </nav>
      </div>
    </footer>
  );
}
