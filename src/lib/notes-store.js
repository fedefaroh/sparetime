// Notes persistence. One module-level store keeps the notebook in memory for the
// page session (so a write failure never loses a draft) and writes every change
// to localStorage synchronously, so no autosave timer can be lost on unmount.
//
// Persists after close, refresh and later visits: every note (id, title, body,
// last-edited time, deletedAt when it sits in Recently Deleted) and the last
// selected note, under NOTES_KEY. Notes saved before Recently Deleted existed
// have no deletedAt and open as active notes.
//
// Journals are kept beside the notes: [{ id, name, cover, thing, paper, drawing?, createdAt, updatedAt }]. A note in one has
// its id as `journal`; without that, or if the journal is gone, it is a loose page. A notebook is only written as
// version 2 once it has a journal, so an older Sparetime leaves it alone instead of dropping them.
import { useSyncExternalStore } from "react";
import { cleanJournal, journalOf } from "./journals.js";

export const NOTES_KEY = "sparetime.notes.v1";
const BACKUP_PREFIX = "sparetime.notes.backup.";

const INITIAL = {
  phase: "idle", // idle | ready | unreadable
  journals: [],
  notes: [], // active and deleted notes together; deleted ones carry deletedAt
  selectedId: null,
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

export function useNotesStore() {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}

export const isActive = (note) => !note.deletedAt;

function isValid(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.notes)) return false;
  const ids = new Set();
  return data.notes.every((n) => {
    const ok =
      n &&
      typeof n.id === "string" &&
      n.id &&
      !ids.has(n.id) &&
      typeof n.title === "string" &&
      typeof n.body === "string" &&
      Number.isFinite(n.updatedAt) &&
      (n.deletedAt === undefined || n.deletedAt === null || Number.isFinite(n.deletedAt));
    if (ok) ids.add(n.id);
    return ok;
  });
}

function newestActive(notes) {
  return notes.filter(isActive).sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null;
}

// Every change is written as it happens, so the page going away only retries a
// write that failed (dirty). It never rewrites an unchanged notebook: a tab
// left open would otherwise put its old copy over notes edited in another tab.
let dirty = false;
// True when the stored notebook could not be read: nothing is written then, so
// notes that exist but could not be read are never replaced by an empty list.
let readBlocked = false;
let flushBound = false;
function flush() {
  if (state.phase === "ready" && dirty) write(state.notes, state.selectedId);
}

// Another tab saved the notebook: take its copy, unless this tab still holds
// an edit it could not save.
function onStorage(event) {
  if (event.key !== NOTES_KEY || state.phase !== "ready" || dirty || readBlocked) return;
  const data = parseNotebook(event.newValue);
  if (!data) return;
  const selectedId = data.notes.some((n) => n.id === state.selectedId && isActive(n))
    ? state.selectedId
    : (newestActive(data.notes)?.id ?? null);
  set({ notes: data.notes, journals: data.journals, selectedId });
}

function bindFlush() {
  if (flushBound) return;
  flushBound = true;
  window.addEventListener("pagehide", flush);
  window.addEventListener("storage", onStorage);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

// Stored text → { notes, selectedId }, or null when it is not a notebook this
// version can safely read (including one written by a newer version).
export function parseNotebook(raw) {
  if (typeof raw !== "string") return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isValid(data)) return null;
  if (data.version !== undefined && data.version !== 1 && !(data.version === 2 && Array.isArray(data.journals))) return null;
  const kept = new Map();
  for (const one of data.version === 2 ? data.journals : []) {
    const journal = cleanJournal(one);
    if (!journal || kept.has(journal.id)) return null;
    kept.set(journal.id, journal);
  }
  const notes = data.notes.map(({ id, title, body, updatedAt, deletedAt, journal }) => ({
    id,
    title,
    body,
    updatedAt,
    deletedAt: deletedAt ?? null,
    ...(kept.has(journal) ? { journal } : null),
  }));
  return { notes, journals: [...kept.values()], selectedId: data.selectedId ?? null };
}

/** A notebook as the text that's saved. */
export const notebookText = (notes, selectedId, journals = []) => JSON.stringify(journals.length ? { version: 2, journals, notes, selectedId } : { version: 1, notes, selectedId });

export function loadNotes() {
  if (state.phase !== "idle") return;
  bindFlush();
  let raw;
  try {
    raw = window.localStorage.getItem(NOTES_KEY);
  } catch {
    // Storage is blocked: work in memory, say so, and never write over it.
    readBlocked = true;
    set({ phase: "ready", saveStatus: "failed" });
    return;
  }
  readBlocked = false;
  if (raw === null) {
    set({ phase: "ready" });
    return;
  }
  const data = parseNotebook(raw);
  if (!data) {
    set({ phase: "unreadable", raw });
    return;
  }
  const { notes, journals } = data;
  const selectedId = notes.some((n) => n.id === data.selectedId && isActive(n))
    ? data.selectedId
    : (newestActive(notes)?.id ?? null);
  set({ phase: "ready", notes, journals, selectedId });
}

export function retryLoad() {
  if (state.phase !== "unreadable") return;
  state = INITIAL;
  loadNotes();
}

function write(notes, selectedId, journals = state.journals) {
  if (readBlocked) {
    dirty = true;
    return false;
  }
  try {
    window.localStorage.setItem(NOTES_KEY, notebookText(notes, selectedId, journals));
    dirty = false;
    return true;
  } catch {
    dirty = true;
    return false;
  }
}

