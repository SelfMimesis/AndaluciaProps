import { ContentImage } from "@/components/public/content-image";
import { PieceLink } from "./catalog-navigation";
import { PlusButton } from "./selection-controls";
import Link from "next/link";
import {
  catalogUrl,
  categoryParts,
  pieceUrl,
  type Product,
  type Query,
} from "@/features/catalog/model";
import s from "./catalog.module.css";
export type CatalogCardProduct = Pick<Product, "id" | "slug" | "name" | "images" | "categories">;
export function ProductCard({
  product: p,
  query,
  localMedia = !!process.env.AP_LOCAL_MEDIA_ROOT || process.env.AP_REVISION_LIVE === "1",
  priority = false,
}: {
  product: CatalogCardProduct;
  query?: Query;
  localMedia?: boolean;
  priority?: boolean;
}) {
  const category = p.categories[0];
  const dates =
    query?.pickup && query.due
      ? { pickup: query.pickup, due: query.due }
      : undefined;
  const href = query ? pieceUrl(p.slug, query) : "/catalogo/" + p.slug;
  return (
    <article className="product" data-product-card>
      <div className="productphoto">
        <PieceLink aria-label={p.name} href={href}>
          {p.images[0] ? (
            <ContentImage
              unoptimized
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              src={p.images[0].src + (localMedia && p.images[0].src.startsWith("/media/") ? "?size=card" : "")}
              alt={p.images[0].alt || p.name}
              fill
              sizes={
                query
                  ? "(max-width: 600px) 100vw, (max-width: 760px) 50vw, (max-width: 1100px) 30vw, (max-width: 1279px) 23vw, (max-width: 1439px) 18vw, 16vw"
                  : "(max-width: 650px) 50vw, 25vw"
              }
            />
          ) : (
            <span>Fotografía pendiente</span>
          )}
        </PieceLink>
        <PlusButton
          dates={dates}
          product={{
            id: p.id,
            name: p.name,
            slug: p.slug,
            image: p.images[0]?.src ?? null,
          }}
        />
      </div>
      {query ? (
        category && (
          <Link
            className={s.cardCategory}
            prefetch={false}
            scroll={false}
            href={catalogUrl(query, { category, page: 1 })}
          >
            {categoryParts(category).at(-1)}
          </Link>
        )
      ) : (
        <div className="tiny">{category}</div>
      )}
      <h3 className="piece-name" title={p.name}>
        <PieceLink href={href}>{p.name}</PieceLink>
      </h3>
    </article>
  );
}
