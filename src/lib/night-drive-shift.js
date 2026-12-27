// What Night Shift keeps: for each job, whether it's done, your best time, and the drive that set it. No React.
import { CARS } from "./night-drive.js";
import { packDrive, unpackDrive } from "./night-drive-ghost.js";
import { JOBS, findJob } from "./night-drive-jobs.js";

export const NIGHT_DRIVE_SHIFT_KEY = "sparetime.night-drive.shift";

const isTime = (value) => Number.isSafeInteger(value) && value > 0;

/** One job as it was left: { time, times, car, drive } once it's done, { late } when it's only been tried, or null. */
function parseDone(saved, job) {
  if (!saved || typeof saved !== "object") return null;
  if (saved.time === undefined) return { late: saved.late === true };
  if (!isTime(saved.time) || saved.time > job.allow * 1000 || !job.cars.includes(saved.car)) return null;
  const times = Array.isArray(saved.times) && saved.times.length === job.calls.length && saved.times.at(-1) === saved.time && saved.times.every((time, i) => isTime(time) && time > (saved.times[i - 1] ?? 0)) ? saved.times : null;
  return { time: saved.time, times, car: saved.car, drive: typeof saved.drive === "string" ? saved.drive : null };
}
/** `on` is the job you had open, `beside` whether your best drives with you, and `jobs` what's kept, by its name. */
export function parseShift(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // unreadable: start fresh
  }
  if (saved?.version !== 1) saved = null;
  const jobs = {};
  for (const job of JOBS) {
    const kept = parseDone(saved?.jobs?.[job.id], job);
    if (kept) jobs[job.id] = kept;
  }
  return { on: findJob(saved?.on) ? saved.on : JOBS[0].id, beside: saved?.beside === true, jobs };
}
export const shiftText = (shift) => JSON.stringify({ version: 1, ...shift });

export const isDone = (kept) => Boolean(kept?.time);
export const doneCount = ({ jobs }) => Object.values(jobs).filter(isDone).length;

/** Keeps how a job went. `good` is whether it counts. A job that's done stays done, and only a better time takes the place of the one there. */
export function addJob(shift, id, { good, late, time, times, car, notes }) {
  const before = shift.jobs[id];
  if (good ? isDone(before) && before.time <= time : isDone(before)) return shift;
  return { ...shift, jobs: { ...shift.jobs, [id]: good ? { time, times, car, drive: packDrive({ notes }) } : { late } } };
}

/** Your best at a job, as somebody to drive beside, or null if it isn't done or the drive isn't there. */
export function bestDrive(kept) {
  const notes = isDone(kept) ? unpackDrive(kept.drive) : null;
  return notes && { time: kept.time, splits: kept.times, notes, car: kept.car, name: "Your best", who: "your best" };
}
/** The car it was done in, by name. */
export const carOfBest = ({ car }) => CARS[car].name;
