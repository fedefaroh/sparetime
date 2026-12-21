// How a program's history entry records where Sparetime opened it from.
// The mark and its origin live in that entry's history state, so they follow
// Back, Forward and refresh exactly, and are private to the tab. Close steps
// back only from a marked entry (the previous entry is the origin); an unmarked
// entry (direct URL, new tab) goes to the desktop instead, so Close can never
// leave the site. Origins only steer where focus and scroll land; every route
// they lead back to is resolved and access-checked again.
export const OPENED_IN_APP = { sparetimeOpenedInApp: true };

const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const MAX_RESTORE_CHARS = 4000;

export function wasOpenedInApp(historyState) {
  return historyState?.sparetimeOpenedInApp === true;
}

/**
 * History state for an in-app opening. `origin` is one of
 * { kind: "desktop", focus?: programId, scrollY?: number }
 * { kind: "program", programId, restore?: small plain object for that program }
 */
export function openedFrom(origin) {
  return { ...OPENED_IN_APP, sparetimeOrigin: origin };
}

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const scroll = (v) => (Number.isFinite(v) && v > 0 ? Math.min(v, 1e6) : 0);

/** A well-formed origin, or null for anything missing, malformed or unknown. */
export function readOrigin(raw, isKnownProgram) {
  if (!isPlainObject(raw)) return null;
  if (raw.kind === "desktop") {
    const focus = typeof raw.focus === "string" && ID.test(raw.focus) ? raw.focus : null;
    return { kind: "desktop", focus, scrollY: scroll(raw.scrollY) };
  }
  if (raw.kind === "program" && typeof raw.programId === "string" && ID.test(raw.programId) && isKnownProgram(raw.programId)) {
    let restore = null;
    if (isPlainObject(raw.restore)) {
      try {
        if (JSON.stringify(raw.restore).length <= MAX_RESTORE_CHARS) restore = raw.restore;
      } catch {
        restore = null;
      }
    }
    return { kind: "program", programId: raw.programId, restore };
  }
  return null;
}

/**
 * The entry being left keeps its own return target as well (A03-W2-F), so
 * browser Back restores focus and place even after a refresh lost memory.
 * Existing state (router keys, the in-app mark and origin) is preserved.
 */
export function withReturn(historyState, restore) {
  return { ...(isPlainObject(historyState) ? historyState : {}), sparetimeReturn: restore };
}

/** The entry's own return target: a small plain object, or null. */
export function readEntryReturn(historyState) {
  const raw = isPlainObject(historyState) ? historyState.sparetimeReturn : null;
  if (!isPlainObject(raw)) return null;
  try {
    return JSON.stringify(raw).length <= MAX_RESTORE_CHARS ? raw : null;
  } catch {
    return null;
  }
}

/** A desktop entry's return target as { id, scrollY }, or null. */
export function desktopReturnOf(restore) {
  if (!isPlainObject(restore)) return null;
  const origin = readOrigin({ ...restore, kind: "desktop" });
  return { id: origin.focus, scrollY: origin.scrollY };
}

/**
 * The shared inter-program contract (SPT-P01): a program may open another only
 * when the destination is a registered id, the origin is well-formed, and the
 * destination is not the origin itself (no self-loop). Identity only: access
 * is still decided by the program route for every destination.
 */
export function isValidDestination(destination, origin, isKnownProgram) {
  if (typeof destination !== "string" || !ID.test(destination) || !isKnownProgram(destination)) return false;
  const from = readOrigin(origin, isKnownProgram);
  return Boolean(from) && !(from.kind === "program" && from.programId === destination);
}

/** The current entry's origin, only when Sparetime opened it. */
export function originOf(historyState, isKnownProgram) {
  return wasOpenedInApp(historyState) ? readOrigin(historyState.sparetimeOrigin, isKnownProgram) : null;
}

/**
 * History state for switching straight from one open program to another
 * (Phase 1D). The switch replaces the current entry and keeps where it was
 * opened from, so Back still lands on that origin (the home environment for a
 * desktop opening) instead of walking through every program. A desktop origin
 * now focuses the program switched to. An entry Sparetime did not open (direct
 * URL, new tab) stays unmarked, so Close still goes safely to /desktop.
 */
export function switchedState(historyState, programId, isKnownProgram) {
  if (!wasOpenedInApp(historyState)) return {};
  if (historyState.sparetimeOrigin === undefined) return { ...OPENED_IN_APP };
  const origin = readOrigin(historyState.sparetimeOrigin, isKnownProgram);
  if (!origin) return {};
  return openedFrom(origin.kind === "desktop" ? { ...origin, focus: programId } : origin);
}

/**
 * What Close does from the current history entry:
 * { action: "back", origin } returns to the origin entry without adding one;
 * { action: "desktop" } is the safe fallback (direct URL, new tab, bad origin).
 * A mark without an origin comes from before origins existed and still steps back.
 */
export function planClose(historyState, isKnownProgram) {
  if (!wasOpenedInApp(historyState)) return { action: "desktop" };
  if (historyState.sparetimeOrigin === undefined) return { action: "back", origin: null };
  const origin = readOrigin(historyState.sparetimeOrigin, isKnownProgram);
  return origin ? { action: "back", origin } : { action: "desktop" };
}