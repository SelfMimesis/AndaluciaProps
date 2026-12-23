export const stylePeriod = "Estilo / Época";
export const filmGenre = "Género cinematográfico";

/** Match historical attribute headings while preserving the original values and other keys. */
export function classificationName(name: string) {
  const key = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "");
  if (["estilo", "epoca", "epoca/estilo", "estilo/epoca"].includes(key)) return stylePeriod;
  if (key === "generocinematografico") return filmGenre;
  return name;
}

export function groupClassifications(attributes: Record<string, string[]>): Record<string, string[]> {
  const grouped = new Map<string, Set<string>>();
  for (const [name, values] of Object.entries(attributes)) {
    const key = classificationName(name);
    const set = grouped.get(key) ?? new Set<string>();
    for (const value of values) set.add(value);
    grouped.set(key, set);
  }
  return Object.fromEntries([...grouped].map(([key, set]) => [key, [...set]]));
}
