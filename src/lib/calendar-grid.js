// Calendar math, all in the visitor's local calendar. Sunday-first, 6 weeks so
// the grid keeps the same height from month to month.

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const WEEKDAYS = [
  { short: "Sun", full: "Sunday" },
  { short: "Mon", full: "Monday" },
  { short: "Tue", full: "Tuesday" },
  { short: "Wed", full: "Wednesday" },
  { short: "Thu", full: "Thursday" },
  { short: "Fri", full: "Friday" },
  { short: "Sat", full: "Saturday" },
];

// The month `shift` months away from the month containing `date`.
export function monthFor(date, shift) {
  const total = date.getFullYear() * 12 + date.getMonth() + shift;
  const year = Math.floor(total / 12);
  return { year, month: total - year * 12 };
}

export function buildWeeks(year, month) {
  const lead = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length < 42) cells.push(null);
  return Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

export function isToday(date, { year, month }, day) {
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
}