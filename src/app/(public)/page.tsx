import { configured } from "@/lib/supabase";
import { sample, search } from "@/features/catalog/repository";
import { catalogUrl, emptyQuery } from "@/features/catalog/model";
import { featuredCategories } from "@/features/catalog/featured";
import { Hero } from "@/components/public/hero";
import { HomeGallery } from "@/components/public/home-gallery";
import { HomeGalleryCard } from "@/components/public/home-gallery-card";
export const metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "es_ES", url: "/", title: "Andalucía Props · Alquiler de atrezzo",
    description: "Archivo de mobiliario y atrezzo en Utrera para cine, publicidad y escena.", images: ["/sample/hero.webp"] },
};
export default async function Home() {
  const [{ hero }, { products }] = await Promise.all([
    sample(),
    search(emptyQuery, 10),
  ]);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "Organization", name: "Andalucía Props",
        url: new URL("/", site).href, logo: new URL("/icon.svg", site).href,
      }).replace(/</g, "\\u003c") }} />
      <Hero photo={hero} />
      <HomeGallery
        id="categorias"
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
      <HomeGallery
        id="ultimas-incorporaciones"
        title={configured ? "Últimas incorporaciones" : "Selección del archivo"}
        catalogLink="Ver las piezas"
      >
        {products.map((p, index) => (
          <HomeGalleryCard
            key={p.id}
            index={index}
            name={p.name}
            href={"/catalogo/" + p.slug}
            image={p.images[0] ?? null}
            detail={p.categories[0]}
            product={{ id: p.id, slug: p.slug, name: p.name }}
          />
        ))}
      </HomeGallery>
    </>
  );
}
