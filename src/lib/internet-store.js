// The pages a person kept, and the ones they have been to, on this device. Only pages that
// are really there come back out.
import { useSyncExternalStore } from "react";
import { PAGES } from "./internet-pages.js";

export const INTERNET_KEY = "sparetime.internet";
const EMPTY = { kept: [], been: [], ready: false, saved: true };
let state = EMPTY;
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useInternetStore = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

/** Saved text → { kept, been }, both empty when there is nothing that makes sense. */
export function parseInternet(raw) {
  const known = (ids) => (Array.isArray(ids) ? [...new Set(ids)].filter((id) => typeof id === "string" && Object.hasOwn(PAGES, id)) : []);
  try {
    const data = JSON.parse(raw);
    return { kept: known(data?.kept), been: known(data?.been) };
  } catch {
    return { kept: [], been: [] };
  }
}

function change(patch) {
  const { kept, been } = { ...state, ...patch };
  let saved = true;
  try {
    window.localStorage.setItem(INTERNET_KEY, JSON.stringify({ version: 1, kept, been }));
  } catch {
    saved = false;
  }
  set({ ...patch, saved });
}

let bound = false;
export function loadInternet() {
  if (state.ready) return;
  let raw = null;
  try {
    raw = window.localStorage.getItem(INTERNET_KEY);
  } catch {
    // Works for this visit; nothing is kept.
  }
  set({ ...parseInternet(raw), ready: true });
  if (bound) return;
  bound = true;
  window.addEventListener("storage", (event) => {
    if (state.ready && state.saved && (event.key === INTERNET_KEY || event.key === null)) set(parseInternet(event.newValue));
  });
}
/** Drops this page's copy after the saved one was deleted or restored. */
export function forgetInternet() {
  set(EMPTY);
  if (bound) loadInternet();
}

/** Notes that a page was read. */
export const wentTo = (id) => state.ready && Object.hasOwn(PAGES, id) && !state.been.includes(id) && change({ been: [...state.been, id] });
export const keepPage = (id, keep) => change({ kept: keep ? [...state.kept.filter((one) => one !== id), id] : state.kept.filter((one) => one !== id) });
