"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
const lastCatalog = "ap-catalog-visit";
export function PieceLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      prefetch={false}
      {...props}
      onClick={() => {
        try {
          if (location.pathname === "/catalogo")
            sessionStorage.setItem(
              lastCatalog,
              JSON.stringify({
                url: location.pathname + location.search,
                scroll: scrollY,
              }),
            );
          else sessionStorage.removeItem(lastCatalog);
        } catch {}
      }}
    >
      {children}
    </Link>
  );
}
export function CatalogReturn({ href = "/catalogo" }: { href?: string }) {
  const router = useRouter();
  return (
    <Link
      className="textlink"
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey) return;
        try {
          const last = JSON.parse(
            sessionStorage.getItem(lastCatalog) || "null",
          );
          const filters = (url: string) => {
            const params = new URL(url, location.origin).searchParams;
            params.delete("pagina");
            params.sort();
            return params.toString();
          };
          if (last && /^\/catalogo(?:\?|$)/.test(last.url) && filters(last.url) === filters(href)) {
            e.preventDefault();
            router.push(last.url, { scroll: false });
            const target = Math.max(0, Number(last.scroll) || 0);
            let attempts = 0;
            const restore = () => {
              if (location.pathname === "/catalogo" && document.querySelector("[data-catalog-grid]") &&
                  (document.documentElement.scrollHeight >= target + innerHeight || attempts > 90)) {
                window.scrollTo({ top: target, behavior: "instant" });
                return;
              }
              if (++attempts < 120) requestAnimationFrame(restore);
            };
            requestAnimationFrame(restore);
          }
        } catch {}
      }}
    >
      ← Catálogo
    </Link>
  );
}
