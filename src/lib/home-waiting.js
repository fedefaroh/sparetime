// Where you were: the program on the cabinet door at home, and a few true words about it, read from what is
// saved on this device. It never counts days, scores or time away, and never asks to be come back to. The line has to
// fit the narrowest door, so it's 21 letters at most. The large games are read lightly here, without bringing them in. No React.
import { BULLETIN_KEY, hasNews } from "./bulletin-guest.js";
import { DRAFT_KEY, isStarted, parseDraft } from "./bulletin-draft.js";
import { BLACKOUT_KEY, READY, parseBlackout } from "./blackout-saved.js";
import { keyOf } from "./calendar-days.js";
import { CALENDAR_KEY, notesOn, parseCalendar } from "./calendar-store.js";
import { CHESS_KEY, currentPosition, outcome, parseChess } from "./chess-logic.js";
import { HANGMAN_KEY, isUnderWay, parseHangman } from "./hangman-logic.js";
import { PENALTIES_KEY, nextPlace, parseRecords as parseKicks } from "./penalties-records.js";
import { MOTHLIGHT_RECORDS_KEY, parseRecords as parseFlights } from "./mothlight-records.js";
import { NIGHTS } from "./mothlight-nights.js";
import { NOTES_KEY, isActive, parseNotebook } from "./notes-store.js";
import { DRAWING_KEY, isDrawing } from "./pixel-draw-store.js";
import { SIGNAL_LOG_KEY, parseLog } from "./signal-log.js";
import { SOLVED } from "./signal-case.js";
import { TTT_KEY, boardOf, isOver, parseGame } from "./ttt-logic.js";

export const LONGEST_LINE = 21;
const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const some = (n, one, many = `${one}s`) => `${NUMBERS[n] ?? n} ${n === 1 ? one : many}`;
const isObject = (value) => value !== null && typeof value === "object";
/** Saved text as an object, or {} if it isn't one. */
function open(text) {
  try {
    const value = JSON.parse(text);
    return isObject(value) ? value : {};
  } catch {
    return {};
  }
}
const list = (value) => (Array.isArray(value) ? value : []);
const under = (value) => (isObject(value) ? Object.values(value) : []);

/** Whether something is written for today. */
export const isNoted = (read, today = new Date()) => notesOn(parseCalendar(read(CALENDAR_KEY)) ?? [], keyOf(today)).length > 0;

/** Something of yours that is really unfinished, for each program that can have it: its line, or nothing. */
const waiting = {
  notes(read) {
    const notes = parseNotebook(read(NOTES_KEY))?.notes ?? [];
    return notes.some((note) => isActive(note) && `${note.title}${note.body}`.trim()) && "Your last note.";
  },
  calendar: (read) => isNoted(read) && "A note for today.",
  chess(read) {
    const game = parseChess(read(CHESS_KEY));
    if (!game.moves.length || outcome(game)) return null;
    const yours = game.opponent && currentPosition(game).turn !== game.opponent.side; // `side` is the computer's
    return yours ? "It’s your move." : "Your game’s waiting.";
  },
  mothlight(read) {
    const records = parseFlights(read(MOTHLIGHT_RECORDS_KEY));
    const done = NIGHTS.filter(({ id }) => records[id].finished).length;
    return done < NIGHTS.length && NIGHTS.some(({ id }) => records[id].lights) && "The lanterns are lit.";
  },
  "sports-ground": (read) => nextPlace(parseKicks(read(PENALTIES_KEY))) && "Penalties are next.",
  "signal-room"(read) {
    const { step } = parseLog(read(SIGNAL_LOG_KEY));
    return step > 0 && step < SOLVED && "One case, still open.";
  },
  bulletin(read) {
    if (isStarted(parseDraft(read(DRAFT_KEY)))) return "A pin half written.";
    return hasNews(read(BULLETIN_KEY), Date.now()) && "Something new is up.";
  },
  hangman: (read) => isUnderWay(parseHangman(read(HANGMAN_KEY))) && "A word half found.",
  "tic-tac-toe"(read) {
    const game = parseGame(read(TTT_KEY));
    return game?.moves.length > 0 && !isOver(boardOf(game)) && "A round to finish.";
  },
};

