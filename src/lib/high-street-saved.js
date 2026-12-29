// What High Street keeps: who plays and for how long, the street you're on, and how many you've finished. No React.
import { parseBook } from "./high-street-book.js";
import { newsAt, newsNumber } from "./high-street-news.js";
import { PLACES, TOP, dayNumber, isIn, isLast, offerHere, standings, worth } from "./high-street-rules.js";
import { NOTICES } from "./high-street-notices.js";
import { NEIGHBOURS } from "./high-street-words.js";

export const HIGH_STREET_KEY = "sparetime.high-street";
/** The first board was High Street by itself. Where each of its eighteen places is now, for a street begun on it. */
const FIRST_BOARD = ["clock", "barber", "honey", "iron", "yard", "bakery", "post", "radio", "cheese", "bus", "hats", "finch", "books", "green", "chemist", "clocks", "tea", "regal"].map((id) => PLACES.findIndex((place) => place.id === id));
export const LENGTHS = [12, 24];
export const MODES = ["nine", "last"];
/** How many hours of news a street has. When it goes on past the end of it, the news comes round again. */
export const newsFor = ({ mode, hours }) => (mode === "last" ? 24 : hours);
/** People on this device, told apart by their cloth, and who stands in for them on the pavement. */
export const CLOTHS = ["Stripes", "Checks", "Spots", "White"];
const FIGURES = ["Finlay", "Birdie", "Otis", "Maud"];
const STAGES = ["roll", "walk", "bus", "job", "offer", "done", "over"];
const BUS = PLACES.findIndex((place) => place.id === "bus");

const whole = (value, from, to) => Number.isSafeInteger(value) && value >= from && value <= to;
const modeOf = (from) => (MODES.includes(from?.mode) ? from.mode : "nine");
const count = (value) => (whole(value, 0, Number.MAX_SAFE_INTEGER) ? value : 0);

export const DEFAULT_SET = Object.freeze({ mode: "nine", people: 1, near: NEIGHBOURS, hours: 12 });
/** Four round the table at most, and never only one. */
export function withPeople(set, people) {
  const near = people === 1 ? NEIGHBOURS : set.near.slice(0, 4 - people);
  return { ...set, people, near };
}
export function withNeighbour(set, name) {
  if (set.near.includes(name)) return set.people + set.near.length > 2 ? { ...set, near: set.near.filter((one) => one !== name) } : set;
  const room = set.people + set.near.length > 3 ? set.near.slice(1) : set.near;
  return { ...set, near: [...room, name] };
}
export const seatsFor = ({ people, near }) => [...Array.from({ length: people }, (_, i) => ({ person: true, name: people === 1 ? "You" : CLOTHS[i], figure: FIGURES[i] })), ...near.map((name) => ({ person: false, name, figure: name }))];

function parseSet(from) {
  const people = whole(from?.people, 1, 4) ? from.people : 1;
  const near = Array.isArray(from?.near) ? NEIGHBOURS.filter((name) => from.near.includes(name)).slice(0, 4 - people) : [];
  return { mode: modeOf(from), people, near: people + near.length > 1 ? near : NEIGHBOURS, hours: LENGTHS.includes(from?.hours) ? from.hours : 12 };
}

