"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
} from "react";
import { gsap } from "gsap";
import {
  Search,
  ShoppingBag,
  ChevronDown,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import { useCart } from "@/features/cart/store";
import { MobileNavigation } from "./mobile-navigation";
export function Wordmark() {
  return (
    <span className="wordmark">
      andalucía<span className="wordmark-props">props</span>
      <i>.</i>
    </span>
  );
}
export function Header({
  categories,
  instagram,
}: {
  categories: string[];
  instagram: string;
}) {
  const pathname = usePathname();
  const [open, set] = useState<
    "menu" | "closing-menu" | "search" | "catalog" | null
  >(null);
  const menuVisible = open === "menu" || open === "closing-menu";
  const menuButton = useRef<HTMLButtonElement>(null);
  const finishClosing = useCallback(() => {
    set(null);
    menuButton.current?.focus({ preventScroll: true });
  }, []);
  const ref = useRef<HTMLElement>(null);
  const jug = useRef<HTMLSpanElement>(null);
  const { cart } = useCart();
  useLayoutEffect(() => {
    const icon = jug.current;
    if (!icon) return;
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const frames = 8;
      let previous = -1;
      const update = () => {
        const frame = Math.floor(Math.max(0, window.scrollY) / 32) % frames;
        if (frame === previous) return;
        previous = frame;
        icon.style.backgroundPositionY = `${(frame / (frames - 1)) * 100}%`;
      };
      update();
      window.addEventListener("scroll", update, { passive: true });
      return () => {
        window.removeEventListener("scroll", update);
        icon.style.removeProperty("background-position-y");
      };
    });
    return () => motion.revert();
  }, []);
  useLayoutEffect(() => {
    const header = ref.current;
    const hero = document.querySelector<HTMLElement>("main .hero");
    if (pathname !== "/" || !header || !hero) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const tint = gsap.fromTo(
      header,
      {
        "--nav-tint": "rgba(15,29,23,0.83)",
        "--nav-blur": "16px",
        "--nav-sheen": 0.06,
      },
      {
        "--nav-tint": getComputedStyle(header)
          .getPropertyValue("--green")
          .trim(),
        "--nav-blur": "0px",
        "--nav-sheen": 0,
        ease: "sine.inOut",
        paused: true,
      },
    );
    const update = () => {
      const bounds = hero.getBoundingClientRect();
      const distance = Math.max(1, bounds.height - header.offsetHeight);
      const progress = gsap.utils.clamp(0, 1, -bounds.top / distance);
      tint.progress(reduced.matches ? Number(progress >= 1) : progress);
      header.toggleAttribute("data-solid", progress >= 1);
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(hero);
    resize.observe(header);
    window.addEventListener("scroll", update, { passive: true });
    reduced.addEventListener("change", update);
    return () => {
      window.removeEventListener("scroll", update);
      reduced.removeEventListener("change", update);
      resize.disconnect();
      tint.revert();
      header.removeAttribute("data-solid");
    };
  }, [pathname]);
  useEffect(() => {
    function close(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) set(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape")
        set((current) =>
          current === "menu" || current === "closing-menu"
            ? "closing-menu"
            : null,
        );
    }
    const mobile = matchMedia("(max-width: 960px)");
    const reset = () => set(null);
    mobile.addEventListener("change", reset);
    window.addEventListener("popstate", reset);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      mobile.removeEventListener("change", reset);
      window.removeEventListener("popstate", reset);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const brand = (
    <Link
      className="header-brand"
      aria-label="andalucíaprops. Inicio"
      href="/"
      onClick={() => set(null)}
    >
      <span className="header-botijo" ref={jug} aria-hidden="true" />
      <Wordmark />
    </Link>
  );
  const quantity = cart.items.reduce((n, i) => n + i.quantity, 0);
  const bag = (
    <Link
      className="bag"
      href="/seleccion"
      onClick={() => set(null)}
      aria-label={`Mi selección, ${quantity} ${quantity === 1 ? "pieza" : "piezas"}`}
    >
      <ShoppingBag size={17} />
      <span>Mi selección</span>
      <b>{quantity}</b>
    </Link>
  );
  return (
    <header
      ref={ref}
      data-menu-open={menuVisible || undefined}
      className={
        pathname === "/" ? "site-header header-overlay" : "site-header"
      }
    >
      <div className="mainnav">
        {brand}
        <nav aria-label="Principal">
          <button
            aria-expanded={open === "catalog"}
            onClick={() => set(open === "catalog" ? null : "catalog")}
          >
            Catálogo <ChevronDown size={14} />
          </button>
          <Link
            href="/nosotros"
            aria-current={pathname === "/nosotros" ? "page" : undefined}
            onClick={() => set(null)}
          >
            Nosotros
          </Link>
          <Link
            href="/portfolio"
            aria-current={pathname === "/portfolio" ? "page" : undefined}
            onClick={() => set(null)}
          >
            Proyectos
          </Link>
          <Link
            href="/contacto"
            aria-current={pathname === "/contacto" ? "page" : undefined}
            onClick={() => set(null)}
          >
            Contacto
          </Link>
        </nav>
        <div className="navtools">
          <Link
            href="/cuenta"
            className="icon desktop-tool"
            aria-label="Mi cuenta y solicitudes"
            onClick={() => set(null)}
          >
            <UserRound size={19} />
          </Link>
          <button
            className="icon desktop-tool"
            aria-label="Buscar en el catálogo"
            aria-expanded={open === "search"}
            onClick={() => set(open === "search" ? null : "search")}
          >
            <Search size={21} />
          </button>
          {bag}
          <button
            ref={menuButton}
            className="mobile-menu icon"
            aria-label={menuVisible ? "Cerrar menú" : "Abrir navegación"}
            aria-controls={menuVisible ? "mobile-navigation" : undefined}
            aria-expanded={menuVisible}
            onClick={() => set(menuVisible ? "closing-menu" : "menu")}
          >
            {menuVisible ? (
              <X size={24} />
            ) : (
              <Menu size={24} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
      {menuVisible && (
        <MobileNavigation
          closing={open === "closing-menu"}
          onClosed={finishClosing}
          pathname={pathname}
          instagram={instagram}
          onClose={() => set(null)}
        />
      )}
      {(open === "search" || open === "catalog") && (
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
              {categories
                .map((c) => [c, "/catalogo?categoria=" + encodeURIComponent(c)])
                .map(([n, h]) => (
                  <Link
                    href={h}
                    key={n}
                    aria-current={pathname === h ? "page" : undefined}
                    onClick={() => set(null)}
                  >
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
