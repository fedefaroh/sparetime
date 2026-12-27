// The deck. A card is a number: 0 to 12 are the spades, ace to king, then hearts, clubs and
// diamonds. Plain JavaScript so the Node tests can use it.
export const SUITS = ["spades", "hearts", "clubs", "diamonds"];
export const RANKS = ["ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king"];
export const BACKS = { window: "Window", moths: "Moths", tide: "Tide", compass: "Compass" };

export const suitOf = (card) => Math.floor(card / 13);
export const rankOf = (card) => (card % 13) + 1;
/** Hearts and diamonds, drawn hollow. */
export const isHollow = (card) => suitOf(card) % 2 === 1;
export const nameOf = (card) => `${RANKS[card % 13]} of ${SUITS[suitOf(card)]}`;
export const isCard = (card) => Number.isInteger(card) && card >= 0 && card < 52;
export const last = (list) => list[list.length - 1];

function secureNumber(below) {
  // Numbers past the last whole set are drawn again, so no card is favored.
  const limit = Math.floor(2 ** 32 / below) * below;
  let value = Infinity;
  while (value >= limit) [value] = crypto.getRandomValues(new Uint32Array(1));
  return value % below;
}

/** The same cards in a new, fair order. */
export function shuffle(cards, pick = secureNumber) {
  const mixed = [...cards];
  for (let index = mixed.length - 1; index > 0; index -= 1) {
    const other = pick(index + 1);
    [mixed[index], mixed[other]] = [mixed[other], mixed[index]];
  }
  return mixed;
}
export const newDeck = (pick) => shuffle(Array.from({ length: 52 }, (_, card) => card), pick);
/** Whether these are all fifty-two cards, once each. */
export const isWholeDeck = (cards) => cards.length === 52 && cards.every(isCard) && new Set(cards).size === 52;
