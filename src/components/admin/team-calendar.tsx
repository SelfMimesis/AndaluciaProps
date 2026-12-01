"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import timeGrid from "@fullcalendar/timegrid";
import list from "@fullcalendar/list";
import interaction from "@fullcalendar/interaction";
import luxon from "@fullcalendar/luxon3";
import es from "@fullcalendar/core/locales/es";
import type { DatesSetArg, EventApi } from "@fullcalendar/core";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  blank,
  edit,
  kinds,
  shift,
  wall,
  zone,
  type CalendarResult,
  type Draft,
  type Kind,
  type TeamEvent,
} from "@/features/calendar/model";
import { CalendarEditor } from "./calendar-editor";
import "./team-calendar.css";

const plugins = [dayGrid, timeGrid, list, interaction, luxon];
const types = Object.keys(kinds) as Kind[];
const views = {
  timeGridDay: "Día",
  timeGridWeek: "Semana",
  dayGridMonth: "Mes",
  listWeek: "Agenda",
};
const timeFormat = {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
} as const;
type Props = {
  load: (from: string, to: string) => Promise<TeamEvent[]>;
  save: (d: Draft) => Promise<CalendarResult>;
  remove: (
    id: string,
    n: number,
    following: boolean,
  ) => Promise<CalendarResult>;
};
const onClient = () => true,
  onServer = () => false,
  subscribe = () => () => {};
