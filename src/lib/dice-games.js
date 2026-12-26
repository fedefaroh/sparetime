// The games in Dice: Pig, The Point (dice-point.js), Shut the Box and Five Dice. Every rule takes a game and gives
// back the next one, or the same one when the move isn't allowed. Plain JavaScript, no React.
import { rollDie, total } from "./dice-logic.js";
import { newPoint, pointPlan, pointThrow, readsAsPoint } from "./dice-point.js";

export const GAMES_KEY = "sparetime.dice.games";
export const GAMES = { pig: "Pig", point: "The Point", box: "Shut the Box", five: "Five Dice" };
export const LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard" };
export const PIG_GOAL = 100;
export const TILES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const THROWS = 3;

const isLevel = (who) => Object.hasOwn(LEVELS, who);
const isWho = (who) => who === "alone" || who === "friend" || isLevel(who);
export const playersIn = ({ who }) => (who === "alone" ? 1 : 2);
export const againstComputer = ({ who }) => isLevel(who);
/** The computer always sits second. */
export const computersTurn = (game) => againstComputer(game) && game.turn === 1 && !game.over;
const after = (game) => (game.turn + 1) % playersIn(game);
const swap = (list, index, value) => list.map((one, at) => (at === index ? value : one));

// ---- Pig: the first to 100. A one loses what the turn had made.
export const newPig = (who, starts = 0) => ({ who, starts, turn: starts, scores: Array(who === "alone" ? 1 : 2).fill(0), turns: 0, pot: 0, die: null, lost: false, over: false });

export function pigThrow(game, nextByte) {
  if (game.over) return game;
  const die = rollDie(nextByte);
  if (die === 1) return { ...game, die, pot: 0, lost: true, turn: after(game), turns: game.turns + 1 };
  return { ...game, die, pot: game.pot + die, lost: false };
}
export function pigKeep(game) {
  if (game.over || !game.pot) return game;
  const score = game.scores[game.turn] + game.pot;
  const over = score >= PIG_GOAL;
  return { ...game, scores: swap(game.scores, game.turn, score), pot: 0, lost: false, turns: game.turns + 1, over, turn: over ? game.turn : after(game) };
}
/** Whether the computer stops here. */
export function pigStops({ who, scores, turn, pot }) {
  const mine = scores[turn];
  const theirs = scores[1 - turn];
  if (mine + pot >= PIG_GOAL) return true;
  if (who === "easy") return pot >= 10;
  if (who === "medium") return pot >= 20;
  if (mine >= 71 || theirs >= 71) return false; // the end is close: go for it
  return pot >= 21 + Math.round((theirs - mine) / 8);
}

// ---- Shut the Box: use each throw to shut tiles that add up to it. What's left open is your score.
export const newBox = (who, starts = 0) => ({ who, starts, turn: starts, open: TILES, dice: null, scores: Array(who === "alone" ? 1 : 2).fill(null), done: false, over: false });

/** Every way to make `sum` from the open tiles. */
export function waysToShut(open, sum) {
  if (sum === 0) return [[]];
  return open.flatMap((tile, index) => (tile > sum ? [] : waysToShut(open.slice(index + 1), sum - tile).map((rest) => [tile, ...rest])));
}
/** One die may be thrown once 7, 8 and 9 are shut. */
export const mayThrowOne = ({ open }) => open.length > 0 && open.at(-1) < 7;
export const mayThrowBox = (game) => !game.over && !game.done && !game.dice;

const endBox = (game) => ({ ...game, done: true, scores: swap(game.scores, game.turn, total(game.open)) });

export function boxThrow(game, count, nextByte) {
  if (!mayThrowBox(game)) return game;
  const dice = Array.from({ length: count === 1 && mayThrowOne(game) ? 1 : 2 }, () => rollDie(nextByte));
  const next = { ...game, dice };
  return waysToShut(game.open, total(dice)).length ? next : endBox(next);
}
export function boxShut(game, tiles) {
  if (!game.dice || game.done || !tiles.every((tile, index) => game.open.includes(tile) && tiles.indexOf(tile) === index) || total(tiles) !== total(game.dice)) return game;
  const next = { ...game, open: game.open.filter((tile) => !tiles.includes(tile)), dice: null };
  return next.open.length ? next : endBox(next);
}
/** After a player is finished: the other one's box, or the end. */
export function boxNext(game) {
  if (!game.done || game.over) return game;
  if (game.scores.includes(null)) return { ...game, turn: after(game), open: TILES, dice: null, done: false };
  return { ...game, over: true };
}

