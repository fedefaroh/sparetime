// One time out in the car: round against the clock, or wherever you like in Just Drive. No React.
import { createDrive, step } from "./night-drive.js";
import { createRecorder, ghostAt, record, secondsTo } from "./night-drive-ghost.js";
import { findRoad } from "./night-drive-roads.js";

/**
 * `mode` is "clock" or "free". `at` is where it sets off from; the clock always starts at the houses.
 * `best` is { time, splits } or null, and `ghost` the drive that set it.
 */
export function createTrip({ mode, road = "hill", car, at = 0, best = null, ghost = null }) {
  const clock = mode === "clock";
  return { mode, drive: createDrive(road, car, clock ? 0 : at), best: clock ? best : null, ghost: clock ? ghost : null, recorder: clock ? createRecorder() : null, splits: [], time: null };
}

/** One sixtieth of a second. Returns { round, passed: { metres, time, gap } or null }; `gap` is null with nothing to compare. */
export function stepTrip(trip, input) {
  const { drive, recorder, splits, best } = trip;
  if (trip.time !== null) return { round: false, passed: null };
  if (recorder && (drive.moved || input.gas || input.brake)) record(recorder, drive);
  const round = step(drive, input);
  if (trip.mode !== "clock") return { round, passed: null };
  if (round) trip.time = drive.last;
  const metres = findRoad(drive.road).checks[splits.length];
  if (round || metres === undefined || drive.at < metres) return { round, passed: null };
  const time = Math.round(drive.time * 1000);
  splits.push(time);
  const before = best?.splits?.[splits.length - 1];
  return { round, passed: { metres, time, gap: before === undefined ? null : time - before } };
}

/** Your best time's car as it was at this moment of the clock, or null. */
export function rivalOf({ ghost, drive }) {
  const spot = ghost && ghostAt(ghost, drive.time);
  return spot ? { ...spot, car: drive.car } : null;
}
/** How many ms behind your best you are here (less than 0 is ahead), or null. */
export function gapNow({ ghost, drive }) {
  const then = ghost && drive.moved ? secondsTo(ghost, drive.at) : null;
  return then === null ? null : (drive.time - then) * 1000;
}
