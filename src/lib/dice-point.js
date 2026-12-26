// The Point: 7, 11 and point, played with fishing boats. A boat goes out with the first throw.
// 7 or 11 brings it straight in; 2, 3 or 12 loses it; any other number is where it waits. Throw
// that number again and it's home. Throw a 7 first and the fog takes every boat still out.
import { rollDie, total } from "./dice-logic.js";

export const FLEET = 8;
export const FLARES = 3;
/** What a boat brings home from each number: the harder it is to throw, the more. */
export const WORTH = { 4: 4, 5: 3, 6: 2, 8: 2, 9: 3, 10: 4 };
export const WAITING = Object.keys(WORTH).map(Number);
const STRAIGHT = 1;

const seats = (who) => (who === "alone" ? 1 : 2);
const swap = (list, index, value) => list.map((one, at) => (at === index ? value : one));

export const newPoint = (who, starts = 0) => ({
  who, starts, turn: starts, fleets: Array(seats(who)).fill(FLEET), flares: Array(seats(who)).fill(FLARES), scores: Array(seats(who)).fill(0), out: [], dice: null, last: null, over: false,
});

/** What two dice do to the boats that are `out`, to one just `sent`, and with a `flare` burning. */
export function whatHappens({ out, sent, flare }, dice) {
  const sum = total(dice);
  const pair = dice[0] === dice[1];
  const fog = sum === 7 && out.length > 0;
  const home = !fog && out.includes(sum) ? sum : null;
  const brings = home ? WORTH[home] * (pair ? 2 : 1) : 0;
  const fate = !sent ? null : sum === 7 || sum === 11 ? "straight" : WORTH[sum] ? "waits" : "lost";
  return {
    sum, pair, fog, home, brings, fate,
    saved: fog && flare ? out.length : 0,
    lost: (fog && !flare ? out.length : 0) + (fate === "lost" ? 1 : 0),
    points: brings + (fate === "straight" ? STRAIGHT : 0),
    left: [...(fog ? [] : out.filter((number) => number !== home)), ...(fate === "waits" ? [sum] : [])].sort((a, b) => a - b),
  };
}

/** With nothing out, a boat has to go; otherwise it's a choice. */
export const mustSend = (game) => !game.over && game.out.length === 0;
export const maySend = (game) => !game.over && game.out.length > 0 && game.fleets[game.turn] > 0;
export const mayBurn = (game) => !game.over && game.out.length > 0 && game.flares[game.turn] > 0;

export function pointThrow(game, { send = false, flare = false } = {}, nextByte) {
  if (game.over) return game;
  const { turn, out } = game;
  const sent = mustSend(game) || (send && maySend(game));
  const burned = flare && mayBurn(game);
  const dice = [rollDie(nextByte), rollDie(nextByte)];
  const last = { seat: turn, out, sent, flare: burned };
  const now = whatHappens(last, dice);
  const fleets = swap(game.fleets, turn, game.fleets[turn] - (sent ? 1 : 0) + now.saved);
  let scores = swap(game.scores, turn, game.scores[turn] + now.points);
  const other = 1 - turn;
  if (scores.length > 1) scores = swap(scores, other, scores[other] + now.lost); // what the sea takes washes up on the other side
  const done = fleets.map((boats, seat) => boats === 0 && !(seat === turn && now.left.length));
  const passes = fleets.length > 1 && !done[other] && (now.fog || done[turn]);
  return { ...game, fleets, scores, flares: swap(game.flares, turn, game.flares[turn] - (burned ? 1 : 0)), out: now.left, dice, last, turn: passes ? other : turn, over: done.every(Boolean) };
}

/** What the computer sends out and burns before it throws. */
export function pointPlan(game) {
  const { who, out, fleets, turn } = game;
  if (who === "easy") return {};
  const wide = who === "medium" ? 2 : 4; // boats it likes to have out at once
  const enough = fleets[turn] === 0 ? 1 : who === "medium" ? 2 : 3; // boats worth a flare
  return { send: out.length < wide, flare: out.length >= enough };
}

const whole = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
const numbers = (list) => Array.isArray(list) && list.every((one, index) => WAITING.includes(one) && (index === 0 || one > list[index - 1]));
const each = (list, players, high) => Array.isArray(list) && list.length === players && list.every((one) => whole(one, 0, high));
/** Whether a saved game is whole. */
export function readsAsPoint(g, players) {
  const { last } = g;
  if (!each(g.fleets, players, FLEET) || !each(g.flares, players, FLARES) || !each(g.scores, players, 1000) || !numbers(g.out)) return false;
  if ((g.dice === null) !== (last === null)) return false;
  if (last && !(Array.isArray(g.dice) && g.dice.length === 2 && g.dice.every((face) => whole(face, 1, 6)) && whole(last.seat, 0, players - 1) && numbers(last.out) && typeof last.sent === "boolean" && typeof last.flare === "boolean")) return false;
  return g.over === (g.out.length === 0 && g.fleets.every((boats) => boats === 0)) && (g.over || g.out.length > 0 || g.fleets[g.turn] > 0);
}