/** A street as it was left, or null if any of it doesn't make sense. */
function parseGame(from) {
  if (!from || typeof from !== "object" || !Array.isArray(from.seats) || !whole(from.seats.length, 2, 4) || !LENGTHS.includes(from.hours)) return null;
  const mode = modeOf(from);
  const last = mode === "last";
  const seats = from.seats.map((seat, i) => {
    const people = from.seats.filter((one) => one?.person === true).length;
    const known = seat?.person === true ? seatsFor({ people, near: [] })[i] : NEIGHBOURS.includes(seat?.name) && { person: false, name: seat.name, figure: seat.name };
    const out = last && whole(seat?.out, 0, from.hour) ? seat.out : null;
    return known && whole(seat.money, -1e6, 1e6) && whole(seat.at, 0, PLACES.length - 1)
      ? { ...known, money: seat.money, at: seat.at, low: last && seat.low === true && out === null, out, kept: whole(seat.kept, 0, 1e6) ? seat.kept : null, wait: seat.wait === true && out === null }
      : null;
  });
  if (seats.includes(null) || !seats[0].person || new Set(seats.map(({ name }) => name)).size < seats.length) return null;
  const over = from.stage === "over";
  if (!STAGES.includes(from.stage) || !whole(from.turn, 0, seats.length - 1) || !whole(from.hour, over && !last ? from.hours : 0, last ? 1e6 : over ? from.hours : from.hours - 1)) return null;
  const left = seats.filter(isIn).length;
  if (last && (!isIn(seats[from.turn]) || (over ? left !== 1 : left < 2))) return null;
  const rolled = Array.isArray(from.dice) && from.dice.length === 2 && from.dice.every((die) => whole(die, 1, 6));
  if (["walk", "bus", "job", "offer", "done"].includes(from.stage) && !rolled) return null;
  if (from.stage === "bus" && seats[from.turn].at !== BUS) return null;
  const news = Array.isArray(from.news) && from.news.length === newsFor({ mode, hours: from.hours }) ? from.news.map(newsAt) : [undefined];
  if (news.includes(undefined)) return null;
  const shops = {};
  for (const { id, shop } of PLACES) {
    if (!shop) continue;
    const { owner = null, level } = from.shops?.[id] ?? {};
    if (owner === null) shops[id] = { owner, level: 0 };
    else if (whole(owner, 0, seats.length - 1) && isIn(seats[owner]) && whole(level, 0, TOP)) shops[id] = { owner, level };
    else return null;
  }
  const out = {};
  for (const name of ["passed", "rates", "paid", "stall"]) if (whole(from.out?.[name], 1, 1e6)) out[name] = from.out[name];
  if (whole(from.out?.notice, 0, NOTICES.length - 1)) Object.assign(out, { notice: from.out.notice, sum: whole(from.out.sum, -1e4, 1e4) ? from.out.sum : 0 });
  if (out.paid) {
    if (!whole(from.out.to, 0, seats.length - 1)) return null;
    out.to = from.out.to;
  }
  const half = from.half === true || Object.hasOwn(shops, from.half) ? from.half : false;
  const game = { mode, seats, shops, hours: from.hours, hour: from.hour, turn: from.turn, news, dice: rolled ? from.dice : null, stage: from.stage, half, out, book: parseBook(from.book, { hour: from.hour, seats }), fell: null, waited: [], random: Math.random, over, counted: from.counted === true };
  if (from.stage === "offer" && !offerHere(game)?.can) return null;
  // Nobody's said no on a day that hasn't come.
  for (const seat of seats) if (seat.kept > dayNumber(game)) seat.kept = null;
  return game;
}

/** A street from the first board, with everybody stood outside the same place as before. The shops over the line are to let. */
const carried = (game) => (Array.isArray(game?.seats) ? { ...game, seats: game.seats.map((seat) => ({ ...seat, at: FIRST_BOARD[seat?.at] })) } : null);

/** What was saved, with anything missing or damaged put right: { set, game, played, best, lasted, stood }. The last two are Last One Standing's own. */
export function parseStreet(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: a new street below.
  }
  const from = [1, 2].includes(saved?.version) ? saved : null;
  const [played, lasted] = [count(from?.played), count(from?.lasted)];
  return { set: parseSet(from?.set), game: parseGame(from?.version === 1 ? carried(from.game) : from?.game), played, best: Math.min(played, count(from?.best)), lasted, stood: Math.min(lasted, count(from?.stood)) };
}
export function streetText({ set, game, played, best, lasted, stood }) {
  const kept = game && { ...game, news: game.news.map(newsNumber), random: undefined, fell: undefined, waited: undefined };
  return JSON.stringify({ version: 2, set, game: kept, played, best, lasted, stood });
}
export const isUnderWay = (game) => Boolean(game) && !game.over;

/** Counts a finished street, once, with others of its kind. Whether it was won is only kept when there's one person playing. */
export function withResult(all, game) {
  if (!game.over || game.counted) return { ...all, game };
  game.counted = true;
  const alone = game.seats.filter((seat) => seat.person).length === 1;
  const [first] = standings(game);
  if (isLast(game)) return { ...all, game, lasted: all.lasted + 1, stood: all.stood + (alone && first.seat === 0 ? 1 : 0) };
  return { ...all, game, played: all.played + 1, best: all.best + (alone && worth(game, 0) === first.worth ? 1 : 0) };
}
/** Who's playing and for how long, in words. */
export function setLine({ mode, people, near, hours }) {
  const names = [people === 1 ? "you" : `${["", "", "two", "three", "four"][people]} of you`, ...near];
  const kind = mode === "last" ? `Last One Standing, about ${hours > 12 ? 75 : 35} rounds` : `Till Nine, ${hours} rounds`;
  return `${kind}: ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]}.`;
}
const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
/** How it's gone so far, in the kind of street that's chosen. */
export function resultsLine({ set, played, best, lasted, stood }) {
  if (set.mode === "last") return lasted ? `It’s come down to one ${times(lasted)}.${stood ? ` You were the last one standing ${times(stood)}.` : ""}` : "";
  if (!played) return "";
  return `The street’s been open ${times(played)}.${best ? ` You had the best of it ${times(best)}.` : ""}`;
}
