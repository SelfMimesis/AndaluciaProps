import type { Language } from "@/features/i18n/languages";

export function hasStoryRotation(name: string) {
  return name.startsWith("04-contacto") || name.startsWith("05-noticia");
}

export function storyFiles(lang: Language) {
  const suffix = lang === "es" ? "" : "-" + lang;
  return ["01-pieza" + suffix, "02-alquiler" + suffix, "03-escena", "04-contacto" + suffix, "05-noticia" + suffix];
}
