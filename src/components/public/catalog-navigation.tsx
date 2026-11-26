"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
const lastCatalog = "ap-catalog-visit";
export function PieceLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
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
export function CatalogReturn() {
  const router = useRouter();
  return (
    <Link
      className="textlink"
      href="/catalogo"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey) return;
        try {
          const last = JSON.parse(
            sessionStorage.getItem(lastCatalog) || "null",
          );
          if (last && /^\/catalogo(?:\?|$)/.test(last.url)) {
            e.preventDefault();
            router.push(last.url, { scroll: false });
            const target = Math.max(0, Number(last.scroll) || 0);
            let attempts = 0;
            const restore = () => {
              if (location.pathname === "/catalogo") {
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
