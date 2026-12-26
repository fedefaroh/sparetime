const pad = (n) => String(n).padStart(2, "0");

/** Whole seconds as 4:05, or 1:04:05 once past an hour. */
export function formatHms(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

// Milliseconds as MM:SS.cc, with an hours part once past an hour.
export function formatStopwatch(ms) {
  const cs = Math.floor(Math.max(0, ms) / 10);
  const centi = pad(cs % 100);
  const s = Math.floor(cs / 100);
  const h = Math.floor(s / 3600);
  const body = `${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}.${centi}`;
  return h > 0 ? `${h}:${body}` : body;
}

/** { digits: "9:05", half: "PM" }, or { digits: "21:05", half: "" } on a 24-hour clock. */
export function clockDigits(hour, minute, hour24 = false) {
  if (hour24) return { digits: `${pad(hour)}:${pad(minute)}`, half: "" };
  return { digits: `${hour % 12 || 12}:${pad(minute)}`, half: hour < 12 ? "AM" : "PM" };
}
export function clockText(hour, minute, hour24) {
  const { digits, half } = clockDigits(hour, minute, hour24);
  return half ? `${digits} ${half}` : digits;
}
export const momentText = (moment, hour24) => clockText(new Date(moment).getHours(), new Date(moment).getMinutes(), hour24);

/** Exactly how long: "5 minutes", "1 hour, 30 seconds" */
export function exactly(ms) {
  const seconds = Math.round(ms / 1000);
  const parts = [[Math.floor(seconds / 3600), "hour"], [Math.floor((seconds % 3600) / 60), "minute"], [seconds % 60, "second"]];
  return parts.filter(([number]) => number).map(([number, one]) => `${number} ${one}${number === 1 ? "" : "s"}`).join(", ");
}

/** "20 minutes", "1 hour and 5 minutes", "3 days": roughly how long, never less than a minute. */
export function roughly(ms) {
  const some = (number, one) => `${number} ${one}${number === 1 ? "" : "s"}`;
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes >= 48 * 60) return some(Math.round(minutes / 1440), "day");
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return [h && some(h, "hour"), m && some(m, "minute")].filter(Boolean).join(" and ");
}

// The System Bar and the Pocket display: "10:34 PM" and "Monday, December 21".
export function shortTime(date) {
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function weekdayDate(date) {
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}
