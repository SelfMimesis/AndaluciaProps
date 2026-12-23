"use client";
import { useEffect, useRef, useState } from "react";
import { Bell, Copy, Trash2, X } from "lucide-react";
import {
  kinds,
  shift,
  type Draft,
  type Kind,
  type CalendarResult,
  type CalendarProject,
} from "@/features/calendar/model";

type Props = {
  initial: Draft;
  people: string[];
  projects: CalendarProject[];
  conflict: boolean | ((value: Draft) => boolean);
  close: () => void;
  save: (d: Draft) => Promise<CalendarResult>;
  remove: (
    id: string,
    version: number,
    following: boolean,
  ) => Promise<CalendarResult>;
  refresh: () => void;
  done: (message: string) => void;
};
export function CalendarEditor({
  initial,
  people,
  projects,
  conflict,
  close,
  save,
  remove,
  refresh,
  done,
}: Props) {
  const [d, set] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [following, scope] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  const change = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    set((prev) => ({ ...prev, [key]: value }));
  const toggleDay = (all: boolean) =>
    set((prev) => {
      const first =
        prev.start.slice(0, 10) ||
        prev.end.slice(0, 10) ||
        initial.start.slice(0, 10);
      if (all)
        return {
          ...prev,
          all_day: true,
          start: first + "T00:00",
          end:
            prev.end.slice(11) === "00:00"
              ? prev.end
              : shift((prev.end.slice(0, 10) || first) + "T00:00", 1440),
        };
      return {
        ...prev,
        all_day: false,
        start: first + "T09:00",
        end:
          (prev.end ? shift(prev.end, -1440).slice(0, 10) : first) + "T10:00",
      };
    });
  async function submit(deleting = false) {
    if (busy) return;
    if (!deleting && creatingProject && !d.new_project.trim()) {
      setError("Escribe el nombre del proyecto.");
      return;
    }
    if (!deleting && (!d.start || !d.end || d.end <= d.start)) {
      setError("El final debe ser posterior al inicio.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = deleting
        ? await remove(d.id, d.version, following)
        : await save(d);
      if (result.ok)
        done(
          deleting
            ? "Evento eliminado."
            : d.count > 1
              ? "Serie guardada."
              : "Evento guardado.",
        );
      else {
        setError(result.message);
        refresh();
      }
    } catch {
      setError(
        "No se pudo completar el cambio. Comprueba la conexión e inténtalo de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      className="calendar-editor"
      ref={dialog}
      aria-labelledby="team-editor-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="calendar-editor-head">
          <h2 id="team-editor-title">
            {d.version ? "Editar evento" : "Crear evento"}
          </h2>
          <button
            type="button"
            className="cal-icon"
            aria-label="Cerrar editor"
            onClick={close}
            disabled={busy}
          >
            <X size={20} />
          </button>
        </div>
        <fieldset disabled={busy} className="cal-fields">
          <label className="cal-wide">
            Título
            <input
              autoFocus
              required
              maxLength={160}
              value={d.title}
              onChange={(e) => change("title", e.target.value)}
              placeholder="Nombre del evento"
            />
          </label>
          <label>
            Tipo
            <select
              value={d.kind}
              onChange={(e) => {
                const kind = e.target.value as Kind;
                if (kind !== "evento" && d.all_day) toggleDay(false);
                change("kind", kind);
              }}
            >
              {Object.entries(kinds).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Responsable
            <input
              list="cal-people"
              maxLength={120}
              value={d.assignee}
              onChange={(e) => change("assignee", e.target.value)}
            />
            <datalist id="cal-people">
              {people.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </datalist>
          </label>
          <label className="cal-wide">
            Proyecto
            <select
              value={creatingProject ? "__new" : (d.project_id ?? "")}
              onChange={(e) => {
                const id = e.target.value;
                setCreatingProject(id === "__new");
                set((prev) => ({
                  ...prev,
                  project_id: id && id !== "__new" ? id : null,
                  new_project: "",
                }));
              }}
            >
              <option value="">Sin proyecto</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="__new">Crear proyecto…</option>
            </select>
          </label>
          {creatingProject && (
            <label className="cal-wide">
              Nombre del proyecto
              <input
                required
                maxLength={240}
                value={d.new_project}
                onChange={(e) => change("new_project", e.target.value)}
              />
            </label>
          )}
          <label className="cal-check cal-wide">
            <input
              type="checkbox"
              disabled={d.kind !== "evento" && !d.all_day}
              checked={d.all_day}
              onChange={(e) => toggleDay(e.target.checked)}
            />
            Todo el día
          </label>
          <label>
            Inicio
            <input
              type={d.all_day ? "date" : "datetime-local"}
              required
              value={d.all_day ? d.start.slice(0, 10) : d.start}
              onChange={(e) => {
                const val = e.target.value,
                  start = val && d.all_day ? val + "T00:00" : val;
                if (start && d.start && d.end && start > d.end) {
                  const duration =
                    (Date.parse(d.end + "Z") - Date.parse(d.start + "Z")) /
                    60000;
                  set({
                    ...d,
                    start,
                    end: shift(
                      start,
                      Math.max(duration, d.all_day ? 1440 : 60),
                    ),
                  });
                } else change("start", start);
              }}
            />
          </label>
          <label>
            {d.all_day ? "Último día incluido" : "Fin"}
            <input
              type={d.all_day ? "date" : "datetime-local"}
              required
              value={
                d.all_day && d.end ? shift(d.end, -1440).slice(0, 10) : d.end
              }
              onChange={(e) =>
                change(
                  "end",
                  d.all_day && e.target.value
                    ? shift(e.target.value + "T00:00", 1440)
                    : e.target.value,
                )
              }
            />
          </label>
          <p className="cal-hint cal-wide">Hora peninsular · Madrid</p>
          {(typeof conflict === "function" ? conflict(d) : conflict) && (
            <p className="cal-warning cal-wide">
              Esta persona tiene otro evento a esa hora en el periodo visible.
            </p>
          )}
          {!d.version && (
            <>
              <label>
                Repetición
                <select
                  value={d.repeat}
                  onChange={(e) => {
                    const repeat = e.target.value as Draft["repeat"];
                    set({
                      ...d,
                      repeat,
                      count: repeat === "none" ? 1 : Math.max(d.count, 2),
                    });
                  }}
                >
                  <option value="none">Una sola vez</option>
                  <option value="daily">Cada día</option>
                  <option value="weekdays">De lunes a viernes</option>
                  <option value="weekly">Cada semana</option>
                  <option value="monthly">Cada mes</option>
                </select>
              </label>
              {d.repeat !== "none" && (
                <label>
                  Número de eventos
                  <input
                    type="number"
                    min={2}
                    max={52}
                    required
                    value={d.count || ""}
                    onChange={(e) => change("count", Number(e.target.value))}
                  />
                </label>
              )}
            </>
          )}
          {d.version > 0 && d.is_recurring && (
            <p className="cal-hint cal-wide">
              Este evento pertenece a una serie. Los cambios se guardan para
              esta fecha.
            </p>
          )}
          <label className="cal-wide">
            Lugar
            <input
              maxLength={240}
              value={d.location}
              onChange={(e) => change("location", e.target.value)}
            />
          </label>
          <label className="cal-wide">
            Notas
            <textarea
              rows={2}
              maxLength={4000}
              value={d.notes}
              onChange={(e) => change("notes", e.target.value)}
            />
          </label>
          <div className="cal-mail-label cal-wide">
            <Bell size={16} /> Aviso por correo
          </div>
          <label>
            Correo del destinatario
            <input
              type="email"
              placeholder="nombre@empresa.es"
              maxLength={254}
              value={d.email}
              onChange={(e) => change("email", e.target.value)}
            />
          </label>
          <label>
            Enviar aviso
            <select
              disabled={!d.email.trim()}
              value={d.minutes_before}
              onChange={(e) => change("minutes_before", Number(e.target.value))}
            >
              {Object.entries({
                "-1": "Al guardar",
                "0": "Al inicio",
                "10": "10 minutos antes",
                "30": "30 minutos antes",
                "60": "1 hora antes",
                "1440": "1 día antes",
              }).map(([n, s]) => (
                <option key={n} value={n}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
        {error && (
          <p role="alert" className="cal-error">
            {error}
          </p>
        )}
        {confirm ? (
          <div className="cal-confirm">
            <strong>¿Eliminar el evento y su aviso pendiente?</strong>
            {d.is_recurring && (
              <label className="cal-check">
                <input
                  type="checkbox"
                  checked={following}
                  onChange={(e) => scope(e.target.checked)}
                />
                Incluir los siguientes eventos de la serie
              </label>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                scope(false);
                setConfirm(false);
              }}
            >
              Volver
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit(true)}
            >
              Sí, eliminar
            </button>
          </div>
        ) : (
          <div className="cal-editor-foot">
            {d.version > 0 && (
              <>
                <button
                  type="button"
                  aria-label="Eliminar evento"
                  className="cal-icon"
                  disabled={busy}
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 size={18} />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    set({
                      ...d,
                      id: crypto.randomUUID(),
                      version: 0,
                      email: "",
                    });
                    setError("");
                  }}
                >
                  <Copy size={16} /> Duplicar
                </button>
              </>
            )}
            <button
              type="button"
              className="cal-cancel"
              disabled={busy}
              onClick={close}
            >
              Cancelar
            </button>
            <button className="cal-primary" disabled={busy}>
              {busy ? "Guardando…" : "Guardar"}
            </button>
          </div>
        )}
      </form>
    </dialog>
  );
}
