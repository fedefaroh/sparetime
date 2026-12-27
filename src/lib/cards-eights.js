// Crazy Eights for two, played to a hundred points over as many hands as it takes. Seat 0 is the
// person, seat 1 the computer, which knows only what someone across the table would.
import { isCard, isWholeDeck, last, newDeck, rankOf, shuffle, suitOf } from "./cards-deck.js";

export const TARGET = 100;
export const LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard" };
const HAND = 7;
export const MOST_DRAWS = 3;
export const isEight = (card) => rankOf(card) === 8;
/** What a card costs whoever is still holding it. */
export const costOf = (card) => (isEight(card) ? 50 : Math.min(10, rankOf(card)));
export const costOfHand = (hand) => hand.reduce((sum, card) => sum + costOf(card), 0);

export function dealEights({ level = "easy", scores = [0, 0], first = 0, pick } = {}) {
  const deck = newDeck(pick);
  const at = deck.findIndex((card, index) => index >= HAND * 2 && !isEight(card)); // never starts on an eight
  const [start] = deck.splice(at, 1);
  return { level, scores, first, turn: first, hands: [deck.slice(0, HAND), deck.slice(HAND, HAND * 2)], stock: deck.slice(HAND * 2), pile: [start], suit: null, drawn: 0, passed: false, lacks: [], result: null };
}

/** The suit to follow: the one that was called on an eight, or the top card's own. */
export const suitNow = ({ suit, pile }) => suit ?? suitOf(last(pile));
export const canPlay = (game, card) => !game.result && (isEight(card) || suitOf(card) === suitNow(game) || (game.suit === null && rankOf(card) === rankOf(last(game.pile))));
const hasMore = ({ stock, pile }) => stock.length > 0 || pile.length > 1;
export const canDraw = (game) => !game.result && game.drawn < MOST_DRAWS && hasMore(game);
export const canPass = (game) => !game.result && !canDraw(game);

function settle(game, winner) {
  const costs = game.hands.map(costOfHand);
  const seat = winner ?? (costs[0] === costs[1] ? null : costs[0] < costs[1] ? 0 : 1);
  const points = seat === null ? 0 : Math.abs(costs[1 - seat] - (winner === undefined ? costs[seat] : 0));
  const scores = game.scores.map((score, index) => score + (index === seat ? points : 0));
  return { ...game, scores, result: { winner: seat, points, blocked: winner === undefined, match: seat !== null && scores[seat] >= TARGET } };
}
const nextTurn = (game) => ({ ...game, turn: 1 - game.turn, drawn: 0 });

/** Plays a card from the hand of whoever's turn it is; an eight needs the suit it calls. */
export function playCard(game, card, suit = null) {
  const hand = game.hands[game.turn];
  if (!hand.includes(card) || !canPlay(game, card) || (isEight(card) && !(suit >= 0 && suit < 4 && suit !== null))) return game;
  const hands = game.hands.map((cards, seat) => (seat === game.turn ? cards.filter((one) => one !== card) : cards));
  const next = { ...game, hands, pile: [...game.pile, card], suit: isEight(card) ? suit : null, passed: false };
  return hands[game.turn].length ? nextTurn(next) : settle(next, game.turn);
}

export function drawCard(game, pick) {
  if (!canDraw(game)) return game;
  let { stock, pile } = game;
  if (!stock.length) { // the played cards, all but the top one, go round again
    stock = shuffle(pile.slice(0, -1), pick);
    pile = pile.slice(-1);
  }
  const hands = game.hands.map((cards, seat) => (seat === game.turn ? [...cards, last(stock)] : cards));
  const lacks = game.turn === 0 ? [...new Set([...game.lacks, suitNow(game)])] : game.lacks;
  return { ...game, hands, stock: stock.slice(0, -1), pile, drawn: game.drawn + 1, lacks };
}

/** Two passes in a row and nobody can go on: the lighter hand takes the difference. */
export function pass(game) {
  if (!canPass(game)) return game;
  return game.passed ? settle(game) : nextTurn({ ...game, passed: true });
}

/** One step of the computer's turn. */
export function computerEights(game, luck = Math.random) {
  const { level } = game;
  const hand = game.hands[1];
  const holds = (suit, without) => hand.filter((card) => card !== without && !isEight(card) && suitOf(card) === suit).length;
  const callFor = (eight) => {
    if (level === "easy") return Math.floor(luck() * 4);
    const score = (suit) => holds(suit, eight) + (level === "hard" && game.lacks.includes(suit) ? 1.5 : 0);
    return [0, 1, 2, 3].reduce((best, suit) => (score(suit) > score(best) ? suit : best));
  };
  const open = hand.filter((card) => canPlay(game, card));
  if (!open.length) return canDraw(game) ? drawCard(game) : pass(game);
  if (level === "easy") {
    const card = open[Math.floor(luck() * open.length)];
    return playCard(game, card, callFor(card));
  }
  const close = game.hands[0].length <= 2;
  const worth = (card) => {
    if (isEight(card)) return level === "hard" && close && hand.length > 2 ? 30 : -20; // kept for when it's needed
    let score = holds(suitOf(card), card) * 2 + costOf(card) * (close ? 1.5 : 0.4);
    if (level === "hard" && game.lacks.includes(suitOf(card))) score += 4;
    return score;
  };
  const card = open.reduce((best, one) => (worth(one) > worth(best) ? one : best));
  return playCard(game, card, isEight(card) ? callFor(card) : null);
}

export const nextHand = (game, pick) => dealEights({ level: game.level, scores: game.result?.match ? [0, 0] : game.scores, first: 1 - game.first, pick });

const isSeat = (value) => value === 0 || value === 1;
const isCount = (value) => Number.isInteger(value) && value >= 0 && value < 10_000;
export const isHands = (hands) => Array.isArray(hands) && hands.length === 2 && hands.every((hand) => Array.isArray(hand) && hand.every(isCard));
export const isScores = (scores) => Array.isArray(scores) && scores.length === 2 && scores.every(isCount);
/** A finished hand as it was saved, or null when it hasn't ended; undefined when it makes no sense. */
export function readResult(result) {
  if (!result) return null;
  if ((result.winner !== null && !isSeat(result.winner)) || !isCount(result.points)) return undefined;
  return { winner: result.winner, points: result.points, blocked: result.blocked === true, match: result.match === true };
}
export function parseEights(value) {
  if (!value || !isHands(value.hands) || !Array.isArray(value.stock) || !Array.isArray(value.pile) || !value.pile.length || !isWholeDeck([...value.hands.flat(), ...value.stock, ...value.pile])) return null;
  const { level, scores, first, turn, hands, stock, pile } = value;
  const result = readResult(value.result);
  if (!Object.hasOwn(LEVELS, level) || !isScores(scores) || !isSeat(first) || !isSeat(turn) || result === undefined || hands.some((hand) => !hand.length) !== (result !== null && !result.blocked)) return null;
  const suit = isEight(last(pile)) ? [0, 1, 2, 3].find((one) => one === value.suit) ?? suitOf(last(pile)) : null;
  return { level, scores, first, turn, hands, stock, pile, suit, drawn: Math.min(MOST_DRAWS, isCount(value.drawn) ? value.drawn : 0), passed: value.passed === true, lacks: Array.isArray(value.lacks) ? [0, 1, 2, 3].filter((one) => value.lacks.includes(one)) : [], result };
}
