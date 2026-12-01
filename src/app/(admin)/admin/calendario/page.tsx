import { TeamCalendar } from "@/components/admin/team-calendar";
import { listEvents, saveEvent, cancelEvent } from "./actions";
export const metadata = { title: "Calendario del equipo" };
export default function CalendarPage() {
  return (
    <TeamCalendar load={listEvents} save={saveEvent} remove={cancelEvent} />
  );
}