// Typing keeps going when a write fails: the draft stays in memory and the
// status says it was not saved.
function commit(notes, selectedId, quiet = false) {
  if (state.phase !== "ready") return;
  const ok = write(notes, selectedId);
  const saveStatus = quiet && ok ? state.saveStatus : ok ? "saved" : "failed";
  set({ notes, selectedId, saveStatus });
}

// Delete, restore and permanent delete change nothing on screen unless the
// write succeeds, so the prior state stays visible on failure.
function commitStrict(notes, selectedId, journals = state.journals) {
  if (state.phase !== "ready") return false;
  const wasDirty = dirty;
  if (!write(notes, selectedId, journals)) {
    dirty = wasDirty; // nothing changed on screen, so nothing new is unsaved
    return false;
  }
  set({ notes, journals, selectedId, saveStatus: "saved" });
  return true;
}

function makeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** A new note, in a journal or loose. */
export function createNote(journal = null) {
  const note = { id: makeId(), title: "", body: "", updatedAt: Date.now(), deletedAt: null, ...(journal ? { journal } : null) };
  commit([note, ...state.notes], note.id);
  return note.id;
}

// Only the note with this id is touched; its id never changes.
export function updateNote(id, patch) {
  const notes = state.notes.map((n) =>
    n.id === id && isActive(n) ? { ...n, ...patch, id: n.id, updatedAt: Date.now() } : n,
  );
  commit(notes, state.selectedId);
}

export function selectNote(id) {
  if (state.selectedId === id) return;
  commit(state.notes, id, true);
}

// Moves the note to Recently Deleted. Returns true when it was saved.
export function deleteNote(id) {
  const active = state.notes.filter(isActive).sort((a, b) => b.updatedAt - a.updatedAt);
  const index = active.findIndex((n) => n.id === id);
  if (index === -1) return false;
  const notes = state.notes.map((n) => (n.id === id ? { ...n, deletedAt: Date.now() } : n));
  let selectedId = state.selectedId;
  if (selectedId === id) selectedId = (active[index + 1] ?? active[index - 1])?.id ?? null;
  return commitStrict(notes, selectedId);
}

// Brings a deleted note back with its title and text unchanged.
export function restoreNote(id) {
  if (!state.notes.some((n) => n.id === id && !isActive(n))) return false;
  const notes = state.notes.map((n) => (n.id === id ? { ...n, deletedAt: null } : n));
  return commitStrict(notes, id);
}

export function purgeNote(id) {
  if (!state.notes.some((n) => n.id === id && !isActive(n))) return false;
  return commitStrict(
    state.notes.filter((n) => n.id !== id),
    state.selectedId,
  );
}

/** Forgets a page nothing was ever written on. */
export function dropBlank(id) {
  const note = state.notes.find((one) => one.id === id);
  if (note && isActive(note) && !`${note.title}${note.body}`.trim()) commitStrict(state.notes.filter((one) => one.id !== id), state.selectedId === id ? null : state.selectedId);
}

/** Puts a note in another journal, or with the loose pages. Its words and its time stay as they are. */
export function moveNote(id, journal) {
  if (journal && !state.journals.some((one) => one.id === journal)) return false;
  return commitStrict(
    state.notes.map((note) => {
      if (note.id !== id) return note;
      const { journal: _left, ...rest } = note;
      return journal ? { ...rest, journal } : rest;
    }),
    state.selectedId,
  );
}

/** Makes a journal. Returns its id, or null if it couldn't be saved. */
export function createJournal(look) {
  const now = Date.now();
  const journal = cleanJournal({ ...look, id: makeId(), createdAt: now, updatedAt: now });
  return journal && commitStrict(state.notes, state.selectedId, [...state.journals, journal]) ? journal.id : null;
}

export function changeJournal(id, look) {
  return commitStrict(state.notes, state.selectedId, state.journals.map((one) => (one.id === id ? cleanJournal({ ...one, ...look, id, updatedAt: Date.now() }) : one)));
}

/** Takes a journal off the desk. Its pages become loose ones, or go to Recently Deleted `withPages`; none is ever lost here. */
export function removeJournal(id, withPages = false) {
  const now = Date.now();
  const notes = state.notes.map((note) => {
    if (journalOf(note, state.journals) !== id) return note;
    const { journal: _left, ...rest } = note;
    return withPages && isActive(note) ? { ...rest, deletedAt: now } : rest;
  });
  const selected = notes.find((note) => note.id === state.selectedId);
  return commitStrict(notes, selected && isActive(selected) ? selected.id : null, state.journals.filter((one) => one.id !== id));
}

// Explicit recovery: keep the unreadable text as a backup key, then start empty.
export function startNewNotebook() {
  if (state.phase !== "unreadable") return false;
  try {
    window.localStorage.setItem(BACKUP_PREFIX + Date.now(), state.raw);
    window.localStorage.setItem(
      NOTES_KEY,
      JSON.stringify({ version: 1, notes: [], selectedId: null }),
    );
  } catch {
    return false;
  }
  set({ phase: "ready", notes: [], journals: [], selectedId: null, raw: null, saveStatus: "saved" });
  return true;
}
/** Drops this page's copy after the saved one was deleted, so it cannot be written back. */
export function forgetNotes() {
  dirty = false;
  readBlocked = false;
  set({ ...INITIAL });
}