// What is left open on average when a box is played as well as it can be, by the tiles still open.
const TWO = Array.from({ length: 11 }, (_, index) => [index + 2, (6 - Math.abs(index - 5)) / 36]);
const ONE = [1, 2, 3, 4, 5, 6].map((sum) => [sum, 1 / 6]);
const known = new Map([["", 0]]);
function expectBox(open, odds) {
  return odds.reduce((sum, [thrown, chance]) => {
    const ways = waysToShut(open, thrown);
    const best = ways.length ? Math.min(...ways.map((tiles) => leftIn(open.filter((tile) => !tiles.includes(tile))))) : total(open);
    return sum + chance * best;
  }, 0);
}
function leftIn(open) {
  const key = open.join("");
  if (!known.has(key)) known.set(key, Math.min(expectBox(open, TWO), mayThrowOne({ open }) ? expectBox(open, ONE) : Infinity));
  return known.get(key);
}
/** How many dice the computer throws. */
export const boxCount = (game) => (mayThrowOne(game) && (game.who === "hard" ? expectBox(game.open, ONE) <= expectBox(game.open, TWO) : game.who === "medium") ? 1 : 2);
/** The tiles the computer shuts. */
export function boxChoice({ who, open, dice }) {
  const ways = waysToShut(open, total(dice));
  const worth = {
    easy: (tiles) => -tiles.length, // uses up its small ones
    medium: (tiles) => tiles.length,
    hard: (tiles) => leftIn(open.filter((tile) => !tiles.includes(tile))),
  }[who];
  return ways.reduce((best, tiles) => (worth(tiles) < worth(best) ? tiles : best));
}

// ---- Five Dice: thirteen boxes to fill, three throws a turn.
const count = (dice, face) => dice.filter((one) => one === face).length;
const most = (dice) => Math.max(...dice.map((face) => count(dice, face)));
const run = (dice, length) => [1, 2, 3].some((from) => from + length <= 7 && Array.from({ length }, (_, step) => from + step).every((face) => dice.includes(face)));
const upper = (face) => (dice) => count(dice, face) * face;
// Each box: its name, what it asks for, what it scores, and what it usually brings when played well.
export const BOXES = {
  ones: { name: "Ones", asks: "Adds up the ones", score: upper(1), usual: 2.1, face: 1 },
  twos: { name: "Twos", asks: "Adds up the twos", score: upper(2), usual: 5.3, face: 2 },
  threes: { name: "Threes", asks: "Adds up the threes", score: upper(3), usual: 8.6, face: 3 },
  fours: { name: "Fours", asks: "Adds up the fours", score: upper(4), usual: 12.2, face: 4 },
  fives: { name: "Fives", asks: "Adds up the fives", score: upper(5), usual: 15.7, face: 5 },
  sixes: { name: "Sixes", asks: "Adds up the sixes", score: upper(6), usual: 19.2, face: 6 },
  three: { name: "Three alike", asks: "Adds up all five dice", score: (dice) => (most(dice) >= 3 ? total(dice) : 0), usual: 21.7 },
  four: { name: "Four alike", asks: "Adds up all five dice", score: (dice) => (most(dice) >= 4 ? total(dice) : 0), usual: 13.1 },
  house: { name: "Full house", asks: "Three alike and two alike: 25", score: (dice) => (new Set(dice).size === 2 && most(dice) === 3 ? 25 : 0), usual: 22.6 },
  small: { name: "Four in a row", asks: "30", score: (dice) => (run(dice, 4) ? 30 : 0), usual: 29.5 },
  large: { name: "Five in a row", asks: "40", score: (dice) => (run(dice, 5) ? 40 : 0), usual: 32.7 },
  five: { name: "Five alike", asks: "50", score: (dice) => (most(dice) === 5 ? 50 : 0), usual: 16.9 },
  any: { name: "Anything", asks: "Adds up all five dice", score: total, usual: 22 },
};
export const BOX_IDS = Object.keys(BOXES);
export const UPPER = BOX_IDS.slice(0, 6);
export const BONUS_AT = 63;
export const BONUS = 35;
const NONE_KEPT = Array(5).fill(false);

export const upperOf = (card) => UPPER.reduce((sum, id) => sum + (card[id] ?? 0), 0);
export const bonusOf = (card) => (upperOf(card) >= BONUS_AT ? BONUS : 0);
export const cardTotal = (card) => total(Object.values(card)) + bonusOf(card);
const isFull = (card) => BOX_IDS.every((id) => Object.hasOwn(card, id));

export const newFive = (who, starts = 0) => ({ who, starts, turn: starts, cards: Array.from({ length: who === "alone" ? 1 : 2 }, () => ({})), dice: null, kept: NONE_KEPT, thrown: 0, over: false });

