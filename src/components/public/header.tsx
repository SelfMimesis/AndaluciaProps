"use client";
import { ActivityBadge } from "@/features/rental/activity";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
} from "react";
import {
  Search,
  X,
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
  const router = useRouter();
  function preparePage(event: React.SyntheticEvent<HTMLAnchorElement>) {
    const path = event.currentTarget.pathname;
    const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection;
    if (path !== pathname && !connection?.saveData) router.prefetch(path);
  }
  const [open, set] = useState<
    "menu" | "closing-menu" | "search" | "catalog" | null
  >(null);
  const menuVisible = open === "menu" || open === "closing-menu";
  const menuButton = useRef<HTMLButtonElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (open === "search") {
      searchInput.current?.form?.reset();
      searchInput.current?.focus({ preventScroll: true });
    }
  }, [open]);
  const categoryRow = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = categoryRow.current;
    if (!row) return;
    const links = Array.from(row.querySelectorAll("a"));
    function fit() {
      if (!row) return;
      const gap = parseFloat(getComputedStyle(row).columnGap);
      const available = row.getBoundingClientRect().width;
      const widths = links.map(link => link.getBoundingClientRect().width);
      let used = 0;
      links.forEach((link, index) => {
        used += widths[index] + (index ? gap : 0);
        link.toggleAttribute("data-outside-row", index > 0 && used > available);
      });
    }
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(row);
    links.forEach(link => resize.observe(link));
    return () => resize.disconnect();
  }, [open, categories]);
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
  const [overFooter, setOverFooter] = useState(false);
  const { cart } = useCart();
  useLayoutEffect(() => {
    const header = ref.current;
    const footer = document.getElementById("pie-de-pagina");
    if (!header || !footer) return;

    let contact: IntersectionObserver;
    const measureBar = () => {
      const height = header.getBoundingClientRect().height;
      footer.style.setProperty(
        "--bar-height",
        height + "px",
      );
      // Observe contact with the bar, including rounding at fractional zoom.
      contact?.disconnect();
      const inset = Math.max(0, document.documentElement.clientHeight - height - 2);
      contact = new IntersectionObserver(([entry]) => {
        const joined = entry.isIntersecting;
        header.toggleAttribute("data-over-footer", joined);
        setOverFooter(joined);
        if (joined) set((current) => (current === "catalog" ? null : current));
      }, { rootMargin: `0px 0px -${inset}px 0px` });
      contact.observe(footer);
    };
    measureBar();
    const resize = new ResizeObserver(measureBar);
    resize.observe(header);
    window.addEventListener("resize", measureBar);
    const observer = new IntersectionObserver(
      ([entry]) => {
        const gap = entry.boundingClientRect.top - header.offsetHeight;
        const blend = entry.isIntersecting ? Math.max(0, Math.min(1, 1 - gap / 160)) : 0;
        header.style.setProperty("--bar-merge", String(blend));
      },
      { threshold: Array.from({ length: 101 }, (_, i) => i / 100), rootMargin: "0px 0px 1px" },
    );
    observer.observe(footer);
    return () => {
      window.removeEventListener("resize", measureBar);
      contact.disconnect();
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
      if (e.key === "Escape") {
        if (searchButton.current?.getAttribute("aria-expanded") === "true")
          searchButton.current.focus({ preventScroll: true });
        set((current) =>
          current === "menu" || current === "closing-menu"
            ? "closing-menu"
            : null,
        );
      }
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
      onMouseEnter={preparePage}
      onFocus={preparePage}
      onClick={() => set(null)}
      onNavigate={(event) => {
        if (pathname === "/" && !location.search && !location.hash) {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: "instant" });
        }
      }}
    >
      <HeaderBotijo overFooter={overFooter} />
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
            onMouseEnter={preparePage}
            onFocus={preparePage}
            aria-current={pathname === "/nosotros" ? "page" : undefined}
            onClick={() => set(null)}
          >
            <span data-ink-label>Nosotros</span>
          </Link>
          <Link
            href="/contacto"
            onMouseEnter={preparePage}
            onFocus={preparePage}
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
            aria-describedby="account-activity"
            onClick={() => set(null)}
          >
            <UserRound size={19} />
            <ActivityBadge id="account-activity" />
          </Link>
          <button
            className="icon desktop-tool"
            ref={searchButton}
            aria-controls="header-search-panel"
            aria-label="Buscar en el catálogo"
            aria-expanded={open === "search"}
            onClick={() => set(open === "search" ? null : "search")}
          >
            {open === "search" ? <X size={21} /> : <Search size={21} />}
          </button>
          {bag}
        </div>
        <button
          ref={menuButton}
          type="button"
          className="mobile-menu"
          aria-describedby="menu-activity"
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
          {!menuVisible && <ActivityBadge id="menu-activity" compact />}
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
      <div id="header-search-panel" className="header-search-reveal" data-open={open === "search"} inert={open !== "search"}>
        <div className="header-search-clip">
          <div className="header-search-panel">
            <form action="/catalogo" role="search">
              <label htmlFor="header-search-query">Buscar en el catálogo</label>
              <div className="header-search-line">
              <input
                id="header-search-query"
                ref={searchInput}
                name="q"
                aria-label="Nombre, material o estilo"
                placeholder="Nombre, material o estilo"
                required
                maxLength={150}
              />
              <button type="submit" aria-label="Buscar"><Search size={20} strokeWidth={1.5} /></button>
              </div>
            </form>
          </div>
        </div>
      </div>
      {open === "catalog" && (
        <div className="navdrop">
            <div className="menulinks" ref={categoryRow} data-menu-ink>
              <Link href="/catalogo" onClick={() => set(null)}>
                Todo el catálogo
              </Link>
              {categories
                .map((c) => [c, "/catalogo?categoria=" + encodeURIComponent(c)])
                .map(([n, h]) => (
                  <Link
                    href={h}
                    prefetch={false}
                    key={n}
                    aria-current={pathname === h ? "page" : undefined}
                    onClick={() => set(null)}
                  >
                    {n}
                  </Link>
                ))}
            </div>
        </div>
      )}
    </header>
  );
}