/** How the others were left. These only speak when theirs was the last program open. */
const left = {
  clock: (read) => list(open(read("sparetime.clock")).timers).some((timer) => timer?.status === "running") && "A timer’s running.",
  calculator: (read) => list(open(read("sparetime.calculator")).tape).length > 0 && "Your sums are kept.",
  internet(read) {
    const kept = list(open(read("sparetime.internet")).kept).length;
    return kept > 0 && `${some(kept, "page")} kept.`;
  },
  exchange(read) {
    const trades = list(open(read("sparetime.exchange.account")).trades).filter((trade) => isObject(trade) && isObject(trade.start) && !trade.end).length;
    if (trades) return `${some(trades, "trade")} open.`;
    const { day } = open(read("sparetime.exchange.simulation"));
    return Number.isSafeInteger(day) && day > 1 && day < 1e5 && `Day ${day} on the floor.`;
  },
  "pixel-draw"(read) {
    const drawing = read(DRAWING_KEY) ?? "";
    return isDrawing(drawing) && drawing.includes("1") && "Your drawing’s here.";
  },
  "pattern-maker": (read) => String(open(read("sparetime.patternmaker.v1")).cells ?? "").includes("1") && "Your pattern’s here.",
  "music-box"(read) {
    const punched = list(open(read("sparetime.music-box")).strips).filter((strip) => list(strip?.holes).length).length;
    return punched > 0 && `${some(punched, "strip")} punched.`;
  },
  "sparetime-chat"(read) {
    const { met, person } = open(read("sparetime.chat"));
    return met === true && typeof person?.name === "string" && person.name.length < 17 && `${person.name}’s in.`;
  },
  falcon(read) {
    const best = Number.parseInt(read("sparetime.falcon.high-score") ?? "", 10);
    return best > 0 && best < 1e6 && `Your best is ${best}.`;
  },
  dice: (read) => under(open(read("sparetime.dice.games")).playing).some((game) => isObject(game) && game.over === false) && "A game half played.",
  cards(read) {
    const { games } = open(read("sparetime.cards"));
    return under(games).some((game) => isObject(game) && (Array.isArray(game.moves) ? game.moves.length > 0 && game.counted !== true : !game.result?.match)) && "The cards are dealt.";
  },
  lamplight(read) {
    const lit = under(open(read("sparetime.lamplight")).houses).filter((house) => house?.lit === true).length;
    return lit > 0 && `${some(lit, "house")} lit.`;
  },
  "night-post": (read) => under(open(read("sparetime.night-post")).nights).some((night) => night?.done === false && (under(night.placed).length || under(night.back).length)) && "Letters half sorted.",
  windowsill(read) {
    const { pots } = open(read("sparetime.windowsill"));
    const growing = list(pots).filter(isObject).length;
    return growing > 0 && `${some(growing, "pot")} growing.`;
  },
  "night-drive": (read) => open(read("sparetime.night-drive.left")).version === 1 && "Your car’s parked.",
  "high-street"(read) {
    const { game } = open(read("sparetime.high-street"));
    if (!list(game?.seats).length || game.over) return null;
    return game.seats[game.turn]?.person === true && game.stage === "roll" ? "Your roll." : "The street’s open.";
  },
  blackout(read) {
    const { lit } = parseBlackout(read(BLACKOUT_KEY));
    return lit.length > 0 && (lit.length === READY.length ? "Every light is on." : `${some(lit.length, "place")} lit.`);
  },
  plot(read) {
    // The whole field is in there, so it's only looked at, not opened.
    const saved = read("sparetime.plot") ?? "", day = /"survive":\{"cells":"[^"]*","day":(\d{1,5})\b/.exec(saved)?.[1];
    return day !== undefined ? `Day ${Number(day) + 1}.` : /"day":\d/.test(saved) && "The gate’s open.";
  },
  radio: (read) => read("sparetime.radio") !== null && "On your last station.",
};

// What suits each part of the day comes first.
const ORDER = {
  morning: ["calendar", "notes", "chess", "sports-ground", "tic-tac-toe", "hangman", "mothlight", "signal-room", "bulletin"],
  day: ["calendar", "chess", "sports-ground", "notes", "tic-tac-toe", "hangman", "mothlight", "signal-room", "bulletin"],
  evening: ["calendar", "mothlight", "sports-ground", "chess", "signal-room", "tic-tac-toe", "hangman", "notes", "bulletin"],
  night: ["calendar", "signal-room", "mothlight", "notes", "chess", "tic-tac-toe", "hangman", "sports-ground", "bulletin"],
};

/**
 * { program, line } for the last program opened (`lastId`) if it's among the `programs` shown, else the first with
 * something waiting, else null. `line` is empty when there's nothing to say about it. `read` returns the saved text of a key.
 */
export function whatIsWaiting(part, programs, read, lastId = null) {
  const last = programs.find((shown) => shown.id === lastId && shown.category !== "system");
  if (last) return { program: last, line: (waiting[lastId]?.(read) || left[lastId]?.(read)) || "" };
  for (const id of ORDER[part]) {
    const program = programs.find((shown) => shown.id === id);
    const line = program && waiting[id](read);
    if (line) return { program, line };
  }
  return null;
}
