// What Signal Room remembers on this device: how far the case has got, and whether sounds are
// described in words. Version 1 held the old broadcast, which this replaced, and is not read.
import { SOLVED } from "./signal-case.js";

export const SIGNAL_LOG_KEY = "sparetime.signalroom.log";
export const EMPTY_LOG = { step: 0, words: false };

/** The saved log, with anything missing or damaged left out. */
export function parseLog(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  if (saved?.version !== 2) return EMPTY_LOG;
  return { step: Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= SOLVED ? saved.step : 0, words: saved.words === true };
}

export const logText = (log) => JSON.stringify({ version: 2, ...log });

/** Moves on from `step`. The same log if another tab has already gone further. */
export const withDone = (log, step) => (log.step > step ? log : { ...log, step: Math.min(SOLVED, step + 1) });
