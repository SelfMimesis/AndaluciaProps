"use client";

import { useLanguage } from "@/features/i18n/client";

export function PublicationDate({ day }: { day: string }) {
  const language = useLanguage();
  const date = new Intl.DateTimeFormat(language, {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(day + "T00:00:00Z"));
  return <time dateTime={day} translate="no">{date}</time>;
}
