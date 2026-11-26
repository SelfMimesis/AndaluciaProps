import Link from "next/link";
export default function Missing() {
  return (
    <main id="contenido" className="section inner">
      <p className="eyebrow">404</p>
      <h1>
        Pieza fuera de <em>escena.</em>
      </h1>
      <Link href="/catalogo" className="darkbutton">
        Explorar el catálogo
      </Link>
    </main>
  );
}
