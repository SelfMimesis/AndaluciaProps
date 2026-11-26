"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { Expand, X } from "lucide-react";
import type { Product } from "@/features/catalog/model";
export function Gallery({
  images,
  name,
}: {
  images: Product["images"];
  name: string;
}) {
  const [index, set] = useState(0);
  const dlg = useRef<HTMLDialogElement>(null);
  if (!images.length)
    return <div className="gallerymain">Fotografía pendiente</div>;
  const img = images[index];
  return (
    <div>
      <button
        className="gallerymain"
        {...{ commandfor: "piece-zoom", command: "show-modal" }}
        onClick={() => {
          if (!dlg.current?.open) dlg.current?.showModal();
        }}
        aria-label={"Ampliar " + name}
      >
        <Image
          unoptimized={img.src.startsWith("/media/")}
          src={img.src}
          alt={img.alt || name}
          fill
          sizes="(max-width: 750px) 100vw, 50vw"
          priority
        />
        <Expand size={20} />
      </button>
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((img, i) => (
            <button
              key={img.src}
              aria-pressed={index === i}
              aria-label={"Fotografía " + (i + 1)}
              onClick={() => set(i)}
            >
              <Image
                unoptimized={img.src.startsWith("/media/")}
                src={img.src}
                width={80}
                height={80}
                alt=""
              />
            </button>
          ))}
        </div>
      )}
      <dialog
        suppressHydrationWarning
        id="piece-zoom"
        aria-label={"Fotografía ampliada de " + name}
        ref={dlg}
        className="lightbox"
        onClick={(e) => {
          if (e.target === e.currentTarget) dlg.current?.close();
        }}
      >
        <button
          className="icon"
          {...{ commandfor: "piece-zoom", command: "close" }}
          onClick={() => dlg.current?.close()}
          aria-label="Cerrar"
        >
          <X />
        </button>
        <Image
          unoptimized={img.src.startsWith("/media/")}
          src={img.src}
          alt={img.alt || name}
          width={1400}
          height={1100}
          style={{ width: "100%", height: "80vh", objectFit: "contain" }}
        />
      </dialog>
    </div>
  );
}
