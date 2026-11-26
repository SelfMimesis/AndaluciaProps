"use client";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  ArrowUpRight,
  MapPin,
} from "lucide-react";
import { useCart } from "@/features/cart/store";
export function Wordmark() {
  return (
    <span className="wordmark">
      andalucía<span>props</span>
      <i>.</i>
    </span>
  );
}
export function Header({ categories }: { categories: string[] }) {
  const [open, set] = useState<"menu" | "search" | "catalog" | null>(null);
  const ref = useRef<HTMLElement>(null);
  const { cart } = useCart();
  useEffect(() => {
    function close(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) set(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") set(null);
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <header ref={ref}>
      <div className="utility">
        <div>
          <MapPin size={12} /> Utrera, Sevilla
        </div>
        <a href="mailto:info@andaluciaprops.es">
          info@andaluciaprops.es <ArrowUpRight size={12} />
        </a>
      </div>
      <div className="mainnav">
        <Link
          aria-label="andalucíaprops. Inicio"
          href="/"
          onClick={() => set(null)}
        >
          <Wordmark />
        </Link>
        <nav aria-label="Principal">
          <button
            aria-expanded={open === "catalog"}
            onClick={() => set(open === "catalog" ? null : "catalog")}
          >
            Catálogo <ChevronDown size={14} />
          </button>
          <Link href="/nosotros" onClick={() => set(null)}>
            Nosotros
          </Link>
          <Link href="/portfolio" onClick={() => set(null)}>
            Proyectos
          </Link>
          <Link href="/contacto" onClick={() => set(null)}>
            Contacto
          </Link>
        </nav>
        <div className="navtools">
          <button
            className="icon"
            aria-label="Buscar en el catálogo"
            aria-expanded={open === "search"}
            onClick={() => set(open === "search" ? null : "search")}
          >
            <Search size={21} />
          </button>
          <Link className="bag" href="/seleccion" onClick={() => set(null)}>
            <ShoppingBag size={17} />
            <span>Mi selección</span>
            <b>{cart.items.reduce((n, i) => n + i.quantity, 0)}</b>
          </Link>
          <button
            className="mobile-menu icon"
            aria-label="Abrir navegación"
            aria-expanded={open === "menu"}
            onClick={() => set(open === "menu" ? null : "menu")}
          >
            {open === "menu" ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div className="navdrop">
          {open === "search" ? (
            <form action="/catalogo" onSubmit={() => set(null)}>
              <Search size={20} />
              <input
                autoFocus
                name="q"
                aria-label="Buscar piezas"
                placeholder="Nombre, referencia o material"
                required
                maxLength={150}
              />
              <button className="darkbutton">Buscar</button>
            </form>
          ) : (
            <div className="menulinks">
              <Link href="/catalogo" onClick={() => set(null)}>
                Todo el catálogo ↗
              </Link>
              {(open === "menu"
                ? [
                    ["Nosotros", "/nosotros"],
                    ["Proyectos", "/portfolio"],
                    ["Novedades", "/novedades"],
                    ["Contacto", "/contacto"],
                  ]
                : categories.map((c) => [
                    c,
                    "/catalogo?categoria=" + encodeURIComponent(c),
                  ])
              ).map(([n, h]) => (
                <Link href={h} key={n} onClick={() => set(null)}>
                  {n}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
