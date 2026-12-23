import type { Metadata } from "next";
import localFont from "next/font/local";
import "./book.css";
import "./logo.css";
import "./specimen.css";

const signature = localFont({
  src: [
    { path: "../fonts/Junicode.woff2", style: "normal" },
    { path: "../fonts/Junicode-Italic.woff2", style: "italic" },
  ],
  variable: "--book-signature",
  preload: false,
});
const utreraSerif = localFont({
  src: [
    {
      path: "../../../Utrera-Serif/woff2/UtreraSerif-Roman-VF.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "../../../Utrera-Serif/woff2/UtreraSerif-Italic-VF.woff2",
      weight: "200 800",
      style: "italic",
    },
  ],
  variable: "--book-serif",
  adjustFontFallback: false,
});
const newsreader = localFont({
  src: [
    {
      path: "../../../Utrera-Serif/specimen/assets/Newsreader-Roman.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "../../../Utrera-Serif/specimen/assets/Newsreader-Italic.woff2",
      weight: "200 800",
      style: "italic",
    },
  ],
  variable: "--book-newsreader",
  adjustFontFallback: false,
  preload: false,
});
const sans = localFont({
  src: "../../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--book-sans",
});
export const metadata: Metadata = {
  title: "Andalucía Props · Cuaderno de identidad",
  robots: { index: false, follow: false, nocache: true },
};
export default function BookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={[
        utreraSerif.variable,
        signature.variable,
        sans.variable,
        newsreader.variable,
      ].join(" ")}
    >
      <body>{children}</body>
    </html>
  );
}
