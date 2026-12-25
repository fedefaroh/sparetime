// Wins, losses and draws against each level of the computer. Kept apart from the
// game itself, so a new game never touches them.
import { LEVELS, LEVEL_NAMES, outcome } from "./chess-logic.js";

export const CHESS_RECORDS_KEY = "sparetime.chess.records";
const RESULTS = ["wins", "losses", "draws"];
const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);

/** The saved records, with anything missing or damaged counted as 0. */
export function parseRecords(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  const levels = saved?.version === 1 ? saved.levels : null;
  return Object.fromEntries(LEVELS.map((level) => [level, Object.fromEntries(RESULTS.map((result) => [result, count(levels?.[level]?.[result])]))]));
}

export const recordsText = (levels) => JSON.stringify({ version: 1, levels });

/** Adds a finished game against the computer. Games with a friend change nothing. */
export function addResult(records, game) {
  const result = outcome(game);
  if (!result || !game.opponent) return records;
  const { side, level } = game.opponent;
  const kind = result.winner === null ? "draws" : result.winner === side ? "losses" : "wins";
  return { ...records, [level]: { ...records[level], [kind]: records[level][kind] + 1 } };
}

const some = (number, one, many) => `${number} ${number === 1 ? one : many}`;

export function recordLine(records, level) {
  const { wins, losses, draws } = records[level];
  if (!wins && !losses && !draws) return `No finished games on ${LEVEL_NAMES[level]} yet.`;
  return `${LEVEL_NAMES[level]}: ${some(wins, "win", "wins")}, ${some(losses, "loss", "losses")}, ${some(draws, "draw", "draws")}`;
}
