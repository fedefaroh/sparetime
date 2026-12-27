// What Night Drive keeps: the best time round each road, and which way you like to see it.
import { ROADS } from "./night-drive-roads.js";

export const NIGHT_DRIVE_KEY = "sparetime.night-drive";
const [SHORTEST, LONGEST] = [20_000, 3_600_000]; // ms; anything outside was never driven

/** { inside, best: { road: ms or null } }, with anything missing or damaged left out. */
export function parseDrives(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  if (saved?.version !== 1) saved = null;
  const time = (value) => (Number.isSafeInteger(value) && value >= SHORTEST && value <= LONGEST ? value : null);
  return { inside: saved?.inside === true, best: Object.fromEntries(ROADS.map(({ id }) => [id, time(saved?.best?.[id])])) };
}
export const drivesText = ({ inside, best }) => JSON.stringify({ version: 1, inside, best });

/** Adds a time round a road. Returns the same drives when it wasn't beaten. */
export function addTime(drives, road, time) {
  const before = drives.best[road];
  if (time < SHORTEST || time > LONGEST || (before !== null && before <= time)) return drives;
  return { ...drives, best: { ...drives.best, [road]: time } };
}

/** 111340 → "1:51.3" */
export function timeText(ms) {
  const tenths = Math.floor(ms / 100);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}.${tenths % 10}`;
}

// A drive left part of the way round, kept in memory so opening the window again returns to it.
let kept = null;
export const keepDrive = (drive) => {
  kept = drive?.moved ? drive : null;
};
export const keptDrive = () => kept;
