// Journal persistence, with the same guarantees as notes-store.js: every change
// is written as it happens, a failed write keeps the text in memory, and stored
// data that could not be read is never written over. One page per local day,
// keyed "YYYY-MM-DD"; a page with no text is not kept.
import { useSyncExternalStore } from "react";

export const JOURNAL_KEY = "sparetime.journal.v1";
const BACKUP_PREFIX = "sparetime.journal.backup.";

const INITIAL = {
  phase: "idle", // idle | ready | unreadable
  entries: {}, // date → { body, updatedAt }
  saveStatus: "idle", // idle | saved | failed
  raw: null, // unreadable stored text, kept untouched until the visitor decides
};

let state = INITIAL;
const listeners = new Set();

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useJournalStore() {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}
export const journalState = () => state;

// ---------- Dates ----------

const pad = (value, size = 2) => String(value).padStart(size, "0");

/** The visitor's local day, never the UTC one. */
export const dayKey = (date) => `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Noon on that local day, so a clock change can never shift it; null when it is not a real day. */
export function dayDate(key) {
  const match = typeof key === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(key) : null;
  if (!match) return null;
  const date = new Date(2000, 0, 1, 12);
  date.setFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dayKey(date) === key ? date : null;
}

/** Days that have a page, newest first. */
export const journalDays = (entries) => Object.keys(entries).sort().reverse();

// ---------- Reading and writing ----------

/** Stored text → entries, or null when it is not a journal this version can safely read. */
export function parseJournal(raw) {
  if (typeof raw !== "string") return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (data?.version !== 1 || !data.entries || typeof data.entries !== "object" || Array.isArray(data.entries)) return null;
  const entries = {};
  for (const [day, entry] of Object.entries(data.entries)) {
    if (!dayDate(day) || typeof entry?.body !== "string" || !Number.isFinite(entry.updatedAt)) return null;
    entries[day] = { body: entry.body, updatedAt: entry.updatedAt };
  }
  return entries;
}

let dirty = false; // text in memory that is not in storage yet
let readBlocked = false; // storage could not be read, so it is never written
let bound = false;

function write(entries) {
  if (!readBlocked) {
    try {
      window.localStorage.setItem(JOURNAL_KEY, JSON.stringify({ version: 1, entries }));
      dirty = false;
      return true;
    } catch {
      // Reported by the caller; the text stays in memory.
    }
  }
  dirty = true;
  return false;
}

function flush() {
  if (state.phase === "ready" && dirty && write(state.entries)) set({ saveStatus: "saved" });
}

// Another tab saved the journal: take its copy, unless this tab holds unsaved text.
function onStorage(event) {
  if (event.key !== JOURNAL_KEY || state.phase !== "ready" || dirty || readBlocked) return;
  const entries = parseJournal(event.newValue);
  if (entries) set({ entries });
}

function bind() {
  if (bound) return;
  bound = true;
  window.addEventListener("pagehide", flush);
  window.addEventListener("storage", onStorage);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

export function loadJournal() {
  if (state.phase !== "idle") return;
  bind();
  let raw;
  try {
    raw = window.localStorage.getItem(JOURNAL_KEY);
  } catch {
    readBlocked = true;
    set({ phase: "ready", saveStatus: "failed" });
    return;
  }
  readBlocked = false;
  if (raw === null) {
    set({ phase: "ready" });
    return;
  }
  const entries = parseJournal(raw);
  set(entries ? { phase: "ready", entries } : { phase: "unreadable", raw });
}

export function retryJournal() {
  if (state.phase !== "unreadable") return;
  state = INITIAL;
  loadJournal();
}

/** Saves one day's text. Clearing all of it takes the page out of the journal. */
export function writeEntry(day, body) {
  if (state.phase !== "ready" || !dayDate(day)) return;
  const entries = { ...state.entries };
  if (body === "") delete entries[day];
  else entries[day] = { body, updatedAt: Date.now() };
  set({ entries, saveStatus: write(entries) ? "saved" : "failed" });
}

/** Deletes a page. Nothing changes on screen unless it was saved. */
export function deleteEntry(day) {
  if (state.phase !== "ready" || !state.entries[day]) return false;
  const entries = { ...state.entries };
  delete entries[day];
  const wasDirty = dirty;
  if (!write(entries)) {
    dirty = wasDirty;
    return false;
  }
  set({ entries, saveStatus: "saved" });
  return true;
}

/** Explicit recovery: keep the unreadable text as a backup, then start empty. */
export function startNewJournal() {
  if (state.phase !== "unreadable") return false;
  try {
    window.localStorage.setItem(BACKUP_PREFIX + Date.now(), state.raw);
    window.localStorage.setItem(JOURNAL_KEY, JSON.stringify({ version: 1, entries: {} }));
  } catch {
    return false;
  }
  set({ phase: "ready", entries: {}, raw: null, saveStatus: "saved" });
  return true;
}

/** Drops this page's copy after the saved one was deleted, so it cannot be written back. */
export function forgetJournal() {
  dirty = false;
  readBlocked = false;
  set({ ...INITIAL });
}
