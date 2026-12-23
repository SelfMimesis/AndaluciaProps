"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { companyCopy } from "@/features/i18n/company-copy";
import styles from "./warehouse-intro.module.css";

const verbs = ["buscamos.", "construimos.", "confeccionamos."];

export function WarehouseIntro() {
  const reply = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const line = reply.current;
    if (!line) return;
    // Restart at the first verb each time the phrase comes into view.
    const visibility = new IntersectionObserver(([entry]) => {
      line.toggleAttribute("data-playing", entry.intersectionRatio >= .6);
    }, { threshold: .6 });
    visibility.observe(line);
    return () => visibility.disconnect();
  }, []);

  return (
    <section className={styles.intro} aria-labelledby="almacen-titulo">
      <div className={styles.banner}>
        <div className={styles.lead}>
          <h2 id="almacen-titulo" aria-label="Tenemos el atrezo que necesitas. Si no existe, te lo buscamos, lo construimos o lo confeccionamos.">
            <span aria-hidden="true">Tenemos el atrezo que necesitas.</span>
            <span ref={reply} className={styles.reply} aria-hidden="true">
              <span>Si no existe, te lo</span>
              <span className={styles.verbs}>
                {verbs.map(verb => <span key={verb}>{verb}</span>)}
              </span>
            </span>
          </h2>
        </div>
        <div className={styles.visit}>
          <p>{companyCopy.warehouseIntro.es}</p>
          <Link href="/contacto">
            <span>Contacta con nosotros y concierta una visita</span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
