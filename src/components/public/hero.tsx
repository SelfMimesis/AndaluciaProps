"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowDown } from "lucide-react";
import { useEffect, useRef } from "react";
export function Hero({
  photo,
}: {
  photo: { src: string; alt: string } | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia("(prefers-reduced-motion: no-preference)").matches)
      return;
    let live = true;
    let undo: (() => void) | undefined;
    import("gsap").then(({ gsap }) => {
      if (live) {
        const ctx = gsap.context(
          () =>
            gsap.from(".hero-copy", {
              y: 12,
              duration: 0.65,
              ease: "power2.out",
              clearProps: "transform",
            }),
          el,
        );
        undo = () => ctx.revert();
      }
    });
    return () => {
      live = false;
      undo?.();
    };
  }, []);
  return (
    <div className="hero" ref={ref}>
      {photo && (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          preload
          sizes="100vw"
          className="heroimage"
        />
      )}
      <div className="hero-shade" />
      <div className="hero-copy">
        <p className="eyebrow light">
          <span /> ALQUILER DE ATREZZO
        </p>
        <h1>
          Objetos con
          <br />
          <em>historia.</em>
        </h1>
        <p className="hero-intro">
          Mobiliario y atrezzo para cine, publicidad
          <br className="wide" /> y artes escénicas.
        </p>
        <Link className="herobutton" href="/catalogo">
          Explorar el catálogo <ArrowUpRight size={18} />
        </Link>
      </div>
      <a
        className="hero-down"
        href="#categorias"
        aria-label="Explorar categorías"
      >
        <ArrowDown size={20} />
      </a>
    </div>
  );
}
