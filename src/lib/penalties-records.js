// What penalties remember: the fewest balls each place took, how the last kick
// has gone, and the most goals in extra time.
import { CHAPTERS, EXTRA_TIME, LAST } from "./penalties-chapters.js";

// Penalties were an app of their own, Last Kick, until 2026-12-28. The key keeps its old name so nobody’s progress is lost.
export const PENALTIES_KEY = "sparetime.lastkick.records";
const EXTRA_OPENS_AFTER = "court";
const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);

/** The saved records, with anything missing or damaged counted as 0. */
export function parseRecords(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  const from = saved?.version === 1 ? saved : null;
  const balls = Object.fromEntries(CHAPTERS.filter(({ id }) => id !== LAST).map(({ id, need, balls: most }) => {
    const used = count(from?.balls?.[id]);
    return [id, used >= need && used <= most ? used : 0];
  }));
  return { balls, scored: count(from?.scored), missed: count(from?.missed), extra: count(from?.extra) };
}

export const recordsText = (records) => JSON.stringify({ version: 1, ...records });

/** Adds a run as it stands. Returns the same records when there is nothing new. */
export function addRun(records, run) {
  if (run.id === EXTRA_TIME) return run.goals > records.extra ? { ...records, extra: run.goals } : records;
  if (run.phase !== "complete") return records;
  if (run.id === LAST) return run.goals ? { ...records, scored: records.scored + 1 } : { ...records, missed: records.missed + 1 };
  const best = records.balls[run.id];
  const used = run.kicks.length;
  return best && best <= used ? records : { ...records, balls: { ...records.balls, [run.id]: used } };
}

export const isDone = (records, id) => (id === LAST ? records.scored + records.missed > 0 : records.balls[id] > 0);

/** The place to finish before this one opens, or null when it is open. */
export function lockedBy(records, id) {
  const before = id === EXTRA_TIME ? CHAPTERS.find((chapter) => chapter.id === EXTRA_OPENS_AFTER) : CHAPTERS[CHAPTERS.findIndex((chapter) => chapter.id === id) - 1];
  return before && !isDone(records, before.id) ? before : null;
}

const some = (number, one, many) => `${number} ${number === 1 ? one : many}`;

export function recordLine(records, id) {
  if (id === EXTRA_TIME) return records.extra ? `Best: ${some(records.extra, "goal", "goals")}` : "Not played yet";
  if (!isDone(records, id)) return "Not played yet";
  if (id === LAST) return `${records.scored} scored, ${records.missed} missed`;
  return `Finished in ${some(records.balls[id], "ball", "balls")}`;
}

/** The next place to play, once the first is done; null before then, and after the last. */
export function nextPlace(records) {
  const next = CHAPTERS.find(({ id }) => !isDone(records, id));
  return next && next !== CHAPTERS[0] ? next : null;
}
