// Pattern Maker state: one 8 x 8 tile, its arrangement mode, Undo history and a
// local draft. Entirely separate from Pixel Draw (own key, own module), so
// nothing here can touch the Pixel Draw draft. Lives in this module so closing
// and reopening keeps Undo for the page session; the draft survives a refresh.
import { useSyncExternalStore } from "react";
import { UNSAVED, pegged } from "./pegged.js";

export const TILE = 8;
export const MODES = ["repeat", "mirror", "rotate"];
const KEY = "sparetime.patternmaker.v1";
const LINE_KEY = "sparetime.patternmaker.line";
const MAX_HISTORY = 50;

let cells = new Uint8Array(TILE * TILE); // 1 = black
let mode = "repeat";
let history = [];
let future = []; // what Undo took back, for Redo
let before = null;
let changed = false;
let loaded = false;
let saveStatus = "idle"; // idle | saved | failed
let phase = "idle"; // idle | ready | unreadable
let raw = null;
/** A pattern on the line is its arrangement and its 64 cells: "mirror:0110…". */
export const isPeggedPattern = (text) => /^(repeat|mirror|rotate):[01]{64}$/.test(text);
export const readPegged = (text) => ({ mode: text.split(":")[0], cells: Uint8Array.from(text.split(":")[1], Number) });
const line = pegged({ key: LINE_KEY, aside: `${KEY}.backup.`, isPiece: isPeggedPattern });
let snapshot = build();
const listeners = new Set();

function build() {
  return { cells, mode, canUndo: history.length > 0, canRedo: future.length > 0, saveStatus, phase, raw, line: line.pieces };
}
function notify() {
  snapshot = build();
  listeners.forEach((listener) => listener());
}
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePattern() {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}

const encode = () => JSON.stringify({ v: 1, mode, cells: Array.from(cells).join("") });

// True when the stored draft could not be read: never write over it.
let readBlocked = false;

function save() {
  if (readBlocked) {
    saveStatus = "failed";
    return;
  }
  try {
    window.localStorage.setItem(KEY, encode());
    saveStatus = "saved";
  } catch {
    saveStatus = "failed";
  }
}

/** The saved pattern, or null when it cannot be read. */
export function parsePattern(text) {
  try {
    const data = JSON.parse(text);
    if (data?.v === 1 && MODES.includes(data.mode) && /^[01]{64}$/.test(data.cells)) return data;
  } catch {
    // falls through: unreadable
  }
  return null;
}

// A stored draft that is present but invalid is never overwritten: nothing is
// saved until the visitor chooses to start a new pattern.
function readDraft() {
  let stored;
  try {
    stored = window.localStorage.getItem(KEY);
  } catch {
    readBlocked = true;
    saveStatus = "failed";
    phase = "ready";
    return;
  }
  readBlocked = false;
  if (stored === null) {
    phase = "ready";
    return;
  }
  const data = parsePattern(stored);
  if (data) {
    cells = Uint8Array.from(data.cells, Number);
    mode = data.mode;
    raw = null;
    phase = "ready";
  } else {
    raw = stored;
    phase = "unreadable";
  }
}

export function loadDraft() {
  if (loaded) return;
  loaded = true;
  window.addEventListener("pagehide", endStroke);
  window.addEventListener("storage", adoptOtherTab);
  readDraft();
  line.read();
  notify();
}

// Another tab saved a newer pattern: take it (between strokes only) so this tab
// never saves its older copy over it. Undo history belonged to the old copy.
function adoptOtherTab(event) {
  if (event.key === LINE_KEY && line.adopt(event.newValue)) notify();
  if (event.key !== KEY || before || phase !== "ready" || readBlocked) return;
  const data = event.newValue ? parsePattern(event.newValue) : null;
  if (!data) return;
  cells = Uint8Array.from(data.cells, Number);
  mode = data.mode;
  history = [];
  future = [];
  notify();
}

export function retryLoad() {
  if (phase !== "unreadable") return;
  readDraft();
  notify();
}

