"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import type { Measurement } from "./config";
import {
  choice,
  configure,
  grantGoogle,
  recordEditorial,
  visit,
  withdrawClarity,
  withdrawGoogle,
} from "./browser";
import { consentKey, consentLifetime, type Choice } from "./policy";
import styles from "./consent.module.css";

export function CookieSettings() {
  return (
    <button
      type="button"
      className={styles.settings}
      onClick={() => window.dispatchEvent(new Event("ap-cookie-settings"))}
    >
      Configurar cookies
    </button>
  );
}

export function Consent({ config }: { config: Measurement }) {
  const path = usePathname();
  const [open, show] = useState(false);
  const [editing, edit] = useState(false);
  const [ga, setGa] = useState(false);
  const [clarity, setClarity] = useState(false);
  const previous = useRef<Choice | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (location.origin !== config.origin) return;
    configure(config);
    let timer: ReturnType<typeof setTimeout>;
    function sync() {
      const current = choice();
      let last = previous.current;
      if (!current && !last) {
        try {
          const stale = JSON.parse(localStorage.getItem(consentKey) || "null");
          if (stale) {
            last = stale;
            localStorage.removeItem(consentKey);
          }
        } catch {
          /* Deny if browser storage is unavailable or corrupt. */
        }
      }
      previous.current = current;
      if (current?.ga) grantGoogle();
      else {
        let cleanup = false;
        try {
          cleanup = localStorage.getItem("ap-ga-cleanup") === "1";
        } catch {}
        if (last?.ga || cleanup) withdrawGoogle();
      }
      if (current?.clarity) recordEditorial();
      else if (last?.clarity) withdrawClarity();
      show(!current);
      edit(false);
      setGa(!!current?.ga);
      setClarity(!!current?.clarity);
      clearTimeout(timer);
      if (current)
        timer = setTimeout(
          sync,
          Math.min(
            2147483647,
            Math.max(1, current.at + consentLifetime - Date.now()),
          ),
        );
    }
    function settings() {
      opener.current = document.activeElement as HTMLElement;
      const current = choice();
      setGa(!!current?.ga);
      setClarity(!!current?.clarity);
      show(true);
      edit(true);
      requestAnimationFrame(() => heading.current?.focus());
    }
    function storage(e: StorageEvent) {
      if (!e.key || e.key === consentKey) sync();
    }
    sync();
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", sync);
    window.addEventListener("ap-cookie-settings", settings);
    window.addEventListener("ap-consent-changed", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("ap-cookie-settings", settings);
      window.removeEventListener("ap-consent-changed", sync);
    };
  }, [config]);
  useEffect(() => {
    if (location.origin === config.origin) visit(path);
  }, [config, path]);

  function save(google: boolean, microsoft: boolean) {
    const value: Choice = {
      version: 1,
      at: Date.now(),
      ga: !!config.ga && google,
      clarity: !!config.clarity && microsoft,
    };
    try {
      localStorage.setItem(consentKey, JSON.stringify(value));
    } catch {
      if (previous.current?.ga) withdrawGoogle();
      if (previous.current?.clarity) withdrawClarity();
      show(false);
      return;
    }
    window.dispatchEvent(new Event("ap-consent-changed"));
    opener.current?.focus();
  }
  if (!open) return null;
  return (
    <section
      className={styles.banner}
      aria-labelledby="cookie-heading"
      data-clarity-mask="true"
    >
      <h2 id="cookie-heading" ref={heading} tabIndex={-1}>
        Preferencias de cookies
      </h2>
      <p>Usamos cookies necesarias para que la web funcione.</p>
      {config.ga && (
        <p>
          Con tu permiso, Google Analytics mide las visitas y el uso del
          catálogo y las solicitudes.
        </p>
      )}
      {config.clarity && (
        <p>
          Con tu permiso, Microsoft Clarity crea mapas de calor y graba la
          interacción en páginas editoriales.
        </p>
      )}
      <Link className="underline" href="/privacidad#cookies">
        Política de cookies
      </Link>
      {editing && (
        <div className={styles.options}>
          {config.ga && (
            <label>
              <input
                type="checkbox"
                checked={ga}
                onChange={(e) => setGa(e.target.checked)}
              />{" "}
              <span translate="no">Google Analytics</span>
            </label>
          )}
          {config.clarity && (
            <label>
              <input
                type="checkbox"
                checked={clarity}
                onChange={(e) => setClarity(e.target.checked)}
              />{" "}
              <span translate="no">Microsoft Clarity</span>
            </label>
          )}
        </div>
      )}
      <div className={styles.actions}>
        <button onClick={() => save(false, false)}>Rechazar todas</button>
        <button onClick={() => save(true, true)}>Aceptar todas</button>
        {editing ? (
          <button onClick={() => save(ga, clarity)}>
            Guardar preferencias
          </button>
        ) : (
          <button onClick={() => edit(true)}>Configurar cookies</button>
        )}
      </div>
    </section>
  );
}
