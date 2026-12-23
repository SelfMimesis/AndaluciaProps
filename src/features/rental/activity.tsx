"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { markRequestRead } from "./actions";
import { useLanguage } from "@/features/i18n/client";
import { interfaceText } from "@/features/i18n/interface";

const Unread = createContext<readonly string[]>([]);
const changed = "rental-activity-read";

export function AccountActivity({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    let active: AbortController | undefined;
    async function refresh() {
      if (document.visibilityState !== "visible") return;
      active?.abort();
      const request = new AbortController();
      active = request;
      try {
        const res = await fetch("/api/cuenta/avisos", { cache: "no-store", signal: request.signal });
        if (res.ok) {
          const next = await res.json();
          if (!request.signal.aborted && Array.isArray(next)) setIds(next);
        }
      } catch { /* Retry on focus or the next poll. */ }
    }
    void refresh();
    const timer = window.setInterval(refresh, 20000);
    window.addEventListener(changed, refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active?.abort();
      clearInterval(timer);
      window.removeEventListener(changed, refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [path]);
  return <Unread.Provider value={ids}>{children}</Unread.Provider>;
}

export function ActivityBadge({ ticket, id, compact = false }: { ticket?: string; id?: string; compact?: boolean }) {
  const ids = useContext(Unread);
  const language = useLanguage();
  const source = ticket ? "Sin leer" : "Solicitudes con novedades";
  const label = language === "es" ? source : interfaceText(source, language) ?? source;
  if (ticket) return ids.includes(ticket) ? <small className="activity-label">{label}</small> : null;
  return ids.length ? <b id={id} className="activity-count" dir="ltr" title={label} aria-label={label + " · " + ids.length}>{compact && ids.length > 9 ? "9+" : ids.length}</b> : null;
}

export function ReadDisplayedActivity({ ticket, revision }: { ticket: string; revision: number }) {
  useEffect(() => {
    let pending = false;
    let done = false;
    async function read() {
      if (done || pending || document.visibilityState !== "visible") return;
      pending = true;
      try {
        done = await markRequestRead(ticket, revision);
        if (done) window.dispatchEvent(new Event(changed));
      } catch { /* Retry transient connection errors. */ }
      finally { pending = false; }
    }
    void read();
    const timer = window.setInterval(read, 20000);
    document.addEventListener("visibilitychange", read);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [ticket, revision]);
  return null;
}
