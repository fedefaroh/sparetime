// What Roundhouse keeps on this device: each fighter's wins, losses and
// five-in-a-row runs, and the choices from the last fight.
import { LEVELS } from "./roundhouse-computer.js";
import { FIGHTERS, findFighter } from "./roundhouse-engine.js";

export const ROUNDHOUSE_KEY = "sparetime.roundhouse.records";
export const MODES = { computer: "Computer", ladder: "Five in a row", friend: "A friend" };
export const DEFAULT_CHOICES = Object.freeze({ mode: "computer", level: "easy", fighter: "ash", opponent: "bram" });
const NONE = Object.freeze({ wins: 0, losses: 0, runs: 0 });

const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);

/** The saved records, with anything missing or damaged replaced by a fresh value. */
export function parseRecords(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  const { fighters, choices = {} } = saved?.version === 1 ? saved : {};
  const last = choices ?? {};
  return {
    fighters: Object.fromEntries(FIGHTERS.map(({ id }) => {
      const { wins, losses, runs } = fighters?.[id] ?? NONE;
      return [id, { wins: count(wins), losses: count(losses), runs: count(runs) }];
    })),
    choices: {
      mode: Object.hasOwn(MODES, last.mode) ? last.mode : DEFAULT_CHOICES.mode,
      level: Object.hasOwn(LEVELS, last.level) ? last.level : DEFAULT_CHOICES.level,
      fighter: findFighter(last.fighter)?.id ?? DEFAULT_CHOICES.fighter,
      opponent: findFighter(last.opponent)?.id ?? DEFAULT_CHOICES.opponent,
    },
  };
}

export const recordsText = ({ fighters, choices }) => JSON.stringify({ version: 1, fighters, choices });

/** Adds a finished match against the computer. Drawn matches change nothing. */
export function addResult(records, fighter, winner, finishedRun = false) {
  if (winner === null) return records;
  const before = records.fighters[fighter];
  const after = { wins: before.wins + (winner === 0), losses: before.losses + (winner === 1), runs: before.runs + (finishedRun ? 1 : 0) };
  return { ...records, fighters: { ...records.fighters, [fighter]: after } };
}

/** The other five, in the order they are fought. */
export const ladderFor = (fighter) => FIGHTERS.map(({ id }) => id).filter((id) => id !== fighter);
