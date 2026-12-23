import { catalogText } from "./catalog-text";
import { interfaceText } from "./interface";
import type { Language } from "./languages";

type Target = Exclude<Language, "es">;
const column: Record<Target, number> = {
  en: 1, fr: 2, de: 3, it: 4, nl: 5, pt: 6, ru: 7, ar: 8, zh: 9,
};

export function catalogLookup(lang: Target, entries: Record<string, string>) {
  const terms = new Map(catalogText.map(row => [row[0], row[column[lang]]]));
  const exact = (key: string) => interfaceText(key, lang) ?? terms.get(key) ??
    (Object.hasOwn(entries, key) ? entries[key] : undefined);

  function lookup(key: string) {
    const direct = exact(key);
    if (direct) return direct;
    const pageTitle = /^(.+?) (\||·|–|-) Andalucía Props$/.exec(key);
    if (pageTitle) {
      const title = exact(pageTitle[1]);
      if (title) return title + " " + pageTitle[2] + " Andalucía Props";
    }
    const count = /^(?:Mi selección, )?(\d+) (?:piezas?|elementos?)$/.exec(key);
    if (count) {
      return terms.get(key.replace(count[1], "{n}"))?.replace("{n}", count[1]);
    }
    const action = /^(Añadir |Cantidad de |Eliminar |Ampliar |Fotografía ampliada de )(.+)$/.exec(key);
    if (action) {
      const piece = action[1] === "Añadir " ? action[2].replace(/ a mi selección$/, "") : action[2];
      const title = exact(piece);
      const template = action[1] + "{pieza}" + action[2].slice(piece.length);
      if (title) return terms.get(template)?.replace("{pieza}", () => title);
    }
    const filter = /^(Filtrar por|Quitar) ([^:]+): (.+)$/.exec(key);
    if (filter) {
      const group = exact(filter[2]), value = exact(filter[3]);
      if (group && value) return terms.get(filter[1] + " {grupo}: {valor}")
        ?.replace("{grupo}", () => group).replace("{valor}", () => value);
    }
    // Breadcrumbs, multiple categories and material lists are rendered as one node.
    const parts = key.split(/( \/ | · |, )/);
    if (parts.length > 1) {
      const translated = parts.map((part, i) => i % 2 ? part : exact(part));
      if (translated.every(Boolean)) return translated.join("");
    }
  }

  return (inputs: string[]) => {
    const missing: number[] = [];
    const texts = inputs.map((raw, index) => {
      const value = lookup(raw.trim().replace(/\s+/g, " "));
      if (value) return value;
      missing.push(index);
      return raw;
    });
    return { texts, missing };
  };
}
