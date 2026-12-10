"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { gsap } from "gsap";
import { Check } from "lucide-react";
import { selectLanguage, useLanguage } from "./client";
import { interfaceText } from "./interface";
import { languages, type Language } from "./languages";
import s from "./language-select.module.css";

const codes = Object.keys(languages) as Language[];

export function LanguageSelect({ onOpen }: { onOpen?: () => void }) {
  const language = useLanguage();
  const label =
    language === "es" ? "Idioma" : interfaceText("Idioma", language);
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  function show() {
    onOpen?.();
    setOpen(true);
  }
  function dismiss() {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  }
  useLayoutEffect(() => {
    const panel = menu.current;
    if (!open || !panel) return;
    panel
      .querySelector<HTMLElement>('[aria-checked="true"]')
      ?.focus({ preventScroll: true });
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(panel, {
        y: -5,
        clipPath: "inset(0 0 100% 0)",
        duration: 0.24,
        ease: "power3.out",
        clearProps: "transform,clipPath",
      });
    });
    return () => motion.revert();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("popstate", close);
    };
  }, [open]);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      dismiss();
      return;
    }
    const items = Array.from(event.currentTarget.querySelectorAll("button"));
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    let target: HTMLButtonElement | undefined;
    switch (event.key) {
      case "Home":
        target = items[0];
        break;
      case "End":
        target = items.at(-1);
        break;
      case "ArrowDown":
        target = items[(index + 1) % items.length];
        break;
      case "ArrowUp":
        target = items[(index + items.length - 1) % items.length];
        break;
      default:
        if (
          event.key.length === 1 &&
          event.key !== " " &&
          !event.ctrlKey &&
          !event.metaKey
        )
          target = [
            ...items.slice(index + 1),
            ...items.slice(0, index + 1),
          ].find((item) =>
            item.textContent
              ?.toLocaleLowerCase()
              .startsWith(event.key.toLocaleLowerCase()),
          );
    }
    if (target) {
      event.preventDefault();
      target.focus();
    }
  }

  return (
    <div
      ref={root}
      className={s.root}
      translate="no"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        className={s.trigger}
        type="button"
        aria-label={label + " · " + languages[language]}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show();
          }
        }}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <ellipse cx="12" cy="12" rx="4.3" ry="10" />
          <path d="M2.5 9h19m-19 6h19" />
        </svg>
        <span>{language.toUpperCase()}</span>
      </button>
      {open && (
        <div
          ref={menu}
          className={s.menu}
          id={id}
          role="menu"
          aria-label={label}
          dir={language === "ar" ? "rtl" : "ltr"}
          onKeyDown={navigate}
        >
          <div className={s.label} aria-hidden="true">
            {label}
          </div>
          {codes.map((code) => (
            <button
              key={code}
              className={s.option}
              type="button"
              role="menuitemradio"
              aria-checked={code === language}
              tabIndex={-1}
              onClick={() => {
                selectLanguage(code);
                dismiss();
              }}
            >
              <bdi lang={code === "zh" ? "zh-Hans" : code}>
                {languages[code]}
              </bdi>
              {code === language && (
                <Check size={15} strokeWidth={1.7} aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
