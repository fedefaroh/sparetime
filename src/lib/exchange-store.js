// The one market on this device, saved with every change. A new one is saved
// at once, so its first paper is still the same after a refresh. What can’t be read is left
// as it is until something is done. A change in another tab shows here.
import { useSyncExternalStore } from "react";
import { EXCHANGE_KEY, advanceMarket, buyShares, createSimulation, newSeed, normalizeSimulation, passDays, sellShares } from "./exchange-simulation.js";

const INITIAL = { market: null, saved: true };
let state = INITIAL;
const listeners = new Set();
const set = (next) => {
  state = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useExchangeStore = () => useSyncExternalStore(subscribe, () => state, () => INITIAL);

function change(market) {
  let saved = true;
  try {
    window.localStorage.setItem(EXCHANGE_KEY, JSON.stringify(market));
  } catch {
    saved = false;
  }
  set({ market, saved });
}
const read = (raw) => {
  try {
    const value = JSON.parse(raw);
    return value ? normalizeSimulation(value) : createSimulation(newSeed());
  } catch {
    return createSimulation(newSeed());
  }
};

let bound = false;
export function loadExchange() {
  if (state.market) return;
  let raw = null;
  try {
    raw = window.localStorage.getItem(EXCHANGE_KEY);
  } catch {
    // Works for this visit; nothing is kept.
  }
  if (raw === null) change(read(null));
  else set({ market: read(raw), saved: true });
  if (bound) return;
  bound = true;
  window.addEventListener("storage", (event) => {
    if (state.market && state.saved && (event.key === EXCHANGE_KEY || event.key === null)) set({ market: read(event.newValue), saved: true });
  });
}
/** Drops this page's copy after the saved one was deleted or restored. */
export function forgetExchange() {
  set(INITIAL);
  if (bound) loadExchange();
}

export const ringBell = () => change(advanceMarket(state.market));
/** Lets some days go by; returns the company whose news stopped it, or null. */
export function letDaysPass() {
  const { state: market, stopped } = passDays(state.market);
  change(market);
  return stopped;
}
/** Buys or sells; returns why not, or null. */
export function deal(side, id, shares) {
  const { state: market, error } = (side === "buy" ? buyShares : sellShares)(state.market, id, shares);
  if (!error) change(market);
  return error;
}
export const watch = (id, on) => change({ ...state.market, watchlist: on ? [...state.market.watchlist.filter((one) => one !== id), id] : state.market.watchlist.filter((one) => one !== id) });
