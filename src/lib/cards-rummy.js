// Rummy for two, ten cards each, to a hundred points. Take a card, lay down sets and runs if you
// like, and throw one away. Aces are low. Seat 0 is the person, seat 1 the computer.
import { isHands, isScores, readResult, LEVELS, TARGET } from "./cards-eights.js";
import { isWholeDeck, last, newDeck, rankOf, shuffle, suitOf } from "./cards-deck.js";

const HAND = 10;
export const costOf = (card) => Math.min(10, rankOf(card));
export const costOfHand = (hand) => hand.reduce((sum, card) => sum + costOf(card), 0);
const byRank = (a, b) => rankOf(a) - rankOf(b) || a - b;
export const SORTS = { suit: (a, b) => a - b, rank: byRank };

const isSet = (cards) => cards.every((card) => rankOf(card) === rankOf(cards[0]));
const isRun = (cards) => cards.every((card, index) => index === 0 || (suitOf(card) === suitOf(cards[0]) && rankOf(card) === rankOf(cards[index - 1]) + 1));
/** Three or more of a kind, or three or more in a row in one suit. */
export const isMeld = (cards) => cards.length >= 3 && (isSet(cards) || isRun([...cards].sort(byRank)));
export const fits = (meld, card) => isMeld([...meld, card]);

export function dealRummy({ level = "easy", scores = [0, 0], first = 0, pick } = {}) {
  const deck = newDeck(pick);
  return { level, scores, first, turn: first, phase: "draw", took: null, hands: [deck.slice(0, HAND), deck.slice(HAND, HAND * 2)], stock: deck.slice(HAND * 2 + 1), pile: [deck[HAND * 2]], melds: [], again: false, wants: [], result: null };
}

function settle(game, winner) {
  const costs = game.hands.map(costOfHand);
  const seat = winner ?? (costs[0] === costs[1] ? null : costs[0] < costs[1] ? 0 : 1);
  const points = seat === null ? 0 : costs[1 - seat] - (winner === undefined ? costs[seat] : 0);
  const scores = game.scores.map((score, index) => score + (index === seat ? points : 0));
  return { ...game, scores, result: { winner: seat, points, blocked: winner === undefined, match: seat !== null && scores[seat] >= TARGET } };
}
const setHand = (game, hand) => game.hands.map((cards, seat) => (seat === game.turn ? hand : cards));
const outOr = (game) => (game.hands[game.turn].length ? game : settle(game, game.turn));

/** Takes the top of the stock or of the thrown-away pile. When the stock is spent the pile goes round once. */
export function take(game, from, pick) {
  if (game.result || game.phase !== "draw") return game;
  const hand = game.hands[game.turn];
  if (from === "pile") {
    const card = last(game.pile);
    if (card === undefined) return game;
    return { ...game, hands: setHand(game, [...hand, card]), pile: game.pile.slice(0, -1), phase: "play", took: card, wants: game.turn === 0 ? [...game.wants, card] : game.wants };
  }
  let { stock, pile, again } = game;
  if (!stock.length) {
    if (again || pile.length < 2) return settle(game);
    stock = shuffle(pile.slice(0, -1), pick);
    pile = pile.slice(-1);
    again = true;
  }
  return { ...game, hands: setHand(game, [...hand, last(stock)]), stock: stock.slice(0, -1), pile, again, phase: "play", took: null };
}

const holds = (game, cards) => !game.result && game.phase === "play" && new Set(cards).size === cards.length && cards.every((card) => game.hands[game.turn].includes(card));
export const canLay = (game, cards) => holds(game, cards) && isMeld(cards);
export function layDown(game, cards) {
  if (!canLay(game, cards)) return game;
  return outOr({ ...game, hands: setHand(game, game.hands[game.turn].filter((card) => !cards.includes(card))), melds: [...game.melds, [...cards].sort(byRank)] });
}
export const canAdd = (game, card, at) => holds(game, [card]) && Boolean(game.melds[at]) && fits(game.melds[at], card);
export function addTo(game, card, at) {
  if (!canAdd(game, card, at)) return game;
  return outOr({ ...game, hands: setHand(game, game.hands[game.turn].filter((one) => one !== card)), melds: game.melds.map((meld, index) => (index === at ? [...meld, card].sort(byRank) : meld)) });
}
/** A card just taken from the pile can't go straight back, unless it's all that is left. */
export const canThrow = (game, card) => holds(game, [card]) && (card !== game.took || game.hands[game.turn].length === 1);
export function throwAway(game, card) {
  if (!canThrow(game, card)) return game;
  const next = outOr({ ...game, hands: setHand(game, game.hands[game.turn].filter((one) => one !== card)), pile: [...game.pile, card] });
  return next.result ? next : { ...next, turn: 1 - game.turn, phase: "draw", took: null };
}

