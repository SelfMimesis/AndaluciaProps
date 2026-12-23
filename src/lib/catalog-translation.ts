import "server-only";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { catalogLookup } from "@/features/i18n/catalog-lookup";
import type { Language } from "@/features/i18n/languages";

type Target = Exclude<Language, "es">;
const catalogues = new Map<Target, Promise<ReturnType<typeof catalogLookup>>>();

// Each release has its own private dictionaries. The preview restarts on activation.
export async function preparedCatalog(lang: Target, texts: string[]) {
  if (process.env.AP_REVISION_LIVE !== "1") return null;
  const directory = join(process.cwd(), "catalog-i18n");
  if (!existsSync(directory)) return null;
  let pending = catalogues.get(lang);
  if (!pending) {
    pending = readFile(join(directory, lang + ".json"), "utf8")
      .then(data => {
        const entries: unknown = JSON.parse(data);
        if (!entries || typeof entries !== "object" || Array.isArray(entries) ||
            !Object.keys(entries).length || Object.values(entries).some(
              value => typeof value !== "string" || !value.trim(),
            )) throw Error("Diccionario de catálogo no válido");
        return catalogLookup(lang, entries as Record<string, string>);
      })
      .catch(error => {
        catalogues.delete(lang);
        throw error;
      });
    catalogues.set(lang, pending);
  }
  return (await pending)(texts);
}
