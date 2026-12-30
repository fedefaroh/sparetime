// What a person writes on days. Kept in memory for the page's session, so a failed save never
// loses a word, and written to this device with every change. The shape saved under
// CALENDAR_KEY: { version: 1, notes: [{ id, day: "2026-12-26", text, createdAt, updatedAt }] }.
import { useSyncExternalStore } from "react";
import { readDay } from "./calendar-days.js";

export const CALENDAR_KEY = "sparetime.calendar.v1";
export const ASIDE_PREFIX = "sparetime.calendar.backup.";
export const LONGEST = 5000;

const INITIAL = { phase: "idle", notes: [], saved: true, raw: null }; // phase: idle | ready | unreadable
let state = INITIAL;
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useCalendarStore = () => useSyncExternalStore(subscribe, () => state, () => INITIAL);

const isWritten = ({ text }) => text.trim() !== "";

/** Saved text → its notes, or null when this version can't safely read it. */
export function parseCalendar(raw) {
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1 || !Array.isArray(data.notes)) return null;
    const ids = new Set();
    for (const { id, day, text, createdAt, updatedAt } of data.notes) {
      if (typeof id !== "string" || !id || ids.has(id) || !readDay(day) || typeof text !== "string" || !Number.isFinite(createdAt) || !Number.isFinite(updatedAt)) return null;
      ids.add(id);
    }
    return data.notes.map(({ id, day, text, createdAt, updatedAt }) => ({ id, day, text, createdAt, updatedAt }));
  } catch {
    return null;
  }
}
/** Notes → the text to save. A note with nothing in it isn't kept. */
export const calendarText = (notes) => JSON.stringify({ version: 1, notes: notes.filter(isWritten) });

// True while this page holds something it could not save. Another tab's copy never replaces it.
let dirty = false;
let blocked = false; // what is saved could not be looked at, so it is never written over
function write(notes) {
  try {
    if (blocked) throw new Error("blocked");
    window.localStorage.setItem(CALENDAR_KEY, calendarText(notes));
    dirty = false;
  } catch {
    dirty = true;
  }
  return !dirty;
}
function commit(notes) {
  if (state.phase === "ready") set({ notes, saved: write(notes) });
}

let bound = false;
function bind() {
  if (bound) return;
  bound = true;
  const retry = () => state.phase === "ready" && dirty && set({ saved: write(state.notes) });
  window.addEventListener("pagehide", retry);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && retry());
  window.addEventListener("storage", (event) => {
    if (state.phase !== "ready" || dirty || blocked || (event.key !== CALENDAR_KEY && event.key !== null)) return;
    const notes = event.newValue === null ? [] : parseCalendar(event.newValue);
    if (notes) set({ notes });
  });
}

export function loadCalendar() {
  if (state.phase !== "idle") return;
  bind();
  let raw = null;
  try {
    raw = window.localStorage.getItem(CALENDAR_KEY);
    blocked = false;
  } catch {
    blocked = true;
    set({ phase: "ready", saved: false });
    return;
  }
  const notes = raw === null ? [] : parseCalendar(raw);
  set(notes ? { phase: "ready", notes } : { phase: "unreadable", raw });
}
export function retryCalendar() {
  if (state.phase !== "unreadable") return;
  state = INITIAL;
  loadCalendar();
}
/** Keeps the text that can't be read under its own key, then starts empty. */
export function startNewCalendar(now = Date.now()) {
  if (state.phase !== "unreadable") return false;
  try {
    window.localStorage.setItem(ASIDE_PREFIX + now, state.raw);
    window.localStorage.setItem(CALENDAR_KEY, calendarText([]));
  } catch {
    return false;
  }
  set({ ...INITIAL, phase: "ready" });
  return true;
}
/** Drops this page's copy after the saved one was deleted, so it can't be written back. */
export function forgetCalendar() {
  dirty = false;
  blocked = false;
  set({ ...INITIAL });
}

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Writes on a day: a new note, or new words in the one with this id. */
export function writeNote(id, day, text, now = Date.now()) {
  const words = text.slice(0, LONGEST);
  const found = state.notes.some((note) => note.id === id);
  commit(found ? state.notes.map((note) => (note.id === id ? { ...note, text: words, updatedAt: now } : note)) : [...state.notes, { id, day, text: words, createdAt: now, updatedAt: now }]);
}
/** Takes a note off its day. Returns it, so it can be put back, or null if that wasn't saved. */
export function removeNote(id) {
  const note = state.notes.find((one) => one.id === id);
  if (!note || state.phase !== "ready") return null;
  const wasDirty = dirty;
  const notes = state.notes.filter((one) => one.id !== id);
  if (!write(notes)) {
    dirty = wasDirty;
    return null;
  }
  set({ notes, saved: true });
  return note;
}
export function putBack(note) {
  if (!state.notes.some(({ id }) => id === note.id)) commit([...state.notes, note]);
}
/** Forgets notes that were emptied. */
export function tidy() {
  if (state.phase === "ready" && !state.notes.every(isWritten)) set({ notes: state.notes.filter(isWritten) });
}

// ---- Reading what is written ----
const inOrder = (a, b) => a.createdAt - b.createdAt;
export const notesOn = (notes, day) => notes.filter((note) => note.day === day).sort(inOrder);
/** { day: how many notes are on it } */
export const countDays = (notes) => notes.filter(isWritten).reduce((days, { day }) => ({ ...days, [day]: (days[day] ?? 0) + 1 }), {});
/** { day: the first line of the first note on it } */
export const firstWords = (notes) => notes.filter(isWritten).sort(inOrder).reduceRight((days, { day, text }) => ({ ...days, [day]: text.trim().split("\n")[0].slice(0, 80) }), {});
/** What was written on this date in earlier years, the latest year first. */
export const earlierYears = (notes, day) => notes.filter((note) => isWritten(note) && note.day < day && note.day.slice(5) === day.slice(5)).sort((a, b) => (a.day === b.day ? inOrder(a, b) : a.day < b.day ? 1 : -1));
/** Every note holding all the words: { ahead } from today on, soonest first, and { before }, latest first. */
export function findNotes(notes, words, today) {
  const found = notes.filter((note) => isWritten(note) && words.every((word) => note.text.toLowerCase().includes(word)));
  const by = (way) => (a, b) => (a.day === b.day ? inOrder(a, b) : (a.day < b.day ? -1 : 1) * way);
  return { ahead: found.filter(({ day }) => day >= today).sort(by(1)), before: found.filter(({ day }) => day < today).sort(by(-1)) };
}
