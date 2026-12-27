// What Night Drive keeps: the best time round each road in each car, the drive that set it, the car you
// took last, and which way you like to see it.
import { CARS, CAR_LIST } from "./night-drive.js";
import { unpackDrive } from "./night-drive-ghost.js";
import { ROADS } from "./night-drive-roads.js";

export const NIGHT_DRIVE_KEY = "sparetime.night-drive";
export const NIGHT_DRIVE_GHOSTS_KEY = "sparetime.night-drive.ghosts";
const [SHORTEST, LONGEST] = [20_000, 3_600_000]; // ms; anything outside was never driven

const readJson = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return null; // unreadable: start fresh
  }
};
const isTime = (value) => Number.isSafeInteger(value) && value >= SHORTEST && value <= LONGEST;

function parseBest(saved, road) {
  const splits = Array.isArray(saved?.splits) ? saved.splits : [];
  if (!isTime(saved?.time)) return null;
  const rising = splits.length === road.checks.length && splits.every((split, i) => Number.isSafeInteger(split) && split > (splits[i - 1] ?? 0) && split < saved.time);
  return { time: saved.time, splits: rising ? splits : null };
}

/** { inside, car, alone, best: { road: { car: { time, splits } or null } } }, with anything missing or damaged left out. */
export function parseDrives(raw) {
  let saved = readJson(raw);
  // The first version had one car, so its times were all the Wren's.
  if (saved?.version === 1) saved = { version: 2, inside: saved.inside, best: Object.fromEntries(Object.entries(saved.best ?? {}).map(([road, time]) => [road, { wren: { time } }])) };
  if (saved?.version !== 2) saved = null;
  return {
    inside: saved?.inside === true,
    car: typeof saved?.car === "string" && Object.hasOwn(CARS, saved.car) ? saved.car : "wren",
    alone: saved?.alone === true, // without your best time beside you
    best: Object.fromEntries(ROADS.map((road) => [road.id, Object.fromEntries(CAR_LIST.map(({ id }) => [id, parseBest(saved?.best?.[road.id]?.[id], road)]))])),
  };
}
export const drivesText = ({ inside, car, alone, best }) => JSON.stringify({ version: 2, inside, car, alone, best });
export const hasTime = ({ best }) => Object.values(best).some((cars) => Object.values(cars).some(Boolean));

/** Adds a time round a road. Returns the same drives when it didn't beat the one there. */
export function addTime(drives, road, car, time, splits = null) {
  const before = drives.best[road][car];
  if (!isTime(time) || (before && before.time <= time)) return drives;
  return { ...drives, best: { ...drives.best, [road]: { ...drives.best[road], [car]: { time, splits } } } };
}

const ghostName = (road, car) => `${road}/${car}`;
/** The remembered drives, as { "hill/wren": { time, drive } }. */
const parseGhosts = (raw) => {
  const saved = readJson(raw);
  return saved?.version === 1 && saved.drives && typeof saved.drives === "object" ? saved.drives : {};
};
/** The drive that set this very time, ready to be raced, or null. */
export function findGhost(raw, road, car, time) {
  const kept = parseGhosts(raw)[ghostName(road, car)];
  return kept?.time === time ? unpackDrive(kept.drive) : null;
}
export function addGhost(raw, road, car, time, drive) {
  const drives = Object.fromEntries(Object.entries(parseGhosts(raw)).filter(([, kept]) => typeof kept?.drive === "string"));
  return JSON.stringify({ version: 1, drives: { ...drives, [ghostName(road, car)]: { time, drive } } });
}

/** 111340 → "1:51.3" */
export function timeText(ms) {
  const tenths = Math.floor(ms / 100);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}.${tenths % 10}`;
}
/** How far apart two times are, in words: "0.4 ahead", "1.2 behind" or "level". */
export function gapText(ms) {
  const tenths = Math.round(ms / 100);
  return tenths ? `${(Math.abs(tenths) / 10).toFixed(1)} ${tenths < 0 ? "ahead" : "behind"}` : "level";
}

// A drive left part of the way round, kept in memory so opening the window again returns to it.
let kept = null;
export const keepDrive = (trip) => {
  kept = trip?.drive.moved ? trip : null;
};
export const keptDrive = () => kept;
