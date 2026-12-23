"use server";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase";
import { labels } from "@/features/rental/desk";
import { wall } from "@/features/calendar/model";
import { groupsSchema } from "@/features/calendar/rentals";
import type {
  CalendarResult,
  CalendarPeriod,
  CalendarProduct,
  RentalFilter,
  CalendarProject,
  RentalMovement,
  Draft,
  TeamEvent,
} from "@/features/calendar/model";

const wallTime = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
const schema = z.object({
  id: z.uuid(),
  version: z.number().int().nonnegative(),
  title: z.string().trim().min(1).max(160),
  kind: z.enum(["recogida", "entrega", "evento"]),
  project_id: z.uuid().nullable(),
  new_project: z.string().trim().max(240),
  assignee: z.string().trim().max(120),
  location: z.string().trim().max(240),
  notes: z.string().max(4000),
  start: wallTime,
  end: wallTime,
  all_day: z.boolean(),
  email: z.union([z.literal(""), z.email().max(254)]),
  minutes_before: z
    .number()
    .refine((n) => [-1, 0, 10, 30, 60, 1440].includes(n)),
  repeat: z.enum(["none", "daily", "weekdays", "weekly", "monthly"]),
  count: z.number().int().min(1).max(52),
}).refine(value => value.kind === "evento" || !value.all_day);
export async function listEvents(
  from: string,
  to: string,
  filter: RentalFilter,
): Promise<CalendarPeriod> {
  const db = await requireStaff();
  if (
    !z.iso.datetime().safeParse(from).success ||
    !z.iso.datetime().safeParse(to).success ||
    to <= from ||
    Date.parse(to) - Date.parse(from) > 64 * 86400000 ||
    !z
      .object({
        first: z.iso.date(),
        last: z.iso.date(),
        product: z.uuid().nullable(),
        page: z.int().positive().max(1000000),
      })
      .safeParse(filter).success ||
    filter.last < filter.first
  )
    throw Error("Periodo no válido.");
  const firstDay = wall(from).slice(0, 10),
    untilDay = wall(to).slice(0, 10);
  const groups = await db.rpc(
        "rental_project_agenda",
        {
          first_day: filter.first,
          last_day: filter.last,
          prop: filter.product,
        },
        { count: "exact" },
      )
      .range((filter.page - 1) * 50, filter.page * 50 - 1);
  if (groups.error)
    throw Error("No se pudieron consultar las reservas.");
  const events: TeamEvent[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db
      .from("team_events")
      .select(
        "id,is_recurring,title,kind,project_id,assignee,location,notes,starts_at,ends_at,all_day,email,minutes_before,version",
      )
      .eq("cancelled", false)
      .lt("starts_at", to)
      .gt("ends_at", from)
      .order("starts_at")
      .order("id")
      .range(offset, offset + 499);
    if (error || !data) throw Error("No se pudo consultar la agenda.");
    events.push(...data);
    if (data.length < 500) break;
  }
  const projects: CalendarProject[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db
      .from("team_calendar_projects")
      .select("id,name,color_slot")
      .order("name")
      .order("id")
      .range(offset, offset + 499);
    if (error || !data) throw Error("No se pudieron consultar los proyectos.");
    projects.push(...data);
    if (data.length < 500) break;
  }
  const movements: RentalMovement[] = [];
  const period = {
    first_day: firstDay,
    until_day: untilDay,
    prop: filter.product,
  };
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db
      .rpc("scheduled_calendar_movements", period)
      .order("day")
      .order("source_id")
      .order("kind")
      .order("at_time")
      .range(offset, offset + 499);
    if (error || !data)
      throw Error("No se pudieron consultar las recogidas y devoluciones.");
    for (const row of data)
      movements.push({
        ...row,
        status_label: labels[row.status] ?? row.status,
      });
    if (data.length < 500)
      return {
        events,
        projects,
        movements,
        rentals: groupsSchema.parse(groups.data),
        groupCount: groups.count ?? 0,
      };
  }
}
export async function listCalendarProducts(): Promise<CalendarProduct[]> {
  const db = await requireStaff();
  const products: CalendarProduct[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db
      .from("products")
      .select("id,name,sku")
      .order("name")
      .order("id")
      .range(offset, offset + 499);
    if (error || !data) throw Error("No se pudieron consultar las piezas.");
    products.push(...data);
    if (data.length < 500) return products;
  }
}
function failure(message: string): CalendarResult {
  return {
    ok: false,
    message: message.includes("ha cambiado")
      ? "Otra persona ha cambiado este evento. Cierra el editor y vuelve a abrirlo con los datos actuales."
      : message.includes("cambio horario")
        ? "Esa hora no existe en Madrid por el cambio horario."
        : message.includes("lunes y viernes")
          ? "Elige un inicio entre lunes y viernes."
          : "No se pudo guardar el cambio. Revisa los datos e inténtalo de nuevo.",
  };
}
export async function saveEvent(draft: Draft): Promise<CalendarResult> {
  const db = await requireStaff(),
    parsed = schema.safeParse(draft);
  if (!parsed.success || parsed.data.end <= parsed.data.start)
    return {
      ok: false,
      message: "Revisa el título, las fechas y el correo del aviso.",
    };
  const { error } = await db.rpc("save_team_event", { payload: parsed.data });
  return error ? failure(error.message) : { ok: true };
}
export async function cancelEvent(
  id: string,
  version: number,
  following = false,
): Promise<CalendarResult> {
  const db = await requireStaff();
  if (
    !z.uuid().safeParse(id).success ||
    !Number.isInteger(version) ||
    version < 1
  )
    return failure("");
  const { error } = await db.rpc("cancel_team_event", {
    event_id: id,
    expected_version: version,
    include_following: following === true,
  });
  return error ? failure(error.message) : { ok: true };
}

export async function scheduleMovement(source: string, kind: string, day: string, time: string, previous: string | null) {
  const db = await requireStaff();
  if (!z.uuid().safeParse(source).success || !["recogida", "entrega"].includes(kind) || !z.iso.date().safeParse(day).success || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
  const { error } = await db.rpc("schedule_calendar_movement", {source, movement_kind: kind, on_day: day, new_time: time, previous_time: previous});
  return !error;
}
