import { TeamCalendar } from "@/components/admin/team-calendar";
import {
  listEvents,
  saveEvent,
  cancelEvent,
  listCalendarProducts,
} from "./actions";
import { requireStaff } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { z } from "zod";
export const metadata = { title: "Calendario del equipo" };
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{
    desde?: string;
    hasta?: string;
    pieza?: string;
    pagina?: string;
  }>;
}) {
  const params = await searchParams;
  const first = z.iso.date().safeParse(params.desde).data ?? "";
  const end = z.iso.date().safeParse(params.hasta).data;
  const monthEnd = first
    ? new Date(Date.UTC(+first.slice(0, 4), +first.slice(5, 7), 0))
        .toISOString()
        .slice(0, 10)
    : "";
  const last = first && end && end >= first ? end : monthEnd;
  const id = z.uuid().safeParse(params.pieza).data;
  let product = null;
  if (id) {
    const db = await requireStaff();
    const { data, error } = await db
      .from("products")
      .select("id,name,sku")
      .eq("id", id)
      .maybeSingle();
    if (error) throw Error("No se pudo consultar la pieza.");
    if (!data) notFound();
    product = data;
  }
  const page =
    z.coerce.number().int().min(1).max(1000000).safeParse(params.pagina).data ??
    1;
  return (
    <TeamCalendar
      key={[first, last, id, page].join("/")}
      initial={{ first, last, product, page }}
      productOptions={listCalendarProducts}
      load={listEvents}
      save={saveEvent}
      remove={cancelEvent}
    />
  );
}