export const mayThrowFive = (game) => !game.over && game.thrown < THROWS && !game.kept.every(Boolean);
export function fiveThrow(game, nextByte) {
  if (!mayThrowFive(game)) return game;
  const dice = Array.from({ length: 5 }, (_, index) => (game.dice && game.kept[index] ? game.dice[index] : rollDie(nextByte)));
  return { ...game, dice, thrown: game.thrown + 1 };
}
export const fiveKeep = (game, index) => (game.dice && game.thrown < THROWS && !game.over ? { ...game, kept: swap(game.kept, index, !game.kept[index]) } : game);
export function fiveScore(game, id) {
  const card = game.cards[game.turn];
  if (!game.dice || game.over || !Object.hasOwn(BOXES, id) || Object.hasOwn(card, id)) return game;
  const cards = swap(game.cards, game.turn, { ...card, [id]: BOXES[id].score(game.dice) });
  const over = cards.every(isFull);
  return { ...game, cards, dice: null, kept: NONE_KEPT, thrown: 0, over, turn: over ? game.turn : after(game) };
}

/** What each open box is worth now, once giving it up is counted. */
const worthTo = (who, id, dice) => {
  const { score, usual, face } = BOXES[id];
  if (who !== "hard") return score(dice);
  return score(dice) - usual + (face ? (score(dice) - face * 3) * 0.45 : 0);
};
export function fiveBox({ who, cards, turn, dice }) {
  const open = BOX_IDS.filter((id) => !Object.hasOwn(cards[turn], id));
  return open.reduce((best, id) => (worthTo(who, id, dice) > worthTo(who, best, dice) ? id : best));
}
/** Which dice the computer keeps before throwing again; all five means it stops. */
export function fiveChoice(game) {
  const { who, dice, thrown } = game;
  if (who === "easy") { // holds on to whatever it has most of
    const face = dice.reduce((best, one) => (count(dice, one) > count(dice, best) || (count(dice, one) === count(dice, best) && one > best) ? one : best));
    return BOXES[fiveBox(game)].score(dice) >= 25 ? dice.map(() => true) : dice.map((one) => one === face);
  }
  // Looks ahead through every throw that is left. `held` is always in order, so each hand is worked out once.
  const seen = Array.from({ length: THROWS + 1 }, () => new Map());
  const hand = (held, left) => { // the worth of five dice with `left` throws to go
    if (left === 0) return worthTo(who, fiveBox({ ...game, dice: held }), held);
    return Math.max(...keeps(held).map((some) => hope(some, left)));
  };
  const hope = (held, left) => { // the worth of keeping `held` and throwing the rest
    const key = held.join("");
    const memo = seen[left];
    if (!memo.has(key)) {
      memo.set(key, held.length === 5 ? hand(held, left - 1) : [1, 2, 3, 4, 5, 6].reduce((sum, face) => sum + hope([...held, face].sort(), left) / 6, 0));
    }
    return memo.get(key);
  };
  const best = keeps([...dice].sort()).map((some) => [some, hope(some, THROWS - thrown)]).reduce((a, b) => (b[1] > a[1] + 1e-9 ? b : a))[0];
  const spare = [...best];
  return dice.map((face) => {
    const at = spare.indexOf(face);
    if (at < 0) return false;
    spare.splice(at, 1);
    return true;
  });
}
/** Every different set of dice that could be kept, all five first. */
function keeps(hand) {
  const sets = new Map();
  for (let mask = 31; mask >= 0; mask -= 1) {
    const some = hand.filter((_, index) => mask & (1 << index));
    sets.set(some.join(""), some);
  }
  return [...sets.values()];
}

// ---- What the computer does next, in any of them. `thrown` says the dice leave its hand.
export function computerMove(id, game, nextByte) {
  if (id === "pig") return game.pot && pigStops(game) ? { game: pigKeep(game) } : { game: pigThrow(game, nextByte), thrown: true };
  if (id === "point") return { game: pointThrow(game, pointPlan(game), nextByte), thrown: true };
  if (id === "box") return game.dice ? { game: boxShut(game, boxChoice(game)) } : { game: boxThrow(game, boxCount(game), nextByte), thrown: true };
  if (!game.dice) return { game: fiveThrow(game, nextByte), thrown: true };
  const kept = game.thrown < THROWS ? fiveChoice(game) : null;
  if (!kept || kept.every(Boolean)) return { game: fiveScore(game, fiveBox(game)) };
  // It sets aside what it keeps first, so that can be seen.
  return kept.some((one, index) => one !== game.kept[index]) ? { game: { ...game, kept } } : { game: fiveThrow(game, nextByte), thrown: true };
}

// ---- All of them, and what is remembered about them.
const START = { pig: newPig, point: newPoint, box: newBox, five: newFive };
const RECORD = { best: null, wins: 0, losses: 0 };
export const emptyGames = () => ({ sound: true, playing: { pig: null, point: null, box: null, five: null }, records: { pig: RECORD, point: RECORD, box: RECORD, five: RECORD } });

