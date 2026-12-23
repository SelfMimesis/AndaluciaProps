"use client";

import { useId, useRef, useState } from "react";

const normalize = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

export function ProjectName({ projects, value, onChange }: {
  projects: string[]; value: string; onChange: (value: string) => void;
}) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = projects.filter(name => normalize(name).includes(normalize(value)));
  const visible = open && matches.length > 0;
  function close() { setOpen(false); setActive(-1); }
  function choose(name: string) { onChange(name); close(); }
  return <div className="project-name">
    <label htmlFor={id}>Nombre del proyecto</label>
    <input id={id} role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-describedby="project-group-note"
      aria-controls={id + "-list"} aria-activedescendant={visible && active >= 0 ? id + "-" + active : undefined}
      autoComplete="off" placeholder="Ej. Rodaje en Utrera" value={value} required maxLength={240}
      onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={close}
      onChange={e => { onChange(e.target.value); setActive(-1); setOpen(true); }}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Escape" && visible) { e.preventDefault(); close(); }
        if (e.key === "Enter" && visible && active >= 0) { e.preventDefault(); choose(matches[active]); }
        if ((e.key === "ArrowDown" || e.key === "ArrowUp") && matches.length) {
          e.preventDefault();
          const next = e.key === "ArrowDown" ? Math.min(matches.length - 1, active + 1) : active <= 0 ? matches.length - 1 : active - 1;
          setOpen(true); setActive(next);
          requestAnimationFrame(() => list.current?.children[next]?.scrollIntoView({ block: "nearest" }));
        }
      }} />
    <ul id={id + "-list"} ref={list} role="listbox" aria-label="Proyectos abiertos" hidden={!visible}>
      {visible && matches.map((name, i) => <li key={name} id={id + "-" + i} role="option"
        aria-selected={active === i} translate="no" dir="auto"
        onMouseDown={e => e.preventDefault()} onClick={() => choose(name)}>{name}</li>)}
    </ul>
  </div>;
}
