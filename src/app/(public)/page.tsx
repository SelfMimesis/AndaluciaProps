import { ProductGallery } from "@/components/public/product-gallery";
import { configured } from "@/lib/supabase";
import { sample, search } from "@/features/catalog/repository";
import { catalogUrl, emptyQuery } from "@/features/catalog/model";
import { featuredCategories } from "@/features/catalog/featured";
import { Hero } from "@/components/public/hero";
import { WarehouseIntro } from "@/components/public/warehouse-intro";
import { HomeGallery } from "@/components/public/home-gallery";
import { HomeGalleryCard } from "@/components/public/home-gallery-card";
import { companyCopy } from "@/features/i18n/company-copy";
import { organization } from "@/features/editorial/public-profile";

export const metadata = {
  description: companyCopy.profile.es,
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "es_ES", url: "/", title: "Andalucía Props · Alquiler de atrezo",
    description: companyCopy.profile.es, images: ["/sample/hero.webp"] },
};
export default async function Home() {
  const [{ hero }, { products }, entity] = await Promise.all([
    sample(),
    search(emptyQuery, 10),
    organization(),
  ]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", ...entity,
      }).replace(/</g, "\\u003c") }} />
      <Hero photo={hero} />
      <WarehouseIntro />
      <HomeGallery
        id="categorias"
        layout="full-width"
        title="Categorías"
        catalogLink="Ver el catálogo"
      >
        {featuredCategories.map((c, index) => (
          <HomeGalleryCard
            key={c.name}
            index={index}
            name={c.name}
            href={catalogUrl(emptyQuery, { category: c.category })}
            image={c.image}
          />
        ))}
      </HomeGallery>
      <ProductGallery id="ultimas-incorporaciones" layout="full-width" title={configured ? "Últimas incorporaciones" : "Selección del archivo"} products={products} />
    </>
  );
}
