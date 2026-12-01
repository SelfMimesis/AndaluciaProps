import type { Metadata } from "next";
import localFont from "next/font/local";
const editorial = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-editorial",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
const junicode = localFont({
  src: [
    { path: "./fonts/Junicode.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Junicode-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-junicode",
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
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: {
    default: "Andalucía Props · Alquiler de atrezzo",
    template: "%s · Andalucía Props",
  },
  description:
    "Archivo de mobiliario y atrezzo en Utrera para cine, publicidad y escena.",
  robots: {
    index: process.env.ENABLE_INDEXING === "true",
    follow: process.env.ENABLE_INDEXING === "true",
  },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html
      className={[editorial.variable, junicode.variable, manrope.variable].join(" ")}
      lang="es"
      data-scroll-behavior="smooth"
    >
      <body>
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
        {children}
      </body>
    </html>
  );
}
