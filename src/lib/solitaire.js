// Klondike, FreeCell and Golf. A game is kept as the deck it was dealt from and the moves made
// since, and the table is always worked out from those, so undo is exact and a damaged save can
// never put a card where the rules wouldn't. Plain JavaScript so the Node tests can use it.
//
// The table is { piles, down }: `piles` holds lists of cards, the last on top, and `down` how many
// at the bottom of a pile are face down. A move is "draw", or { from, to, count } as "t3>f0" or "t3>t5*4".
import { isHollow, isWholeDeck, last, newDeck, rankOf, suitOf } from "./cards-deck.js";

const ids = (letter, count) => Array.from({ length: count }, (_, index) => `${letter}${index}`);
const HOMES = ids("f", 4);
const isHome = (id) => id[0] === "f";
const isColumn = (id) => id[0] === "t";
const oneLower = (card, onto) => rankOf(card) === rankOf(onto) - 1 && isHollow(card) !== isHollow(onto);
const isRun = (cards) => cards.every((card, index) => index === 0 || oneLower(card, cards[index - 1]));
/** A home pile starts with an ace and is built up in its suit. */
const goesHome = (pile, [card, ...more]) => !more.length && (pile.length ? suitOf(card) === suitOf(pile[0]) && rankOf(card) === pile.length + 1 : rankOf(card) === 1);
const allHome = ({ piles }) => HOMES.every((id) => piles[id].length === 13);

function deal(deck, columns, sizes) {
  const piles = Object.fromEntries(ids("t", columns).map((id) => [id, []]));
  let next = 0;
  sizes.forEach((size, column) => {
    piles[`t${column}`] = deck.slice(next, next + size);
    next += size;
  });
  return { piles, rest: deck.slice(next) };
}

export const RULES = {
  klondike: {
    deal(deck) {
      const { piles, rest } = deal(deck, 7, [1, 2, 3, 4, 5, 6, 7]);
      return { piles: { s: rest, w: [], ...Object.fromEntries(HOMES.map((id) => [id, []])), ...piles }, down: Object.fromEntries(ids("t", 7).map((id, index) => [id, index])) };
    },
    mayTake: ({ piles, down }, from, count) => count > 0 && count <= piles[from].length - (down[from] ?? 0) && (isColumn(from) ? true : from !== "s" && count === 1),
    mayPut: ({ piles }, cards, to) => (isHome(to) ? goesHome(piles[to], cards) : isColumn(to) && (piles[to].length ? oneLower(cards[0], last(piles[to])) : rankOf(cards[0]) === 13)),
    draw({ piles, down }, turn) {
      if (!piles.s.length && !piles.w.length) return null;
      if (!piles.s.length) return { piles: { ...piles, s: [...piles.w].reverse(), w: [] }, down };
      const turned = piles.s.slice(-turn);
      return { piles: { ...piles, s: piles.s.slice(0, -turned.length), w: [...piles.w, ...turned.reverse()] }, down };
    },
    isWon: allHome,
  },
  freecell: {
    deal(deck) {
      const { piles } = deal(deck, 8, [7, 7, 7, 7, 6, 6, 6, 6]);
      return { piles: { ...Object.fromEntries([...ids("c", 4), ...HOMES].map((id) => [id, []])), ...piles }, down: {} };
    },
    mayTake: ({ piles }, from, count) => count > 0 && count <= piles[from].length && !isHome(from) && isRun(piles[from].slice(-count)),
    // A run moves by way of the empty cells and columns, so they say how long it can be.
    mayPut({ piles }, cards, to) {
      if (isHome(to)) return goesHome(piles[to], cards);
      if (!isColumn(to)) return cards.length === 1 && !piles[to].length;
      const cells = ids("c", 4).filter((id) => !piles[id].length).length;
      const columns = ids("t", 8).filter((id) => id !== to && !piles[id].length).length;
      return cards.length <= (cells + 1) * 2 ** columns && (!piles[to].length || oneLower(cards[0], last(piles[to])));
    },
    draw: () => null,
    isWon: allHome,
  },
  golf: {
    deal(deck) {
      const { piles, rest } = deal(deck, 7, [5, 5, 5, 5, 5, 5, 5]);
      return { piles: { s: rest.slice(1), w: rest.slice(0, 1), ...piles }, down: {} };
    },
    mayTake: ({ piles }, from, count) => isColumn(from) && count === 1 && piles[from].length > 0,
    mayPut: ({ piles }, [card], to) => to === "w" && Math.abs(rankOf(card) - rankOf(last(piles.w))) === 1,
    draw: ({ piles, down }) => (piles.s.length ? { piles: { ...piles, s: piles.s.slice(0, -1), w: [...piles.w, last(piles.s)] }, down } : null),
    isWon: (table) => cardsLeft(table) === 0,
  },
};
export const isSolitaire = (kind) => Object.hasOwn(RULES, kind);
/** Cards still in the columns: a round of Golf is scored by them. */
export const cardsLeft = ({ piles }) => Object.keys(piles).filter(isColumn).reduce((sum, id) => sum + piles[id].length, 0);
export const cardsHome = ({ piles }) => HOMES.reduce((sum, id) => sum + (piles[id]?.length ?? 0), 0);