// Keeps the unreadable text as a backup key, then starts a blank tile. Returns
// false (changing nothing) if the backup could not be written.
export function startNewPattern() {
  if (phase !== "unreadable") return false;
  try {
    window.localStorage.setItem(`${KEY}.backup.${Date.now()}`, raw);
    window.localStorage.setItem(KEY, JSON.stringify({ v: 1, mode: "repeat", cells: "0".repeat(64) }));
  } catch {
    return false;
  }
  cells = new Uint8Array(TILE * TILE);
  mode = "repeat";
  history = [];
  raw = null;
  phase = "ready";
  saveStatus = "saved";
  notify();
  return true;
}

function pushHistory(snap) {
  future = [];
  history.push(snap);
  if (history.length > MAX_HISTORY) history.shift();
}

export function setMode(next) {
  if (phase !== "ready" || !MODES.includes(next) || next === mode) return;
  mode = next; // arrangement only: tile and Undo history are untouched
  save();
  notify();
}

// A stroke already open (e.g. a second finger) is kept, never restarted.
export function beginStroke() {
  if (phase !== "ready" || before) return;
  before = cells.slice();
  changed = false;
}

export function paintCells(points, value) {
  if (phase !== "ready" || !before) return;
  const next = cells.slice();
  let touched = false;
  for (const { x, y } of points) {
    if (x < 0 || y < 0 || x >= TILE || y >= TILE) continue;
    if (next[y * TILE + x] !== value) {
      next[y * TILE + x] = value;
      touched = true;
    }
  }
  if (touched) {
    cells = next;
    changed = true;
    notify();
  }
}

// One stroke is one Undo step. Also used when the window closes mid-stroke.
export function endStroke() {
  if (!before) return;
  if (changed) {
    pushHistory(before);
    save();
  }
  before = null;
  changed = false;
  notify();
}

export function undo() {
  if (phase !== "ready" || before || history.length === 0) return;
  future.push(cells);
  cells = history.pop();
  save();
  notify();
}

export function redo() {
  if (phase !== "ready" || before || future.length === 0) return;
  history.push(cells);
  cells = future.pop();
  save();
  notify();
}

/** Cuts the whole block at once, from a piece of a drawing. One Undo step. */
export function cutTile(next) {
  if (phase !== "ready" || before || next.length !== TILE * TILE || next.every((on, i) => on === cells[i])) return;
  pushHistory(cells);
  cells = Uint8Array.from(next);
  save();
  notify();
}

export function clearTile() {
  if (phase !== "ready" || before || !cells.some(Boolean)) return;
  pushHistory(cells.slice());
  cells = new Uint8Array(TILE * TILE);
  save();
  notify();
}

/** Puts a pattern on the bench, with nothing to undo. False when it couldn't be saved. */
function put(next) {
  ({ mode, cells } = next);
  history = [];
  future = [];
  save();
  notify();
  return saveStatus === "saved";
}
const pegText = () => `${mode}:${Array.from(cells).join("")}`;

/** Pegs the pattern on the line and leaves a clean block: "" when it's done, or why it isn't. */
export function newBlock() {
  if (phase !== "ready" || before || !cells.some(Boolean)) return "";
  if (readBlocked) return UNSAVED;
  const said = line.hang(pegText());
  if (!said) put({ mode, cells: new Uint8Array(TILE * TILE) });
  else notify();
  return said;
}

/** Takes a pattern off the line. What was on the bench is pegged in its place, so neither is lost. */
export function takeDown(text) {
  if (phase !== "ready" || before) return "";
  if (readBlocked) return UNSAVED;
  const was = { mode, cells }, [undone, redone] = [history, future];
  const said = line.swap(text, cells.some(Boolean) ? pegText() : null, () => put(readPegged(text)));
  if (said) {
    ({ mode, cells } = was);
    [history, future] = [undone, redone];
  }
  notify();
  return said;
}

/** Drops this page's copy after the saved one was deleted, so it cannot be written back. */
export function forgetPattern() {
  cells = new Uint8Array(TILE * TILE);
  mode = "repeat";
  line.forget();
  history = [];
  future = [];
  before = null;
  changed = false;
  loaded = false;
  readBlocked = false;
  saveStatus = "idle";
  phase = "idle";
  raw = null;
  notify();
}
