"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useState } from "react";
import brands from "../../../data/project-brands.json";
import styles from "@/features/editorial/editorial.module.css";

export function BrandStrip() {
  const [paused, setPaused] = useState(false);
  return (
    <section data-section-reveal id="clientes" className={styles.brands} aria-labelledby="brands-heading" data-paused={paused || undefined}>
      <div className={styles.brandHeading}>
        <h3 id="brands-heading">Nuestros clientes</h3>
      </div>
      <button type="button" className={styles.brandToggle}
        aria-label={paused ? "Reanudar la franja de marcas" : "Pausar la franja de marcas"}
        onClick={() => setPaused(!paused)}>
        {paused ? <Play size={16} /> : <Pause size={16} />}
      </button>
      <div className={styles.brandWindow} dir="ltr">
        <div className={styles.brandTrack} translate="no">
          {[false, true].map(duplicate => (
            <ul className={styles.brandList} key={String(duplicate)} aria-hidden={duplicate || undefined}>
              {brands.map(brand => (
                <li key={brand.src}>
                  <Image unoptimized src={brand.src} width={brand.width} height={brand.height} loading="eager" fetchPriority="low"
                    alt={duplicate ? "" : brand.name} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
