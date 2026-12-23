"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowDown, CalendarDays, ShoppingBag, Send, MessagesSquare, Check } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";
import { companyCopy } from "@/features/i18n/company-copy";
import { afterHomeEntry, PageArrival } from "./page-motion";
import { rentalSteps } from "@/features/editorial/rental-steps";

const icons = [ShoppingBag, CalendarDays, Send, MessagesSquare, Check];
const steps = rentalSteps.map((step, index) => ({ ...step, icon: icons[index] }));
function setupScroll(hero: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.to(".hero-media", {
    yPercent: 22,
    ease: "none",
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
  });
  const title = hero.querySelector("h1")!;
  const header = document.querySelector(".site-header");
  const headerHeight = () => header?.getBoundingClientRect().height ?? 0;
  gsap.fromTo(title, { filter: "blur(0px)" }, {
    filter: "blur(8px)",
    ease: "sine.inOut",
    scrollTrigger: {
      trigger: title,
      start: () => `clamp(top ${headerHeight() + title.offsetHeight * 0.45}px)`,
      end: () => `bottom ${headerHeight()}px`,
      scrub: true,
    },
  });
}

// Start the existing sequence on the server-rendered elements, even on a slow connection.
const beginEntry = `(() => {
  const marker = document.querySelector('script[data-home-entry="pending"]');
  if (!marker) return;
  const hero = document.currentScript.parentElement;
  const video = hero.querySelector('video');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const { signal } = events;
  let deadline;
  function finish() {
    clearTimeout(deadline);
    events.abort();
    if (marker.dataset.homeEntry) marker.dataset.homeEntry = 'done';
  }
  if (motion.matches || document.hidden || navigator.connection?.saveData || scrollY || hero.matches(':focus-within'))
    return finish();
  video.preload = 'auto';
  for (const event of ['scroll', 'wheel', 'pointerdown', 'keydown', 'focusin', 'pagehide'])
    window.addEventListener(event, finish, { once: true, passive: true, signal });
  motion.addEventListener('change', finish, {signal});
  function start() {
    if (signal.aborted || marker.dataset.homeEntry !== 'pending') return finish();
    marker.dataset.homeEntry = 'playing';
    hero.querySelector('.hero-guide li:last-child p').addEventListener('animationend', finish, {signal});
    deadline = setTimeout(finish, 1500);
  }
  const curtain = document.querySelector('[data-entered] [data-jug]')?.getAnimations()[0];
  if (curtain) curtain.finished.then(start, start);
  else start();
})();`;

export function Hero({
  photo,
}: {
  photo: { src: string; alt: string } | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useLayoutEffect(() => {
    const hero = ref.current;
    const media = video.current;
    if (!hero || !media) return;
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const events = new AbortController();
      const { signal } = events;
      let scroll: gsap.Context | undefined;
      const stopWaiting = afterHomeEntry(() => {
        scroll = gsap.context(() => setupScroll(hero), hero);
      });
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (!saveData) {
        const play = () => {
          if (!document.hidden && media.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA)
            void media.play().catch(() => {});
        };
        media.addEventListener("playing", () => { media.dataset.playing = ""; }, { signal });
        media.addEventListener("error", () => { delete media.dataset.playing; }, { signal });
        media.addEventListener("loadeddata", play, { once: true, signal });
        document.addEventListener("visibilitychange", () => document.hidden ? media.pause() : play(), { signal });
        if (media.preload !== "auto") media.preload = "auto";
        play();
      }
      return () => {
        events.abort();
        stopWaiting();
        scroll?.revert();
        media.pause();
        delete media.dataset.playing;
      };
    }, hero);
    return () => motion.revert();
  }, []);

  return (
    <div className="hero" ref={ref}>
      <PageArrival path="/" />
      <div data-arrival-backdrop className="hero-media">
        {photo && (
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            preload
            fetchPriority="high"
            unoptimized
            className="heroimage"
            data-arrival-image
          />
        )}
        <video
          ref={video}
          className="hero-video"
          muted
          playsInline
          loop
          preload="none"
          suppressHydrationWarning
          aria-hidden="true"
        >
          <source src="/video/portada.mp4" type="video/mp4" />
        </video>
      </div>
      <div className="hero-shade" />
      <div className="hero-copy">
        <p data-arrival-copy className="eyebrow light">
          <span /> ALQUILER DE ATREZO
        </p>
        <h1>
          <span className="hero-title">
            <span className="hero-title-line"><span>Objetos</span></span>{" "}
            <span className="hero-title-line"><span>con historia.</span></span>
          </span>
        </h1>
        <p data-arrival-copy className="hero-intro">
          <span>{companyCopy.home.es}</span>
        </p>
        <Link data-arrival-copy className="herobutton" href="/catalogo">
          Explorar el catálogo <ArrowUpRight size={18} />
        </Link>
      </div>
      <section data-arrival-copy className="hero-guide" aria-labelledby="guide-heading">
        <h2 id="guide-heading"><span>Cómo alquilar</span></h2>
        <ol>
          {steps.map(({ icon: Icon, title, text }, index) => (
            <li key={title} style={{ "--cue": `${190 + index * 125}ms` } as React.CSSProperties}>
              <span className="guide-icon" aria-hidden="true">
                <svg className="guide-ring" viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="16" r="15.5" pathLength="1" stroke="currentColor" />
                </svg>
                <Icon size={16} />
              </span>
              <div className="guide-text">
                <div><strong>{title}</strong></div>
                <div><p>{text}</p></div>
              </div>
              {index < steps.length - 1 && <span className="guide-line" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      </section>
      <a
        className="hero-down"
        href="#categorias"
        aria-label="Explorar categorías"
      >
        <ArrowDown size={20} />
      </a>
      <script dangerouslySetInnerHTML={{ __html: beginEntry }} />
    </div>
  );
}
