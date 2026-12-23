export const consentKey = "ap-privacy-v1";
export const consentLifetime = 180 * 86400000;
export type Choice = { ga: boolean; clarity: boolean; at: number; version: 1 };

export function parseChoice(
  raw: string | null,
  now = Date.now(),
): Choice | null {
  try {
    const c = JSON.parse(raw || "null");
    if (
      c?.version === 1 &&
      typeof c.ga === "boolean" &&
      typeof c.clarity === "boolean" &&
      Number.isSafeInteger(c.at) &&
      c.at <= now &&
      now - c.at < consentLifetime
    )
      return c;
  } catch {}
  return null;
}

export const publicPages = [
  "/",
  "/catalogo",
  "/contacto",
  "/nosotros",
  "/portfolio",
  "/novedades",
  "/legal",
  "/privacidad",
] as const;
export type Page =
  (typeof publicPages)[number] | "/catalogo/ficha" | "/seleccion";
export function pageGroup(path: string): Page | null {
  if (publicPages.some((p) => p === path) || path === "/seleccion")
    return path as Page;
  return /^\/catalogo\/[^/]+$/.test(path) ? "/catalogo/ficha" : null;
}

export const filters = [
  "category",
  "colour",
  "material",
  "period",
  "genre",
  "tags",
  "dates",
  "order",
  "other",
] as const;
export type Filter = (typeof filters)[number];
export const categories: Record<string, string> = {
  "Arte Sacro": "sacred_art",
  "Cuadros y Espejos": "frames_mirrors",
  Exterior: "exterior",
  Decoración: "decoration",
  "Mobiliario Oficina": "office",
  Ambientación: "set_dressing",
  Sillas: "chairs",
  Sillones: "armchairs",
  Deportes: "sports",
  Dormitorios: "bedrooms",
  Cocinas: "kitchens",
  Almacenaje: "storage",
  Lámparas: "lamps",
  "Ambientación Fumador": "smoking_props",
  "Decoración Textil": "textiles",
  "Electrónica Imagen": "video",
  "Electrónica Informática": "computers",
  "Electrónica Sonido": "audio",
  "Electrónica Telefonía": "phones",
  Hospital: "hospital",
  Hosteleria: "hospitality",
  Hostelería: "hospitality",
  Iluminación: "lighting",
  Mesas: "tables",
  "Sin categorizar": "uncategorised",
  "Tiendas y Comercios": "shops",
};
export type Signal =
  | { name: "page_view" | "begin_checkout" | "generate_lead" }
  | { name: "catalog_search"; results: "none" | "1-10" | "11-50" | "51+" }
  | {
      name: "catalog_filter";
      filter: Filter;
      action: "apply" | "clear";
      category?: string;
    }
  | {
      name: "view_item" | "add_to_cart" | "remove_from_cart";
      product: string;
      quantity: number;
    }
  | {
      name: "request_error";
      reason: "validation" | "submission" | "connection";
    };

// Construct new objects at the trust boundary. Never forward a form, URL or arbitrary event parameters.
export function safeEvent(value: unknown, path: unknown) {
  if (
    typeof path !== "string" ||
    pageGroup(path) !== path ||
    !value ||
    typeof value !== "object"
  )
    return null;
  const v = value as Record<string, unknown>;
  let params: Record<string, unknown> = {};
  switch (v.name) {
    case "page_view":
      break;
    case "begin_checkout":
    case "generate_lead":
      if (path !== "/seleccion") return null;
      break;
    case "catalog_search":
      if (
        path !== "/catalogo" ||
        !["none", "1-10", "11-50", "51+"].some(
          (allowed) => allowed === v.results,
        )
      )
        return null;
      params = { result_range: v.results };
      break;
    case "catalog_filter":
      if (
        path !== "/catalogo" ||
        !filters.some((f) => f === v.filter) ||
        !["apply", "clear"].some((allowed) => allowed === v.action)
      )
        return null;
      params = { filter_type: v.filter, filter_action: v.action };
      if (v.filter === "category")
        params.category_group = Object.values(categories).some(
          (allowed) => allowed === v.category,
        )
          ? v.category
          : "other";
      break;
    case "view_item":
    case "add_to_cart":
    case "remove_from_cart":
      if (
        typeof v.product !== "string" ||
        !/^(?:\d{1,15}|[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})$/i.test(
          v.product,
        ) ||
        typeof v.quantity !== "number" ||
        !Number.isInteger(v.quantity) ||
        v.quantity < 1 ||
        v.quantity > 9999
      )
        return null;
      params = { items: [{ item_id: v.product, quantity: v.quantity }] };
      break;
    case "request_error":
      if (
        path !== "/seleccion" ||
        !["validation", "submission", "connection"].some(
          (allowed) => allowed === v.reason,
        )
      )
        return null;
      params = { error_class: v.reason };
      break;
    default:
      return null;
  }
  return { name: String(v.name), params };
}
