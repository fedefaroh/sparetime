// The one quiet line at home: something of yours that is really waiting, read from what
// is saved on this device. Nothing saved means nothing is said. It never counts days,
// scores or time away. No React.
import { BULLETIN_KEY, hasNews } from "./bulletin-guest.js";
import { DRAFT_KEY, isStarted, parseDraft } from "./bulletin-draft.js";
import { keyOf } from "./calendar-days.js";
import { CALENDAR_KEY, notesOn, parseCalendar } from "./calendar-store.js";
import { CHESS_KEY, currentPosition, outcome, parseChess } from "./chess-logic.js";
import { HANGMAN_KEY, isUnderWay, parseHangman } from "./hangman-logic.js";
import { LASTKICK_RECORDS_KEY, isDone, parseRecords as parseKicks } from "./lastkick-records.js";
import { CHAPTERS } from "./lastkick-chapters.js";
import { MOTHLIGHT_RECORDS_KEY, parseRecords as parseFlights } from "./mothlight-records.js";
import { NIGHTS } from "./mothlight-nights.js";
import { NOTES_KEY, isActive, parseNotebook } from "./notes-store.js";
import { SIGNAL_LOG_KEY, parseLog } from "./signal-log.js";
import { CASE, SOLVED } from "./signal-case.js";
import { TTT_KEY, boardOf, isOver, parseGame } from "./ttt-logic.js";

const waiting = {
  notes(read) {
    const notes = parseNotebook(read(NOTES_KEY))?.notes ?? [];
    return notes.some((note) => isActive(note) && `${note.title}${note.body}`.trim()) && { line: "Your last note is where you left it.", action: "Read it" };
  },
  calendar(read) {
    return notesOn(parseCalendar(read(CALENDAR_KEY)) ?? [], keyOf(new Date())).length > 0 && { line: "You wrote something for today.", action: "Read it" };
  },
  chess(read) {
    const game = parseChess(read(CHESS_KEY));
    if (!game.moves.length || outcome(game)) return null;
    const yours = game.opponent && currentPosition(game).turn !== game.opponent.side; // `side` is the computer's
    return { line: `Your chess game is waiting.${yours ? " It’s your move." : ""}`, action: "Carry on" };
  },
  mothlight(read) {
    const records = parseFlights(read(MOTHLIGHT_RECORDS_KEY));
    const done = NIGHTS.filter(({ id }) => records[id].finished).length;
    if (done === NIGHTS.length || !NIGHTS.some(({ id }) => records[id].lights)) return null;
    return { line: "The lanterns are still lit in Mothlight.", action: "Carry on" };
  },
  "last-kick"(read) {
    const records = parseKicks(read(LASTKICK_RECORDS_KEY));
    const next = CHAPTERS.find(({ id }) => !isDone(records, id));
    if (!next || next === CHAPTERS[0]) return null;
    return { line: `${next.name} is next in Last Kick.`, action: "Carry on" };
  },
  "signal-room"(read) {
    const { step } = parseLog(read(SIGNAL_LOG_KEY));
    return step > 0 && step < SOLVED && { line: `${CASE.title} isn’t solved yet in Signal Room.`, action: "Carry on" };
  },
  bulletin(read) {
    if (isStarted(parseDraft(read(DRAFT_KEY)))) return { line: "A pin you started is still on your desk.", action: "Finish it" };
    return hasNews(read(BULLETIN_KEY), Date.now()) && { line: "There’s something new on the board.", action: "Take a look" };
  },
  hangman(read) {
    return isUnderWay(parseHangman(read(HANGMAN_KEY))) && { line: "You’re halfway through a word in Hangman.", action: "Finish it" };
  },
  "tic-tac-toe"(read) {
    const game = parseGame(read(TTT_KEY));
    return game?.moves.length > 0 && !isOver(boardOf(game)) && { line: "Your round of Tic-Tac-Toe isn’t finished.", action: "Finish it" };
  },
};

// What suits each part of the day comes first.
const ORDER = {
  morning: ["calendar", "notes", "chess", "last-kick", "tic-tac-toe", "hangman", "mothlight", "signal-room", "bulletin"],
  day: ["calendar", "chess", "last-kick", "notes", "tic-tac-toe", "hangman", "mothlight", "signal-room", "bulletin"],
  evening: ["calendar", "mothlight", "last-kick", "chess", "signal-room", "tic-tac-toe", "hangman", "notes", "bulletin"],
  night: ["calendar", "signal-room", "mothlight", "notes", "chess", "tic-tac-toe", "hangman", "last-kick", "bulletin"],
};

/**
 * { program, line, action } for the first thing waiting among the `programs` shown, else
 * the last program opened (`lastId`), else null. `read` returns the saved text of a key.
 */
export function whatIsWaiting(part, programs, read, lastId = null) {
  for (const id of ORDER[part]) {
    const program = programs.find((shown) => shown.id === id);
    const found = program && waiting[id](read);
    if (found) return { program, ...found };
  }
  const last = programs.find((shown) => shown.id === lastId && shown.category !== "system");
  return last ? { program: last, line: `You were last in ${last.name}.`, action: "Open it" } : null;
}