const MOVE = /^([a-z]\d?)>([a-z]\d?)(?:\*(\d{1,2}))?$/;
export const moveName = ({ from, to, count = 1 }) => `${from}>${to}${count > 1 ? `*${count}` : ""}`;

export function canMove(kind, table, { from, to, count = 1 }) {
  const { piles } = table;
  if (from === to || !Object.hasOwn(piles, from) || !Object.hasOwn(piles, to)) return false;
  return RULES[kind].mayTake(table, from, count) && RULES[kind].mayPut(table, piles[from].slice(-count), to);
}

/** The table after a move, or null when the rules don't allow it. */
export function applyMove(kind, table, move, turn = 1) {
  if (move === "draw") return RULES[kind].draw(table, turn);
  const [, from, to, many] = MOVE.exec(move) ?? [];
  const count = Number(many ?? 1);
  if (!from || !canMove(kind, table, { from, to, count })) return null;
  const left = table.piles[from].slice(0, -count);
  const down = table.down[from] ? { ...table.down, [from]: Math.min(table.down[from], Math.max(0, left.length - 1)) } : table.down;
  return { piles: { ...table.piles, [from]: left, [to]: [...table.piles[to], ...table.piles[from].slice(-count)] }, down };
}

/** Everywhere the top `count` cards of a pile can go, the most useful first. */
export function placesFor(kind, table, from, count = 1) {
  const rank = (to) => (isHome(to) ? 0 : isColumn(to) && table.piles[to].length ? 1 : isColumn(to) ? 2 : 3);
  const seen = new Set();
  return Object.keys(table.piles)
    .filter((to) => canMove(kind, table, { from, to, count }))
    .sort((a, b) => rank(a) - rank(b))
    // Empty places of one kind are all the same place.
    .filter((to) => table.piles[to].length || (!seen.has(to[0]) && seen.add(to[0])));
}

/** Every move worth making: none that only shuffles a card from one empty place to another. */
function usefulMoves(kind, table) {
  const moves = [];
  for (const [from, pile] of Object.entries(table.piles)) {
    if (!pile.length || isHome(from)) continue;
    const down = table.down[from] ?? 0;
    for (let count = 1; RULES[kind].mayTake(table, from, count); count += 1) {
      const whole = isColumn(from) && count === pile.length;
      for (const to of placesFor(kind, table, from, count)) {
        const empty = isColumn(to) && !table.piles[to].length;
        if (whole && (empty || to[0] === "c")) continue;
        // In Klondike part of a run moves only to free the card under it for home.
        if (kind === "klondike" && isColumn(from) && isColumn(to) && count < pile.length - down) {
          const under = [pile[pile.length - count - 1]];
          if (!HOMES.some((id) => goesHome(table.piles[id], under))) continue;
        }
        moves.push({ from, to, count, reveals: down > 0 && count === pile.length - down, clears: whole });
      }
    }
  }
  return moves;
}

const keyOf = ({ piles }) => {
  const names = Object.keys(piles);
  const part = (test) => names.filter(test).map((id) => String.fromCharCode(...piles[id].map((card) => card + 48)));
  return [...part((id) => !isColumn(id) && !isHome(id) && id[0] !== "c"), part((id) => id[0] === "c").sort().join(""), ...part(isColumn).sort()].join("|");
};

