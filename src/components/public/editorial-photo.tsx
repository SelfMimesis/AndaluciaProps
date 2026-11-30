import Image from "next/image";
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
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          preload={preload}
        />
      </div>
      <figcaption className={styles.caption}>
        {photo.caption} · Archivo de producciones
      </figcaption>
    </figure>
  );
}
