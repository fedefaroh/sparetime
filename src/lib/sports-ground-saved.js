// What The Sports Ground keeps: how good the other side is in each sport, how your matches against them have gone, and The Cup.
// How far you've got in penalties has a key of its own (penalties-records.js).
import { parseCup } from "./sports-ground-cup.js";
import { forgetGames } from "./sports-ground-game.js";
import { LEVELS } from "./sports-ground-soccer.js";

export const SPORTS_GROUND_KEY = "sparetime.sports-ground";
export const LEVEL_NAMES = { gentle: "Easy", fair: "Even", hard: "Hard" };
const MATCHES = ["soccer", "basketball", "football", "golf", "track", "baseball"]; // the sports that are won and lost
const HOW = ["won", "level", "lost"];
const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);
const levelOf = (value) => (typeof value === "string" && Object.hasOwn(LEVELS, value) ? value : "gentle");
const each = (list, make) => Object.fromEntries(list.map((one) => [one, make(one)]));

/** What was saved, with anything missing or damaged put right: { levels: { soccer, basketball, football, golf, track, baseball }, soccer: { gentle: { won, level, lost }, … }, …, cup }. */
export function parseSports(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  const from = saved?.version === 1 ? saved : null;
  return {
    // There was one level, called `level`, while there was only soccer.
    levels: each(MATCHES, (sport) => levelOf(from?.levels?.[sport] ?? (sport === "soccer" ? from?.level : null))),
    ...each(MATCHES, (sport) => each(Object.keys(LEVELS), (level) => each(HOW, (how) => count(from?.[sport]?.[level]?.[how])))),
    cup: parseCup(from?.cup, LEVELS),
  };
}
export const sportsText = (sports) => JSON.stringify({ version: 1, ...sports });
export const setCup = (sports, change) => ({ ...sports, cup: change(sports.cup) });
export const setLevel = (sports, sport, level) => ({ ...sports, levels: { ...sports.levels, [sport]: level } });

/** Adds a match that has finished. */
export function addMatch(sports, sport, level, [ours, theirs]) {
  const how = ours > theirs ? "won" : ours < theirs ? "lost" : "level";
  const before = sports[sport][level];
  return { ...sports, [sport]: { ...sports[sport], [level]: { ...before, [how]: before[how] + 1 } } };
}
export const matchesPlayed = (sports) => MATCHES.flatMap((sport) => Object.values(sports[sport])).reduce((sum, results) => sum + HOW.reduce((all, how) => all + results[how], 0), 0);
/** "Won 2, lost 1.", or nothing before the first match. */
export function resultLine(sports, sport, level) {
  const results = sports[sport][level];
  const said = [["won", "won"], ["level", "drawn"], ["lost", "lost"]].filter(([how]) => results[how]).map(([how, word]) => `${word} ${results[how]}`).join(", ");
  return said ? `${said[0].toUpperCase()}${said.slice(1)}.` : "";
}
export const forgetSports = forgetGames;
