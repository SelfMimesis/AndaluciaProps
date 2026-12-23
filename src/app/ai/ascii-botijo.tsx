"use client";

import { useEffect, useRef } from "react";

// The same 69 silhouettes as the white brand animation, in one horizontal strip.
const cols = 36, rows = 32, frames = 69;
const code = [
  'studio.name = "ANDALUCIA PROPS";   read("/llms.txt");   ',
  'catalogo.map(pieza => pieza.id);   read("/index.md");   ',
  'render(atrezo, decorados, vestuario);   read("/llms-full.txt");   ',
].join("");
const letters = "ANDALUCIAPROPS";

export function AsciiBotijo() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const mask = document.createElement("canvas");
    mask.width = cols;
    mask.height = rows;
    const sample = mask.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx || !sample) return;
    const field = document.createElement("canvas");
    field.width = canvas.width;
    field.height = canvas.height;
    const background = field.getContext("2d");
    if (!background) return;
    // Keep the text field still so the only movement comes from the silhouette.
    const fade = background.createLinearGradient(0, 0, field.width, 0);
    fade.addColorStop(0, "#ced7c933");
    fade.addColorStop(.58, "#ced7c940");
    fade.addColorStop(1, "#ced7c900");
    background.fillStyle = fade;
    background.font = "16px monospace";
    for (let row = 0; row < 80; row++) {
      const start = (row * 109) % code.length;
      background.fillText(code.repeat(2).slice(start, start + 113), 0, row * 17 + 14);
    }
    const sprite = new Image();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false, frame = 0, timer = 0;
    ctx.font = "bold 16px monospace";
    sample.imageSmoothingQuality = "high";
    function draw() {
      if (!sample || !ctx) return;
      sample.clearRect(0, 0, cols, rows);
      sample.drawImage(sprite, frame * 192, 0, 192, 256, 0, 0, cols, rows);
      const pixels = sample.getImageData(0, 0, cols, rows).data;
      ctx.clearRect(0, 0, field.width, field.height);
      ctx.drawImage(field, 0, 0);
      // The bowl is solid from the shoulder down. Preserve the handle and spouts.
      for (let y = 0; y < rows; y++) {
        const alpha = (x: number) => pixels[(y * cols + x) * 4 + 3];
        let left = 0, right = cols - 1;
        while (left < cols && alpha(left) < 36) left++;
        while (right > left && alpha(right) < 36) right--;
        for (let x = left; x <= right; x++) {
          const bowl = y >= 14 && y <= 29;
          const coverage = alpha(x);
          if (!bowl && coverage < 28) continue;
          const u = (x - left) / Math.max(1, right - left);
          const light = bowl ? .55 + .45 * Math.sin((u + .12) * Math.PI) : Math.min(1, coverage / 108);
          ctx.globalAlpha = light;
          ctx.fillStyle = "#f8f8e9";
          const offset = Math.floor(frame * 2 * letters.length / frames);
          ctx.fillText(letters[(x + y * 5 + offset) % letters.length], (x + 36) * 9.64, (y + 24) * 17 + 14);
        }
      }
      ctx.globalAlpha = 1;
    }
    function sync() {
      clearInterval(timer);
      if (!visible || document.hidden || !sprite.naturalWidth) return;
      if (motion.matches) frame = 0;
      draw();
      if (!motion.matches) timer = window.setInterval(() => {
        frame = (frame + 1) % frames;
        draw();
      }, 1000 / 8);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(canvas);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sprite.onload = sync;
    sprite.src = "/marca/botijo-blanco-giro.webp";
    return () => {
      clearInterval(timer);
      sprite.onload = null;
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return <canvas ref={ref} dir="ltr" width={1080} height={1360} />;
}
