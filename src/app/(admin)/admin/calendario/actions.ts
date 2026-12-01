"use server";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase";
import type {
  CalendarResult,
  Draft,
  TeamEvent,
} from "@/features/calendar/model";

const wallTime = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
const schema = z.object({
  id: z.uuid(),
  version: z.number().int().nonnegative(),
  title: z.string().trim().min(1).max(160),
  kind: z.enum(["turno", "reunion", "tarea", "ausencia"]),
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
});
export async function listEvents(
  from: string,
  to: string,
): Promise<TeamEvent[]> {
  const db = await requireStaff();
  if (
    !z.iso.datetime().safeParse(from).success ||
    !z.iso.datetime().safeParse(to).success ||
    to <= from ||
    Date.parse(to) - Date.parse(from) > 63 * 86400000
  )
    throw Error("Periodo no válido.");
  const events: TeamEvent[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db
      .from("team_events")
      .select(
        "id,is_recurring,title,kind,assignee,location,notes,starts_at,ends_at,all_day,email,minutes_before,version",
      )
      .eq("cancelled", false)
      .lt("starts_at", to)
      .gt("ends_at", from)
      .order("starts_at")
      .order("id")
      .range(offset, offset + 499);
    if (error || !data) throw Error("No se pudo consultar la agenda.");
    events.push(...data);
    if (data.length < 500) return events;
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
