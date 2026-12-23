import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { NotFoundBotijo } from "@/components/public/not-found-botijo";
import styles from "@/components/public/not-found.module.css";

export const metadata = { title: "Página no encontrada · Andalucía Props", robots: { index: false } };

export default function Missing() {
  return (
    <section className={styles.scene} aria-labelledby="missing-heading">
      <NotFoundBotijo />
      <div className={styles.copy}>
        <p className={styles.code}>Error 404</p>
        <h1 className={styles.title} id="missing-heading">Pieza fuera de escena.</h1>
        <p className={styles.message}>No encontramos la página que buscas.</p>
        <Link href="/catalogo" className={styles.link}>
          Explorar el catálogo <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
