// The best flight on each night: most lights reached, most bright landings in
// one flight, and whether the night has ever been finished.
import { ENDLESS, NIGHTS } from "./mothlight-nights.js";

export const MOTHLIGHT_RECORDS_KEY = "sparetime.mothlight.records";
const IDS = [...NIGHTS.map((night) => night.id), ENDLESS];
const count = (value, most) => (Number.isSafeInteger(value) && value > 0 ? Math.min(value, most) : 0);

/** The saved records, with anything missing or damaged counted as 0. */
export function parseRecords(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  const nights = saved?.version === 1 ? saved.nights : null;
  return Object.fromEntries(IDS.map((id) => {
    const total = NIGHTS.find((night) => night.id === id)?.lights.length ?? Infinity;
    const lights = count(nights?.[id]?.lights, total);
    return [id, { lights, bright: count(nights?.[id]?.bright, lights), finished: lights === total }];
  }));
}

export const recordsText = (records) =>
  JSON.stringify({ version: 1, nights: Object.fromEntries(IDS.map((id) => [id, { lights: records[id].lights, bright: records[id].bright }])) });

/** Adds a flight as it stands. Returns the same records when nothing was beaten. */
export function addFlight(records, run) {
  const best = records[run.night];
  const lights = Math.max(best.lights, run.score);
  const bright = Math.max(best.bright, run.bright.length);
  if (lights === best.lights && bright === best.bright) return records;
  return { ...records, [run.night]: { lights, bright, finished: best.finished || run.phase === "complete" } };
}

/** The night to finish before this one opens, or null when it is open. */
export function lockedBy(records, id) {
  const before = id === ENDLESS ? NIGHTS[0] : NIGHTS[NIGHTS.findIndex((night) => night.id === id) - 1];
  return before && !records[before.id].finished ? before : null;
}

export function recordLine(records, id) {
  const { lights, bright, finished } = records[id];
  if (!lights) return "Not flown yet";
  if (id === ENDLESS) return `Best: ${lights} ${lights === 1 ? "light" : "lights"}`;
  const total = NIGHTS.find((night) => night.id === id).lights.length;
  return finished ? `Finished · ${bright} of ${total} bright` : `Best: ${lights} of ${total} lights`;
}
