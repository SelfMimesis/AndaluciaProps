export const primaryLinks = [
  ["Catálogo", "/catalogo"],
  ["Nosotros", "/nosotros"],
  ["Proyectos", "/portfolio"],
] as const;

export const newsLink = ["Novedades", "/novedades"] as const;
export const navigationLinks = [...primaryLinks, newsLink] as const;
