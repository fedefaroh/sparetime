// Backup and restore: everything a person saved here, in one plain file they keep.
//
// A backup holds the saved text of each key as it is. Restoring works program by program:
// notes, and what is on the calendar, are added together, anything else is replaced as a whole, and nothing is written
// until the person has seen what would change. Either all of it is written or none of it.
// Only the keys named here ever go in or come out, so a file can never switch on test
// access or anything else. No React.
import { APPEARANCE_KEY } from "./appearance.js";
import { CALENDAR_KEY, calendarText, parseCalendar } from "./calendar-store.js";
import { FOLDED_KEY, SHELF_KEY } from "./program-groups.js";
import { NOTES_KEY, notebookText, parseNotebook } from "./notes-store.js";
import { NAME_KEY } from "./person.js";
import { PROGRAM_ORDER_KEY } from "./program-order.js";
import { RADIO_KEY } from "./radio-stations.js";
import { SAVED_DATA } from "./saved-data.js";
import { SOUND_KEY } from "./sound-settings.js";
import { UNREADABLE, savedWork } from "./saved-work.js";

const APP = "sparetime-backup";
const VERSION = 1;
export const MAX_FILE_BYTES = 20_000_000; // far more than a browser keeps for one site
export const SETTINGS = "settings";
export const SETTINGS_KEYS = [
  NAME_KEY,
  APPEARANCE_KEY,
  PROGRAM_ORDER_KEY,
  FOLDED_KEY,
  SHELF_KEY,
  RADIO_KEY,
  "sparetime.system-sounds",
  SOUND_KEY,
  "sparetime.reduce-motion",
  "sparetime.cursor",
  "sparetime.cursor-trail",
  "sparetime.installed-programs",
  "sparetime.uninstalled-built-ins",
];

const isAside = (key, prefix) => Boolean(prefix) && key.startsWith(prefix) && /^\d{1,16}$/.test(key.slice(prefix.length));
const programOf = (key) => Object.keys(SAVED_DATA).find((id) => SAVED_DATA[id].keys.includes(key) || isAside(key, SAVED_DATA[id].backups));
const belongs = (key) => SETTINGS_KEYS.includes(key) || programOf(key) !== undefined;
const reader = (data) => (key) => (Object.hasOwn(data, key) ? data[key] : null);

/** What this browser holds that a backup keeps: { key: text }. */
export function backupData(read, keys) {
  return Object.fromEntries(keys.filter(belongs).sort().map((key) => [key, read(key)]).filter(([, text]) => typeof text === "string"));
}

export const backupText = (data, now) => JSON.stringify({ app: APP, version: VERSION, made: now.toISOString(), data }, null, 1);

