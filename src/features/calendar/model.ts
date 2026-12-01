export const zone = "Europe/Madrid";
export const kinds = {
  turno: { name: "Turno", plural: "Turnos", ink: "#245b47", fill: "#dceee2" },
  reunion: {
    name: "Reunión",
    plural: "Reuniones",
    ink: "#355d86",
    fill: "#e1ecf8",
  },
  tarea: { name: "Tarea", plural: "Tareas", ink: "#80532d", fill: "#f8e9d7" },
  ausencia: {
    name: "Ausencia",
    plural: "Ausencias",
    ink: "#864e4b",
    fill: "#f6e5e0",
  },
} as const;
export type Kind = keyof typeof kinds;
export type TeamEvent = {
  id: string;
  title: string;
  kind: Kind;
  assignee: string;
  location: string;
  notes: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  email: string | null;
  minutes_before: number;
  version: number;
  is_recurring: boolean;
};
export type Draft = {
  id: string;
  title: string;
  kind: Kind;
  assignee: string;
  location: string;
  notes: string;
  start: string;
  end: string;
  all_day: boolean;
  email: string;
  minutes_before: number;
  version: number;
  repeat: "none" | "daily" | "weekdays" | "weekly" | "monthly";
  count: number;
  is_recurring: boolean;
};
export type CalendarResult = { ok: true } | { ok: false; message: string };
const formatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function wall(instant: Date | string) {
  return formatter.format(new Date(instant)).replace(" ", "T");
}
// Calendar-day arithmetic on a Madrid wall time, independent of the browser's zone.
export function shift(value: string, minutes: number) {
  const d = new Date(value.slice(0, 16) + ":00Z");
  d.setUTCMinutes(d.getUTCMinutes() + minutes);
  return d.toISOString().slice(0, 16);
}
export function blank(start: string, end?: string, allDay = false): Draft {
  return {
    id: crypto.randomUUID(),
    title: "",
    kind: "turno",
    assignee: "",
    location: "",
    notes: "",
    start,
    end: end ?? shift(start, allDay ? 1440 : 60),
    all_day: allDay,
    email: "",
    minutes_before: 30,
    version: 0,
    repeat: "none",
    count: 1,
    is_recurring: false,
  };
}
export function edit(row: TeamEvent): Draft {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    assignee: row.assignee,
    location: row.location,
    notes: row.notes,
    start: wall(row.starts_at),
    end: wall(row.ends_at),
    all_day: row.all_day,
    email: row.email || "",
    minutes_before: row.minutes_before,
    version: row.version,
    repeat: "none",
    count: 1,
    is_recurring: row.is_recurring,
  };
}
