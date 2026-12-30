// Where every card lies, in card widths from the top left of the table. One table for all five
// games, so a card is always the same card and simply moves. Each layout can be given `room`, { wide, tall }
// in card widths, and spreads out into it. Plain JavaScript, no React.
import { last, rankOf } from "./cards-deck.js";
import { SORTS } from "./cards-rummy.js";

export const CARD_TALL = 62 / 44;
const GAP = 1.1;
const DOWN_STEP = 0.17;
const UP_STEP = 0.36;
const MELD_STEP = 0.5; // leaves the number and the suit showing

function stack(cards, pile, x, y, up) {
  return cards.map((card, index) => ({ card, pile, index, x, y, z: index, up }));
}
function column(cards, pile, x, y, down, room) {
  const steps = cards.slice(1).map((_, index) => (index < down ? DOWN_STEP : UP_STEP));
  const tall = steps.reduce((sum, step) => sum + step, 0);
  const squeeze = tall > room ? room / tall : 1;
  let at = y;
  return cards.map((card, index) => {
    if (index) at += steps[index - 1] * squeeze;
    return { card, pile, index, x, y: at, z: index, up: index >= down };
  });
}

const SHAPES = {
  klondike: { wide: 7.6, tall: 6.4, columns: 7, top: 1.65, places: { s: [0, 0], w: [1, 0], f0: [3, 0], f1: [4, 0], f2: [5, 0], f3: [6, 0] } },
  freecell: { wide: 8.7, tall: 6.7, columns: 8, top: 1.65, places: { c0: [0, 0], c1: [1, 0], c2: [2, 0], c3: [3, 0], f0: [4, 0], f1: [5, 0], f2: [6, 0], f3: [7, 0] } },
  golf: { wide: 7.6, tall: 4.6, columns: 7, top: 0, places: { s: [2.45, 3.19], w: [3.45, 3.19] } },
};

/** How wide and tall each game needs its table to be, and the most height that's any use to it. */
export const NEEDS = { klondike: { wide: 7.6, least: 5.4, most: 7.6 }, freecell: { wide: 8.7, least: 5.4, most: 7.8 }, golf: { wide: 7.6, least: 4.3, most: 5.4 }, eights: { wide: 7.6, least: 5.3, most: 6.2 }, rummy: { wide: 7.6, least: 5.6, most: 7.6 } };
const MOST_GAP = 1.36;

export function solitaireLayout(kind, { piles, down }, turn = 1, room = null) {
  const shape = SHAPES[kind], { columns, top } = shape, { wide, tall } = room ?? shape;
  const gap = room ? Math.min(MOST_GAP, (wide - 1) / (columns - 1)) : GAP, side = room ? (wide - 1 - gap * (columns - 1)) / 2 : 0, foot = tall - CARD_TALL;
  const places = kind === "golf" && room ? { s: [2.45, foot], w: [3.55, foot] } : shape.places;
  const slots = [];
  const cards = [];
  for (const [id, [column0, y]] of Object.entries(places)) {
    const x = side + column0 * gap;
    slots.push({ pile: id, x, y });
    const lying = stack(piles[id], id, x, y, id !== "s");
    if (id === "w" && kind === "klondike" && turn === 3) lying.slice(-3).forEach((item, index) => { item.x += index * 0.3; });
    cards.push(...lying);
  }
  const deep = (kind === "golf" ? places.s[1] - 0.15 : tall) - top - CARD_TALL;
  for (let at = 0; at < columns; at += 1) {
    const id = `t${at}`;
    slots.push({ pile: id, x: side + at * gap, y: top });
    cards.push(...column(piles[id], id, side + at * gap, top, down[id] ?? 0, deep));
  }
  return { wide, tall, slots, cards };
}

const WIDE = 7.6;
const rowsOf = (many, wide) => Math.max(1, Math.ceil(many / Math.max(9, Math.floor((wide - 1) / 0.8) + 1)));
/** A hand along the bottom, in as many rows as it needs to be read and pressed. */
function hand(cards, y, wide = WIDE, up = true, pile = "hand") {
  const rows = rowsOf(cards.length, wide);
  const each = Math.ceil(cards.length / rows);
  return cards.map((card, index) => {
    const row = Math.floor(index / each);
    const across = Math.min(each, cards.length - row * each);
    const step = across > 1 ? Math.min(1.06, (wide - 1) / (across - 1)) : 0;
    return { card, pile, index, x: (wide - 1 - step * (across - 1)) / 2 + (index % each) * step, y: y + row * Math.min(0.8, 0.8 / (rows - 1 || 1)), z: index, up };
  });
}
function across(cards, x, room, most, up) {
  const step = cards.length > 1 ? Math.min(most, (room - 1) / (cards.length - 1)) : 0;
  return cards.map((card, index) => ({ card, pile: "theirs", index, x: x + index * step, y: 0, z: index, up }));
}

