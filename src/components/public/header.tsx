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
import {
  Search,
  ShoppingBag,
  ChevronDown,
  UserRound,
} from "lucide-react";
import { useCart } from "@/features/cart/store";
import { MobileNavigation } from "./mobile-navigation";
import { HeaderBotijo } from "./header-botijo";
import { Wordmark } from "./wordmark";
import { LanguageSelect } from "@/features/i18n/language-select";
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
  const restoreMenuFocus = useRef(false);
  const menuScrollY = useRef(0);
  const finishClosing = useCallback(() => {
    restoreMenuFocus.current = true;
    set(null);
  }, []);
  useLayoutEffect(() => {
    if (!menuVisible && restoreMenuFocus.current) {
      restoreMenuFocus.current = false;
      window.scrollTo({ top: menuScrollY.current, behavior: "instant" });
      menuButton.current?.focus({ preventScroll: true });
    }
  }, [menuVisible]);
  const ref = useRef<HTMLElement>(null);
  const { cart } = useCart();
  useLayoutEffect(() => {
    const header = ref.current;
    const footer = document.getElementById("pie-de-pagina");
    if (!header || !footer) return;

    const measureBar = () => {
      footer.style.setProperty(
        "--bar-height",
        header.getBoundingClientRect().height + "px",
      );
    };
    measureBar();
    const resize = new ResizeObserver(measureBar);
    resize.observe(header);
    // The entire footer fits below the bar only at the end of the document.
    const observer = new IntersectionObserver(
      ([entry]) => {
        const atEnd = entry.isIntersecting && entry.intersectionRatio >= 1;
        const gap = entry.boundingClientRect.top - header.offsetHeight;
        const blend = atEnd ? 1 : entry.isIntersecting ? Math.max(0, Math.min(1, 1 - gap / 160)) : 0;
        header.style.setProperty("--bar-merge", String(blend));
        header.toggleAttribute("data-over-footer", atEnd);
        if (atEnd) set((current) => (current === "catalog" ? null : current));
      },
      { threshold: Array.from({ length: 101 }, (_, i) => i / 100), rootMargin: "0px 0px 1px" },
    );
    observer.observe(footer);
    return () => {
      observer.disconnect();
      resize.disconnect();
      footer.style.removeProperty("--bar-height");
      header.removeAttribute("data-over-footer");
      header.style.removeProperty("--bar-merge");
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
      <HeaderBotijo />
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
        <nav className="primary-nav" aria-label="Principal" data-menu-ink>
          <button
            aria-expanded={open === "catalog"}
            onClick={() => set(open === "catalog" ? null : "catalog")}
          >
            <span data-ink-label>Catálogo</span> <ChevronDown size={14} />
          </button>
          <Link
            href="/nosotros"
            aria-current={pathname === "/nosotros" ? "page" : undefined}
            onClick={() => set(null)}
          >
            <span data-ink-label>Nosotros</span>
          </Link>
          <Link
            href="/portfolio"
            aria-current={pathname === "/portfolio" ? "page" : undefined}
            onClick={() => set(null)}
          >
            <span data-ink-label>Proyectos</span>
          </Link>
          <Link
            href="/contacto"
            aria-current={pathname === "/contacto" ? "page" : undefined}
            onClick={() => set(null)}
          >
            <span data-ink-label>Contacto</span>
          </Link>
        </nav>
        <div className="navtools">
          <LanguageSelect onOpen={() => set(null)} />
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
        </div>
        <button
          ref={menuButton}
          type="button"
          className="mobile-menu"
          aria-label={menuVisible ? "Cerrar menú principal" : "Abrir navegación"}
          aria-controls={menuVisible ? "mobile-navigation" : undefined}
          aria-expanded={open === "menu"}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            if (!menuVisible) menuScrollY.current = window.scrollY;
            set(menuVisible ? "closing-menu" : "menu");
          }}
        >
          <span aria-hidden="true"><i /><i /><i /></span>
        </button>
        {menuVisible && (
          <MobileNavigation
            closing={open === "closing-menu"}
            onClosed={finishClosing}
            pathname={pathname}
            instagram={instagram}
            onClose={() => set(null)}
          />
        )}
      </div>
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
            <div className="menulinks" data-menu-ink>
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
