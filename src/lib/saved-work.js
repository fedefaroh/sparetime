// "Your work" in Settings: what is really saved on this device, program by program,
// in plain words. Reads only. A program that has saved nothing of the person's is left
// out, even when it has stored its starting state. No React.
import { BLACKOUT_KEY, parseBlackout } from "./blackout-saved.js";
import { BULLETIN_KEY, parseGuest } from "./bulletin-guest.js";
import { DRAFT_KEY, isStarted, parseDraft } from "./bulletin-draft.js";
import { CALCULATOR_KEY, parseDesk } from "./calculator-desk.js";
import { CALENDAR_KEY, countDays, parseCalendar } from "./calendar-store.js";
import { CHESS_KEY, outcome, parseChess } from "./chess-logic.js";
import { CHESS_RECORDS_KEY, parseRecords as parseChessRecords } from "./chess-records.js";
import { CLOCK_KEY, parseClock } from "./clock-core.js";
import { CARDS_KEY, isUnderWay as isCardsUnderWay, parseCards } from "./cards-saved.js";
import { GAMES_KEY, parseGames } from "./dice-games.js";
import { HOUSES } from "./lamplight-houses.js";
import { CHAT_KEY, parseChat } from "./chat-saved.js";
import { MUSIC_BOX_KEY, parseBox } from "./music-box-saved.js";
import { NIGHT_DRIVE_ATTEMPTS_KEY, parseAttempts } from "./night-drive-attempts.js";
import { NIGHT_DRIVE_BENCH_KEY, parseGarage, onBench, parseBench } from "./night-drive-bench.js";
import { NIGHT_DRIVE_GARAGE_KEY } from "./night-drive-garage.js";
import { NIGHT_DRIVE_PRINTS_KEY, parsePrints } from "./night-drive-prints.js";
import { NIGHT_DRIVE_NIGHTS_KEY, parseNights } from "./night-drive-nights.js";
import { NIGHT_DRIVE_ROADS_KEY, NIGHT_DRIVE_TABLE_KEY, parseRoads, roads } from "./night-drive-table.js";
import { NIGHT_DRIVE_KEY, hasTime, parseDrives } from "./night-drive-saved.js";
import { NIGHT_DRIVE_SHIFT_KEY, doneCount as jobsDone, parseShift } from "./night-drive-shift.js";
import { WINDOWSILL_KEY, parseSill } from "./windowsill.js";
import { NIGHT_POST_KEY, doneCount, isSorted, isStarted as isUnderway, nightOf, parsePost } from "./night-post-saved.js";
import { NIGHTS as POST_NIGHTS } from "./night-post-letters.js";
import { LAMPLIGHT_KEY, isBegun, litCount, parseValley } from "./lamplight-saved.js";
import { DICE_KEY, parseDice } from "./dice-logic.js";
import { cleanAccount } from "./exchange-account.js";
import { ACCOUNT_KEY } from "./exchange-account-saved.js";
import { FLOOR_KEY, cleanFloor } from "./exchange-floor-saved.js";
import { normalizeSimulation } from "./exchange-simulation.js";
import { HANGMAN_KEY, isUnderWay, parseHangman } from "./hangman-logic.js";
import { INTERNET_KEY, parseInternet } from "./internet-store.js";
import { PENALTIES_KEY, isDone, parseRecords as parseKicks } from "./penalties-records.js";
import { CHAPTERS } from "./penalties-chapters.js";
import { PROGRAM_META, programEntry } from "./machine.js";
import { MOTHLIGHT_RECORDS_KEY, parseRecords as parseFlights } from "./mothlight-records.js";
import { NIGHTS } from "./mothlight-nights.js";
import { NOTES_KEY, isActive, parseNotebook } from "./notes-store.js";
import { isPeggedPattern, parsePattern } from "./pattern-store.js";
import { parseLine } from "./pegged.js";
import { isDrawing } from "./pixel-draw-store.js";
import { PLOT_KEY, parsePlot } from "./plot-saved.js";
import { ROUNDHOUSE_KEY, parseRecords as parseFights } from "./roundhouse-records.js";
import { SAVED_DATA } from "./saved-data.js";
import { CASE, SOLVED } from "./signal-case.js";
import { SIGNAL_LOG_KEY, parseLog } from "./signal-log.js";
import { HIGH_STREET_KEY, isUnderWay as isStreetUnderWay, parseStreet } from "./high-street-saved.js";
import { SPORTS_GROUND_KEY, matchesPlayed, parseSports } from "./sports-ground-saved.js";
import { TTT_KEY, boardOf, isOver, parseGame } from "./ttt-logic.js";

