const pad = (n) => String(n).padStart(2, "0");

// Whole seconds as HH:MM:SS.
export function formatHms(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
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

export function clockTime(date) {
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" });
}

// The System Bar: "Dec 21".
export function shortDate(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// The System Bar and the Pocket display: "10:34 PM" and "Monday, December 21".
export function shortTime(date) {
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function weekdayDate(date) {
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export function clockDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}