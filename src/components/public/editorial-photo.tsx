import { ContentImage } from "@/components/public/content-image";
import type { ArchivePhoto } from "@/features/editorial/archive";
import styles from "@/features/editorial/editorial.module.css";

export function EditorialPhoto({
  photo,
  sizes,
  preload = false,
  className = "",
}: {
  photo: ArchivePhoto;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  return (
    <figure className={className}>
      <div className={styles.photoFrame}>
        <ContentImage
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          quality={85}
          preload={preload}
        />
      </div>
      <figcaption className={styles.caption}>
        {photo.caption}
      </figcaption>
    </figure>
  );
}
