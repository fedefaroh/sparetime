// What each app keeps on this device. Uninstalling never touches it; deleting it
// is a separate choice on the app's store page. An app missing here saves nothing.
import { BLACKOUT_KEY, forgetNight } from "./blackout-saved.js";
import { CALCULATOR_KEY } from "./calculator-desk.js";
import { ASIDE_PREFIX, CALENDAR_KEY, forgetCalendar } from "./calendar-store.js";
import { CLOCK_KEY } from "./clock-core.js";
import { forgetClock } from "./clock-store.js";
import { EXCHANGE_KEY } from "./exchange-simulation.js";
import { ACCOUNT_KEY, forgetAccount } from "./exchange-account-saved.js";
import { FLOOR_KEY, forgetFloor } from "./exchange-floor-saved.js";
import { forgetExchange } from "./exchange-store.js";
import { HANGMAN_KEY } from "./hangman-logic.js";
import { forgetHangman } from "./hangman-store.js";
import { forgetInternet, INTERNET_KEY } from "./internet-store.js";
import { forgetNotes, NOTES_KEY } from "./notes-store.js";
import { forgetPattern } from "./pattern-store.js";
import { forgetDrawing } from "./pixel-draw-store.js";
import { PLOT_ASIDE, PLOT_KEY } from "./plot-saved.js";
import { forgetSports } from "./sports-ground-saved.js";

// keys: exact storage keys. backups: prefixes of the copies kept when saved data
// could not be read. later: keys an older backup may not have, so one without them leaves
// them alone. forget: drops the copy a store still holds in memory.
export const SAVED_DATA = {
  notes: { keys: [NOTES_KEY], backups: "sparetime.notes.backup.", forget: forgetNotes },
  calendar: { keys: [CALENDAR_KEY], backups: ASIDE_PREFIX, forget: forgetCalendar },
  clock: { keys: [CLOCK_KEY], forget: forgetClock },
  calculator: { keys: [CALCULATOR_KEY] },
  internet: { keys: [INTERNET_KEY], forget: forgetInternet },
  "pixel-draw": { keys: ["sparetime.pixeldraw.v1", "sparetime.pixeldraw.line"], later: ["sparetime.pixeldraw.line"], backups: "sparetime.pixeldraw.v1.backup.", forget: forgetDrawing },
  "pattern-maker": { keys: ["sparetime.patternmaker.v1", "sparetime.patternmaker.line"], later: ["sparetime.patternmaker.line"], backups: "sparetime.patternmaker.v1.backup.", forget: forgetPattern },
  "tic-tac-toe": { keys: ["sparetime.tictactoe"] },
  falcon: { keys: ["sparetime.falcon.high-score"] },
  hangman: { keys: [HANGMAN_KEY], forget: forgetHangman },
  dice: { keys: ["sparetime.dice", "sparetime.dice.games"] },
  cards: { keys: ["sparetime.cards"] },
  lamplight: { keys: ["sparetime.lamplight"] },
  "music-box": { keys: ["sparetime.music-box"] },
  windowsill: { keys: ["sparetime.windowsill"] },
  "night-drive": { keys: ["sparetime.night-drive", "sparetime.night-drive.ghosts", "sparetime.night-drive.match", "sparetime.night-drive.attempts", "sparetime.night-drive.garage", "sparetime.night-drive.bench", "sparetime.night-drive.roads", "sparetime.night-drive.table", "sparetime.night-drive.nights", "sparetime.night-drive.left", "sparetime.night-drive.shift", "sparetime.night-drive.photographs"] },
  "night-post": { keys: ["sparetime.night-post"] },
  "high-street": { keys: ["sparetime.high-street"] },
  plot: { keys: [PLOT_KEY], backups: PLOT_ASIDE },
  blackout: { keys: [BLACKOUT_KEY], forget: forgetNight },
  "sports-ground": { keys: ["sparetime.sports-ground", "sparetime.lastkick.records"], forget: forgetSports },
  chess: { keys: ["sparetime.chess", "sparetime.chess.records"] },
  roundhouse: { keys: ["sparetime.roundhouse.records"] },
  mothlight: { keys: ["sparetime.mothlight.records"] },
  "signal-room": { keys: ["sparetime.signalroom.log"] },
  exchange: { keys: [EXCHANGE_KEY, FLOOR_KEY, ACCOUNT_KEY], forget: () => { forgetExchange(); forgetFloor(); forgetAccount(); } },
  "sparetime-chat": { keys: ["sparetime.chat"] },
  bulletin: { keys: ["sparetime.bulletin.guest", "sparetime.bulletin.draft", "sparetime.bulletin.welcome"] },
};

// Programs holding things a person made. They have their own ways to delete and clear, so
// resetting the whole program is offered in Settings, not beside the work itself.
const MADE = new Set(["notes", "calendar", "pixel-draw", "pattern-maker", "music-box", "windowsill", "sparetime-chat", "bulletin"]);
export const isMade = (id) => MADE.has(id);
export const resetsInside = (id) => Object.hasOwn(SAVED_DATA, id) && !isMade(id);

function storedKeys(id) {
  const saved = Object.hasOwn(SAVED_DATA, id) ? SAVED_DATA[id] : null;
  if (!saved) return [];
  const all = Array.from({ length: window.localStorage.length }, (_, index) => window.localStorage.key(index));
  return all.filter((key) => saved.keys.includes(key) || (saved.backups && key.startsWith(saved.backups)));
}

/** True when this device holds anything the app saved. */
export function hasSavedData(id) {
  try {
    return storedKeys(id).length > 0;
  } catch {
    return false;
  }
}

/** Permanently deletes what one app saved here. Returns true once nothing is left. */
export function deleteSavedData(id) {
  try {
    storedKeys(id).forEach((key) => window.localStorage.removeItem(key));
    if (storedKeys(id).length > 0) return false;
  } catch {
    return false;
  }
  SAVED_DATA[id]?.forget?.();
  return true;
}
