/** Opening hours, always in Lahore time (UTC+5, no daylight saving). */
const LAHORE_OFFSET_MS = 5 * 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const OPENS = 17 * 60 + 30;
const LAST_FOOD = 23 * 60;
const MONDAY = 1;
/** Online bookings close this long before the table is needed. */
const NOTICE_MIN = 30;

export const HOURS_SUMMARY = "Tuesday to Sunday evenings";

export const SLOTS = [
  "17:30", "18:00", "18:30", "19:00", "19:30", "20:00",
  "20:30", "21:00", "21:30", "22:00", "22:30",
];

/** "20:00" as people say it: "8 pm". */
export function spoken(slot: string) {
  const [hours, minutes] = slot.split(":").map(Number);
  return `${hours > 12 ? hours - 12 : hours}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""} pm`;
}

/** A date whose UTC fields read as Lahore wall-clock time. */
const toLahore = (now: Date) => new Date(now.getTime() + LAHORE_OFFSET_MS);
const isoDay = (lahore: Date) => lahore.toISOString().slice(0, 10);
const minutesOf = (slot: string) => {
  const [hours, minutes] = slot.split(":").map(Number);
  return hours * 60 + minutes;
};

/** Today in Lahore, as 2026-12-25. */
export const lahoreDay = (now: Date) => isoDay(toLahore(now));

export const addDays = (day: string, count: number) => isoDay(new Date(Date.parse(`${day}T00:00Z`) + count * DAY_MS));

export const isClosed = (day: string) => new Date(`${day}T00:00Z`).getUTCDay() === MONDAY;

export function tonight(now: Date): string {
  const lahore = toLahore(now);
  const minutes = lahore.getUTCHours() * 60 + lahore.getUTCMinutes();

  if (lahore.getUTCDay() === MONDAY) return "Closed tonight, back tomorrow";
  if (minutes < OPENS) return "Opening tonight";
  if (minutes < LAST_FOOD) return "Open now";
  return "Kitchen closed, chai until midnight";
}

/** Tables that can still be booked on a day, given the time now. */
export function openSlots(day: string, now: Date): string[] {
  const lahore = toLahore(now);
  const today = isoDay(lahore);
  if (isClosed(day) || day < today) return [];
  if (day !== today) return SLOTS;
  const earliest = lahore.getUTCHours() * 60 + lahore.getUTCMinutes() + NOTICE_MIN;
  return SLOTS.filter((slot) => minutesOf(slot) >= earliest);
}

export type Evening = { iso: string; weekday: string; day: number; month: string; label: string; open: boolean };

const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(date);

export const formatDay = (day: string) =>
  format(new Date(`${day}T00:00Z`), { weekday: "long", day: "numeric", month: "long" });

/** The next evenings, today first. Mondays and finished evenings are not open. */
export function nextEvenings(now: Date, count = 14): Evening[] {
  const today = toLahore(now).getTime();
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(today + i * DAY_MS);
    const iso = isoDay(date);
    return {
      iso,
      weekday: i === 0 ? "Today" : format(date, { weekday: "short" }),
      day: date.getUTCDate(),
      month: format(date, { month: "short" }),
      label: format(date, { weekday: "long", day: "numeric", month: "long" }),
      open: openSlots(iso, now).length > 0,
    };
  });
}
