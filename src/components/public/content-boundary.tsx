"use client";

import { Suspense, useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CatalogLoading, PieceLoading } from "./page-skeleton";
import { SectionReveals } from "./page-motion";

const publicSections = new Set(["/", "/catalogo", "/nosotros", "/contacto", "/novedades", "/legal", "/privacidad"]);

export function ContentBoundary({ children, piece = false }: { children: ReactNode; piece?: boolean }) {
  const path = usePathname();
  const params = useSearchParams();
  // The keyed Suspense below remounts the filters on each query. Reset only
  // between categories or colors in the list, never on a return from a piece.
  const listing = path === "/catalogo"
    ? JSON.stringify([params.get("categoria") ?? "", params.getAll("a.Color")])
    : null;
  const previous = useRef(listing);
  useLayoutEffect(() => {
    if (previous.current !== null && listing !== null && previous.current !== listing)
      window.scrollTo({ top: 0, behavior: "instant" });
    previous.current = listing;
  }, [listing]);
  if ((!piece && !publicSections.has(path)) || params.get("vista") === "html") return children;
  const content = <>
    <SectionReveals path={path} />
    {children}
  </>;
  if (!piece && path !== "/catalogo") return content;
  // Browsers without scripts cannot insert React's streamed HTML fragments.
  // Request the same content as a complete document, keeping any active filters.
  const plain = new URLSearchParams(params);
  plain.set("vista", "html");
  const fallback = <>
    {piece ? <PieceLoading /> : <CatalogLoading />}
    <noscript><meta httpEquiv="refresh" content={`0;url=${path}?${plain}`} /></noscript>
  </>;
  return <Suspense key={path + "?" + params} fallback={fallback}>
    {content}
  </Suspense>;
}
