"use client";
import { ActivityBadge } from "@/features/rental/activity";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ArrowUpRight, Search, UserRound } from "lucide-react";
import s from "./mobile-navigation.module.css";

import { navigationLinks } from "./navigation-links";

export function MobileNavigation({
  closing,
  onClosed,
  pathname,
  instagram,
  onClose,
}: {
  closing: boolean;
  onClosed: () => void;
  pathname: string;
  instagram: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const motion = useRef<gsap.core.Timeline | null>(null);
  useLayoutEffect(() => {
    const panel = ref.current!;
    const background = document.querySelectorAll<HTMLElement>(
      "main:not([inert]), footer:not([inert]), .skip:not([inert])",
    );
    background.forEach((element) => {
      element.inert = true;
    });
    const context = gsap.context(() => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const header = panel.closest("header")!;
      const palette = getComputedStyle(header);
      const belowBar = 100 * (1 - header.offsetHeight / panel.offsetHeight);
      motion.current = gsap
        .timeline({ onReverseComplete: onClosed })
        .fromTo(
          panel,
          { clipPath: "inset(0 0 100% 0)" },
          {
            clipPath: `inset(0 0 ${belowBar}% 0)`,
            duration: 0.18,
            ease: "power1.in",
          },
        )
        .to(panel, {
          clipPath: "inset(0 0 0% 0)",
          duration: 0.38,
          ease: "power2.out",
        })
        .from(
          `.${s.links} a`,
          { y: -12, opacity: 0, stagger: 0.035, duration: 0.24 },
          0.23,
        )
        .fromTo(
          header,
          { "--mobile-ink": palette.getPropertyValue("--nav-ink").trim() },
          { "--mobile-ink": palette.getPropertyValue("--green").trim(), duration: 0.12, ease: "sine.inOut" },
          0.06,
        );
    }, panel);
    return () => {
      context.revert();
      motion.current = null;
      background.forEach((element) => {
        element.inert = false;
      });
    };
  }, [onClosed]);
  useLayoutEffect(() => {
    if (!closing) return;
    if (
      motion.current &&
      motion.current.time() > 0 &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      motion.current.timeScale(1.45).reverse();
    } else {
      onClosed();
    }
  }, [closing, onClosed]);
  return (
    <nav
      ref={ref}
      id="mobile-navigation"
      aria-label="Menú principal"
      className={s.panel}
    >
      <div className={s.sheet}>
        <div className={s.body}>
          <Link
            className={s.account}
            href="/cuenta"
            onClick={onClose}
            aria-label="Mi cuenta y solicitudes"
            aria-describedby="mobile-account-activity"
            aria-current={pathname === "/cuenta" ? "page" : undefined}
          >
            <UserRound size={21} aria-hidden="true" />
            <span>Mi cuenta</span>
            <ActivityBadge id="mobile-account-activity" />
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
          <div className={s.links} data-menu-ink>
            {navigationLinks.map(([name, href]) => (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                aria-current={pathname === href ? "page" : undefined}
              >
                <span data-ink-label>{name}</span>
              </Link>
            ))}
          </div>
          <div className={s.bottom}>
            <Link className={s.contact} href="/contacto" onClick={onClose}>
              Contacto
            </Link>
            <form className={s.search} action="/catalogo" role="search">
              <input
                name="q"
                type="search"
                aria-label="Nombre, material o estilo"
                placeholder="Nombre, material o estilo"
                maxLength={150}
                required
              />
              <button aria-label="Buscar">
                <Search size={19} />
              </button>
            </form>
            <div className={s.utilities}>
              {instagram && (
                <a href={instagram} onClick={onClose}>
                  Instagram ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
