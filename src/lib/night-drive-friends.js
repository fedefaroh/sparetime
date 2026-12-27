// Up to four of you on one device: everyone drives the same road under the same sky, one after another,
// with everyone who has already been round out there too. No React.
import { CARS, CAR_LIST } from "./night-drive.js";

/** Whether Night Drive offers it. It's put away for now: everything here still works, and a match that was under way is still saved. */
export const WITH_FRIENDS = false;
export const [FEWEST, MOST_PLAYERS, LONGEST_NAME] = [2, 4, 12];
export const ROUNDS = Object.freeze([[1, "One go each"], [2, "Two goes"], [3, "Three goes"]]);
export const tidyName = (name) => String(name ?? "").replace(/\s+/g, " ").trim().slice(0, LONGEST_NAME).trim();

/** Who's playing, with anything damaged put right: always 2 to 4 of { name, car }. */
export function parsePlayers(saved) {
  const players = (Array.isArray(saved) ? saved : []).slice(0, MOST_PLAYERS).map((player, i) => ({
    name: tidyName(typeof player?.name === "string" ? player.name : ""),
    car: typeof player?.car === "string" && Object.hasOwn(CARS, player.car) ? player.car : CAR_LIST[i].id,
  }));
  while (players.length < FEWEST) players.push({ name: "", car: CAR_LIST[players.length].id });
  return players;
}
/** What's wrong with the names, in words, or null. */
export function namesProblem(players) {
  const names = players.map(({ name }) => tidyName(name).toLowerCase());
  if (names.some((name) => !name)) return "Everyone needs a name.";
  return new Set(names).size < names.length ? "Two of you have the same name." : null;
}

export const createMatch = ({ players, rounds, road, time, weather }) => ({
  players: players.map(({ name, car }) => ({ name: tidyName(name), car })), rounds, road, time, weather, turns: [],
});
/** Whose go it is: { player, round } from 0, or null when everyone has been. */
export function nextTurn({ players, rounds, turns }) {
  const done = turns.length;
  return done < players.length * rounds ? { player: done % players.length, round: Math.floor(done / players.length) } : null;
}
/** Adds a go: { time, splits, notes }, or { time: null } for someone who gave it up. */
export const addTurn = (match, turn) => {
  const next = nextTurn(match);
  return next ? { ...match, turns: [...match.turns, { ...turn, player: next.player }] } : match;
};
/** Everyone in order, by their best go: { player, name, car, time or null, turn }. Those who haven't been come last. */
export function standings({ players, turns }) {
  return players.map((player, i) => {
    const best = turns.filter((turn) => turn.player === i && turn.time !== null).reduce((least, turn) => (!least || turn.time < least.time ? turn : least), null);
    return { ...player, player: i, time: best?.time ?? null, turn: best };
  }).sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity) || a.player - b.player);
}
/** Everyone who has been round, as cars to drive beside. The leader is first. Your own best is there too. */
export const rivalsIn = (match) => standings(match).filter(({ turn }) => turn).map(({ name, car, time, turn }) => ({ name, car, time, splits: turn.splits, notes: turn.notes }));
