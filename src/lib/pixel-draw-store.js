// Pixel Draw state: the 32 x 32 drawing on the easel, its Undo history and its saved
// draft, and the finished drawings pegged on the line (their own key, see pegged.js).
// It lives in this module so closing and reopening the window keeps the Undo
// history for the page session; the draft in localStorage survives a refresh.
import { useSyncExternalStore } from "react";
import { UNSAVED, pegged } from "./pegged.js";

export const SIZE = 32;
export const DRAWING_KEY = "sparetime.pixeldraw.v1";
const KEY = DRAWING_KEY;
const LINE_KEY = "sparetime.pixeldraw.line";
const MAX_HISTORY = 50;

let cells = new Uint8Array(SIZE * SIZE); // 1 = black, 0 = white
let history = []; // snapshots from before each completed stroke / clear
let future = []; // what Undo took back, for Redo
let before = null; // snapshot taken when the current stroke began
let changed = false;
let loaded = false;
let saveStatus = "idle"; // idle | saved | failed
let phase = "idle"; // idle | ready | unreadable
let raw = null; // stored draft text that could not be opened, kept untouched
let version = 0;
const line = pegged({ key: LINE_KEY, aside: `${KEY}.backup.`, isPiece: (text) => isDrawing(text) });
const build = () => ({ cells, version, canUndo: history.length > 0, canRedo: future.length > 0, saveStatus, phase, raw, line: line.pieces });
let snapshot = build();
const listeners = new Set();

function notify() {
  version += 1;
  snapshot = build();
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePixelDraw() {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}

// True when the stored draft could not be read: never write over it.
let readBlocked = false;

const textOf = (from) => Array.from(from).join("");

function save() {
  if (readBlocked) {
    saveStatus = "failed";
    return;
  }
  try {
    window.localStorage.setItem(KEY, textOf(cells));
    saveStatus = "saved";
  } catch {
    saveStatus = "failed";
  }
}

function pushHistory(snap) {
  future = [];
  history.push(snap);
  if (history.length > MAX_HISTORY) history.shift();
}

/** Whether stored text is a drawing this version can read. */
export const isDrawing = (text) => /^[01]+$/.test(text) && text.length === SIZE * SIZE;

// A stored draft that is present but invalid is never overwritten: nothing is
// saved until the visitor chooses to start a new drawing.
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
  } else if (isDrawing(stored)) {
    cells = Uint8Array.from(stored, (c) => Number(c));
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

// Another tab saved a newer drawing: take it (between strokes only) so this tab
// never saves its older copy over it. Undo history belonged to the old copy.
function adoptOtherTab(event) {
  if (event.key === LINE_KEY && line.adopt(event.newValue)) notify();
  if (event.key !== KEY || before || phase !== "ready" || readBlocked) return;
  const value = event.newValue;
  if (!value || !/^[01]+$/.test(value) || value.length !== SIZE * SIZE) return;
  cells = Uint8Array.from(value, (c) => Number(c));
  history = [];
  future = [];
  notify();
}

export function retryLoad() {
  if (phase !== "unreadable") return;
  readDraft();
  notify();
}

// Keeps the unreadable text as a backup key, then starts a blank drawing.
// Returns false (and changes nothing) if the backup could not be written.
export function startNewDrawing() {
  if (phase !== "unreadable") return false;
  try {
    window.localStorage.setItem(`${KEY}.backup.${Date.now()}`, raw);
    window.localStorage.setItem(KEY, "0".repeat(SIZE * SIZE));
  } catch {
    return false;
  }
  cells = new Uint8Array(SIZE * SIZE);
  history = [];
  raw = null;
  phase = "ready";
  saveStatus = "saved";
  notify();
  return true;
}

// A stroke already open (e.g. a second finger) is kept, never restarted.
export function beginStroke() {
  if (phase !== "ready" || before) return;
  before = cells.slice();
  changed = false;
}

// points: [{x, y}]; cells outside the grid are ignored.
export function paintCells(points, value) {
  if (phase !== "ready" || !before) return;
  let touched = false;
  for (const { x, y } of points) {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
    const index = y * SIZE + x;
    if (cells[index] !== value) {
      cells[index] = value;
      touched = true;
    }
  }
  if (touched) {
    changed = true;
    notify();
  }
}

// Ends the stroke in progress (also used when the window closes mid-stroke, so
// the marks already made are kept and saved).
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
  future.push(cells.slice());
  cells = history.pop();
  save();
  notify();
}

export function redo() {
  if (phase !== "ready" || before || future.length === 0) return;
  history.push(cells.slice());
  cells = future.pop();
  save();
  notify();
}

export function clearDrawing() {
  if (phase !== "ready" || before || !cells.some(Boolean)) return;
  pushHistory(cells.slice());
  cells = new Uint8Array(SIZE * SIZE);
  save();
  notify();
}

/** Puts a drawing on the easel, with nothing to undo. False when it couldn't be saved. */
function put(text) {
  cells = Uint8Array.from(text, Number);
  history = [];
  future = [];
  save();
  notify();
  return saveStatus === "saved";
}

/** Pegs the drawing on the line and leaves a clean page: "" when it's done, or why it isn't. */
export function newPage() {
  if (phase !== "ready" || before || !cells.some(Boolean)) return "";
  if (readBlocked) return UNSAVED;
  const said = line.hang(textOf(cells));
  if (!said) put("0".repeat(SIZE * SIZE));
  else notify();
  return said;
}

/** Takes a drawing off the line. What was on the easel is pegged in its place, so neither is lost. */
export function takeDown(text) {
  if (phase !== "ready" || before) return "";
  if (readBlocked) return UNSAVED;
  const [was, undone, redone] = [cells, history, future];
  const said = line.swap(text, was.some(Boolean) ? textOf(was) : null, () => put(text));
  if (said) [cells, history, future] = [was, undone, redone];
  notify();
  return said;
}

/** Drops this page's copy after the saved one was deleted, so it cannot be written back. */
export function forgetDrawing() {
  cells = new Uint8Array(SIZE * SIZE);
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
