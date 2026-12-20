// Pixel Draw state: one 32 x 32 drawing, its Undo history and its saved draft.
// It lives in this module so closing and reopening the window keeps the Undo
// history for the page session; the draft in localStorage survives a refresh.
import { useSyncExternalStore } from "react";

export const SIZE = 32;
const KEY = "sparetime.pixeldraw.v1";
const MAX_HISTORY = 50;

let cells = new Uint8Array(SIZE * SIZE); // 1 = black, 0 = white
let history = []; // snapshots from before each completed stroke / clear
let before = null; // snapshot taken when the current stroke began
let changed = false;
let loaded = false;
let saveStatus = "idle"; // idle | saved | failed
let version = 0;
let snapshot = { cells, version, canUndo: false, saveStatus };
const listeners = new Set();

function notify() {
  version += 1;
  snapshot = { cells, version, canUndo: history.length > 0, saveStatus };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePixelDraw() {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}

function save() {
  try {
    window.localStorage.setItem(KEY, Array.from(cells).join(""));
    saveStatus = "saved";
  } catch {
    saveStatus = "failed";
  }
}

function pushHistory(snap) {
  history.push(snap);
  if (history.length > MAX_HISTORY) history.shift();
}

export function loadDraft() {
  if (loaded) return;
  loaded = true;
  window.addEventListener("pagehide", endStroke);
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw && /^[01]+$/.test(raw) && raw.length === SIZE * SIZE) {
      cells = Uint8Array.from(raw, (c) => Number(c));
    }
  } catch {
    saveStatus = "failed";
  }
  notify();
}

export function beginStroke() {
  before = cells.slice();
  changed = false;
}

// points: [{x, y}]; cells outside the grid are ignored.
export function paintCells(points, value) {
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
  if (before || history.length === 0) return;
  cells = history.pop();
  save();
  notify();
}

export function clearDrawing() {
  if (before || !cells.some(Boolean)) return;
  pushHistory(cells.slice());
  cells = new Uint8Array(SIZE * SIZE);
  save();
  notify();
}