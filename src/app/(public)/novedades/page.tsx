import { PageArrival } from "@/components/public/page-motion";
import { ContentImage } from "@/components/public/content-image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { ProductGallery } from "@/components/public/product-gallery";
import { sectionMetadata } from "@/components/public/editorial-section";
import { emptyQuery } from "@/features/catalog/model";
import { editorial, search } from "@/features/catalog/repository";
import { companyCopy } from "@/features/i18n/company-copy";
import { configured } from "@/lib/supabase";
import { PublicationDate } from "./publication-date";
import s from "./news.module.css";

export const metadata = { ...sectionMetadata("novedades"), description: companyCopy.news.es };

export default async function Page() {
  const [news, { products }] = await Promise.all([editorial("news"), search(emptyQuery, 20)]);
  return (
    <div className={s.page}>
      <header className={s.masthead}>
        <PageArrival path="/novedades" />
        <h1>Novedades</h1>
        <div data-arrival-copy className={s.intro}>
          {products.length > 0 && <p>{companyCopy.news.es}</p>}
          {!products.length && !news.length && <p>Aún no hay novedades publicadas.</p>}
          {products.length > 0 && news.length > 0 && (
            <a className={s.link} href="#noticias-del-almacen">Noticias del almacén <ArrowDown size={15} aria-hidden="true" /></a>
          )}
          {!products.length && (
            <Link className={s.link} href="/catalogo">Ver todo el catálogo <ArrowUpRight size={15} aria-hidden="true" /></Link>
          )}
        </div>
      </header>

      <ProductGallery id="ultimas-incorporaciones" layout="contained"
        title={configured ? "Últimas incorporaciones" : "Selección del archivo"} products={products} />

      {news.length > 0 && (
        <section className={s.journal} id="noticias-del-almacen" aria-labelledby="noticias-titulo">
          <h2 data-section-reveal id="noticias-titulo">Noticias del almacén</h2>
          {news.map(entry => (
            <article data-section-reveal key={entry.id} className={s.entry}>
              <div className={s.entryHeading}>
                {entry.published_on && <PublicationDate day={entry.published_on} />}
                <h3>{entry.title}</h3>
              </div>
              <div className={s.entryText}>
                {entry.cover_path && <ContentImage unoptimized src={"/media/" + entry.cover_path}
                  width={1000} height={600} alt={entry.title} />}
                {entry.body && <p>{entry.body}</p>}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
