import Image from "next/image";
import { PieceLink } from "./catalog-navigation";
import { PlusButton } from "./selection-controls";
import Link from "next/link";
import {
  catalogUrl,
  categoryParts,
  type Product,
  type Query,
} from "@/features/catalog/model";
import s from "./catalog.module.css";
export function ProductCard({
  product: p,
  query,
}: {
  product: Product;
  query?: Query;
}) {
  const category = p.categories[0];
  const dates =
    query?.pickup && query.due
      ? { pickup: query.pickup, due: query.due }
      : undefined;
  const href =
    "/catalogo/" +
    p.slug +
    (dates
      ? "?" +
        new URLSearchParams({ recogida: dates.pickup, devolucion: dates.due })
      : "");
  return (
    <article className="product">
      <div className="productphoto">
        <PieceLink aria-label={p.name} href={href}>
          {p.images[0] ? (
            <Image
              unoptimized={p.images[0].src.startsWith("/media/")}
              src={p.images[0].src + (process.env.AP_LOCAL_MEDIA_ROOT && p.images[0].src.startsWith("/media/") ? "?size=card" : "")}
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
            scroll={false}
            href={catalogUrl(query, { category, page: 1 })}
          >
            {categoryParts(category).at(-1)}
          </Link>
        )
      ) : (
        <div className="tiny">{p.sku || category}</div>
      )}
      <h3>
        <PieceLink href={href}>{p.name}</PieceLink>
      </h3>
      {query ? p.sku && <p>Ref. {p.sku}</p> : category && <p>{category}</p>}
    </article>
  );
}
