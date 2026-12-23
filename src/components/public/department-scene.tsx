"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { ContentImage } from "./content-image";
import styles from "./department-scene.module.css";

type DepartmentSceneProps = {
  construction: boolean;
  src: string;
  poster: string;
  width: number;
  height: number;
  alt: string;
};

export function DepartmentScene({ construction, src, poster, width, height, alt }: DepartmentSceneProps) {
  const stage = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const manualPause = useRef(false);
  const [paused, setPaused] = useState(false);

  useLayoutEffect(() => {
    const scene = stage.current, video = player.current;
    const hero = scene?.closest("header"), track = hero?.parentElement;
    if (!scene || !video || !hero || !track) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-width: 960px)");
    const connection = (navigator as Navigator & { connection?: { saveData: boolean } }).connection;
    const nav = document.querySelector<HTMLElement>(".site-header");
    let visible = false, failed = false, disposed = false, frame = 0;
    let distance = 1, topInset = 0;

    const paint = () => {
      frame = 0;
      const progress = Math.max(0, Math.min(1, (topInset - track.getBoundingClientRect().top) / distance));
      hero.style.setProperty("--scene-progress", String(progress));
    };
    const scroll = () => {
      if (visible && !frame && track.hasAttribute("data-motion")) frame = requestAnimationFrame(paint);
    };
    const layout = () => {
      if (!track.hasAttribute("data-motion")) return;
      topInset = nav?.offsetHeight ?? 0;
      const pin = !(construction && compact.matches) && hero.offsetHeight <= innerHeight - topInset + 2;
      track.toggleAttribute("data-pinned", pin);
      distance = Math.max(1, pin ? track.offsetHeight - hero.offsetHeight : scene.offsetHeight * .45);
      paint();
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      track.removeAttribute("data-motion");
      track.removeAttribute("data-pinned");
      hero.style.removeProperty("--scene-progress");
      scene.removeAttribute("data-ready");
      video.pause();
      if (video.hasAttribute("src")) { video.removeAttribute("src"); video.load(); }
    };
    const fail = () => {
      if (disposed || !video.hasAttribute("src")) return;
      failed = true;
      stop();
    };
    const play = () => {
      if (!track.hasAttribute("data-motion")) return;
      if (!visible || document.hidden) { video.pause(); return; }
      if (!video.hasAttribute("src")) {
        video.preload = manualPause.current ? "auto" : "none";
        video.src = src;
      }
      if (!manualPause.current) void video.play().catch(error => {
        if (error.name !== "AbortError") fail();
      });
    };
    const configure = () => {
      if (motion.matches || connection?.saveData || failed) { stop(); return; }
      track.setAttribute("data-motion", "");
      layout();
      play();
    };
    const ready = () => scene.setAttribute("data-ready", "");
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      play();
      scroll();
    });
    intersection.observe(hero);
    const resize = new ResizeObserver(layout);
    resize.observe(hero);
    if (nav) resize.observe(nav);
    video.addEventListener("loadeddata", ready);
    video.addEventListener("error", fail);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", layout);
    document.addEventListener("visibilitychange", play);
    motion.addEventListener("change", configure);
    configure();
    return () => {
      disposed = true;
      intersection.disconnect();
      resize.disconnect();
      video.removeEventListener("loadeddata", ready);
      video.removeEventListener("error", fail);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", layout);
      document.removeEventListener("visibilitychange", play);
      motion.removeEventListener("change", configure);
      stop();
    };
  }, [construction, src]);

  function toggle() {
    const video = player.current;
    if (!video) return;
    if (paused) {
      void video.play().then(() => { manualPause.current = false; setPaused(false); }, () => setPaused(true));
    } else {
      manualPause.current = true;
      video.pause();
      setPaused(true);
    }
  }

  return <>
    <div data-arrival-backdrop className={styles.scene} data-film-stage="" ref={stage}>
      <div className={styles.framing} data-film-framing="">
        <ContentImage data-arrival-image src={poster} alt={alt} width={width} height={height}
          sizes="(max-width:960px) max(100vw, 105svh), max(108vw, 242svh)" quality={85} preload />
        <video ref={player} className={styles.film} muted loop playsInline preload="none" aria-hidden="true"
          disablePictureInPicture disableRemotePlayback />
      </div>
    </div>
    {!construction && <button className={styles.control} type="button" aria-label={paused ? "Reproducir vídeo" : "Pausar vídeo"} onClick={toggle}>
      {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
    </button>}
  </>;
}
