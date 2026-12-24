// Fieldhouse persistence: one entry per workout or game. A change shows only once
// it is saved, and stored data that could not be read is never written over.
import { useSyncExternalStore } from "react";
import { dayDate } from "./journal-store.js";

export const FIELDHOUSE_KEY = "sparetime.fieldhouse.v1";
const BACKUP_PREFIX = "sparetime.fieldhouse.backup.";

export const ACTIVITY_LIMIT = 60;
export const NOTE_LIMIT = 2000;
export const MAX_MINUTES = 24 * 60;

const INITIAL = {
  phase: "idle", // idle | ready | blocked (storage is off) | unreadable
  entries: [], // { id, day: "YYYY-MM-DD", activity, minutes (null when not given), note }
  raw: null, // unreadable stored text, kept untouched until the person decides
};

let state = INITIAL;
let bound = false;
const listeners = new Set();

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const fieldhouseState = () => state;
export function useFieldhouse() {
  return useSyncExternalStore(subscribe, fieldhouseState, () => INITIAL);
}

export const cleanActivity = (text) => (typeof text === "string" ? text.trim().replace(/\s+/g, " ").slice(0, ACTIVITY_LIMIT).trim() : "");

/** Typed minutes as a number, null when left empty, or undefined when it is not a usable length. */
export function readMinutes(text) {
  const value = text.trim();
  if (value === "") return null;
  const minutes = /^\d{1,4}$/.test(value) ? Number(value) : 0;
  return minutes >= 1 && minutes <= MAX_MINUTES ? minutes : undefined;
}

export function minutesText(minutes) {
  const hours = Math.floor(minutes / 60);
  return [hours ? `${hours} hr` : "", minutes % 60 ? `${minutes % 60} min` : ""].filter(Boolean).join(" ");
}

const isEntry = (entry) =>
  typeof entry?.id === "string" && entry.id !== "" &&
  dayDate(entry.day) !== null &&
  cleanActivity(entry.activity) !== "" &&
  (entry.minutes === null || (Number.isInteger(entry.minutes) && entry.minutes >= 1 && entry.minutes <= MAX_MINUTES)) &&
  typeof entry.note === "string";

/** Stored text → entries, or null when it is not a log this version can safely read. */
export function parseFieldhouse(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (data?.version !== 1 || !Array.isArray(data.entries) || !data.entries.every(isEntry)) return null;
  return new Set(data.entries.map(({ id }) => id)).size === data.entries.length ? data.entries : null;
}

/** Newest day first, and the latest added first within a day, in groups by month. */
export function byMonth(entries) {
  const months = new Map();
  [...entries].reverse().sort((a, b) => (a.day === b.day ? 0 : a.day < b.day ? 1 : -1)).forEach((entry) => {
    const month = entry.day.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), entry]);
  });
  return [...months].map(([month, list]) => ({ month, entries: list }));
}

/** Each activity used so far, once, latest added first: suggestions while typing. */
export function pastActivities(entries) {
  const seen = new Map();
  [...entries].reverse().forEach(({ activity }) => {
    const key = activity.toLowerCase();
    if (!seen.has(key)) seen.set(key, activity);
  });
  return [...seen.values()];
}

// Another tab saved the log: take its copy, so this tab never saves over it with an old one.
function onStorage(event) {
  if (event.key !== FIELDHOUSE_KEY || state.phase !== "ready") return;
  const entries = event.newValue === null ? [] : parseFieldhouse(event.newValue);
  set(entries ? { entries } : { phase: "unreadable", raw: event.newValue });
}

export function loadFieldhouse() {
  if (state.phase !== "idle") return;
  if (!bound) {
    bound = true;
    window.addEventListener("storage", onStorage);
  }
  let raw;
  try {
    raw = window.localStorage.getItem(FIELDHOUSE_KEY);
  } catch {
    set({ phase: "blocked" });
    return;
  }
  const entries = raw === null ? [] : parseFieldhouse(raw);
  set(entries ? { phase: "ready", entries } : { phase: "unreadable", raw });
}

export function retryFieldhouse() {
  if (state.phase !== "unreadable" && state.phase !== "blocked") return;
  state = INITIAL;
  loadFieldhouse();
}

/** Saves the change, then shows it. False means nothing was changed. */
function commit(entries) {
  if (state.phase !== "ready") return false;
  try {
    window.localStorage.setItem(FIELDHOUSE_KEY, JSON.stringify({ version: 1, entries }));
  } catch {
    return false;
  }
  set({ entries });
  return true;
}

const makeId = () => globalThis.crypto?.randomUUID?.() ?? `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Adds an entry, or changes the one with this id. */
export function saveEntry({ id = makeId(), day, activity, minutes = null, note = "" }) {
  const entry = { id, day, activity: cleanActivity(activity), minutes, note: String(note).trim().slice(0, NOTE_LIMIT) };
  if (!isEntry(entry)) return false;
  const known = state.entries.some((old) => old.id === id);
  return commit(known ? state.entries.map((old) => (old.id === id ? entry : old)) : [...state.entries, entry]);
}

export const deleteEntry = (id) => commit(state.entries.filter((entry) => entry.id !== id));

/** Explicit recovery: keep the unreadable text as a backup, then start empty. */
export function startNewFieldhouse() {
  if (state.phase !== "unreadable") return false;
  try {
    window.localStorage.setItem(BACKUP_PREFIX + Date.now(), state.raw);
    window.localStorage.setItem(FIELDHOUSE_KEY, JSON.stringify({ version: 1, entries: [] }));
  } catch {
    return false;
  }
  set({ phase: "ready", entries: [], raw: null });
  return true;
}
