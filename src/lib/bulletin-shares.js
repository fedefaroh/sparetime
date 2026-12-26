// What this device's programs have that could be shared on Bulletin, read from what each has
// saved. Nothing leaves until the person picks it, looks it over and posts it. No React.
import { SHARED_TEXT, SHARED_TITLE, lengthOf } from "./bulletin.js";
import { CHESS_RECORDS_KEY, parseRecords as parseChess } from "./chess-records.js";
import { LEVEL_NAMES } from "./chess-logic.js";
import { CHAPTERS } from "./lastkick-chapters.js";
import { LASTKICK_RECORDS_KEY, isDone, parseRecords as parseKicks } from "./lastkick-records.js";
import { NIGHTS } from "./mothlight-nights.js";
import { MOTHLIGHT_RECORDS_KEY, parseRecords as parseFlights } from "./mothlight-records.js";
import { NOTES_KEY, isActive, parseNotebook } from "./notes-store.js";
import { STATIONS } from "./radio-stations.js";
import { FIGHTERS } from "./roundhouse-engine.js";
import { ROUNDHOUSE_KEY, parseRecords as parseFights } from "./roundhouse-records.js";
import { CASE, SOLVED } from "./signal-case.js";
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
    const { wins, best } = json(read("sparetime.hangman.stats")) ?? {};
    return [Number.isSafeInteger(best) && best > 1 && `${best} words found in a row`, Number.isSafeInteger(wins) && wins > 0 && `${some(wins, "word", "words")} found`].filter(Boolean);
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
  "last-kick"(read) {
    const records = parseKicks(read(LASTKICK_RECORDS_KEY));
    return CHAPTERS.filter(({ id }) => isDone(records, id)).reverse().map(({ name }) => `Finished ${name}`);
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

/** [{ id, items: [{ label, share }] }] for each of the `programs` that has something to share. */
export function shareables(read, programs) {
  return programs.flatMap((id) => {
    let items = [];
    if (id === "radio") items = STATIONS.map((station) => ({ label: station.name, share: { kind: "radio", id: station.id, title: "", text: "" } }));
    else if (id === "notes") items = notes(read);
    else if (Object.hasOwn(RESULTS, id)) items = RESULTS[id](read).map((line) => ({ label: line, share: { kind: "result", id, title: line, text: "" } }));
    return items.length ? [{ id, items }] : [];
  });
}
