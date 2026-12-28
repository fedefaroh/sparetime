// What The Sports Ground keeps: how good Hill Farms are, and how your matches against them have gone.
// Penalty progress is Last Kick's (lastkick-records.js) for as long as both are here.
import { keepGame } from "./sports-ground-game.js";
import { LEVELS } from "./sports-ground-soccer.js";

export const SPORTS_GROUND_KEY = "sparetime.sports-ground";
export const LEVEL_NAMES = { gentle: "Easy", fair: "Even", hard: "Hard" };
const HOW = ["won", "level", "lost"];
const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);

/** What was saved, with anything missing or damaged put right. */
export function parseSports(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  const from = saved?.version === 1 ? saved : null;
  return {
    level: Object.hasOwn(LEVELS, from?.level) ? from.level : "gentle",
    soccer: Object.fromEntries(Object.keys(LEVELS).map((level) => [level, Object.fromEntries(HOW.map((how) => [how, count(from?.soccer?.[level]?.[how])]))])),
  };
}
export const sportsText = (sports) => JSON.stringify({ version: 1, ...sports });

/** Adds a match that has finished. */
export function addMatch(sports, level, [ours, theirs]) {
  const how = ours > theirs ? "won" : ours < theirs ? "lost" : "level";
  const before = sports.soccer[level];
  return { ...sports, soccer: { ...sports.soccer, [level]: { ...before, [how]: before[how] + 1 } } };
}
const played = (results) => HOW.reduce((sum, how) => sum + results[how], 0);
export const matchesPlayed = ({ soccer }) => Object.values(soccer).reduce((sum, results) => sum + played(results), 0);
/** "Won 2, lost 1.", or nothing before the first match. */
export function resultLine({ soccer }, level) {
  const said = [["won", "won"], ["level", "drawn"], ["lost", "lost"]].filter(([how]) => soccer[level][how]).map(([how, word]) => `${word} ${soccer[level][how]}`).join(", ");
  return said ? `${said[0].toUpperCase()}${said.slice(1)}.` : "";
}
export const forgetSports = () => keepGame(null);
