// Days as plain text, "2026-12-26", always in the person's own calendar: a day written on
// stays that day wherever they are. Years 1 to 9999. No React.
import { MONTHS, WEEKDAYS } from "./calendar-grid.js";

export const FIRST_YEAR = 1;
export const LAST_YEAR = 9999;
const DAY_MS = 86_400_000;

/** A local date, also for years below 100, which `new Date(99, …)` would take for 1999. */
export function dateOf(year, month, day) {
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month, day);
  return date;
}
export const dayKey = (year, month, day) => `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
export const keyOf = (date) => dayKey(date.getFullYear(), date.getMonth(), date.getDate());

/** "2026-12-26" → { year, month, day } with month from 0, or null if there is no such day. */
export function readDay(key) {
  const [, year, month, day] = (typeof key === "string" && key.match(/^(\d{4})-(\d\d)-(\d\d)$/)) || [];
  if (!year || Number(year) < FIRST_YEAR) return null;
  const date = dateOf(Number(year), Number(month) - 1, Number(day));
  return keyOf(date) === key ? { year: Number(year), month: Number(month) - 1, day: Number(day) } : null;
}

/** The day this many days, or months, away. A month without that date gives its last day. */
export function moveDay(key, { days = 0, months = 0 }) {
  const { year, month, day } = readDay(key);
  const total = year * 12 + month + months;
  const [toYear, toMonth] = [Math.floor(total / 12), ((total % 12) + 12) % 12];
  if (toYear < FIRST_YEAR || toYear > LAST_YEAR) return key;
  const date = dateOf(toYear, toMonth, Math.min(day, dateOf(toYear, toMonth + 1, 0).getDate()) + days);
  return date.getFullYear() < FIRST_YEAR || date.getFullYear() > LAST_YEAR ? key : keyOf(date);
}

/** "Saturday, December 26, 2026" */
export function longDay(key) {
  const { year, month, day } = readDay(key);
  return `${WEEKDAYS[dateOf(year, month, day).getDay()].full}, ${MONTHS[month]} ${day}, ${year}`;
}

const utc = ({ year, month, day }) => new Date(0).setUTCFullYear(year, month, day);
/** How far a day is from today, in words. */
export function howFar(key, today) {
  const [a, b] = [readDay(key), readDay(today)];
  const days = Math.round((utc(a) - utc(b)) / DAY_MS);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  const [early, late] = days > 0 ? [b, a] : [a, b];
  const months = (late.year - early.year) * 12 + late.month - early.month - (late.day < early.day ? 1 : 0);
  const far = Math.abs(days);
  const some = (number, one) => `${number.toLocaleString("en-US")} ${one}${number === 1 ? "" : "s"}`;
  const words = months >= 12 ? some(Math.floor(months / 12), "year") : months >= 2 ? some(months, "month") : some(far, "day");
  return days > 0 ? `In ${words}` : `${words} ago`;
}
