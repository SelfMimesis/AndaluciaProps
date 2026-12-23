import { HomeGallery, type GalleryLayout } from "./home-gallery";
import { HomeGalleryCard } from "./home-gallery-card";
import type { Product } from "@/features/catalog/model";

export function ProductGallery({ id, title, products, layout }: {
  id: string;
  title: string;
  products: Product[];
  layout?: GalleryLayout;
}) {
  if (!products.length) return null;
  return (
    <HomeGallery id={id} title={title} catalogLink="Ver todo el catálogo" layout={layout} showPieceArrows>
      {products.map((p, index) => (
        <HomeGalleryCard key={p.id} index={index} name={p.name} eager={layout === "contained" && index === 0}
          href={"/catalogo/" + p.slug} image={p.images[0] ?? null}
          detail={p.categories[0]} product={{ id: p.id, slug: p.slug, name: p.name }} />
      ))}
    </HomeGallery>
  );
}