/** Every set and run hiding in a hand. */
export function meldsIn(hand) {
  const found = [];
  for (let rank = 1; rank <= 13; rank += 1) {
    const same = hand.filter((card) => rankOf(card) === rank);
    if (same.length >= 3) found.push(same);
    if (same.length === 4) for (const left of same) found.push(same.filter((card) => card !== left));
  }
  const sorted = [...hand].sort((a, b) => a - b);
  for (let from = 0; from < sorted.length; from += 1) {
    for (let to = from + 1; to < sorted.length && sorted[to] === sorted[to - 1] + 1 && suitOf(sorted[to]) === suitOf(sorted[from]); to += 1) if (to - from >= 2) found.push(sorted.slice(from, to + 1));
  }
  return found;
}
/** The sets and runs that together take the most out of a hand. */
export function bestMelds(hand) {
  const melds = meldsIn(hand);
  let best = [];
  let most = 0;
  const look = (from, used, chosen, sum) => {
    if (sum > most) [best, most] = [chosen, sum];
    for (let at = from; at < melds.length; at += 1) if (!melds[at].some((card) => used.has(card))) look(at + 1, new Set([...used, ...melds[at]]), [...chosen, melds[at]], sum + costOfHand(melds[at]));
  };
  look(0, new Set(), [], 0);
  return best;
}

const leftIn = (hand) => costOfHand(hand) - costOfHand(bestMelds(hand).flat());
/** How near two cards are to belonging together. */
const goTogether = (a, b) => (rankOf(a) === rankOf(b) ? 2 : suitOf(a) === suitOf(b) ? [0, 2, 1][Math.abs(rankOf(a) - rankOf(b))] ?? 0 : 0);

/** One step of the computer's turn. */
export function computerRummy(game, luck = Math.random) {
  const hand = game.hands[1];
  const { level } = game;
  if (game.phase === "draw") {
    const top = last(game.pile);
    if (top === undefined) return take(game, "stock");
    const helps = leftIn([...hand, top]) < leftIn(hand) || bestMelds([...hand, top]).flat().includes(top);
    const adds = level !== "easy" && game.melds.some((meld) => fits(meld, top)) && hand.length > 1;
    return take(game, (helps && (level !== "easy" || luck() < 0.6)) || (adds && hand.length < 4) ? "pile" : "stock");
  }
  const [meld] = bestMelds(hand);
  if (meld) return layDown(game, meld);
  for (const card of hand) {
    const at = game.melds.findIndex((one) => fits(one, card));
    if (at >= 0 && (level !== "easy" || luck() < 0.5)) return addTo(game, card, at);
  }
  const free = hand.filter((card) => canThrow(game, card));
  if (level === "easy") return throwAway(game, free[Math.floor(luck() * free.length)]);
  const keep = (card) => {
    let score = hand.reduce((sum, other) => sum + (other === card ? 0 : goTogether(card, other)), 0) * 5 - costOf(card);
    if (level === "hard") {
      if (game.melds.some((one) => fits(one, card))) score += 8;
      score += game.wants.reduce((sum, wanted) => sum + goTogether(card, wanted), 0) * 2;
    }
    return score;
  };
  return throwAway(game, free.reduce((worst, card) => (keep(card) < keep(worst) ? card : worst)));
}

export const nextHand = (game, pick) => dealRummy({ level: game.level, scores: game.result?.match ? [0, 0] : game.scores, first: 1 - game.first, pick });

export function parseRummy(value) {
  if (!value || !isHands(value.hands) || ![value.stock, value.pile, value.melds].every(Array.isArray) || !value.melds.every((meld) => Array.isArray(meld)) || !isWholeDeck([...value.hands.flat(), ...value.stock, ...value.pile, ...value.melds.flat()]) || !value.melds.every(isMeld)) return null;
  const { level, scores, first, turn, phase, hands, stock, pile, melds } = value;
  const result = readResult(value.result);
  if (!Object.hasOwn(LEVELS, level) || !isScores(scores) || ![first, turn].every((seat) => seat === 0 || seat === 1) || !["draw", "play"].includes(phase) || result === undefined || hands.some((hand) => !hand.length) !== (result !== null && !result.blocked)) return null;
  return { level, scores, first, turn, phase, took: phase === "play" && hands[turn].includes(value.took) ? value.took : null, hands, stock, pile, melds: melds.map((meld) => [...meld].sort(byRank)), again: value.again === true, wants: Array.isArray(value.wants) ? value.wants.filter((card) => Number.isInteger(card) && card >= 0 && card < 52) : [], result };
}
