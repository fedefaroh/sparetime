// Every time round against the clock, lately: what you did, not only your best. Best times are kept apart
// (night-drive-saved.js), so a time dropping off the end of this list never loses one. No React.
import { LONGEST_TIME, isTime, partTimes, splitName, roundName } from "./night-drive-saved.js";

export const NIGHT_DRIVE_ATTEMPTS_KEY = "sparetime.night-drive.attempts";
export const MOST_ATTEMPTS = 100; // on all the roads together; the oldest go first

function parseAttempt(saved) {
  const about = typeof saved?.round === "string" ? splitName(saved.round) : null;
  if (!about || !isTime(saved.time) || !Number.isSafeInteger(saved.at) || saved.at <= 0) return null;
  const parts = Array.isArray(saved.parts) && saved.parts.length === 3 && saved.parts.every((part) => Number.isSafeInteger(part) && part > 0 && part < LONGEST_TIME) ? saved.parts : null;
  return { ...about, time: saved.time, parts, at: saved.at, paused: saved.paused === true, best: saved.best === true && saved.paused !== true };
}
/** The times round, newest first: [{ road, car, weather, time, parts, at, paused, best }]. `best` is whether it was your best when you set it. */
export function parseAttempts(raw) {
  try {
    const saved = JSON.parse(raw);
    return saved?.version === 1 && Array.isArray(saved.attempts) ? saved.attempts.map(parseAttempt).filter(Boolean).slice(0, MOST_ATTEMPTS) : [];
  } catch {
    return []; // unreadable: start fresh
  }
}
export const attemptsText = (attempts) => JSON.stringify({
  version: 1, attempts: attempts.map(({ road, car, weather, time, parts, at, paused, best }) => ({ round: roundName(road, car, weather), time, parts, at, paused, best })),
});
/** Adds one to the front. `splits` are as the drive read them. */
export function addAttempt(attempts, { road, car, weather, time, splits, at, paused = false, best = false }) {
  return isTime(time) ? [{ road, car, weather, time, parts: partTimes(road, { time, splits }), at, paused, best: best && !paused }, ...attempts].slice(0, MOST_ATTEMPTS) : attempts;
}

/** Which day it was, in words. */
export function dayText(at, now) {
  const [day, today] = [new Date(at), new Date(now)];
  const ago = Math.round((new Date(today).setHours(0, 0, 0, 0) - new Date(day).setHours(0, 0, 0, 0)) / 86_400_000);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  return day.toLocaleDateString("en-US", { month: "long", day: "numeric", ...(day.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }) });
}
