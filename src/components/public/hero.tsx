"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowDown, Pause, Play, CalendarDays, ShoppingBag, Send, MessagesSquare, Check } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
const steps = [
  { icon: ShoppingBag, title: "Selecciona las piezas", text: "Explora el catálogo y añade las cantidades que necesitas." },
  { icon: CalendarDays, title: "Elige tus fechas", text: "Indica cuándo recogerás y devolverás las piezas." },
  { icon: Send, title: "Envía tu solicitud", text: "Accede a tu cuenta y pide presupuesto para tu proyecto." },
  { icon: MessagesSquare, title: "Afina los detalles", text: "Habla con el almacén desde la conversación de tu solicitud." },
  { icon: Check, title: "Confirma el alquiler", text: "Acepta el presupuesto. El almacén verificará el stock y confirmará la reserva." },
];
export function Hero({
  photo,
}: {
  photo: { src: string; alt: string } | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const media = video.current;
    if (!media) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      if (motion.matches) media!.pause();
      else void media!.play().catch(() => {});
    }
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);
  useLayoutEffect(() => {
    const hero = ref.current;
    if (!hero) return;
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out", clearProps: "transform,opacity,clipPath" } });
      const nav = document.querySelectorAll(".header-overlay .mainnav > *");
      tl.from(nav, { y: -8, duration: 0.55, stagger: 0.06 })
        .from(".hero-copy .eyebrow", { opacity: 0, x: -12, duration: 0.45 }, 0.05)
        .from(".hero-title-line", {
          y: 22, clipPath: "inset(0 0 100% 0)", duration: 0.8, stagger: 0.12,
        }, 0.12)
        .from(".hero-intro, .herobutton", { opacity: 0, y: 12, stagger: 0.1, duration: 0.55 }, 0.42)
        .from("#guide-heading", { opacity: 0, y: 8, duration: 0.5 }, 0.25)
        .from(".guide-track", { scaleY: 0, transformOrigin: "top", duration: 1.45 }, 0.4)
        .from(".guide-icon", { scale: 0.65, opacity: 0, stagger: 0.23, duration: 0.45 }, 0.38)
        .from(".guide-text", { x: 14, opacity: 0, stagger: 0.23, duration: 0.55 }, 0.48);
      const cards = hero.closest("main")?.querySelectorAll("#categorias .categorycard");
      if (cards?.length) tl.from(cards, { y: 16, opacity: 0, stagger: 0.07, duration: 0.65 }, 0.55);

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
    }, hero);
    motion.add("(pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const main = hero.closest("main");
      if (!main) return;
      let destination = window.scrollY;
      let tween: gsap.core.Tween | undefined;
      function stop() {
        tween?.kill();
        tween = undefined;
      }
      function wheel(event: WheelEvent) {
        // Keep touchpad gestures, zoom, horizontal scrolling and controls native.
        if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.deltaX || !event.deltaY ||
          (event.deltaMode === 0 && (Math.abs(event.deltaY) < 80 || !Number.isInteger(event.deltaY))) ||
          (event.target instanceof Element && event.target.closest("dialog,input,select,textarea,[contenteditable=true]"))) {
          stop();
          return;
        }
        const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        destination = gsap.utils.clamp(0, max, (tween ? destination : window.scrollY) + event.deltaY * scale);
        event.preventDefault();
        stop();
        const position = { y: window.scrollY };
        tween = gsap.to(position, {
          y: destination, duration: 0.32, ease: "power2.out",
          onUpdate: () => window.scrollTo({ top: position.y, behavior: "instant" }),
          onComplete: () => { tween = undefined; },
        });
      }
      main.addEventListener("wheel", wheel, { passive: false });
      window.addEventListener("pointerdown", stop, true);
      window.addEventListener("keydown", stop, true);
      return () => {
        stop();
        main.removeEventListener("wheel", wheel);
        window.removeEventListener("pointerdown", stop, true);
        window.removeEventListener("keydown", stop, true);
      };
    });
    return () => motion.revert();
  }, []);
  return (
    <div className="hero" ref={ref}>
      <div className="hero-media">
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
        <video
          ref={video}
          className="hero-video"
          muted
          playsInline
          loop
          preload="none"
          aria-hidden="true"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          <source src="/video/portada.mp4" type="video/mp4" />
        </video>
      </div>
      <div className="hero-shade" />
      <div className="hero-copy">
        <p className="eyebrow light">
          <span /> ALQUILER DE ATREZZO
        </p>
        <h1>
          <span className="hero-title-line">Objetos</span>{" "}
          <span className="hero-title-line">con historia.</span>
        </h1>
        <p className="hero-intro">
          Mobiliario y atrezzo para cine, publicidad
          <br className="wide" /> y artes escénicas.
        </p>
        <Link className="herobutton" href="/catalogo">
          Explorar el catálogo <ArrowUpRight size={18} />
        </Link>
      </div>
      <section className="hero-guide" aria-labelledby="guide-heading">
        <h2 id="guide-heading">Cómo alquilar</h2>
        <div className="guide-path">
          <span className="guide-track" aria-hidden="true" />
          <ol>
          {steps.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <span className="guide-icon"><Icon size={16} aria-hidden="true" /></span>
              <div className="guide-text"><strong>{title}</strong><p>{text}</p></div>
            </li>
          ))}
          </ol>
        </div>
      </section>
      <button
        className="hero-down hero-playback"
        type="button"
        aria-label={playing ? "Pausar vídeo de portada" : "Reproducir vídeo de portada"}
        onClick={() => {
          if (playing) video.current?.pause();
          else void video.current?.play().catch(() => {});
        }}
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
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
