// What Night Drive keeps: the best time round each road, in each car, in each weather, and the drive that
// set it; and how you last had everything. No React.
import { CARS } from "./night-drive.js";
import { createMatch, namesProblem, nextTurn, parsePlayers } from "./night-drive-friends.js";
import { packDrive, unpackDrive } from "./night-drive-ghost.js";
import { PACERS } from "./night-drive-pace.js";
import { ROADS } from "./night-drive-roads.js";
import { packOwn, parseOwn } from "./night-drive-table.js";
import { interrupt } from "./night-drive-trip.js";
import { GRAVITIES, GRIPS, TRAFFIC, isRule, isTime as isHour, isWeather } from "./night-drive-sky.js";

export const NIGHT_DRIVE_KEY = "sparetime.night-drive";
export const NIGHT_DRIVE_GHOSTS_KEY = "sparetime.night-drive.ghosts";
export const NIGHT_DRIVE_MATCH_KEY = "sparetime.night-drive.match";
export const LONGEST_TIME = 3_600_000; // ms
const [SHORTEST, LONGEST] = [20_000, LONGEST_TIME]; // ms; anything outside was never driven
const MOST_GHOSTS = 40; // drives remembered; the ones set longest ago go first, but never their times

const readJson = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return null; // unreadable: start fresh
  }
};
export const isTime = (value) => Number.isSafeInteger(value) && value >= SHORTEST && value <= LONGEST;

/** A time's name: which road, which car and which weather. The time of day changes nothing about the road. */
export const roundName = (road, car, weather) => `${road}/${car}/${weather}`;
/** The first versions had only rain, so a name without a weather was in the rain. */
const fullName = (name) => (name.split("/").length === 2 ? `${name}/rain` : name);
export const splitName = (name) => {
  const [road, car, weather, more] = name.split("/");
  return more === undefined && ROADS.some(({ id }) => id === road) && Object.hasOwn(CARS, car) && isWeather(weather) ? { road, car, weather } : null;
};

function parseBest(saved, roadId) {
  const { checks } = ROADS.find(({ id }) => id === roadId);
  const splits = Array.isArray(saved?.splits) ? saved.splits : [];
  if (!isTime(saved?.time)) return null;
  const rising = splits.length === checks.length && splits.every((split, i) => Number.isSafeInteger(split) && split > (splits[i - 1] ?? 0) && split < saved.time);
  return { time: saved.time, splits: rising ? splits : null };
}
/** How long each of the road's three parts took, from a time and where the clock was read on the way: [ms, ms, ms], or null. */
export function partTimes(roadId, { time, splits }) {
  const { parts, checks } = ROADS.find(({ id }) => id === roadId);
  if (splits?.length !== checks.length) return null;
  const [first, second] = parts.at.map((i) => splits[i]);
  return [first, second - first, time - second];
}
const parseParts = (saved) => (Array.isArray(saved) && saved.length === 3 && saved.every((part) => Number.isSafeInteger(part) && part > 0 && part < LONGEST) ? saved : null);

/** Every version's times, by name. */
function timesIn(saved) {
  if (saved?.version === 3) return Object.entries(saved.best ?? {});
  if (saved?.version === 2) return Object.entries(saved.best ?? {}).flatMap(([road, cars]) => Object.entries(cars ?? {}).map(([car, best]) => [`${road}/${car}/rain`, best]));
  return saved?.version === 1 ? Object.entries(saved.best ?? {}).map(([road, time]) => [`${road}/wren/rain`, { time }]) : [];
}

const rule = (list, id) => (typeof id === "string" && isRule(list, id) ? id : null);
/** Just Drive's rules, with anything missing or damaged as it usually is. */
export const parseRules = (saved) => ({
  grip: rule(GRIPS, saved?.grip) ?? "usual", gravity: rule(GRAVITIES, saved?.gravity) ?? "usual", traffic: rule(TRAFFIC, saved?.traffic) ?? "some", passing: saved?.passing === true,
});

/** Where you can drive from: [id, name]. */
export const VIEWS = Object.freeze([["behind", "Behind"], ["bonnet", "Bonnet"], ["inside", "Inside"]]);
/** What Just Drive writes on the screen: [id, name]. */
export const SHOWN = Object.freeze([["all", "Everything"], ["speed", "Just the speed"], ["nothing", "Nothing"]]);
/** The next one round of either. */
export const nextOf = (list, id) => list[(list.findIndex(([each]) => each === id) + 1) % list.length][0];
const oneOf = (list, id) => list.some(([each]) => each === id);

