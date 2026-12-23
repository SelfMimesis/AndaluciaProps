import { Wordmark } from "./wordmark";
import styles from "./brand-entrance.module.css";

// Move the ends and the belly of the original lip together, keeping a single crease.
function lipAt(stretch: number) {
  const left = 11.5 - stretch;
  const right = 36.5 + stretch;
  const corner = 32.6 - 1.15 * stretch;
  const top = 34.8 + 2.1 * stretch;
  const bottom = 37.2 + 2.8 * stretch;
  return `M${left} ${corner}C18 ${top} 30 ${top} ${right} ${corner}C32.4 ${bottom} 15.6 ${bottom} ${left} ${corner}Z`;
}

const gestureFrames = 18;
// Frames 7, 12 and 15 mark full extension and two progressively smaller rebounds.
const poses = [[0, 0], [7, 1], [12, -0.22], [15, 0.06], [gestureFrames, 0]];
const spoutKeys = poses.map(([frame, stretch]) => ({
  offset: frame / gestureFrames, easing: "ease-in-out",
  transform: `rotate(${-6 * stretch}deg) skewX(${-9 * stretch}deg) scale(1, ${1 + 0.19 * stretch})`,
}));
const lipKeys = poses.map(([frame, stretch]) => ({
  offset: frame / gestureFrames, easing: "ease-in-out", d: `path("${lipAt(stretch)}")`,
}));

// Runs as the initial document is parsed, before React or the hero media are ready.
const activate = `(() => {
  const layer = document.currentScript.parentElement;
  const path = location.pathname.replace(/\\/$/, '') || '/';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function play() {
    if (!layer.isConnected || document.hidden || motion.matches || navigator.connection?.saveData) return;
    const events = new AbortController();
    function finish() {
      clearTimeout(deadline);
      clearTimeout(opening);
      delete layer.dataset.entered;
      delete layer.dataset.opening;
      events.abort();
    }
    for (const event of ['pointerdown', 'keydown', 'wheel', 'pagehide']) {
      window.addEventListener(event, finish, { capture: true, passive: true, signal: events.signal });
    }
    const width = innerWidth, height = innerHeight;
    window.addEventListener('resize', () => {
      if (innerWidth !== width || innerHeight !== height) finish();
    }, {signal: events.signal});
    window.addEventListener('scroll', () => { if (scrollY > 0) finish(); }, {passive: true, signal: events.signal});
    motion.addEventListener('change', finish, {signal: events.signal});
    layer.dataset.entered = '';
    const deadline = setTimeout(finish, 1500);
    const opening = setTimeout(() => { layer.dataset.opening = ''; }, 690);
    const target = document.querySelector('.header-brand .header-botijo');
    const jug = layer.querySelector('[data-jug]');
    const from = jug.getBoundingClientRect();
    const to = target?.getBoundingClientRect();
    if (!from.height || !to?.height) return finish();
    layer.style.setProperty('--jug-x', (to.left + to.width / 2 - from.left - from.width / 2) + 'px');
    layer.style.setProperty('--jug-y', (to.top + to.height / 2 - from.top - from.height / 2) + 'px');
    layer.style.setProperty('--jug-scale', String(to.height / from.height));
    layer.style.setProperty('--jug-ink', getComputedStyle(target).color);
    jug.addEventListener('animationend', event => { if (event.target === jug) finish(); }, {signal: events.signal});
    const timing = {duration: ${gestureFrames * 1000 / 24}, easing: 'steps(${gestureFrames}, end)'};
    const spout = document.querySelector('.header-brand [data-botijo-spout]');
    const lip = layer.querySelector('[data-lip]');
    for (const [part, keys] of [[spout, ${JSON.stringify(spoutKeys)}], [lip, ${JSON.stringify(lipKeys)}]]) {
      const motion = part?.animate?.(keys, timing);
      if (motion) events.signal.addEventListener('abort', () => motion.cancel(), {once: true});
    }
    window.dispatchEvent(new Event('ap:entrance-start'));
  }
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  try {
    if (sessionStorage.getItem('ap-brand-entrance')) return;
    sessionStorage.setItem('ap-brand-entrance', '1');
    if (!['/', '/nosotros', '/catalogo', '/novedades', '/contacto'].includes(path)
      || location.hash || location.search || scrollY || document.hidden || motion.matches || navigator.connection?.saveData
      || navigationType === 'back_forward' || navigationType === 'reload') return;
    play();
  } catch {}
})();`;

const lip = lipAt(0);
const readings = ["00", "12", "28", "46", "65", "84", "100"];

export function BrandEntrance() {
  return (
    <div className={styles.entrance} data-brand-entrance="" aria-hidden="true" translate="no" suppressHydrationWarning>
      <div className={styles.curtain} data-curtain="" />
      <div className={styles.signature}>
        <svg data-jug="" className={styles.jug} viewBox="7 0 34 64" focusable="false">
          <use href="#ap-botijo-silhouette" fill="currentColor" />
          <g data-face="">
            <path d={lip} fill="currentColor" stroke="currentColor" strokeWidth="0.5" />
            <path data-lip="" d={lip} fill="var(--green)" />
          </g>
        </svg>
        <div data-signature-name="" className={styles.name}><Wordmark /></div>
      </div>
      <div data-counter="" className={styles.counter} dir="ltr">
        <span className={styles.window}><span className={styles.reel} data-count="">
          {readings.map(value => <span key={value}>{value}</span>)}
        </span></span><small>%</small>
      </div>
      <script dangerouslySetInnerHTML={{ __html: activate }} />
    </div>
  );
}
