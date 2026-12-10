export const languages = {
  es: "Español", ar: "العربية", nl: "Nederlands", en: "English", fr: "Français",
  de: "Deutsch", it: "Italiano", zh: "简体中文", pt: "Português", ru: "Русский",
} as const;
export type Language = keyof typeof languages;
export const isLanguage = (code: unknown): code is Language =>
  typeof code === "string" && Object.hasOwn(languages, code);
