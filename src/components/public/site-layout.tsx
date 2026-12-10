import { Header } from "@/components/public/header";
import { Footer } from "@/components/public/footer";
import { measurementConfig } from "@/features/measurement/config";
import { HoverUnderlines } from "./hover-underlines";
import { SmoothScroll } from "@/components/public/smooth-scroll";
import { CartProvider } from "@/features/cart/store";
import { filters } from "@/features/catalog/repository";
import { categoryParts } from "@/features/catalog/model";
import { getSettings } from "@/features/editorial/settings";

export default async function Layout({
  children, recordable = false,
}: {
  children: React.ReactNode;
  recordable?: boolean;
}) {
  const [{ categories }, { value: company }] = await Promise.all([
    filters(),
    getSettings(),
  ]);
  return (
    <CartProvider>
      <SmoothScroll />
      <HoverUnderlines />
      <div id="inicio-pagina" aria-hidden="true" />
      <Header
        instagram={company.instagram}
        categories={[
          ...new Set(categories.map((c) => categoryParts(c)[0])),
        ].slice(0, 8)}
      />
      <main id="contenido">{children}</main>
      <Footer company={company} recordable={recordable && !!measurementConfig(process.env)?.clarity} />
    </CartProvider>
  );
}
