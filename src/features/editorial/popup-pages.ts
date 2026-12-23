export const popupPages = [
  ["*", "Todas las páginas públicas"],
  ["/", "Portada"],
  ["/catalogo", "Catálogo"],
  ["/novedades", "Novedades"],
  ["/nosotros", "Nosotros"],
  ["/contacto", "Contacto"],
] as const;

export function canonicalPopupPage(path: string) {
  return path === "/portfolio" ? "/nosotros" : path;
}

export function popupForPage<T extends { popup_page: string }>(items: T[], requested: string) {
  const path = canonicalPopupPage(requested);
  const isPublic = popupPages.some(([page]) => page !== "*" && page === path)
    || /^\/catalogo\/[^/]+$/.test(path)
    || ["/seleccion", "/legal", "/privacidad"].includes(path);
  if (!isPublic) return undefined;
  return items.find(item => item.popup_page === path)
    ?? items.find(item => canonicalPopupPage(item.popup_page) === path)
    ?? items.find(item => item.popup_page === "*");
}
