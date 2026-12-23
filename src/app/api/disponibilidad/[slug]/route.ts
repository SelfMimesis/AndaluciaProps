import { z } from "zod";
import { configured, publicDatabase } from "@/lib/supabase";
import { getProduct } from "@/features/catalog/repository";
import { monthDays, todayInMadrid } from "@/features/catalog/availability";

const query = z.object({
  slug: z
    .string()
    .max(240)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  from: z.iso.date(),
  to: z.iso.date(),
  units: z.coerce.number().int().min(1).max(9999),
  view: z.enum(["month", "range"]),
});
const statuses = z.array(
  z.object({
    day: z.iso.date(),
    state: z.enum(["available", "unavailable", "unknown"]),
  }),
);
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const parsed = query.safeParse({
    ...Object.fromEntries(new URL(request.url).searchParams),
    ...(await context.params),
  });
  if (!parsed.success) return reply(null, 400);
  const { slug, from, to, units, view } = parsed.data;
  const daily = view === "month";
  const today = todayInMadrid();
  const days = daily ? monthDays(from.slice(0, 7)) : [from];
  if (
    to < from ||
    to < today ||
    (daily ? from !== days[0] || to !== days.at(-1) : from < today)
  )
    return reply(null, 400);
  try {
    if (!configured || process.env.AP_REVISION_LIVE === "1") {
      if (!(await getProduct(slug))) return reply(null, 404);
      return reply(
        days
          .filter((day) => day >= today)
          .map((day) => ({
            day,
            state: process.env.AP_REVISION_LIVE !== "1" && units === 1
              ? "available" : "unknown",
          })),
      );
    }
    const db = publicDatabase();
    const { data, error } = await db.rpc("catalog_availability", {
      piece_slug: slug,
      first_day: from,
      last_day: to,
      units,
      daily,
    });
    if (error) return reply(null, 503);
    const rows = statuses.parse(data);
    return rows.length ? reply(rows) : reply(null, 404);
  } catch {
    return reply(null, 503);
  }
}
