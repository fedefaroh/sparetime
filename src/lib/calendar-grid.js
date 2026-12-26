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

export function buildWeeks(year, month) {
  const first = new Date(2000, 0, 1);
  first.setFullYear(year, month, 1); // years below 100 too
  const last = new Date(first);
  last.setMonth(month + 1, 0);
  const [lead, days] = [first.getDay(), last.getDate()];
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length < 42) cells.push(null);
  return Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}
