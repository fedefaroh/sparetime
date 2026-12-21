// The one pending return to a program origin (focus, scroll, page), held in
// memory for a single transition. Staged when a program opens another (so
// browser Back restores it) and again by Close from the history entry's origin
// (so it survives a refresh). The origin program takes it once on mount; the
// desktop clears any leftover. Never stored permanently.
import { readEntryReturn, withReturn } from "./program-history.js";

let pending = null;

// The current history entry's own return target (A03-W2-F). Written just
// before leaving it, read when browser Back lands on it again; it lives only
// in this tab's history, so it survives refresh without permanent storage.
// Client-only: call from handlers and effects.
export const markCurrentEntry = (restore) => {
  window.history.replaceState(withReturn(window.history.state, restore), "");
};
export const currentEntryReturn = () => readEntryReturn(window.history.state);

export const stageReturn = (programId, restore) => {
  pending = restore ? { programId, restore } : null;
};

/** The staged restore for `programId`, consumed; null if none or for another program. */
export const takeReturn = (programId) => {
  const next = pending;
  if (!next || next.programId !== programId) return null;
  pending = null;
  return next.restore;
};

/** Read without consuming (safe in a render-time initializer); consume in an effect. */
export const peekReturn = (programId) => (pending?.programId === programId ? pending.restore : null);

export const clearReturn = () => {
  pending = null;
};