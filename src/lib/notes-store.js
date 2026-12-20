// Notes persistence. One module-level store keeps the notebook in memory for the
// page session (so a write failure never loses a draft) and writes every change
// to localStorage synchronously, so no autosave timer can be lost on unmount.
//
// Persists after close, refresh and later visits: every note (id, title, body,
// last-edited time, deletedAt when it sits in Recently Deleted) and the last
// selected note, under NOTES_KEY. Notes saved before Recently Deleted existed
// have no deletedAt and open as active notes.
import { useSyncExternalStore } from "react";

export const NOTES_KEY = "sparetime.notes.v1";
const BACKUP_PREFIX = "sparetime.notes.backup.";

const INITIAL = {
  phase: "idle", // idle | ready | unreadable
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

// Belt and braces for an immediate refresh or tab hide: rewrite the in-memory
// notebook (always the latest input) as the page goes away.
let flushBound = false;
function flush() {
  if (state.phase === "ready") write(state.notes, state.selectedId);
}
function bindFlush() {
  if (flushBound) return;
  flushBound = true;
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

export function loadNotes() {
  if (state.phase !== "idle") return;
  bindFlush();
  let raw;
  try {
    raw = window.localStorage.getItem(NOTES_KEY);
  } catch {
    // Storage is blocked: work in memory and say so.
    set({ phase: "ready", saveStatus: "failed" });
    return;
  }
  if (raw === null) {
    set({ phase: "ready" });
    return;
  }
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    data = null;
  }
  if (!isValid(data)) {
    set({ phase: "unreadable", raw });
    return;
  }
  const notes = data.notes.map(({ id, title, body, updatedAt, deletedAt }) => ({
    id,
    title,
    body,
    updatedAt,
    deletedAt: deletedAt ?? null,
  }));
  const selectedId = notes.some((n) => n.id === data.selectedId && isActive(n))
    ? data.selectedId
    : (newestActive(notes)?.id ?? null);
  set({ phase: "ready", notes, selectedId });
}

export function retryLoad() {
  if (state.phase !== "unreadable") return;
  state = INITIAL;
  loadNotes();
}

function write(notes, selectedId) {
  try {
    window.localStorage.setItem(NOTES_KEY, JSON.stringify({ version: 1, notes, selectedId }));
    return true;
  } catch {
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
function commitStrict(notes, selectedId) {
  if (state.phase !== "ready") return false;
  if (!write(notes, selectedId)) return false;
  set({ notes, selectedId, saveStatus: "saved" });
  return true;
}

function makeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createNote() {
  const note = { id: makeId(), title: "", body: "", updatedAt: Date.now(), deletedAt: null };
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
  set({ phase: "ready", notes: [], selectedId: null, raw: null, saveStatus: "saved" });
  return true;
}