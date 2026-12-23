"use client";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { calendarLabels, mondayOffset, monthDays, shiftMonth, todayInMadrid } from "@/features/catalog/availability";
import { useLanguage } from "@/features/i18n/client";
import styles from "./appointment-picker.module.css";

type Props = {
  label: string;
  type: "date" | "time";
  value: string;
  min?: string;
  onChange: (value: string) => void;
};

export function AppointmentPicker({ label, type, value, min, onChange }: Props) {
  const language = useLanguage();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState("");
  const [hour, setHour] = useState("");
  const [minute, setMinute] = useState("");
  const date = type === "date";
  const labels = useMemo(() => open && date ? calendarLabels(language) : null, [date, open, language]);
  const today = todayInMadrid();
  const base = value || min || today;
  const visibleMonth = month || base.slice(0, 7);
  const complete = /^\d{1,2}$/.test(hour) && +hour < 24 && /^\d{1,2}$/.test(minute) && +minute < 60;
  const Icon = date ? CalendarDays : Clock3;

  useLayoutEffect(() => {
    if (!open || !trigger.current || !panel.current) return;
    const el = panel.current;
    const button = trigger.current;
    function place() {
      const r = button.getBoundingClientRect();
      const left = language === "ar" ? r.right - el.offsetWidth : r.left;
      const below = r.bottom + 5;
      el.style.left = Math.max(8, Math.min(left, window.innerWidth - el.offsetWidth - 8)) + "px";
      el.style.top = Math.max(8, below + el.offsetHeight <= window.innerHeight - 8 ? below : r.top - el.offsetHeight - 5) + "px";
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    el.querySelector<HTMLElement>("[data-initial]:not(:disabled)")?.focus({preventScroll:true});
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, language]);

  function applyTime() {
    if (complete) choose(hour.padStart(2,"0") + ":" + minute.padStart(2,"0"));
  }
  function choose(next: string) {
    onChange(next);
    panel.current?.hidePopover();
    trigger.current?.focus({preventScroll:true});
  }
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <div className={styles.control}>
      <input id={id} type={type} required form="rental-checkout" value={value} min={min}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => { if (e.key === " " || e.key === "F4" || (e.altKey && e.key === "ArrowDown")) {
          e.preventDefault(); trigger.current?.click();
        } }} />
      <button ref={trigger} className={styles.trigger} type="button" aria-label={date ? "Abrir calendario" : "Elegir hora"}
        aria-haspopup="dialog" aria-expanded={open} popoverTarget={id + "-panel"}
        onClick={() => {setMonth((base < (min || "") ? min! : base).slice(0,7)); setHour(value.slice(0,2)); setMinute(value.slice(3,5));}}>
        <Icon size={17} aria-hidden="true" />
      </button>
    </div>
    <div id={id + "-panel"} ref={panel} popover="auto" role="dialog" aria-label={open ? label : undefined} className={styles.panel}
      onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== trigger.current) panel.current?.hidePopover(); }}
      onToggle={e => setOpen(e.newState === "open")}>
      {open && (labels ? <>
        <div className={styles.head}>
          <strong aria-live="polite">{labels.monthTitle(visibleMonth)}</strong>
          <div className={styles.nav}>
            <button type="button" aria-label="Mes anterior" disabled={!!min && visibleMonth <= min.slice(0,7)} onClick={() => setMonth(shiftMonth(visibleMonth,-1))}><ChevronLeft size={17}/></button>
            <button type="button" aria-label="Mes siguiente" onClick={() => setMonth(shiftMonth(visibleMonth,1))}><ChevronRight size={17}/></button>
          </div>
        </div>
        <div className={styles.grid}>
          {labels.weekdays.map(d => <small key={d}>{d}</small>)}
          {Array.from({length:mondayOffset(visibleMonth)}, (_,i) => <span key={i}/>)}
          {monthDays(visibleMonth).map((d,i) => <button key={d} type="button" disabled={!!min && d < min}
            aria-label={labels.dayTitle(d)} aria-pressed={d === value} aria-current={d === today ? "date" : undefined}
            data-initial={d === (value || min || today) ? "" : undefined} onClick={() => choose(d)}>{labels.dayNumber(i+1)}</button>)}
        </div>
        <div className={styles.actions}><button type="button" disabled={!value} onClick={() => choose("")}>Borrar</button>
          <button type="button" disabled={!!min && today < min} onClick={() => choose(today)}>Hoy</button></div>
      </> : <>
        <div className={styles.head}><strong>{label}</strong><Clock3 size={18}/></div>
        <div className={styles.clock} dir="ltr" onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); applyTime(); } }}>
          <label>Hora<input data-initial="" type="text" inputMode="numeric" maxLength={2} placeholder="00" value={hour}
            onFocus={e => e.target.select()} onChange={e => setHour(e.target.value.replace(/\D/g,""))}/></label>
          <span aria-hidden="true">:</span>
          <label>Minutos<input type="text" inputMode="numeric" maxLength={2} placeholder="00" value={minute}
            onFocus={e => e.target.select()} onChange={e => setMinute(e.target.value.replace(/\D/g,""))}/></label>
        </div>
        <div className={styles.minutes}>{["00","15","30","45"].map(m => <button type="button" key={m} aria-pressed={m === minute}
          aria-label={m + " min"} onClick={() => setMinute(m)}>:{m}</button>)}</div>
        <div className={styles.actions}><button type="button" disabled={!value} onClick={() => choose("")}>Borrar</button>
          <button type="button" className={styles.apply} disabled={!complete} onClick={applyTime}>Aplicar</button></div>
      </>)}
    </div>
  </div>;
}
