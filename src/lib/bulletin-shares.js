// What this device's programs have that could be shared on Bulletin, read from what each has
// saved. Nothing leaves until the person picks it, looks it over and posts it. No React.
import { SHARED_TEXT, SHARED_TITLE, lengthOf } from "./bulletin.js";
import { CHESS_RECORDS_KEY, parseRecords as parseChess } from "./chess-records.js";
import { LEVEL_NAMES } from "./chess-logic.js";
import { CARDS_KEY, GAMES as CARD_GAMES, parseCards } from "./cards-saved.js";
import { NIGHT_POST_KEY, doneCount, parsePost } from "./night-post-saved.js";
import { LAMPLIGHT_KEY, litCount, parseValley } from "./lamplight-saved.js";
import { DICE_KEY, parseDice, total } from "./dice-logic.js";
import { accountValue, normalizeSimulation } from "./exchange-simulation.js";
import { HANGMAN_KEY, boxesDone, parseHangman } from "./hangman-logic.js";
import { PAGES, LISTED } from "./internet-pages.js";
import { CHAPTERS } from "./penalties-chapters.js";
import { PENALTIES_KEY, isDone, parseRecords as parseKicks } from "./penalties-records.js";
import { NIGHTS } from "./mothlight-nights.js";
import { MOTHLIGHT_RECORDS_KEY, parseRecords as parseFlights } from "./mothlight-records.js";
import { NOTES_KEY, isActive, parseNotebook } from "./notes-store.js";
import { STATIONS } from "./radio-stations.js";
import { FIGHTERS } from "./roundhouse-engine.js";
import { ROUNDHOUSE_KEY, parseRecords as parseFights } from "./roundhouse-records.js";
import { CASE, SOLVED } from "./signal-case.js";
import { patternPixels } from "./pattern-math.js";
import { parsePattern } from "./pattern-store.js";
import { isDrawing } from "./pixel-draw-store.js";
import { SIGNAL_LOG_KEY, parseLog } from "./signal-log.js";
import { LEVELS as TTT_LEVELS, TTT_KEY, parseGame } from "./ttt-logic.js";

const some = (number, one, many) => `${number.toLocaleString("en-US")} ${number === 1 ? one : many}`;
const json = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/** Each game's results as lines, best or latest first. */
const RESULTS = {
  falcon(read) {
    const best = Number.parseInt(read("sparetime.falcon.high-score"), 10);
    return best > 0 ? [`Best flight: ${best.toLocaleString("en-US")}`] : [];
  },
  hangman(read) {
    const game = parseHangman(read(HANGMAN_KEY));
    return [...boxesDone(game).map(({ name }) => `Every word found in the box “${name}”`), game.wins > 0 && `${some(game.wins, "word", "words")} found`].filter(Boolean);
  },
  chess(read) {
    const records = parseChess(read(CHESS_RECORDS_KEY));
    return Object.keys(records).reverse().filter((level) => records[level].wins).map((level) => `Beat the computer on ${LEVEL_NAMES[level]}${records[level].wins > 1 ? `, ${records[level].wins} times` : ""}`);
  },
  "tic-tac-toe"(read) {
    const scores = parseGame(read(TTT_KEY))?.scores ?? {};
    return Object.keys(TTT_LEVELS).reverse().filter((level) => scores[level]?.X).map((level) => `${some(scores[level].X, "round", "rounds")} won on ${TTT_LEVELS[level]}`);
  },
  roundhouse(read) {
    const { fighters } = parseFights(read(ROUNDHOUSE_KEY));
    return FIGHTERS.flatMap(({ id, name }) => [fighters[id].runs > 0 && `Five in a row with ${name}`, fighters[id].wins > 0 && `${some(fighters[id].wins, "win", "wins")} with ${name}`].filter(Boolean));
  },
  mothlight(read) {
    const records = parseFlights(read(MOTHLIGHT_RECORDS_KEY));
    return NIGHTS.filter(({ id }) => records[id].finished).reverse().map(({ name }) => `Every light found in ${name}`);
  },
  "sports-ground"(read) {
    const records = parseKicks(read(PENALTIES_KEY));
    return CHAPTERS.filter(({ id }) => isDone(records, id)).reverse().map(({ name }) => `Penalties: finished ${name.replace("The", "the")}`);
  },
  cards(read) {
    const { records } = parseCards(read(CARDS_KEY));
    const { best } = records.golf;
    return [...Object.keys(records).filter((kind) => kind !== "golf" && records[kind].won > 0).map((kind) => `Won ${records[kind].won} ${records[kind].won === 1 ? "game" : "games"} of ${CARD_GAMES[kind]}`), ...(best === null ? [] : [best === 0 ? "Cleared a round of Golf" : `Golf, ${best} left`])];
  },
  "night-post"(read) {
    const done = doneCount(parsePost(read(NIGHT_POST_KEY)));
    return done ? [`Sorted ${done} ${done === 1 ? "night" : "nights"} of post`] : [];
  },
  lamplight(read) {
    const lit = litCount(parseValley(read(LAMPLIGHT_KEY)));
    return lit ? [`Lit ${lit} ${lit === 1 ? "house" : "houses"} in the valley`] : [];
  },
  dice(read) {
    return parseDice(read(DICE_KEY)).rolls.slice(0, 5).map((roll) => `Rolled ${roll.join(", ")}${roll.length > 1 ? `. That’s ${total(roll)}` : ""}`);
  },
  exchange(read) {
    const market = json(read("sparetime.exchange.simulation"));
    if (!market) return [];
    const state = normalizeSimulation(market);
    return state.day > 1 ? [`Day ${state.day}, worth $${Math.round(accountValue(state)).toLocaleString("en-US")}`] : [];
  },
  "signal-room": (read) => (parseLog(read(SIGNAL_LOG_KEY)).step === SOLVED ? [`Solved ${CASE.title}`] : []),
};
export const RESULT_IDS = Object.keys(RESULTS);