/** The computer's cards are only turned up once the hand is over. */
export function eightsLayout({ hands, stock, pile, result }, sort = "suit", room = null) {
  const { wide, tall } = room ?? { wide: WIDE, tall: 5.35 }, handY = room ? tall - CARD_TALL - (rowsOf(hands[0].length, wide) > 1 ? 0.8 : 0) - 0.12 : 3.12, middle = room ? Math.max(CARD_TALL + 0.06, (CARD_TALL + handY - CARD_TALL) / 2) : 1.56, x = wide / 2;
  const mine = [...hands[0]].sort(SORTS[sort]);
  const theirs = across(hands[1], 0, wide, 0.7, Boolean(result));
  const width = theirs.length ? theirs[theirs.length - 1].x + 1 : 0;
  for (const item of theirs) item.x += (wide - width) / 2;
  return {
    wide,
    tall,
    slots: [{ pile: "stock", x: x - 1.1, y: middle }, { pile: "pile", x: x + 0.1, y: middle }],
    cards: [...theirs, ...stack(stock, "stock", x - 1.1, middle, false), ...stack(pile, "pile", x + 0.1, middle, true), ...hand(mine, handY, wide)],
  };
}

export function rummyLayout({ hands, stock, pile, melds, result }, sort = "suit", room = null) {
  const { wide, tall } = room ?? { wide: WIDE, tall: 6.8 }, handY = room ? tall - CARD_TALL - (rowsOf(hands[0].length, wide) > 1 ? 0.8 : 0) - 0.12 : 4.59;
  const rows = [[]];
  let x = 0;
  melds.forEach((meld, at) => {
    const width = 1 + (meld.length - 1) * MELD_STEP;
    if (x > 0 && x + width > wide) {
      rows.push([]);
      x = 0;
    }
    last(rows).push({ meld, at, x });
    x += width + 0.2;
  });
  const spare = room ? Math.max(0.2, handY - 0.08 - CARD_TALL - 1.56) : 1.5, pitch = rows.length > 1 ? Math.min(1.5, spare / (rows.length - 1)) : 0;
  const laid = rows.flatMap((row, r) => row.flatMap(({ meld, at, x: left }) => meld.map((card, index) => ({ card, pile: `m${at}`, index, x: left + index * MELD_STEP, y: 1.56 + r * pitch, z: r * 20 + index, up: true }))));
  return {
    wide,
    tall,
    slots: [{ pile: "stock", x: wide - 2.1, y: 0 }, { pile: "pile", x: wide - 1, y: 0 }],
    cards: [...across(hands[1], 0, wide - 2.4, 0.42, Boolean(result)), ...stack(stock, "stock", wide - 2.1, 0, false), ...stack(pile, "pile", wide - 1, 0, true), ...laid, ...hand([...hands[0]].sort(SORTS[sort]), handY, wide)],
  };
}

/** The place a card held at `x`, `y` is being let go over, from the piles it may go to. */
export function dropPlace({ slots, cards }, places, x, y) {
  let best = null;
  let nearest = Infinity;
  for (const { pile, x: left, y: top } of [...slots, ...cards]) {
    if (!places.includes(pile) || Math.abs(left - x) > 0.8 || Math.abs(top - y) > 1.5) continue;
    const far = Math.hypot(left - x, top - y);
    if (far < nearest) [best, nearest] = [pile, far];
  }
  return best;
}
/** Which card or place the arrow keys go to next: the nearest one that way. */
export function neighbour(items, from, key) {
  const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
  let best = null;
  let nearest = Infinity;
  for (const item of items) {
    const [x, y] = [item.x - from.x, item.y - from.y];
    const along = x * dx + y * dy;
    if (item === from || along < 0.05) continue;
    const far = along + Math.abs(dx ? y : x) * 2.5;
    if (far < nearest) [best, nearest] = [item, far];
  }
  return best;
}
export const sheetSpot = (card) => [((rankOf(card) - 1) / 12) * 100, (Math.floor(card / 13) / 4) * 100];
