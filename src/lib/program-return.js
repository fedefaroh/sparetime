// The one pending return to a program origin (focus, scroll, page), held in
// memory for a single transition. Staged when a program opens another (so
// browser Back restores it) and again by Close from the history entry's origin
// (so it survives a refresh). The origin program takes it once on mount; the
// desktop clears any leftover. Never stored permanently.
let pending = null;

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