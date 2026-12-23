import { ContentImage } from "@/components/public/content-image";
import { PieceLink } from "./catalog-navigation";
import { PlusButton } from "./selection-controls";
import type { Product } from "@/features/catalog/model";
import s from "./home-gallery.module.css";

type Props = {
  index: number;
  name: string;
  href: string;
  image: { src: string; alt?: string | null; dimensions?: readonly [width: number, height: number] } | null;
  detail?: string;
  eager?: boolean;
  product?: Pick<Product, "id" | "slug" | "name">;
};

export function HomeGalleryCard({
  index,
  name,
  href,
  image,
  detail,
  eager,
  product,
}: Props) {
  const localMedia = image?.src.startsWith("/media/");
  const sceneRatio = image?.dimensions && image.dimensions[0] / image.dimensions[1];
  return (
    <li
      data-section-reveal
      className={product ? s.piece : s.scene}
      style={sceneRatio ? { width: `calc(var(--scene-height) * ${sceneRatio})` } : undefined}
    >
      <article className={s.card} data-product-card={product ? true : undefined}>
        <PieceLink
          href={href}
          className={s.link}
          aria-label={name}
          prefetch={false}
        >
          <div className={s.frame}>
            {image ? (
              <ContentImage
                fill
                loading={eager ? "eager" : undefined}
                fetchPriority={eager ? "high" : undefined}
                src={
                  image.src +
                  (localMedia && (process.env.AP_LOCAL_MEDIA_ROOT || (product && process.env.AP_REVISION_LIVE === "1"))
                    ? product
                      ? "?size=card"
                      : "?size=cover"
                    : "")
                }
                unoptimized={localMedia || !!product}
                alt={image.alt || name}
                quality={sceneRatio ? 85 : undefined}
                sizes={
                  sceneRatio
                    ? "auto, min(90vw, 800px)"
                    : "(max-width: 650px) min(57.34vw, 26.67svh), min(24.67vw, 32.67svh, 320px)"
                }
              />
            ) : (
              <span className={s.missing}>Fotografía pendiente</span>
            )}
          </div>
          <div className={s.caption}>
            <span className={s.index} aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <h3 className={product ? "piece-name" : undefined} title={product ? name : undefined}>{name}</h3>
              {detail && <small>{detail}</small>}
            </div>
          </div>
        </PieceLink>
        {product && (
          <PlusButton product={{ ...product, image: image?.src ?? null }} />
        )}
      </article>
    </li>
  );
}
