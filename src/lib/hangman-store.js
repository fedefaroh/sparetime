// The one game of Hangman on this device, saved with every letter. Nothing is written until
// something is done, and a change in another tab shows here.
import { useSyncExternalStore } from "react";
import { HANGMAN_KEY, parseHangman } from "./hangman-logic.js";

const INITIAL = { game: null, saved: true };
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
export const useHangmanStore = () => useSyncExternalStore(subscribe, () => state, () => INITIAL);

let bound = false;
export function loadHangman() {
  if (state.game) return;
  let raw = null;
  try {
    raw = window.localStorage.getItem(HANGMAN_KEY);
  } catch {
    // Works for this visit; nothing is kept.
  }
  set({ game: parseHangman(raw), saved: true });
  if (bound) return;
  bound = true;
  window.addEventListener("storage", (event) => {
    if (state.game && state.saved && (event.key === HANGMAN_KEY || event.key === null)) set({ game: parseHangman(event.newValue), saved: true });
  });
}
/** Drops this page's copy after the saved one was deleted or restored. */
export function forgetHangman() {
  set(INITIAL);
  if (bound) loadHangman();
}

/** Applies one of the rules in hangman-logic.js. Returns the game as it now is. */
export function playHangman(rule) {
  const game = rule(state.game);
  if (game === state.game) return game;
  let saved = true;
  try {
    window.localStorage.setItem(HANGMAN_KEY, JSON.stringify(game));
  } catch {
    saved = false;
  }
  set({ game, saved });
  return game;
}
