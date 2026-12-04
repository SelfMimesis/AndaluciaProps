"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import timeGrid from "@fullcalendar/timegrid";
import list from "@fullcalendar/list";
import interaction from "@fullcalendar/interaction";
import luxon from "@fullcalendar/luxon3";
import allLocales from "@fullcalendar/core/locales-all";
import { useLanguage } from "@/features/i18n/client";
import type { DatesSetArg, EventApi } from "@fullcalendar/core";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  PackageOpen,
  Boxes,
  Truck,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  blank,
  edit,
  kinds,
  projectColors,
  visibleKind,
  shift,
  wall,
  zone,
  type CalendarResult,
  type CalendarPeriod,
  type CalendarInitial,
  type CalendarProduct,
  type RentalFilter,
  type CalendarProject,
  type RentalMovement,
  type Draft,
  type Kind,
  type TeamEvent,
} from "@/features/calendar/model";
import { CalendarEditor } from "./calendar-editor";
import { CalendarRentals, RentalFilters } from "./calendar-rentals";
import "./team-calendar.css";

const plugins = [dayGrid, timeGrid, list, interaction, luxon];
const types = Object.keys(kinds) as Kind[];
const typeIcons = {
  recogida: PackageOpen,
  entrega: Truck,
  evento: CalendarDays,
};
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
  initial: CalendarInitial;
  productOptions: () => Promise<CalendarProduct[]>;
  load: (
    from: string,
    to: string,
    filter: RentalFilter,
  ) => Promise<CalendarPeriod>;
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
const emptyProjects: CalendarProject[] = [];
const emptyMovements: RentalMovement[] = [];
export function TeamCalendar(props: Props) {
  const ready = useSyncExternalStore(subscribe, onClient, onServer);
  return ready ? (
    <Workspace {...props} />
  ) : (
    <p role="status">Abriendo el calendario…</p>
  );
}
function Workspace({ load, save, remove, initial, productOptions }: Props) {
  const language = useLanguage();
  const router = useRouter();
  const calendar = useRef<FullCalendar>(null);
  const span = initial.first
    ? 1 + (Date.parse(initial.last) - Date.parse(initial.first)) / 86400000
    : 0;
  const customView = span > 1 && span <= 63;
  const [view, setView] = useState(() =>
      span === 1
        ? "timeGridDay"
        : customView
          ? "rentalRange"
          : window.matchMedia("(max-width: 720px)").matches
            ? "listWeek"
            : "timeGridWeek",
    ),
    [title, setTitle] = useState(""),
    [selectedDate, date] = useState("");
  const [range, setRange] = useState<{
      from: string;
      to: string;
      first: string;
      last: string;
      page: number;
    } | null>(null),
    [revision, tick] = useState(0);
  const [result, setResult] = useState<{
    range: typeof range;
    revision: number;
    rows: TeamEvent[];
    projects: CalendarProject[];
    movements: RentalMovement[];
    occupancy: CalendarPeriod["occupancy"];
    rentals: CalendarPeriod["rentals"];
    groupCount: number;
    failed: boolean;
  } | null>(null);
  const rows = result && result.range === range ? result.rows : emptyRows;
  const movements =
    result?.range === range && result ? result.movements : emptyMovements;
  const projects = useMemo(() => {
    const source = result?.projects ?? emptyProjects;
    const names = new Map<string, number>();
    for (const p of source) {
      const key = p.name.toLocaleLowerCase("es");
      names.set(key, (names.get(key) ?? 0) + 1);
    }
    return new Map(
      source.map((p) => [
        p.id,
        names.get(p.name.toLocaleLowerCase("es")) === 1
          ? p
          : { ...p, name: p.name + " · " + p.id.slice(0, 8) },
      ]),
    );
  }, [result?.projects]);
  const periodProjects = useMemo(() => {
    const ids = new Set([...rows, ...movements].map((r) => r.project_id));
    const entries = Array.from(projects.values()).filter((p) => ids.has(p.id));
    return ids.has(null) ? [...entries, undefined] : entries;
  }, [rows, movements, projects]);
  const loading =
      !result || result.range !== range || result.revision !== revision,
    failed = !loading && result?.failed;
  const [message, notify] = useState("");
  const [filterBox, filters] = useState(false),
    [active, show] = useState<Kind[]>(types),
    [query, search] = useState(""),
    [person, choose] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [showStock, toggleStock] = useState(true);
  const refresh = useCallback(() => tick((n) => n + 1), []);
  useEffect(() => {
    if (!range) return;
    let live = true;
    load(range.from, range.to, {
      first: range.first,
      last: range.last,
      product: initial.product?.id ?? null,
      page: range.page,
    }).then(
      ({
        events: rows,
        projects,
        movements,
        occupancy,
        rentals,
        groupCount,
      }) => {
        if (live)
          setResult({
            range,
            revision,
            rows,
            projects,
            movements,
            occupancy,
            rentals,
            groupCount,
            failed: false,
          });
      },
      () => {
        if (live)
          setResult((prev) => ({
            range,
            revision,
            rows: prev?.range === range ? prev.rows : [],
            movements: prev?.range === range ? prev.movements : [],
            occupancy: prev?.range === range ? prev.occupancy : [],
            rentals: prev?.range === range ? prev.rentals : [],
            groupCount: prev?.range === range ? prev.groupCount : 0,
            projects: prev?.projects ?? emptyProjects,
            failed: true,
          }));
      },
    );
    return () => {
      live = false;
    };
  }, [range, revision, load, initial.product?.id]);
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
  const onDates = useCallback(
    (arg: DatesSetArg) => {
      setTitle(arg.view.title);
      date(wall(arg.view.calendar.getDate()).slice(0, 10));
      const from = arg.start.toISOString(),
        to = arg.end.toISOString();
      const first = wall(arg.view.currentStart).slice(0, 10);
      const last = wall(new Date(arg.view.currentEnd.valueOf() - 1)).slice(
        0,
        10,
      );
      setRange((old) =>
        old?.from === from && old.to === to
          ? old
          : {
              from,
              to,
              first: !old && initial.first ? initial.first : first,
              last: !old && initial.last ? initial.last : last,
              page: old ? 1 : initial.page,
            },
      );
    },
    [initial.first, initial.last, initial.page],
  );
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
    function appearance(id: string | null, kind: Kind, detail: string) {
      const project = id ? projects.get(id) : undefined;
      const colors = projectColors(project);
      return {
        backgroundColor: colors.fill,
        borderColor: colors.edge,
        textColor: colors.ink,
        extendedProps: {
          kind,
          projectName: project?.name ?? "Sin proyecto",
          detail,
        },
      };
    }
    const manual = rows.map((r) => ({
      id: r.id,
      title: r.title,
      assignee: r.assignee,
      searchText: [r.location, r.notes].join(" "),
      allDay: r.all_day,
      start: r.all_day ? wall(r.starts_at).slice(0, 10) : r.starts_at,
      end: r.all_day ? wall(r.ends_at).slice(0, 10) : r.ends_at,
      ...appearance(r.project_id, visibleKind(r.kind), r.assignee),
    }));
    const automatic = movements.map((m) => ({
      id: [m.source_id, m.kind, m.day].join("/"),
      title:
        m.status === "in_review"
          ? m.kind === "recogida"
            ? "Recogida prevista"
            : "Devolución prevista"
          : m.kind === "recogida"
            ? "Recogida de material"
            : "Devolución al almacén",
      assignee: "",
      searchText: (m.request_id ?? m.source_id).slice(0, 8),
      allDay: true,
      start: m.day,
      editable: false,
      sourceHref: m.request_id
        ? "/admin/solicitudes/" + m.request_id
        : undefined,
      rentalDay: m.day,
      classNames: m.status === "in_review" ? ["cal-forecast"] : [],
      ...appearance(
        m.project_id,
        m.kind,
        m.status_label +
          " · " +
          m.units +
          (m.units === 1 ? " unidad" : " unidades"),
      ),
    }));
    return [...manual, ...automatic].filter(
      (e) =>
        active.includes(e.extendedProps.kind) &&
        (!person || e.assignee === person) &&
        (!q ||
          fold(
            [
              e.title,
              kinds[e.extendedProps.kind].name,
              e.extendedProps.projectName,
              e.extendedProps.detail,
              e.searchText,
            ].join(" "),
          ).includes(q)),
    );
  }, [active, person, query, rows, movements, projects]);
  const displayedEvents = useMemo(() => {
    const stock =
      result?.range === range && result && showStock ? result.occupancy : [];
    return [
      ...events,
      ...stock
        .filter((d) => d.units > 0)
        .map((d) => ({
          id: "stock/" + d.day,
          title:
            d.units +
            (d.units === 1
              ? " unidad comprometida"
              : " unidades comprometidas"),
          start: d.day,
          allDay: true,
          editable: false,
          backgroundColor: "#f4f3ef",
          borderColor: "#807660",
          textColor: "#514a3b",
          extendedProps: { stockDay: d.day, units: d.units },
        })),
    ];
  }, [result, range, events, showStock]);
  const showDayRentals = (day: string) => {
    setView("timeGridDay");
    calendar.current?.getApi().changeView("timeGridDay", day);
    document.getElementById("reservas")?.focus();
  };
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
              {Object.entries(
                customView ? { ...views, rentalRange: "Intervalo" } : views,
              ).map(([v, label]) => (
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
                placeholder="Proyecto, nombre, persona o lugar"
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
            {range && (
              <RentalFilters
                key={[range.first, range.last].join("/")}
                first={range.first}
                last={range.last}
                product={initial.product}
                load={productOptions}
              />
            )}
          </div>
        )}
        <div className="cal-legend">
          <div className="cal-types" role="group" aria-label="Tipos de cita">
            {types.map((k) => {
              const Icon = typeIcons[k];
              return (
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
                  <Icon aria-hidden="true" size={16} />
                  {kinds[k].legend}
                </button>
              );
            })}
            <button
              aria-pressed={showStock}
              onClick={() => toggleStock(!showStock)}
              title="Unidades comprometidas por reservas y bloqueos"
            >
              <Boxes size={16} aria-hidden="true" /> Ocupación
            </button>
          </div>
          {initial.product && (
            <div className="cal-product-scope">
              <span className="piece-name" title={initial.product.name}>Pieza de alquiler · {initial.product.name}</span>{" "}
              <a
                href={
                  "/admin/calendario?" +
                  new URLSearchParams({
                    desde: range?.first ?? initial.first,
                    hasta: range?.last ?? initial.last,
                  })
                }
              >
                Ver todas las piezas
              </a>
            </div>
          )}
          {periodProjects.length > 0 && (
            <ul
              className="cal-project-legend"
              aria-label="Colores de los proyectos del periodo"
            >
              {periodProjects.map((p) => (
                <li key={p?.id ?? "none"}>
                  <i
                    aria-hidden="true"
                    style={{ backgroundColor: projectColors(p).edge }}
                  />
                  {p?.name ?? "Sin proyecto"}
                </li>
              ))}
            </ul>
          )}
        </div>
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
              locales={allLocales}
              locale={language === "zh" ? "zh-cn" : language}
              direction={language === "ar" ? "rtl" : "ltr"}
              timeZone={zone}
              firstDay={1}
              initialView={view}
              initialDate={initial.first || undefined}
              views={
                customView
                  ? {
                      rentalRange: {
                        type: "list",
                        duration: { days: span },
                        dateAlignment: "day",
                      },
                    }
                  : undefined
              }
              headerToolbar={false}
              events={displayedEvents}
              eventDisplay="block"
              eventContent={({ event, timeText, view: currentView }) => {
                if (event.extendedProps.stockDay)
                  return (
                    <div
                      className="cal-stock"
                      title={
                        event.title +
                        " por alquiler o bloqueo. Ver reservas de este día."
                      }
                    >
                      <Boxes size={14} aria-hidden="true" />
                      <span>
                        {event.extendedProps.units}{" "}
                        <span className="cal-stock-long">
                          {event.extendedProps.units === 1
                            ? "unidad comprometida"
                            : "unidades comprometidas"}
                        </span>
                        <abbr
                          className="cal-stock-short"
                          title="unidades comprometidas"
                        >
                          ud.
                        </abbr>
                      </span>
                    </div>
                  );
                const { kind, projectName, detail } = event.extendedProps as {
                  kind: Kind;
                  projectName: string;
                  detail: string;
                };
                const Icon = typeIcons[kind];
                const clock = currentView.type !== "listWeek" && timeText;
                const label = [
                  kinds[kind].name,
                  event.title,
                  projectName,
                  detail,
                  clock,
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <div
                    className="cal-event-copy"
                    data-kind={kind}
                    title={label}
                    style={{ color: event.textColor }}
                  >
                    <span className="cal-event-heading">
                      <Icon size={14} aria-hidden="true" />
                      <strong>{event.title}</strong>
                    </span>
                    <span className="cal-event-project">{projectName}</span>
                    <span className="cal-event-details">
                      {[kinds[kind].name, detail, clock]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                );
              }}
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
                if (info.event.extendedProps.sourceHref) {
                  router.push(info.event.extendedProps.sourceHref);
                  return;
                }
                const day =
                  info.event.extendedProps.stockDay ||
                  info.event.extendedProps.rentalDay;
                if (day) {
                  showDayRentals(day);
                  return;
                }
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
      {range && (
        <CalendarRentals
          first={range.first}
          last={range.last}
          page={range.page}
          product={initial.product}
          groups={result?.range === range ? result.rentals : []}
          count={result?.range === range ? result.groupCount : 0}
          loading={loading}
          failed={!!failed}
          onPage={(page) => setRange((old) => old && { ...old, page })}
        />
      )}
      {draft && (
        <CalendarEditor
          initial={draft}
          people={people}
          projects={Array.from(projects.values())}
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
