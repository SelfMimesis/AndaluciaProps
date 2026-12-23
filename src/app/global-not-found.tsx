import { Header } from "@/components/public/header";
import { CartProvider } from "@/features/cart/store";
import { contact } from "@/features/editorial/archive";
import Document from "./site-document";
import Missing from "./not-found";
export { metadata } from "./not-found";

export default function GlobalNotFound() {
  return (
    <Document>
      <CartProvider>
        <div id="inicio-pagina" aria-hidden="true" />
        <Header categories={[]} instagram={contact.instagram} />
        <main id="contenido"><Missing /></main>
      </CartProvider>
    </Document>
  );
}
