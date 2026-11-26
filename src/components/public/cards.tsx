import Image from "next/image";
import { PieceLink } from "./catalog-navigation";
import { PlusButton } from "./selection-controls";
import type { Product } from "@/features/catalog/model";
export function ProductCard({ product: p }: { product: Product }) {
  return (
    <article className="product">
      <div className="productphoto">
        <PieceLink aria-label={p.name} href={"/catalogo/" + p.slug}>
          {p.images[0] ? (
            <Image
              unoptimized={p.images[0].src.startsWith("/media/")}
              src={p.images[0].src}
              alt={p.images[0].alt || p.name}
              fill
              sizes="(max-width: 650px) 50vw, 25vw"
            />
          ) : (
            <span>Fotografía pendiente</span>
          )}
        </PieceLink>
        <PlusButton
          product={{
            id: p.id,
            name: p.name,
            slug: p.slug,
            image: p.images[0]?.src ?? null,
          }}
        />
      </div>
      <div className="tiny">{p.sku || p.categories[0]}</div>
      <h3>
        <PieceLink href={"/catalogo/" + p.slug}>{p.name}</PieceLink>
      </h3>
      {p.categories[0] && <p>{p.categories[0]}</p>}
    </article>
  );
}