/** Whether a card can safely go home: nothing still out could need to sit on it. */
const isSafe = (table, card) => HOMES.filter((id) => table.piles[id].length && isHollow(table.piles[id][0]) !== isHollow(card)).length === 2
  ? HOMES.every((id) => !table.piles[id].length || isHollow(table.piles[id][0]) === isHollow(card) || table.piles[id].length >= rankOf(card) - 1)
  : rankOf(card) <= 2;

/** One quick game to the end, taking good moves with a little luck. Returns its moves if it wins. */
function playOut(kind, start, turn, luck) {
  let table = start;
  const moves = [];
  const seen = new Set();
  let idle = 0;
  const cycle = () => Math.ceil((table.piles.s.length + table.piles.w.length) / turn) + 2;
  while (moves.length < 400) {
    if (RULES[kind].isWon(table)) return moves;
    let best = null;
    let bestScore = -Infinity;
    for (const move of usefulMoves(kind, table)) {
      const card = table.piles[move.from][table.piles[move.from].length - move.count];
      let score = luck() * 3;
      if (kind === "golf") {
        const after = applyMove(kind, table, moveName(move));
        score += usefulMoves(kind, after).length * 2;
      } else if (isHome(move.to)) score += isSafe(table, card) ? 20 : 5;
      else if (move.reveals) score += 8 + (table.down[move.from] ?? 0) * 0.5;
      else if (move.from === "w") score += rankOf(card) === 13 ? 5 : 4;
      else if (move.clears) score += 3;
      if (score > bestScore) [best, bestScore] = [move, score];
    }
    let name = best && moveName(best);
    let next = best && applyMove(kind, table, name);
    if (next && kind === "klondike" && isColumn(best.from) && isColumn(best.to) && seen.has(keyOf(next))) next = null;
    if (!next) {
      name = "draw";
      next = applyMove(kind, table, name, turn);
      idle += 1;
      if (!next || (kind === "klondike" && idle > cycle())) return null;
    } else idle = 0;
    table = next;
    seen.add(keyOf(table));
    moves.push(name);
  }
  return null;
}

/** A patient search for FreeCell, always looking next at the table that seems nearest to done. */
function searchFreecell(start, budget) {
  const score = (table) => {
    const homes = [0, 0, 0, 0];
    for (const id of HOMES) if (table.piles[id].length) homes[suitOf(table.piles[id][0])] = table.piles[id].length;
    let cost = (52 - cardsHome(table)) * 2;
    for (const [id, pile] of Object.entries(table.piles)) {
      if (id[0] === "c") cost += pile.length * 1.5;
      if (!isColumn(id)) continue;
      if (!pile.length) cost -= 3;
      pile.forEach((card, index) => {
        if (index && !oneLower(card, pile[index - 1])) cost += 1;
        if (rankOf(card) === homes[suitOf(card)] + 1) cost += (pile.length - index - 1) * 1.6;
        if (index && pile.slice(0, index).some((below) => rankOf(below) < rankOf(card))) cost += 0.8;
      });
    }
    return cost;
  };
  const heap = [];
  const push = (node) => {
    let at = heap.push(node) - 1;
    while (at > 0 && heap[(at - 1) >> 1].cost > node.cost) {
      heap[at] = heap[(at - 1) >> 1];
      at = (at - 1) >> 1;
    }
    heap[at] = node;
  };
  const pop = () => {
    const top = heap[0];
    const node = heap.pop();
    if (!heap.length) return top;
    let at = 0;
    for (let child = 1; child < heap.length; child = at * 2 + 1) {
      if (child + 1 < heap.length && heap[child + 1].cost < heap[child].cost) child += 1;
      if (heap[child].cost >= node.cost) break;
      heap[at] = heap[child];
      at = child;
    }
    heap[at] = node;
    return top;
  };
  const until = Date.now() + PATIENCE;
  const seen = new Set([keyOf(start)]);
  push({ table: start, cost: score(start), step: null, depth: 0 });
  for (let looked = 0; heap.length && looked < budget && (looked % 64 || Date.now() < until); looked += 1) {
    const node = pop();
    if (allHome(node.table)) {
      const moves = [];
      for (let at = node; at.step; at = at.before) moves.unshift(at.step);
      return moves;
    }
    const moves = usefulMoves("freecell", node.table);
    const safe = moves.find(({ from, to }) => isHome(to) && isSafe(node.table, last(node.table.piles[from])));
    for (const move of safe ? [safe] : moves) {
      const table = applyMove("freecell", node.table, moveName(move));
      const key = keyOf(table);
      if (seen.has(key)) continue;
      seen.add(key);
      push({ table, cost: score(table) + (node.depth + 1) * 0.12, step: moveName(move), before: node, depth: node.depth + 1 });
    }
  }
  return null;
}

