// What Cards keeps on this device: the back you like, a game of each kind, and your results.
import { BACKS } from "./cards-deck.js";
import { parseEights } from "./cards-eights.js";
import { parseRummy } from "./cards-rummy.js";
import { RULES, cardsLeft, dealGame, isStuck, parseGame, tableOf } from "./solitaire.js";

export const CARDS_KEY = "sparetime.cards";
export const GAMES = { klondike: "Klondike", freecell: "FreeCell", golf: "Golf", eights: "Crazy Eights", rummy: "Rummy" };
const isCount = (value) => Number.isInteger(value) && value >= 0;
const count = (value) => (isCount(value) ? value : 0);

export const emptyCards = () => ({ back: "window", view: "klondike", sort: "suit", turn: 1, games: { klondike: null, freecell: null, golf: null, eights: null, rummy: null }, records: { klondike: { won: 0 }, freecell: { won: 0 }, golf: { won: 0, best: null }, eights: { won: 0, lost: 0 }, rummy: { won: 0, lost: 0 } } });

export function parseCards(raw) {
  let value = null;
  try {
    value = JSON.parse(raw);
  } catch {
    // Starts with a new deck.
  }
  const empty = emptyCards();
  if (!value || typeof value !== "object") return empty;
  const { games = {}, records = {} } = value;
  const solitaire = (kind) => {
    const game = parseGame(kind, games?.[kind]);
    return game && { ...game, counted: games[kind].counted === true };
  };
  const versus = (kind) => ({ won: count(records?.[kind]?.won), lost: count(records?.[kind]?.lost) });
  const best = records?.golf?.best;
  return {
    back: Object.hasOwn(BACKS, value.back ?? "") ? value.back : empty.back,
    view: Object.hasOwn(GAMES, value.view ?? "") ? value.view : empty.view,
    sort: value.sort === "rank" ? "rank" : "suit",
    turn: value.turn === 3 ? 3 : 1,
    games: { ...Object.fromEntries(Object.keys(RULES).map((kind) => [kind, solitaire(kind)])), eights: parseEights(games?.eights), rummy: parseRummy(games?.rummy) },
    records: { klondike: { won: count(records?.klondike?.won) }, freecell: { won: count(records?.freecell?.won) }, golf: { won: count(records?.golf?.won), best: isCount(best) && best <= 35 ? best : null }, eights: versus("eights"), rummy: versus("rummy") },
  };
}

/** A solitaire is always dealt and waiting; the games against the computer ask how to play first. */
export const readyFor = (all, kind) => (Object.hasOwn(RULES, kind) && !all.games[kind] ? keepGame(all, kind, dealGame(kind, { turn: kind === "klondike" ? all.turn : 1 })) : all);

/** Keeps a game as it now stands, and its result the first time it has one. */
export function keepGame(all, kind, game) {
  const before = all.records[kind];
  let record = before;
  let kept = game;
  if (Object.hasOwn(RULES, kind)) {
    const table = tableOf(kind, game);
    const won = RULES[kind].isWon(table);
    if (won && !game.counted) {
      record = { ...record, won: record.won + 1 };
      kept = { ...game, counted: true };
    }
    if (kind === "golf" && (won || isStuck(kind, table))) record = { ...record, best: Math.min(before.best ?? 35, cardsLeft(table)) };
  } else if (game.result?.match && !all.games[kind]?.result) record = game.result.winner === 0 ? { ...record, won: record.won + 1 } : { ...record, lost: record.lost + 1 };
  return { ...all, games: { ...all.games, [kind]: kept }, records: { ...all.records, [kind]: record } };
}

/** Whether a game has been begun and not yet ended. */
export function isUnderWay(kind, game) {
  if (!game) return false;
  if (!Object.hasOwn(RULES, kind)) return !game.result?.match;
  return game.moves.length > 0 && !RULES[kind].isWon(tableOf(kind, game));
}