const BESIDE = ["best", ...PACERS.map(({ id }) => id), "nobody"];
/** Everything as it was left, with anything missing or damaged put right. `best` is { "hill/wren/rain": { time, splits } }, and `parts` the best of each part, { "hill/wren/rain": [ms, ms, ms] }. */
export function parseDrives(raw) {
  const saved = readJson(raw);
  const best = {};
  for (const [name, value] of timesIn(saved)) {
    const about = splitName(name);
    const kept = about && parseBest(value, about.road);
    if (kept) best[name] = kept;
  }
  const parts = Object.fromEntries(Object.entries(saved?.parts ?? {}).filter(([name, value]) => splitName(name) && parseParts(value)));
  return {
    view: oneOf(VIEWS, saved?.view) ? saved.view : saved?.inside === true ? "inside" : "behind", // there were only two at first
    shown: oneOf(SHOWN, saved?.shown) ? saved.shown : "all",
    car: typeof saved?.car === "string" && Object.hasOwn(CARS, saved.car) ? saved.car : "wren",
    built: Number.isSafeInteger(saved?.built) && saved.built > 0 ? saved.built : null, // the car from the Garage you last took out in Just Drive
    road: ROADS.some(({ id }) => id === saved?.road) ? saved.road : "hill",
    taught: saved?.taught === true, // whether you've been shown how to drive
    own: parseOwn(saved?.own), // a road from the Road Maker, when that's where Just Drive goes, whole
    time: isHour(saved?.time) ? saved.time : "night",
    weather: isWeather(saved?.weather) ? saved.weather : "rain",
    beside: BESIDE.includes(saved?.beside) ? saved.beside : saved?.alone === true ? "nobody" : "best",
    back: saved?.back === true, start: [1, 2, 3].includes(saved?.start) ? saved.start : 0, // which way round Just Drive goes, and which of the road's starting places
    rules: parseRules(saved?.rules),
    players: parsePlayers(saved?.players),
    rounds: [1, 2, 3].includes(saved?.rounds) ? saved.rounds : 1,
    best, parts,
  };
}
export const drivesText = ({ own, ...drives }) => JSON.stringify({ version: 3, ...drives, ...(own ? { own: packOwn(own) } : {}) });
export const hasTime = ({ best }) => Object.keys(best).length > 0;
export const bestOf = ({ best }, road, car, weather) => best[roundName(road, car, weather)] ?? null;
/** Every best time on a road, quickest first: [{ road, car, weather, time }]. */
export function timesOn({ best }, road) {
  return Object.entries(best).map(([name, { time }]) => ({ ...splitName(name), time })).filter((each) => each.road === road).sort((a, b) => a.time - b.time);
}
/** The quickest there is on a road, in any car and weather, or null. */
export const quickestOn = (drives, road) => timesOn(drives, road)[0] ?? null;
/** The quickest you've done each part, not always on the same drive, or null. A best from before parts were kept counts too. */
export function bestParts(drives, road, car, weather) {
  const best = bestOf(drives, road, car, weather);
  const known = [drives.parts[roundName(road, car, weather)], best && partTimes(road, best)].filter(Boolean);
  return known.length ? known[0].map((_, i) => Math.min(...known.map((parts) => parts[i]))) : null;
}

/** Adds a time. Returns the same drives when it didn't beat the one there. */
export function addTime(drives, road, car, weather, time, splits = null) {
  const before = bestOf(drives, road, car, weather);
  if (!isTime(time) || (before && before.time <= time)) return drives;
  return { ...drives, best: { ...drives.best, [roundName(road, car, weather)]: { time, splits } } };
}

/** A whole time round that counts: the time if it's your best, and any part of it that is. */
export function addRound(drives, road, car, weather, time, splits) {
  const parts = isTime(time) ? partTimes(road, { time, splits }) : null;
  const before = bestParts(drives, road, car, weather);
  const next = addTime(drives, road, car, weather, time, splits);
  if (!parts || (before && parts.every((part, i) => part >= before[i]))) return next;
  return { ...next, parts: { ...next.parts, [roundName(road, car, weather)]: parts.map((part, i) => Math.min(part, before?.[i] ?? part)) } };
}

/** The remembered drives, as { "hill/wren/rain": { time, drive } }. */
const parseGhosts = (raw) => {
  const saved = readJson(raw);
  const drives = saved?.version === 1 && saved.drives && typeof saved.drives === "object" ? saved.drives : {};
  return Object.fromEntries(Object.entries(drives).filter(([, kept]) => typeof kept?.drive === "string").map(([name, kept]) => [fullName(name), kept]));
};
/** The drive that set this very time, ready to be raced, or null. */
export function findGhost(raw, name, time) {
  const kept = parseGhosts(raw)[name];
  return kept?.time === time ? unpackDrive(kept.drive) : null;
}
export function addGhost(raw, name, time, drive) {
  const { [name]: _, ...others } = parseGhosts(raw);
  return JSON.stringify({ version: 1, drives: Object.fromEntries([...Object.entries(others), [name, { time, drive }]].slice(-MOST_GHOSTS)) });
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

/** The same, next to somebody: "0.4 ahead of Sam", "level with your best". */
export const gapTo = (ms, who) => `${gapText(ms)} ${Math.round(ms / 100) ? (ms < 0 ? "of " : "") : "with "}${who}`;

/** Turns with friends, kept between goes, so a closed window loses at most the go you were on. */
export const matchText = (match) => JSON.stringify({ version: 1, ...match, turns: match.turns.map(({ player, time, splits, notes }) => ({ player, time, splits, drive: notes ? packDrive({ notes }) : null })) });
/** The match back, or null if there's none, it's over, or it's damaged. */
export function parseMatch(raw) {
  const saved = readJson(raw);
  const road = ROADS.find(({ id }) => id === saved?.road);
  if (saved?.version !== 1 || !road || !isHour(saved.time) || !isWeather(saved.weather) || ![1, 2, 3].includes(saved.rounds) || !Array.isArray(saved.turns)) return null;
  const players = parsePlayers(saved.players);
  if (namesProblem(players)) return null;
  const turns = saved.turns.map((turn, i) => {
    const best = parseBest(turn, road.id);
    const notes = unpackDrive(turn?.drive);
    return { player: i % players.length, time: best && notes ? best.time : null, splits: best?.splits ?? [], notes: best && notes };
  });
  const match = { ...createMatch({ players, rounds: saved.rounds, road: road.id, time: saved.time, weather: saved.weather }), turns };
  return turns.length && nextTurn(match) ? match : null;
}

// A drive left part of the way round, kept in memory so opening the window again returns to it. Leaving is a pause like any other.
let kept = null;
export const keepDrive = (out) => {
  kept = out?.trip.drive.moved && out.trip.time === null ? out : null;
  if (kept) interrupt(kept.trip);
};
export const keptDrive = () => kept;
