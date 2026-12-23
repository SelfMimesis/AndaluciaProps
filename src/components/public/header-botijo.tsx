"use client";

import { useEffect, useId, useRef } from "react";

const desktopPixelsPerTurn = 512;
const mobilePixelsPerTurn = 1024;

function handleOutline(left: number, right: number) {
  return `M-4 23C-4 20.5 ${-left} 17 ${-left} 11.2C${-left} 5.7 ${-left * 0.57} 2 0 2C${right * 0.57} 2 ${right} 5.7 ${right} 11.2C${right} 17 4 20.5 4 23L5 26H-5Z`;
}

// Two arcs describe the part of the bore visible through both faces of the clay.
function opening(center: number, radius: number, separation = 0) {
  if (radius <= separation + 0.01) return "";
  const ry = 6.9;
  const height = ry * Math.sqrt(1 - (separation / radius) ** 2);
  return `M${center} ${12.4 - height}a${radius} ${ry} 0 0 1 0 ${2 * height}a${radius} ${ry} 0 0 1 0 ${-2 * height}Z`;
}

function orientation(scrollY: number, pixelsPerTurn = desktopPixelsPerTurn) {
  const angle =
    ((Math.max(0, scrollY) % pixelsPerTurn) / pixelsPerTurn) * 2 * Math.PI;
  const side = Math.cos(angle);
  const depth = Math.sin(angle);
  // The outside has an oval cross-section; only the opening closes edge-on.
  const radius = Math.hypot(7.5 * side, 6 * depth);
  const bore = 4.3 * Math.abs(side);
  const shift = 2.4 * depth * Math.sign(side);
  const cheek = 3.3 * depth;
  const mouth = {
    name: "mouth",
    transform: `translate(${24 - 9 * side} ${28 - 3.5 * depth}) rotate(${-35 * side})`,
  };
  const spout = {
    name: "spout",
    transform: `translate(${24 + 9 * side} ${28 + 3.5 * depth}) rotate(${32 * side})`,
  };
  return {
    wall: handleOutline(radius, radius) + opening(0, bore, Math.abs(shift)),
    face:
      handleOutline(radius - Math.max(0, cheek), radius + Math.min(0, cheek)) +
      opening(shift, bore),
    rear: depth >= 0 ? mouth : spout,
    front: depth >= 0 ? spout : mouth,
  };
}

const resting = orientation(0);

export function HeaderBotijo({ overFooter }: { overFooter: boolean }) {
  const id = useId();
  const wall = useRef<SVGPathElement>(null);
  const face = useRef<SVGPathElement>(null);
  const rear = useRef<SVGUseElement>(null);
  const front = useRef<SVGUseElement>(null);
  const turns = useRef(0);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const compactHeader = matchMedia("(max-width: 960px)");
    function place(node: SVGUseElement | null, part: typeof resting.front) {
      if (!node) return;
      const shape = `#${id}-${part.name}`;
      if (node.getAttribute("href") !== shape) node.setAttribute("href", shape);
      node.setAttribute("transform", part.transform);
    }
    function draw(value: number) {
      turns.current = value;
      const pose = orientation(value, 1);
      wall.current?.setAttribute("d", pose.wall);
      face.current?.setAttribute("d", pose.face);
      place(rear.current, pose.rear);
      place(front.current, pose.front);
    }
    let frame = 0;
    const scrollTurns = () => window.scrollY /
      (compactHeader.matches ? mobilePixelsPerTurn : desktopPixelsPerTurn);
    // Blend back into the scroll-driven angle as the visitor leaves the footer.
    const origin = window.scrollY;
    const difference = turns.current - scrollTurns();
    const offset = difference - Math.round(difference);
    function followScroll() {
      if (!overFooter && !reduced.matches) {
        const weight = Math.max(0, 1 - Math.abs(window.scrollY - origin) / 160);
        draw(scrollTurns() + (origin > 0 ? weight * offset : 0));
      }
    }
    function syncMotion() {
      cancelAnimationFrame(frame);
      if (reduced.matches) return draw(0);
      if (!overFooter) return followScroll();
      const start = turns.current;
      const end = Math.ceil(start);
      if (end === start) return draw(end);
      const since = performance.now();
      const duration = 180 + 480 * (end - start);
      function settle(now: number) {
        const t = Math.min(1, (now - since) / duration);
        draw(end - (end - start) * (1 - t) ** 2);
        if (t < 1) frame = requestAnimationFrame(settle);
      }
      frame = requestAnimationFrame(settle);
    }
    syncMotion();
    window.addEventListener("scroll", followScroll, { passive: true });
    reduced.addEventListener("change", syncMotion);
    compactHeader.addEventListener("change", syncMotion);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", followScroll);
      reduced.removeEventListener("change", syncMotion);
      compactHeader.removeEventListener("change", syncMotion);
    };
  }, [id, overFooter]);

  return (
    <svg
      className="header-botijo"
      viewBox="7 0 34 64"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <g id={`${id}-mouth`} fill="white">
          <path d="M-3.8 2-3.5-5.8Q-5.2-6.1-5.2-7.5A5.2 2.1 0 0 1 5.2-7.5Q5.2-6.1 3.5-5.8L3.8 2Z" />
          <ellipse cy="-7.6" rx="3.5" ry="1.05" fill="#666" />
        </g>
        <g id={`${id}-spout`} fill="white">
          <path d="M-3.2 2-2-6.5Q-2.8-6.8-2.8-7.9A2.8 1.65 0 0 1 2.8-7.9Q2.8-6.8 2-6.5L3.2 2Z" />
          <ellipse cy="-8" rx="1.55" ry=".8" fill="#666" />
        </g>
        <mask
          id={`${id}-clay`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="48"
          height="64"
          fill="white"
        >
          <use
            ref={rear}
            href={`#${id}-${resting.rear.name}`}
            transform={resting.rear.transform}
          />
          <g transform="translate(24 0)" fillRule="evenodd">
            <path ref={wall} fill="#bcbcbc" d={resting.wall} />
            <path ref={face} d={resting.face} />
          </g>
          <path
            fillRule="evenodd"
            d="M24 21.6C21.5 21.6 20.1 23.1 17.6 24.7C11.3 28.5 7 31.7 7 38.6C7 44.6 10 52.3 13.4 57.4C15 59.9 18.5 60.8 24 60.8S33 59.9 34.6 57.4C38 52.3 41 44.6 41 38.6C41 31.7 36.7 28.5 30.4 24.7C27.9 23.1 26.5 21.6 24 21.6ZM11.5 32.6C18 34.8 30 34.8 36.5 32.6C32.4 37.2 15.6 37.2 11.5 32.6Z"
          />
          <g data-botijo-spout="">
            <use
              ref={front}
              href={`#${id}-${resting.front.name}`}
              transform={resting.front.transform}
            />
          </g>
        </mask>
      </defs>
      <rect id="ap-botijo-silhouette" width="48" height="64" mask={`url(#${id}-clay)`} />
    </svg>
  );
}