const cut = (text, most) => (lengthOf(text) > most ? `${[...text].slice(0, most - 1).join("").trimEnd()}…` : text);
function notes(read) {
  const kept = (parseNotebook(read(NOTES_KEY))?.notes ?? []).filter((note) => isActive(note) && `${note.title}${note.body}`.trim());
  return kept.sort((a, b) => b.updatedAt - a.updatedAt).map(({ title, body }) => {
    const words = body.trim();
    const name = title.trim() || words.split("\n")[0];
    return { label: cut(name, 60), share: { kind: "note", id: "note", title: cut(title.trim(), SHARED_TITLE), text: cut(words, SHARED_TEXT) } };
  });
}

/** 1,024 cells as 256 hex digits. */
export const packed = (cells) => Array.from({ length: 256 }, (_, i) => Number.parseInt([0, 1, 2, 3].map((k) => cells[i * 4 + k]).join(""), 2).toString(16)).join("");
/** Back to 1,024 cells of 0 or 1. */
export const unpacked = (text) => [...text].flatMap((digit) => [...Number.parseInt(digit, 16).toString(2).padStart(4, "0")].map(Number));
const MADE = {
  "pixel-draw"(read) {
    const cells = read("sparetime.pixeldraw.v1");
    return isDrawing(cells ?? "") && cells.includes("1") ? [{ label: "Your drawing", cells }] : [];
  },
  "pattern-maker"(read) {
    const pattern = parsePattern(read("sparetime.patternmaker.v1"));
    return pattern?.cells.includes("1") ? [{ label: "Your pattern", cells: patternPixels([...pattern.cells].map(Number), pattern.mode) }] : [];
  },
};

/** [{ id, items: [{ label, share }] }] for each of the `programs` that has something to share. */
export function shareables(read, programs) {
  return programs.flatMap((id) => {
    let items = [];
    if (id === "radio") items = STATIONS.map((station) => ({ label: station.name, share: { kind: "radio", id: station.id, title: "", text: "" } }));
    else if (id === "notes") items = notes(read);
    else if (id === "internet") items = LISTED.map((page) => ({ label: PAGES[page].title, share: { kind: "article", id: page, title: "", text: "" } }));
    else if (Object.hasOwn(MADE, id)) items = MADE[id](read).map(({ label, cells }) => ({ label, share: { kind: "drawing", id, title: "", text: packed(cells) } }));
    else if (Object.hasOwn(RESULTS, id)) items = RESULTS[id](read).map((line) => ({ label: line, share: { kind: "result", id, title: line, text: "" } }));
    return items.length ? [{ id, items }] : [];
  });
}
