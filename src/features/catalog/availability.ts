export type AvailabilityState = "available" | "unavailable" | "unknown";
export type DayStatus = { day: string; state: AvailabilityState };

const madrid = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });
const utc = (iso: string) => new Date(iso + "T12:00:00Z");
const isoDay = (date: Date) => date.toISOString().slice(0, 10);

export const todayInMadrid = () => madrid.format(new Date());
export function calendarLabels(language: string) {
  const options = { timeZone: "UTC", calendar: "gregory" };
  const month = new Intl.DateTimeFormat(language, { ...options, month: "long", year: "numeric" });
  const day = new Intl.DateTimeFormat(language, { ...options, dateStyle: "full" });
  const weekday = new Intl.DateTimeFormat(language, { ...options, weekday: "short" });
  const numbers = new Intl.NumberFormat(language);
  return {
    monthTitle: (value: string) => month.format(utc(value + "-01")),
    dayTitle: (value: string) => day.format(utc(value)),
    weekdays: Array.from({ length: 7 }, (_, index) => weekday.format(new Date(Date.UTC(2024, 0, index + 1)))),
    dayNumber: (value: number) => numbers.format(value),
  };
}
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
