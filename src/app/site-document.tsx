import type { Metadata } from "next";
import localFont from "next/font/local";
import { existsSync } from "node:fs";
const hasMdUi = existsSync("public/fonts/md-ui/faces.css");
const utreraSerif = localFont({
  src: [
    { path: "./fonts/UtreraSerif-Roman-48.woff2", weight: "200 800", style: "normal" },
    { path: "./fonts/UtreraSerif-Italic-48.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-utrera-serif",
  display: "swap",
  adjustFontFallback: false,
});
const junicode = localFont({
  src: [
    { path: "./fonts/Junicode.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Junicode-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-junicode",
  preload: false,
  display: "swap",
  adjustFontFallback: false,
});
const junicodeWordmark = localFont({
  src: [
    { path: "./fonts/Junicode-Wordmark.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Junicode-Wordmark-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-junicode-wordmark",
  display: "swap",
  adjustFontFallback: false,
});
const manrope = localFont({
  src: "../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-functional",
  display: "swap",
  adjustFontFallback: "Arial",
});
import "@/styles/global.css";
import "@/styles/rental.css";
import { TranslationLayer } from "@/features/i18n/client";
import { measurementConfig, productionOrigin } from "@/features/measurement/config";
import { Consent } from "@/features/measurement/consent";
const live = productionOrigin(process.env);
const verification = process.env.GOOGLE_SITE_VERIFICATION;
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  verification: live && verification && /^[A-Za-z0-9_-]{10,150}$/.test(verification) ? { google: verification } : undefined,
  title: {
    default: "Andalucía Props · Alquiler de atrezo",
    template: "%s · Andalucía Props",
  },
  description:
    "Archivo de mobiliario y atrezo en Utrera para cine, publicidad y escena.",
  robots: {
    index: !!live && process.env.ENABLE_INDEXING === "true",
    follow: !!live && process.env.ENABLE_INDEXING === "true",
  },
};
export default function Root({ children }: { children: React.ReactNode }) {
  const measurement = measurementConfig(process.env);
  return (
    <html
      className={[utreraSerif.variable, junicode.variable, junicodeWordmark.variable, manrope.variable].join(" ")}
      data-md-ui={hasMdUi ? "" : undefined}
      lang="es"
      data-scroll-behavior="smooth"
    >
      <head>
        {/* The local trial installer supplies this optional stylesheet after checkout. */}
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        {hasMdUi && <link rel="stylesheet" href="/fonts/md-ui/faces.css" />}
      </head>
      <body data-clarity-mask="true">
        <TranslationLayer />
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
        {measurement && <Consent config={measurement} />}
        {children}
      </body>
    </html>
  );
}