const emptyRows: TeamEvent[] = [];
export function TeamCalendar(props: Props) {
  const ready = useSyncExternalStore(subscribe, onClient, onServer);
  return ready ? (
    <Workspace {...props} />
  ) : (
    <p role="status">Abriendo el calendario…</p>
  );
}
function Workspace({ load, save, remove }: Props) {
  const calendar = useRef<FullCalendar>(null);
  const [view, setView] = useState(() =>
      window.matchMedia("(max-width: 720px)").matches
        ? "listWeek"
        : "timeGridWeek",
    ),
    [title, setTitle] = useState(""),
    [selectedDate, date] = useState("");
  const [range, setRange] = useState<{ from: string; to: string } | null>(null),
    [revision, tick] = useState(0);
  const [result, setResult] = useState<{
    range: typeof range;
    revision: number;
    rows: TeamEvent[];
    failed: boolean;
  } | null>(null);
  const rows = result && result.range === range ? result.rows : emptyRows;
  const loading =
      !result || result.range !== range || result.revision !== revision,
    failed = !loading && result?.failed;
  const [message, notify] = useState("");
  const [filterBox, filters] = useState(false),
    [active, show] = useState<Kind[]>(types),
    [query, search] = useState(""),
    [person, choose] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const refresh = useCallback(() => tick((n) => n + 1), []);
  useEffect(() => {
    if (!range) return;
    let live = true;
    load(range.from, range.to).then(
      (rows) => {
        if (live) setResult({ range, revision, rows, failed: false });
      },
      () => {
        if (live)
          setResult((prev) => ({
            range,
            revision,
            rows: prev?.range === range ? prev.rows : [],
            failed: true,
          }));
      },
    );
    return () => {
      live = false;
    };
  }, [range, revision, load]);
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", onFocus);
    const timer = window.setInterval(onFocus, 60000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(timer);
    };
  }, [refresh]);
  const onDates = useCallback((arg: DatesSetArg) => {
    setTitle(arg.view.title);
    date(wall(arg.view.calendar.getDate()).slice(0, 10));
    const from = arg.start.toISOString(),
      to = arg.end.toISOString();
    setRange((old) =>
      old?.from === from && old.to === to ? old : { from, to },
    );
  }, []);
  const people = useMemo(
    () =>
      Array.from(new Set(rows.map((r) => r.assignee).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b, "es"),
      ),
    [rows],
  );
  const events = useMemo(() => {
    const fold = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    const q = fold(query.trim());
    return rows
      .filter(
        (r) =>
          active.includes(r.kind) &&
          (!person || r.assignee === person) &&
          (!q ||
            fold([r.title, r.assignee, r.location, r.notes].join(" ")).includes(
              q,
            )),
      )
      .map((r) => ({
        id: r.id,
        title: r.title + (r.assignee ? " · " + r.assignee : ""),
        allDay: r.all_day,
        start: r.all_day ? wall(r.starts_at).slice(0, 10) : r.starts_at,
        end: r.all_day ? wall(r.ends_at).slice(0, 10) : r.ends_at,
        backgroundColor: kinds[r.kind].fill,
        borderColor: kinds[r.kind].ink,
        textColor: kinds[r.kind].ink,
      }));
  }, [active, person, query, rows]);
  const openNew = () => {
    const now = wall(new Date()),
      first = selectedDate || now.slice(0, 10);
    setDraft(
      blank(
        first === now.slice(0, 10)
          ? shift(now.slice(0, 13) + ":00", 60)
          : first + "T09:00",
      ),
    );
  };
  function move(info: { event: EventApi; revert: () => void }) {
    const row = rows.find((r) => r.id === info.event.id),
      { start, end, allDay } = info.event;
    if (row && start) {
      const first = allDay
        ? info.event.startStr.slice(0, 10) + "T00:00"
        : wall(start);
      const last = end
        ? allDay
          ? info.event.endStr.slice(0, 10) + "T00:00"
          : wall(end)
        : shift(first, allDay ? 1440 : 60);
      setDraft({ ...edit(row), start: first, end: last, all_day: allDay });
    }
    info.revert();
  }
  const done = (msg: string) => {
    setDraft(null);
    notify(msg);
    refresh();
  };
  return (
    <section className="team-calendar" aria-labelledby="team-calendar-title">
      <div className="cal-top">
        <div>
          <Link className="cal-context" href="/admin/alquileres">
            Agenda de alquileres ↗
          </Link>
          <h1 id="team-calendar-title">Calendario del equipo</h1>
        </div>
        <button className="cal-primary" onClick={openNew}>
          <Plus size={19} />
          Crear evento
        </button>
      </div>
      <div className="cal-workspace">
        <div className="cal-toolbar">
          <div className="cal-period">
            <button
              aria-label="Periodo anterior"
              className="cal-icon"
              onClick={() => calendar.current?.getApi().prev()}
            >
              <ChevronLeft />
            </button>
            <button onClick={() => calendar.current?.getApi().today()}>
              Hoy
            </button>
            <button
              aria-label="Periodo siguiente"
              className="cal-icon"
              onClick={() => calendar.current?.getApi().next()}
            >
              <ChevronRight />
            </button>
          </div>
          <h2 aria-live="polite">{title}</h2>
          <div className="cal-tools">
            <select
              value={view}
              aria-label="Vista del calendario"
              onChange={(e) => {
                setView(e.target.value);
                calendar.current?.getApi().changeView(e.target.value);
              }}
            >
              {!view && <option value="">Vista</option>}
              {Object.entries(views).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
            <button
              aria-expanded={filterBox}
              aria-controls="team-filters"
              onClick={() => filters(!filterBox)}
            >
              <SlidersHorizontal size={17} />
              Filtros
              {active.length !== types.length || person || query ? " •" : ""}
            </button>
          </div>
        </div>
        {filterBox && (
          <div className="cal-filter-box" id="team-filters">
            <label>
              <span>
                <Search size={14} />
                Buscar en este periodo
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Nombre, persona o lugar"
              />
            </label>
            <label>
              Responsable
              <select value={person} onChange={(e) => choose(e.target.value)}>
                <option value="">Todo el equipo</option>
                {Array.from(
                  new Set([...people, ...(person ? [person] : [])]),
                ).map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Ir a fecha
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value)
                    calendar.current?.getApi().gotoDate(e.target.value);
                }}
              />
            </label>
            <div className="cal-types">
              {types.map((k) => (
                <button
                  key={k}
                  aria-pressed={active.includes(k)}
                  onClick={() =>
                    show((old) =>
                      old.includes(k)
                        ? old.filter((x) => x !== k)
                        : [...old, k],
                    )
                  }
                >
                  <i style={{ background: kinds[k].ink }} />
                  {kinds[k].plural}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="cal-status" role="status">
          {failed ? (
            <>
              <span>No se ha podido actualizar la agenda.</span>
              <button onClick={refresh}>Reintentar</button>
            </>
          ) : loading ? (
            "Cargando eventos…"
          ) : (
            message
          )}
        </div>
        <div className="cal-grid" aria-busy={loading}>
          {view && (
            <FullCalendar
              ref={calendar}
              plugins={plugins}
              locale={es}
              timeZone={zone}
              firstDay={1}
              initialView={view}
              headerToolbar={false}
              events={events}
              datesSet={onDates}
              height={view.startsWith("timeGrid") ? "min(72vh,850px)" : "auto"}
              scrollTime="08:00:00"
              nowIndicator
              dayMaxEvents={3}
              navLinks
              selectable
              editable
              eventStartEditable
              eventDurationEditable
              eventTimeFormat={timeFormat}
              slotLabelFormat={timeFormat}
              allDayText="Todo el día"
              noEventsContent="No hay eventos en este periodo."
              slotDuration="00:30"
              slotLabelInterval="02:00"
              stickyHeaderDates={false}
              displayEventEnd
              longPressDelay={420}
              navLinkDayClick={(d) => {
                setView("timeGridDay");
                calendar.current?.getApi().changeView("timeGridDay", d);
              }}
              select={(info) => {
                setDraft(
                  blank(
                    info.allDay
                      ? info.startStr.slice(0, 10) + "T00:00"
                      : wall(info.start),
                    info.allDay
                      ? info.endStr.slice(0, 10) + "T00:00"
                      : wall(info.end),
                    info.allDay,
                  ),
                );
                info.view.calendar.unselect();
              }}
              eventClick={(info) => {
                const row = rows.find((r) => r.id === info.event.id);
                if (row) setDraft(edit(row));
              }}
              eventInteractive
              eventDrop={move}
              eventResize={move}
            />
          )}
        </div>
        <div className="cal-bottom">
          <span>
            <CalendarDays size={14} /> Hora de Madrid
          </span>
          <span>
            {events.length} {events.length === 1 ? "evento" : "eventos"}
          </span>
        </div>
      </div>
      {draft && (
        <CalendarEditor
          initial={draft}
          people={people}
          conflict={(d) =>
            !!d.assignee.trim() &&
            rows.some(
              (r) =>
                r.id !== d.id &&
                r.assignee.trim().toLocaleLowerCase() ===
                  d.assignee.trim().toLocaleLowerCase() &&
                wall(r.starts_at) < d.end &&
                wall(r.ends_at) > d.start,
            )
          }
          close={() => setDraft(null)}
          save={save}
          remove={remove}
          refresh={refresh}
          done={done}
        />
      )}
    </section>
  );
}
