import Link from "next/link";
import { Header, Wordmark } from "@/components/public/header";
import { CartProvider } from "@/features/cart/store";
import { filters } from "@/features/catalog/repository";
import { categoryParts } from "@/features/catalog/model";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { categories } = await filters();
  return (
    <CartProvider>
      <Header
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
          <a href="https://www.instagram.com/andaluciaprops/">Instagram ↗</a>
          <Link href="/privacidad">Privacidad</Link>
          <Link href="/acceso">Área privada</Link>
        </div>
        <div>
          <a href="mailto:info@andaluciaprops.es">info@andaluciaprops.es ↗</a>
          <a href="tel:+34686940662">+34 686 940 662</a>
        </div>
      </footer>
    </CartProvider>
  );
}
