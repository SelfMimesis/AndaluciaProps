"use client";

import { useEffect, useRef } from "react";
import styles from "@/features/editorial/editorial.module.css";

export function PencilUnderline({ children }: { children: string }) {
  const phrase = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = phrase.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.drawn = "";
      observer.disconnect();
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={phrase} className={styles.pencilPhrase}>
      {children}
      <svg className={styles.pencilMark} aria-hidden="true" focusable="false"
        viewBox="0 0 360 12" preserveAspectRatio="none" fill="currentColor">
        <path opacity=".84" d="M1 8.2C39 5.3 91 4.6 134 4.1L188 3.2C230 2.4 272 3.4 306 4.6C331 5.3 348 5.8 359 7C337 6.7 327 6.4 306 6.5C259 5.8 232 5.1 190 5.9L131 6.5C84 7 39 7.5 9 9Z" />
        <path opacity=".41" d="M9 10.1Q41 7.8 79 7.9L54 8.9ZM102 7.8Q138 6.8 170 6.9L149 7.5ZM213 6.4Q267 5.4 298 7.5Q259 6.5 213 6.9ZM319 7.1L346 7.7L332 7.9Z" />
      </svg>
    </span>
  );
}
