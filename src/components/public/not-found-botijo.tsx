"use client";

import { useRotatingBotijo } from "./use-rotating-botijo";
import styles from "./not-found.module.css";

export function NotFoundBotijo() {
  const { ref, drawing } = useRotatingBotijo();
  return (
    <div ref={ref} className={styles.art} aria-hidden="true" translate="no">
      <span ref={drawing} />
    </div>
  );
}
