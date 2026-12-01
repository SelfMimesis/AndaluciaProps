import Link from "next/link";
import { Header, Wordmark } from "@/components/public/header";
import { SmoothScroll } from "@/components/public/smooth-scroll";
import { CartProvider } from "@/features/cart/store";
import { filters } from "@/features/catalog/repository";
import { categoryParts } from "@/features/catalog/model";
import { getSettings } from "@/features/editorial/settings";
export const dynamic = "force-dynamic";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ categories }, { value: company }] = await Promise.all([
    filters(),
    getSettings(),
  ]);
  return (
    <CartProvider>
      <SmoothScroll />
      <div id="inicio-pagina" aria-hidden="true" />
      <Header
        instagram={company.instagram}
        categories={[
          ...new Set(categories.map((c) => categoryParts(c)[0])),
        ].slice(0, 8)}
      />
      <main id="contenido">{children}</main>
      <footer>
        <div>
          <Link href="/">
            <Wordmark />
          </Link>
          <p>
            Alquiler de mobiliario y atrezzo
            <br />
            Utrera, Sevilla
          </p>
        </div>
        <div>
          <Link href="/catalogo">Catálogo</Link>
          <Link href="/portfolio">Proyectos</Link>
          <Link href="/novedades">Novedades</Link>
        </div>
        <div>
          <Link href="/contacto">Contacto</Link>
          <a href={company.instagram}>Instagram ↗</a>
          <Link href="/privacidad">Privacidad</Link>
          <Link href="/legal">Legal</Link>
          <a href="#inicio-pagina">Volver arriba ↑</a>
          <Link href="/cuenta">Mi cuenta y solicitudes</Link>
          <Link href="/admin">Panel del almacén</Link>
        </div>
        <div>
          <a href={"mailto:" + company.email}>{company.email} ↗</a>
          <a href={"tel:" + company.phone.replace(/[^\d+]/g, "")}>
            {company.phone}
          </a>
        </div>
      </footer>
    </CartProvider>
  );
}