const EFFORT = { klondike: 90, golf: 160, freecell: 6000 };
const PATIENCE = 700; // ms, so a slow device never waits long for FreeCell
/** A way to win from here, if one can be found quickly; else null. That doesn't mean there isn't one. */
export function findWin(kind, table, turn = 1, effort = EFFORT[kind], luck = Math.random) {
  if (kind === "freecell") return searchFreecell(table, effort);
  for (let game = 0; game < effort; game += 1) {
    const moves = playOut(kind, table, turn, luck);
    if (moves) return moves;
  }
  return null;
}

export const isTurn = (turn) => turn === 1 || turn === 3;
/** A new game. Klondike and Golf look for a deal that has been won once already, so it can be again. */
export function dealGame(kind, { turn = 1, pick, luck, tries = 400 } = {}) {
  let deck = newDeck(pick);
  if (kind !== "freecell") {
    for (let at = 0; at < tries && !findWin(kind, RULES[kind].deal(deck), turn, 3, luck); at += 1) deck = newDeck(pick);
  }
  return { deck, moves: [], turn };
}

export const startOf = (kind, game) => RULES[kind].deal(game.deck);
export const tableOf = (kind, game) => game.moves.reduce((table, move) => applyMove(kind, table, move, game.turn), startOf(kind, game));
export const playMove = (kind, game, move) => (applyMove(kind, tableOf(kind, game), move, game.turn) ? { ...game, moves: [...game.moves, move] } : game);
export const undo = (game) => (game.moves.length ? { ...game, moves: game.moves.slice(0, -1) } : game);

/** Whether anything at all can still change, for a game that has come to a stop. */
export function isStuck(kind, table, turn = 1) {
  if (RULES[kind].isWon(table)) return false;
  if (usefulMoves(kind, table).length) return false;
  if (kind !== "klondike") return !RULES[kind].draw(table, turn);
  let turned = table;
  const cards = table.piles.s.length + table.piles.w.length;
  for (let at = 0; at < (Math.ceil(cards / turn) + 1) * 2; at += 1) {
    turned = applyMove(kind, turned, "draw", turn);
    if (!turned) return true;
    if (usefulMoves(kind, turned).length) return false;
  }
  return true;
}

/** Once every card is face up the rest is only tidying: the moves that finish it, or null. */
export function finishMoves(kind, table) {
  if (kind === "golf" || RULES[kind].isWon(table)) return null;
  if (table.piles.s?.length || table.piles.w?.length || Object.values(table.down).some(Boolean)) return null;
  const moves = [];
  let now = table;
  while (!RULES[kind].isWon(now)) {
    const move = usefulMoves(kind, now).find(({ to }) => isHome(to));
    if (!move) return null;
    moves.push(moveName(move));
    now = applyMove(kind, now, last(moves));
  }
  return moves;
}

/** What to try next: { move, sure }, where `sure` is a step on a way to win. */
export function hintFor(kind, table, turn = 1, luck) {
  const win = findWin(kind, table, turn, undefined, luck);
  if (win?.length) return { move: win[0], sure: true };
  const [move] = usefulMoves(kind, table).sort((a, b) => Number(isHome(b.to)) - Number(isHome(a.to)) || Number(b.reveals) - Number(a.reveals));
  if (move) return { move: moveName(move), sure: false };
  return RULES[kind].draw(table, turn) && !isStuck(kind, table, turn) ? { move: "draw", sure: false } : null;
}

const LONGEST = 2000;
/** A saved game, or null when it's missing, damaged or holds a move the rules don't allow. */
export function parseGame(kind, value) {
  if (!value || !Array.isArray(value.deck) || !isWholeDeck(value.deck) || !Array.isArray(value.moves) || value.moves.length > LONGEST) return null;
  const game = { deck: value.deck, moves: value.moves, turn: kind === "klondike" && value.turn === 3 ? 3 : 1 };
  let table = startOf(kind, game);
  for (const move of game.moves) {
    table = typeof move === "string" ? applyMove(kind, table, move, game.turn) : null;
    if (!table) return null;
  }
  return game;
}
