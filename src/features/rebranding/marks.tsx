import Image from "next/image";
import type { CSSProperties } from "react";
import { Wordmark } from "@/components/public/wordmark";
import { identities, resource, type Identity } from "./content";
export function SymbolArt({ id }: { id: Identity }) {
  const src = identities[id].asset;
  if (!src) return null;
  return id === "ilustrado" ? (
    <Image
      unoptimized
      loading="eager"
      width={384}
      height={512}
      className="symbol"
      src={src}
      alt=""
    />
  ) : (
    <span
      aria-hidden="true"
      className="symbol stencil"
      style={{ "--stencil": `url("${src}")` } as CSSProperties}
    />
  );
}
export function Mark({ id, stack = false }: { id: Identity; stack?: boolean }) {
  return (
    <span
      translate="no"
      dir="ltr"
      className={"lockup" + (stack ? " stacked" : "")}
    >
      <SymbolArt id={id} />
      <Wordmark />
    </span>
  );
}
export function ObjectPhoto({
  id,
  alt = "",
  className = "",
}: {
  id: string;
  alt?: string;
  className?: string;
}) {
  return (
    <Image
      unoptimized
      loading="eager"
      width={800}
      height={800}
      className={"object " + className}
      src={resource(id + ".webp")}
      alt={alt}
      draggable={false}
    />
  );
}