export const UNREADABLE = "Something saved here can’t be read. It is kept as it is.";
const some = (number, one, many) => `${number} ${number === 1 ? one : many}`;
const anyAbove0 = (rows) => rows.some((row) => Object.values(row).some((value) => value > 0));
const both = (...parts) => {
  const line = parts.filter(Boolean).join(" and ");
  return line && line[0].toUpperCase() + line.slice(1);
};
const json = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const onLine = (raw, isPiece) => (raw === null ? [] : parseLine(raw, isPiece));

const LINES = {
  notes(read) {
    const raw = read(NOTES_KEY);
    if (raw === null) return "";
    const { notes, journals } = parseNotebook(raw) ?? {};
    if (!notes) return UNREADABLE;
    const written = notes.filter((note) => `${note.title}${note.body}`.trim());
    const active = written.filter(isActive).length;
    const deleted = written.length - active;
    return both([active > 0 && some(active, "note", "notes"), journals.length > 0 && some(journals.length, "journal", "journals")].filter(Boolean).join(", "), deleted > 0 && `${deleted} in Recently Deleted`);
  },
  calendar(read) {
    const raw = read(CALENDAR_KEY);
    if (raw === null) return "";
    const notes = parseCalendar(raw);
    if (!notes) return UNREADABLE;
    const days = Object.keys(countDays(notes)).length;
    return days ? `${some(notes.length, "note", "notes")} on ${some(days, "day", "days")}` : "";
  },
  clock(read) {
    const { places, alarms, timers, stopwatch } = parseClock(read(CLOCK_KEY));
    const parts = [
      places.length && some(places.length, "place", "places"),
      alarms.length && some(alarms.length, "alarm", "alarms"),
      timers.length && some(timers.length, "timer", "timers"),
      stopwatch.status !== "idle" && "your stopwatch",
    ].filter(Boolean);
    return both(parts.slice(0, -1).join(", "), parts.at(-1));
  },
  internet(read) {
    const { kept, been } = parseInternet(read(INTERNET_KEY));
    return both(kept.length > 0 && some(kept.length, "page kept", "pages kept"), been.length > 0 && `${been.length} read`);
  },
  "pixel-draw"(read) {
    const raw = read(SAVED_DATA["pixel-draw"].keys[0]);
    const pegs = onLine(read(SAVED_DATA["pixel-draw"].keys[1]), isDrawing);
    if (!pegs || (raw !== null && !isDrawing(raw))) return UNREADABLE;
    return both(raw?.includes("1") && "your drawing", pegs.length > 0 && `${pegs.length} on the line`);
  },
  "pattern-maker"(read) {
    const raw = read(SAVED_DATA["pattern-maker"].keys[0]);
    const pegs = onLine(read(SAVED_DATA["pattern-maker"].keys[1]), isPeggedPattern);
    const pattern = raw === null ? { cells: "" } : parsePattern(raw);
    if (!pegs || !pattern) return UNREADABLE;
    return both(pattern.cells.includes("1") && "your pattern", pegs.length > 0 && `${pegs.length} on the line`);
  },
  "tic-tac-toe"(read) {
    const game = parseGame(read(TTT_KEY));
    if (!game) return "";
    return both(game.moves.length > 0 && !isOver(boardOf(game)) && "a round in progress", anyAbove0(Object.values(game.scores)) && "your scores");
  },
  chess(read) {
    const game = parseChess(read(CHESS_KEY));
    return both(
      game.moves.length > 0 && !outcome(game) && "a game in progress",
      anyAbove0(Object.values(parseChessRecords(read(CHESS_RECORDS_KEY)))) && "your results",
    );
  },
  falcon: (read) => (Number.parseInt(read(SAVED_DATA.falcon.keys[0]), 10) > 0 ? "Your best flight" : ""),
  hangman(read) {
    const game = parseHangman(read(HANGMAN_KEY));
    return both(isUnderWay(game) && "a word you’re on", game.wins + game.losses > 0 && "the words you’ve found");
  },
  calculator(read) {
    const { tape, memory } = parseDesk(read(CALCULATOR_KEY));
    return both(tape.length > 0 && `${some(tape.length, "sum", "sums")} on the tape`, memory !== null && "a number in memory");
  },
  cards(read) {
    const { games, records } = parseCards(read(CARDS_KEY));
    const open = Object.entries(games).filter(([kind, game]) => isCardsUnderWay(kind, game)).length;
    const results = Object.values(records).some(({ won = 0, lost = 0, best = null }) => won + lost > 0 || best !== null);
    return both(open > 0 && some(open, "game in progress", "games in progress"), results && "your results");
  },
  "night-drive"(read) {
    const built = onBench(parseBench(read(NIGHT_DRIVE_BENCH_KEY)), parseGarage(read(NIGHT_DRIVE_GARAGE_KEY))).length;
    const times = hasTime(parseDrives(read(NIGHT_DRIVE_KEY))) ? "your best times" : parseAttempts(read(NIGHT_DRIVE_ATTEMPTS_KEY)).length > 0 && "your times";
    const kept = parseNights(read(NIGHT_DRIVE_NIGHTS_KEY)).length;
    const prints = parsePrints(read(NIGHT_DRIVE_PRINTS_KEY)).length;
    const made = roads.all(roads.parse(read(NIGHT_DRIVE_TABLE_KEY)), parseRoads(read(NIGHT_DRIVE_ROADS_KEY))).length;
    const jobs = jobsDone(parseShift(read(NIGHT_DRIVE_SHIFT_KEY)));
    const mine = [jobs > 0 && `${some(jobs, "job", "jobs")} done`, made > 0 && `${some(made, "road", "roads")} you made`, built > 0 && `${some(built, "car", "cars")} you built`, prints > 0 && some(prints, "photograph", "photographs"), kept > 0 && `${some(kept, "night", "nights")} you kept`].filter(Boolean);
    const all = [times, ...mine].filter(Boolean);
    return all.length > 2 ? both(all.slice(0, -1).join(", "), all.at(-1)) : both(...all);
  },
  "high-street"(read) {
    const { game, played, lasted } = parseStreet(read(HIGH_STREET_KEY));
    const finished = played + lasted;
    return both(isStreetUnderWay(game) && "a street in progress", finished > 0 && `${some(finished, "street", "streets")} finished`);
  },
  blackout(read) {
    const { lit, mornings, dead, last } = parseBlackout(read(BLACKOUT_KEY));
    return both(lit.length > 0 && `${some(lit.length, "place", "places")} with the lights back on`, mornings + dead > 0 && `${some(mornings + dead, "morning", "mornings")} seen`, last > 0 && `the last one up ${some(last, "time", "times")}`);
  },
  plot(read) {
    const { plot, survive, create, broken } = parsePlot(read(PLOT_KEY));
    if (!plot && !survive && !create) return broken ? UNREADABLE : "";
    return both(plot && "Your plot, as you left it", survive && `day ${survive.day + 1} of Survival`, create && "your Creative land");
  },
  "sports-ground"(read) {
    const matches = matchesPlayed(parseSports(read(SPORTS_GROUND_KEY)));
    const kicks = parseKicks(read(PENALTIES_KEY));
    const places = CHAPTERS.filter(({ id }) => isDone(kicks, id)).length;
    return both(matches > 0 && `${some(matches, "match", "matches")} played`, places > 0 && `${some(places, "place", "places")} finished in penalties`) || (kicks.extra ? "Your best in extra time" : "");
  },
  windowsill(read) {
    const { pots, pressed, given } = parseSill(read(WINDOWSILL_KEY));
    // The geranium that came with the sill counts once it's been watered.
    const growing = pots.filter((pot) => pot?.watered).length;
    if (growing) return some(growing, "plant", "plants");
    return pressed.length || given.length ? "Your book" : "";
  },
  "sparetime-chat"(read) {
    const { met, person, talks } = parseChat(read(CHAT_KEY));
    const had = talks.filter(({ lines }) => lines.length).length;
    return met ? both(person.name, had > 0 && some(had, "talk", "talks")) : "";
  },
  "music-box"(read) {
    const { length } = parseBox(read(MUSIC_BOX_KEY)).strips;
    return length ? some(length, "strip", "strips") : "";
  },
  "night-post"(read) {
    const post = parsePost(read(NIGHT_POST_KEY));
    const done = doneCount(post);
    const begun = POST_NIGHTS.filter((night) => isUnderway(nightOf(post, night.id)) && !isSorted(night, nightOf(post, night.id))).length;
    return both(done > 0 && `${some(done, "night", "nights")} sorted`, begun > 0 && `${done ? `${begun}` : some(begun, "night", "nights")} begun`);
  },
  lamplight(read) {
    const valley = parseValley(read(LAMPLIGHT_KEY));
    const [lit, begun] = [litCount(valley), HOUSES.filter((house) => isBegun(valley, house)).length];
    return both(lit > 0 && `${some(lit, "house", "houses")} lit`, begun > 0 && `${lit ? `${begun}` : some(begun, "house", "houses")} begun`);
  },
  dice(read) {
    const { playing, records } = parseGames(read(GAMES_KEY));
    const open = Object.values(playing).filter((game) => game && !game.over).length;
    const results = Object.values(records).some(({ best, wins, losses }) => best !== null || wins + losses > 0);
    return both([parseDice(read(DICE_KEY)).rolls.length > 0 && "your latest rolls", open > 0 && some(open, "game in progress", "games in progress")].filter(Boolean).join(", "), results && "your results");
  },
  roundhouse: (read) => (anyAbove0(Object.values(parseFights(read(ROUNDHOUSE_KEY)).fighters)) ? "Your fighters’ records" : ""),
  mothlight(read) {
    const records = parseFlights(read(MOTHLIGHT_RECORDS_KEY));
    const finished = NIGHTS.filter(({ id }) => records[id].finished).length;
    if (finished) return `${some(finished, "night", "nights")} finished`;
    return Object.values(records).some(({ lights }) => lights > 0) ? "Your best flights" : "";
  },
  "signal-room"(read) {
    const { step } = parseLog(read(SIGNAL_LOG_KEY));
    if (step === SOLVED) return `${CASE.title}, solved`;
    return step > 0 ? `Your place in ${CASE.title}` : "";
  },
  bulletin(read) {
    const posts = parseGuest(read(BULLETIN_KEY)).BulletinPost.length;
    return both(posts > 0 && some(posts, "pin", "pins"), isStarted(parseDraft(read(DRAFT_KEY))) && "one you haven’t finished");
  },
  exchange(read) {
    const market = json(read(SAVED_DATA.exchange.keys[0]));
    const { day, transactions, watchlist } = normalizeSimulation(market ?? {}), account = cleanAccount(json(read(ACCOUNT_KEY))), { watching, drawings } = cleanFloor(json(read(FLOOR_KEY)));
    const kept = [account && "your trading account", (watching.length || Object.keys(drawings).length) && "your charts", market && (day > 1 || transactions.length || watchlist.length) && `the valley’s market, on day ${day}`].filter(Boolean);
    const line = kept.length > 2 ? `${kept[0]}, ${kept[1]} and ${kept[2]}` : kept.join(" and ");
    return line.replace(/^./, (letter) => letter.toUpperCase());
  },
};

/**
 * [{ program, line }] for every program holding something of the person's, in the
 * library's order, whether or not the program is still installed. `read` returns the
 * saved text of a key or null; `keys` are all the keys this browser holds.
 */
export function savedWork(read, keys = []) {
  return PROGRAM_META.filter(({ id }) => Object.hasOwn(LINES, id)).flatMap(({ id }) => {
    const { backups } = SAVED_DATA[id];
    const aside = backups && keys.some((key) => key.startsWith(backups)) ? "An older copy that couldn’t be read is kept too." : "";
    const line = LINES[id](read);
    const ended = line && aside && !line.endsWith(".") ? `${line}.` : line;
    const text = [ended, aside].filter(Boolean).join(" ");
    return text ? [{ program: programEntry(id), line: text }] : [];
  });
}
