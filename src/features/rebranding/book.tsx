"use client";
import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Grid2X2,
  List,
  Maximize,
  Minimize,
  Printer,
  Presentation,
  X,
  type LucideIcon,
} from "lucide-react";
import { slides, Slide, BookResources } from "./logo-plates";
import { languages, isLanguage } from "@/features/i18n/languages";
import {
  selectLanguage,
  TranslationLayer,
  useLanguage,
} from "@/features/i18n/client";
import { bookText } from "./glossary";
type Mode = "pase" | "lectura" | "miniaturas";
const num = (n: number) => String(n + 1).padStart(2, "0");
const compactScreen = "(max-width: 600px) and (orientation: portrait)";
function onResize(notify: () => void) {
  const media = window.matchMedia(compactScreen);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
function Tool({
  label,
  icon: Icon,
  action,
  pressed,
}: {
  label: string;
  icon: LucideIcon;
  action: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={action}
    >
      <Icon size={17} />
    </button>
  );
}
export function Book({admin = false, hasSeason = false}: {admin?: boolean; hasSeason?: boolean} = {}) {
  const [index, setIndex] = useState(0),
    [chosenMode, setMode] = useState<Mode | null>(null);
  const [full, setFull] = useState(false),
    [fullError, setFullError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    frames = useRef<(HTMLDivElement | null)[]>([]);
  const opened = useRef(false);
  const lang = useLanguage();
  const compact = useSyncExternalStore(
    onResize,
    () => matchMedia(compactScreen).matches,
    () => false,
  );
  const mode = chosenMode ?? (compact ? "lectura" : "pase");
  const go = useCallback(
    (number: number) => {
      const next = Math.max(0, Math.min(slides.length - 1, number));
      setIndex(next);
      if (mode === "lectura")
        frames.current[next]?.scrollIntoView({ block: "start" });
      else {
        if (mode === "miniaturas") setMode("pase");
        window.scrollTo(0, 0);
      }
    },
    [mode],
  );
  useEffect(() => {
    function openLinkedSlide() {
      const file = location.hash.slice(1);
      if (file === "comparar" || file === "geo") go(slides.findIndex(slide => slide.file === file));
    }
    const frame = requestAnimationFrame(() => {
      if (!opened.current) openLinkedSlide();
      opened.current = true;
    });
    window.addEventListener("hashchange", openLinkedSlide);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openLinkedSlide);
    };
  }, [go]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        dialog.current?.open ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      const delta = lang === "ar" ? -1 : 1;
      const dest: Record<string, number> = {
        ArrowRight: index + delta,
        ArrowLeft: index - delta,
        Home: 0,
        End: slides.length - 1,
      };
      if (Object.hasOwn(dest, e.key)) {
        e.preventDefault();
        go(dest[e.key]);
      }
    }
    function fullscreen() {
      setFull(Boolean(document.fullscreenElement));
    }
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [index, go, lang]);
  useEffect(() => {
    if (mode !== "lectura") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting)
            setIndex(Number((entry.target as HTMLElement).dataset.index));
      },
      { rootMargin: "-42% 0px -45% 0px", threshold: 0 },
    );
    frames.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [mode]);
  function switchMode(next: Mode) {
    setMode(next);
    requestAnimationFrame(() => {
      if (next === "lectura" || next === "miniaturas")
        frames.current[index]?.scrollIntoView({ block: "start" });
      else window.scrollTo(0, 0);
    });
  }
  async function toggleFull() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setFullError(false);
    } catch {
      setFullError(true);
    }
  }
  return (
    <main className={"book mode-" + mode}>
      <TranslationLayer glossary={bookText} />
      <div className="toolbar">
        {admin && <a className="panel-return" href="/admin" aria-label="Panel del almacén" title="Panel del almacén"><ArrowLeft size={18}/></a>}
        <span className="bookname">Cuaderno de identidad</span>
        <div className="tools">
          <Tool
            label="Índice"
            icon={List}
            action={() => dialog.current?.showModal()}
          />
          <Tool
            label="Miniaturas"
            icon={Grid2X2}
            action={() =>
              switchMode(mode === "miniaturas" ? "pase" : "miniaturas")
            }
            pressed={mode === "miniaturas"}
          />
          <Tool
            label={
              mode === "lectura" ? "Pase de diapositivas" : "Lectura vertical"
            }
            icon={mode === "lectura" ? Presentation : BookOpen}
            action={() => switchMode(mode === "lectura" ? "pase" : "lectura")}
            pressed={mode === "lectura"}
          />
          <Tool
            label={full ? "Salir de pantalla completa" : "Pantalla completa"}
            icon={full ? Minimize : Maximize}
            action={toggleFull}
          />
          <Tool
            label="Imprimir o guardar PDF"
            icon={Printer}
            action={() => window.print()}
          />
          <select
            className="lang"
            aria-label="Idioma"
            value={lang}
            onChange={(e) => {
              if (isLanguage(e.target.value)) selectLanguage(e.target.value);
            }}
          >
            {Object.entries(languages).map(([v, name]) => (
              <option translate="no" key={v} value={v}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {fullError && (
        <p role="status">
          Este navegador no permite activar la pantalla completa.
        </p>
      )}
      <BookResources.Provider value={admin ? "/admin/identidad/recursos/" : "/rebranding/recursos/"}><div className="pages">
        {slides.map((slide, i) => (
          <Fragment key={slide.file}>
            <div
              className="frame"
              data-index={i}
              data-active={index === i}
              ref={(el) => {
                frames.current[i] = el;
              }}
            >
              <Slide n={i} hasSeason={hasSeason} compact={compact} />
              {mode === "miniaturas" && (
                <button
                  className="preview-link"
                  aria-label={
                    num(i) + " · " + slide.chapter + " · " + slide.title
                  }
                  onClick={() => go(i)}
                >
                  <span>
                    {num(i)}　{slide.title}
                  </span>
                </button>
              )}
            </div>

          </Fragment>
        ))}
      </div></BookResources.Provider>
      <div className="decknav">
        <div className="navcontext">
          <span>{slides[index].chapter}</span>
        </div>
        <progress value={index + 1} max={slides.length} aria-label="Progreso" />
        <div className="paging">
          <button
            aria-label="Anterior"
            disabled={!index}
            onClick={() => go(index - 1)}
          >
            <ArrowLeft />
          </button>
          <output aria-live="polite">
            {num(index)} / {slides.length}
          </output>
          <button
            aria-label="Siguiente"
            disabled={index === slides.length - 1}
            onClick={() => go(index + 1)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
      <dialog ref={dialog} className="index" aria-labelledby="book-index">
        <div className="index-head">
          <h2 id="book-index">Índice</h2>
          <button
            aria-label="Cerrar índice"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {slides.map((s, i) => (
          <div key={i}>
            {(i === 0 || s.chapter !== slides[i - 1].chapter) && (
              <h3>{s.chapter}</h3>
            )}
            <button
              onClick={() => {
                dialog.current?.close();
                go(i);
              }}
            >
              <code>{num(i)}</code>
              {s.title}
            </button>
          </div>
        ))}
      </dialog>
    </main>
  );
}
