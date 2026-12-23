import s from "./contact-scene.module.css";

export function ContactScene() {
  return (
    <svg
      className={s.scene}
      viewBox="355 100 378 482"
      preserveAspectRatio="xMidYMin"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="translate(0 -8)">
        <g className={s.enter}>
          <g className={s.boom} fill="currentColor">
            <path d="M-1200 165 447 124 447 127 -1200 169Z" />
            <image
              className={s.mount}
              href="/contacto-micro.webp"
              x="444.5"
              y="105"
              width="60"
              height="65"
            />
          </g>
        </g>
      </g>
      <image
        id="contact-figure"
        href="/contacto-silueta.svg"
        x="398"
        y="126"
        width="292"
        height="432"
      />
    </svg>
  );
}
