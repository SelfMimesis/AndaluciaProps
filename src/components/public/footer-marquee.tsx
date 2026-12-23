"use client";

import { useRotatingBotijo } from "./use-rotating-botijo";
import { Wordmark } from "./wordmark";
import styles from "./footer.module.css";

export function FooterMarquee() {
  const { ref, drawing } = useRotatingBotijo("(width > 750px)");

  return (
    <div
      ref={ref}
      className={styles.marquee}
      data-visible="false"
      aria-hidden="true"
    >
      <div className={styles.track}>
        {[0, 1, 2, 3].map((copy) => (
          <div className={styles.signature} key={copy}>
            {copy === 0 ? (
              <span className={styles.botijo} ref={drawing} />
            ) : (
              <span className={styles.botijo}>
                <svg viewBox="0 0 384 512" focusable="false">
                  <path data-botijo-copy="" fill="white" fillRule="evenodd" />
                </svg>
              </span>
            )}
            <Wordmark />
          </div>
        ))}
      </div>
    </div>
  );
}
