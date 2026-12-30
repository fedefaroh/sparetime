// What's kept of the trading floor: what was on the screen, how it was set, what's being watched, and what was drawn on each
// chart. Prices aren't kept; they're always worked out again. No React but the hook that reads it.
import { useSyncExternalStore } from "react";
import { LOOKS, TOOLS } from "./exchange-chart.js";
import { instrumentById } from "./exchange-markets.js";
import { frameById } from "./exchange-prices.js";
import { STUDIES } from "./exchange-studies.js";

export const FLOOR_KEY = "sparetime.exchange.floor";
const MOST = 60; // drawings on one chart
export const FRESH_FLOOR = Object.freeze({ version: 1, shown: "eur-usd", frame: "15m", look: "candles", studies: ["ema", "volume", "sessions"], watching: [], board: null, drawings: {} });
export const BOARDS = Object.freeze([["watching", "Watch list"], ["markets", "Markets"], ["trades", "Trades"]]);

const isPoint = (point) => Number.isFinite(point?.t) && Number.isFinite(point?.p) && point.p > 0;
const isDrawing = (one) => typeof one?.id === "string" && TOOLS.some(({ id, points }) => id === one.kind && id !== "measure" && (points === 1 || isPoint(one.b))) && isPoint(one.a);
const list = (value) => (Array.isArray(value) ? [...new Set(value)] : []);
/** Whatever was saved, keeping everything in it that makes sense. */
export function cleanFloor(value) {
  if (value === null || typeof value !== "object" || value.version !== 1) return FRESH_FLOOR;
  const drawings = value.drawings !== null && typeof value.drawings === "object" ? value.drawings : {};
  return {
    version: 1,
    shown: instrumentById(value.shown) ? value.shown : FRESH_FLOOR.shown,
    frame: frameById(value.frame) ? value.frame : FRESH_FLOOR.frame,
    look: LOOKS.some(([id]) => id === value.look) ? value.look : FRESH_FLOOR.look,
    studies: Array.isArray(value.studies) ? list(value.studies).filter((id) => STUDIES.some((study) => study.id === id)) : FRESH_FLOOR.studies,
    watching: list(value.watching).filter(instrumentById),
    board: BOARDS.some(([id]) => id === value.board) ? value.board : null, // until one's chosen, it's the watch list if there is one
    drawings: Object.fromEntries(Object.entries(drawings).filter(([id, all]) => instrumentById(id) && Array.isArray(all)).map(([id, all]) => [id, all.filter(isDrawing).slice(-MOST).map(({ id: own, kind, a, b }) => ({ id: own, kind, a: { t: a.t, p: a.p }, ...(kind === "level" ? {} : { b: { t: b.t, p: b.p } }) }))]).filter(([, all]) => all.length)),
  };
}

const INITIAL = { floor: null, saved: true };
let state = INITIAL;
const listeners = new Set();
const set = (next) => { state = next; listeners.forEach((listener) => listener()); };
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
export const useFloor = () => useSyncExternalStore(subscribe, () => state, () => INITIAL);

const read = (raw) => { try { return cleanFloor(JSON.parse(raw)); } catch { return FRESH_FLOOR; } };
let bound = false;
export function loadFloor() {
  if (state.floor) return;
  let raw = null;
  try { raw = window.localStorage.getItem(FLOOR_KEY); } catch { /* It works for this visit; nothing is kept. */ }
  set({ floor: read(raw), saved: true });
  if (bound) return;
  bound = true;
  window.addEventListener("storage", (event) => { if (state.floor && (event.key === FLOOR_KEY || event.key === null)) set({ floor: read(event.newValue), saved: true }); });
}
export function forgetFloor() { set(INITIAL); if (bound) loadFloor(); }
/** Changes some of it: `change` is the new parts, or what gives them for how it is now. */
export function setFloor(change) {
  const floor = cleanFloor({ ...state.floor, ...(typeof change === "function" ? change(state.floor) : change) });
  let saved = true;
  try { window.localStorage.setItem(FLOOR_KEY, JSON.stringify(floor)); } catch { saved = false; }
  set({ floor, saved });
}
export const setDrawings = (id, drawings) => setFloor({ drawings: { ...state.floor.drawings, [id]: drawings } });