/** Each player's number, and who has won: 0, 1, or null for a draw. Alone there is no one to beat. */
export function resultOf(id, game) {
  const scores = id === "five" ? game.cards.map(cardTotal) : game.scores;
  if (!game.over || scores.length === 1 || scores[0] === scores[1]) return { scores, winner: null };
  const first = id === "box" ? scores[0] < scores[1] : scores[0] > scores[1];
  return { scores, winner: first ? 0 : 1 };
}
export const startGame = (all, id, who, starts = 0) => ({ ...all, playing: { ...all.playing, [id]: START[id](who, starts) } });
/** The same game again; whoever went second goes first. */
export function playAgain(all, id) {
  const { who, starts } = all.playing[id];
  return startGame(all, id, who, who === "alone" ? 0 : 1 - starts);
}

/** Puts the next state of a game in place, and writes it down when it has just ended. */
export function moveOn(all, id, game) {
  const before = all.playing[id];
  if (game === before) return all;
  const next = { ...all, playing: { ...all.playing, [id]: game } };
  if (!game.over || before.over) return next;
  const { scores, winner } = resultOf(id, game);
  const record = { ...all.records[id] };
  if (game.who === "alone") {
    const made = id === "pig" ? game.turns : scores[0];
    const better = id === "five" || id === "point" ? Math.max : Math.min;
    record.best = record.best === null ? made : better(record.best, made);
  } else if (againstComputer(game) && winner !== null) {
    record[winner === 0 ? "wins" : "losses"] += 1;
  } else return next;
  return { ...next, records: { ...all.records, [id]: record } };
}

const whole = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
const faces = (value, ...lengths) => Array.isArray(value) && lengths.includes(value.length) && value.every((face) => whole(face, 1, 6));
const flag = (value) => typeof value === "boolean";
const READ = {
  pig: (g, players) => whole(g.turns, 0, 100000) && whole(g.pot, 0, 100000) && (g.die === null || whole(g.die, 1, 6)) && flag(g.lost)
    && Array.isArray(g.scores) && g.scores.length === players && g.scores.every((score) => whole(score, 0, 100000)) && g.scores.some((score) => score >= PIG_GOAL) === g.over,
  point: readsAsPoint,
  box: (g, players) => Array.isArray(g.open) && g.open.every((tile, index) => TILES.includes(tile) && (index === 0 || tile > g.open[index - 1])) && (g.dice === null || faces(g.dice, 1, 2)) && flag(g.done)
    && Array.isArray(g.scores) && g.scores.length === players && g.scores.every((score) => score === null || whole(score, 0, 45))
    && g.done === (g.scores[g.turn] !== null) && (g.done || g.open.length > 0) && (!g.over || !g.scores.includes(null)) && (g.done || !g.dice || waysToShut(g.open, total(g.dice)).length > 0),
  five: (g, players) => (g.dice === null || faces(g.dice, 5)) && Array.isArray(g.kept) && g.kept.length === 5 && g.kept.every(flag) && whole(g.thrown, 0, THROWS) && (g.dice === null) === (g.thrown === 0)
    && (g.dice !== null || !g.kept.some(Boolean)) && Array.isArray(g.cards) && g.cards.length === players
    && g.cards.every((card) => card && typeof card === "object" && Object.entries(card).every(([id, score]) => Object.hasOwn(BOXES, id) && whole(score, 0, 50)))
    && g.over === g.cards.every(isFull) && (g.over || !isFull(g.cards[g.turn])),
};
const FIELDS = Object.fromEntries(Object.entries(START).map(([id, start]) => [id, Object.keys(start("alone"))]));

function readGame(id, value) {
  try {
    const players = playersIn(value);
    if (!isWho(value.who) || !whole(value.turn, 0, players - 1) || !whole(value.starts, 0, players - 1) || !flag(value.over) || !READ[id](value, players)) return null;
    return Object.fromEntries(FIELDS[id].map((field) => [field, value[field]]));
  } catch {
    return null;
  }
}
const readRecord = (value) => ({
  best: whole(value?.best, 0, 100000) ? value.best : null,
  wins: whole(value?.wins, 0, 1e9) ? value.wins : 0,
  losses: whole(value?.losses, 0, 1e9) ? value.losses : 0,
});

/** What was saved; anything missing or damaged starts as new, one game at a time. */
export function parseGames(raw) {
  let value = null;
  try {
    value = JSON.parse(raw);
  } catch {
    // Starts as new.
  }
  const each = (read) => Object.fromEntries(Object.keys(GAMES).map((id) => [id, read(id)]));
  return { sound: value?.sound !== false, playing: each((id) => readGame(id, value?.playing?.[id])), records: each((id) => readRecord(value?.records?.[id])) };
}
