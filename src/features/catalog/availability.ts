export type AvailabilityState = "available" | "unavailable" | "unknown";
export type DayStatus = { day: string; state: AvailabilityState };

const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });
const monthName = new Intl.DateTimeFormat("es-ES", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const longDate = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "full",
  timeZone: "UTC",
});
const utc = (iso: string) => new Date(iso + "T12:00:00Z");
const isoDay = (date: Date) => date.toISOString().slice(0, 10);

export const todayInMadrid = () => madrid.format(new Date());
export const monthTitle = (month: string) =>
  monthName.format(utc(month + "-01"));
export const dayTitle = (iso: string) => longDate.format(utc(iso));
export const mondayOffset = (month: string) =>
  (utc(month + "-01").getUTCDay() + 6) % 7;
export function shiftMonth(month: string, delta: number) {
  const date = utc(month + "-01");
  date.setUTCMonth(date.getUTCMonth() + delta);
  return isoDay(date).slice(0, 7);
}
export function monthDays(month: string) {
  const date = utc(month + "-01");
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return Array.from(
    { length: date.getUTCDate() },
    (_, i) => month + "-" + String(i + 1).padStart(2, "0"),
  );
}