/** sparetime-backup-2026-12-25.json, by the person's own calendar. */
export function backupFilename(now) {
  const two = (number) => String(number).padStart(2, "0");
  return `sparetime-backup-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;
}

/** A file's text → { made, data }, or { error } saying why it can't be used. */
export function readBackup(text) {
  let file = null;
  try {
    file = JSON.parse(text);
  } catch {
    return { error: "This file can’t be read. It may be damaged, or it may not be a Sparetime backup." };
  }
  if (file?.app !== APP) return { error: "This isn’t a Sparetime backup." };
  if (Number.isInteger(file.version) && file.version > VERSION) return { error: "This backup was made by a newer Sparetime. Refresh this page, then try again." };
  if (file.version !== VERSION || !file.data || typeof file.data !== "object" || Array.isArray(file.data)) return { error: "This backup is damaged and can’t be used." };
  const data = Object.fromEntries(Object.entries(file.data).filter(([key, value]) => belongs(key) && typeof value === "string"));
  if (!Object.keys(data).length) return { error: "There is nothing saved in this backup." };
  const made = typeof file.made === "string" && Number.isFinite(Date.parse(file.made)) ? file.made : null;
  return { made, data };
}

// What is added together, note by note, instead of replaced.
const JOINS = {
  notes: { key: NOTES_KEY, parse: parseNotebook, text: (notes, mine, journals) => notebookText(notes, mine?.selectedId ?? null, journals) },
  calendar: {
    key: CALENDAR_KEY,
    parse: (raw) => {
      const notes = parseCalendar(raw);
      return notes && { notes };
    },
    text: calendarText,
  },
};

/** Two lists as one: everything once, and the later version of what's in both. */
function join(mine, theirs) {
  const incoming = new Map(theirs.map((note) => [note.id, note]));
  let updated = 0;
  const notes = mine.map((note) => {
    const other = incoming.get(note.id);
    incoming.delete(note.id);
    if (!other || other.updatedAt <= note.updatedAt) return note;
    updated += 1;
    return other;
  });
  return { notes: [...notes, ...incoming.values()], added: incoming.size, updated };
}
/** Both notebooks as one, with the journals of both. */
function mergeNotes(mine, theirs) {
  const journals = join(mine.journals ?? [], theirs.journals ?? []);
  return { ...join(mine.notes, theirs.notes), journals: journals.notes, journalsChanged: journals.added + journals.updated };
}

/**
 * What restoring one program (or the settings) would write: { changes: { key: text or
 * null }, notes? }. Text here that no program can read is set aside, never written over.
 */
function changesFor(id, data, read, now) {
  const theirs = reader(data);
  if (id === SETTINGS) {
    return { changes: Object.fromEntries(SETTINGS_KEYS.filter((key) => theirs(key) !== read(key)).map((key) => [key, theirs(key)])) };
  }
  const { keys, backups, later = [] } = SAVED_DATA[id];
  const changes = Object.fromEntries(Object.keys(data).filter((key) => isAside(key, backups) && read(key) === null).map((key) => [key, data[key]]));
  const readable = !savedWork(read).some(({ program, line }) => program.id === id && line === UNREADABLE);
  const joins = JOINS[id];
  if (joins && theirs(joins.key) !== null) {
    const mine = joins.parse(read(joins.key));
    const merged = mergeNotes(mine ?? { notes: [] }, joins.parse(theirs(joins.key)));
    if (merged.added || merged.updated || merged.journalsChanged) {
      changes[joins.key] = joins.text(merged.notes, mine, merged.journals);
      if (!readable) changes[backups + now] = read(joins.key);
    }
    return { changes, notes: merged };
  }
  // A file with only set-aside copies says nothing about the work here now.
  if (keys.every((key) => theirs(key) === null)) return { changes };
  for (const key of keys) {
    if (theirs(key) === read(key) || (theirs(key) === null && later.includes(key))) continue;
    changes[key] = theirs(key);
    if (!readable) changes[backups + now] = read(key);
  }
  return { changes };
}

/**
 * What is in the backup next to what is here, in the library's order, settings last:
 * [{ id, name, line, state, here }]. `state` is "same" (nothing to do), "new" (nothing is
 * replaced), "add" (notes joining the ones here), "replace", or "unreadable".
 */
export function reviewBackup(data, read, keys) {
  const here = new Map(savedWork(read, keys).map(({ program, line }) => [program.id, line]));
  const items = savedWork(reader(data), Object.keys(data)).map(({ program, line }) => {
    const item = { id: program.id, name: program.name, line, here: here.get(program.id) ?? "" };
    if (line.startsWith(UNREADABLE)) return { ...item, state: "unreadable" };
    const { changes, notes } = changesFor(program.id, data, read, 0);
    if (!Object.keys(changes).length) return { ...item, state: "same" };
    if (!item.here) return { ...item, state: "new" };
    // Unreadable text here is set aside, so nothing is lost by replacing it.
    if (item.here.startsWith(UNREADABLE)) return { ...item, state: "new" };
    return notes ? { ...item, state: "add", added: notes.added, updated: notes.updated, journals: notes.journalsChanged } : { ...item, state: "replace" };
  });
  if (SETTINGS_KEYS.some((key) => Object.hasOwn(data, key))) {
    const { changes } = changesFor(SETTINGS, data, read, 0);
    const any = SETTINGS_KEYS.some((key) => read(key) !== null);
    items.push({
      id: SETTINGS,
      name: "Your settings",
      line: "Your name, how things look and sound, and your programs",
      here: any ? "settings" : "",
      state: !Object.keys(changes).length ? "same" : any ? "replace" : "new",
    });
  }
  return items;
}

/**
 * Restores the chosen parts into `storage`. True when every change was written. On any
 * failure everything is put back as it was, and the answer is false.
 */
export function restoreBackup(data, ids, storage, now = Date.now()) {
  let before = null;
  try {
    const read = (key) => storage.getItem(key);
    const allowed = new Set(reviewBackup(data, read, []).filter(({ state }) => state !== "unreadable").map(({ id }) => id));
    const chosen = ids.filter((id) => allowed.has(id));
    const changes = Object.entries(Object.assign({}, ...chosen.map((id) => changesFor(id, data, read, now).changes)));
    before = changes.map(([key]) => [key, read(key)]);
    write(storage, changes);
    if (changes.some(([key, text]) => read(key) !== text)) throw new Error("not kept");
    // Drop what a program still holds in memory, so it can't write its older copy back.
    chosen.forEach((id) => SAVED_DATA[id]?.forget?.());
    return true;
  } catch {
    try {
      if (before) write(storage, before);
    } catch {
      // Storage stopped working altogether: there is nothing more to put back.
    }
    return false;
  }
}

/** Makes room first, then writes. */
function write(storage, entries) {
  entries.forEach(([key]) => storage.removeItem(key));
  entries.forEach(([key, text]) => text !== null && storage.setItem(key, text));
}
