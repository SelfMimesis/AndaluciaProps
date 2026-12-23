import type { RentalGroups } from "./rentals";

export const zone = "Europe/Madrid";
export const kinds = {
  recogida: { name: "Recogida", legend: "Recogidas" },
  entrega: { name: "Entrega", legend: "Entregas y devoluciones" },
  evento: { name: "Evento", legend: "Evento" },
} as const;
export type Kind = keyof typeof kinds;
export type CalendarProject = { id: string; name: string; color_slot: number };
// The warehouse groups requests by name. Keep the oldest colour when another
// account adds the same production, while retaining each ID for editing.
export function calendarColorGroups(projects: readonly CalendarProject[]) {
  const groups = new Map<string, CalendarProject>();
  const key = (name: string) => name.trim().replace(/\s+/gu, " ").toLocaleLowerCase("es");
  for (const project of projects) {
    const name = key(project.name);
    const first = groups.get(name);
    if (!first || project.color_slot < first.color_slot) groups.set(name, project);
  }
  return new Map(projects.map(p => [p.id, groups.get(key(p.name))!]));
}
export type RentalMovement = {
  source_id: string;
  request_id: string | null;
  project_id: string | null;
  status: string;
  status_label: string;
  kind: Kind;
  day: string;
  units: number;
  at_time: string | null;
};
export type CalendarPeriod = {
  events: TeamEvent[];
  projects: CalendarProject[];
  movements: RentalMovement[];
  rentals: RentalGroups;
  groupCount: number;
};
export type RentalFilter = {
  first: string;
  last: string;
  product: string | null;
  page: number;
};
export type CalendarProduct = { id: string; name: string; sku: string | null };
export type CalendarInitial = {
  first: string;
  last: string;
  product: CalendarProduct | null;
  page: number;
};
export function projectColors(project?: CalendarProject) {
  if (!project) return { ink: "#414b46", edge: "#718078", fill: "#edf0ed" };
  // Successive slots are spaced around the colour wheel. Filtering never reassigns a colour.
  const hue = ((151 + (project.color_slot - 1) * 137.508) % 360).toFixed(3);
  return {
    ink: `hsl(${hue} 57% 23%)`,
    edge: `hsl(${hue} 55% 37%)`,
    fill: `hsl(${hue} 54% 92%)`,
  };
}
export function visibleKind(kind: TeamEvent["kind"]): Kind {
  return kind === "recogida" || kind === "entrega" ? kind : "evento";
}
export type TeamEvent = {
  id: string;
  title: string;
  kind: Kind | "turno" | "reunion" | "tarea" | "ausencia";
  project_id: string | null;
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
  project_id: string | null;
  new_project: string;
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
    kind: "evento",
    project_id: null,
    new_project: "",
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
    kind: visibleKind(row.kind),
    project_id: row.project_id,
    new_project: "",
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
