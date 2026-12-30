// The line finished work is pegged to: up to 24 pieces, each a short text, newest first. What's stored and can't be read is
// set aside before anything is written over it. One line for Pixel Draw and one for Pattern Maker. No React.
export const LINE_MAX = 24;
export const FULL = "The line is full. Take down one you don’t want, clear it, then try again.";
export const UNSAVED = "This device isn’t saving, so nothing was moved.";

/** What's on the line, or null when it can't be read. */
export function parseLine(text, isPiece) {
  try {
    const data = JSON.parse(text);
    if (data?.v === 1 && Array.isArray(data.pieces) && data.pieces.every((piece) => typeof piece === "string" && isPiece(piece))) return [...new Set(data.pieces)].slice(0, LINE_MAX);
  } catch {
    // falls through: unreadable
  }
  return null;
}
export const lineText = (pieces) => JSON.stringify({ v: 1, pieces });

export function pegged({ key, aside, isPiece }) {
  let pieces = [], raw = null, blocked = false;
  const line = {
    get pieces() { return pieces; },
    read() {
      let text;
      try { text = window.localStorage.getItem(key); } catch { blocked = true; return; }
      blocked = false;
      const found = text === null ? [] : parseLine(text, isPiece);
      raw = found ? null : text;
      pieces = found ?? [];
    },
    /** Takes what another tab has just saved. */
    adopt(text) {
      const found = text ? parseLine(text, isPiece) : null;
      if (found) { pieces = found; raw = null; }
      return Boolean(found);
    },
    forget() { [pieces, raw, blocked] = [[], null, false]; },
    /** Saves the line as `next`. Nothing changes when it can't. */
    write(next) {
      if (blocked) return false;
      try {
        if (raw !== null) window.localStorage.setItem(`${aside}${Date.now()}`, raw);
        window.localStorage.setItem(key, lineText(next));
      } catch { return false; }
      [pieces, raw] = [next, null];
      return true;
    },
    /** Pegs up `piece`: "" when it's there, or why it isn't. */
    hang(piece) {
      if (pieces.includes(piece)) return "";
      if (pieces.length >= LINE_MAX) return FULL;
      return line.write([piece, ...pieces]) ? "" : UNSAVED;
    },
    /** Takes `piece` down and pegs `instead` (or nothing) in its place. `keep` saves what was taken, and if it can't, the line goes back. */
    swap(piece, instead, keep) {
      const before = pieces, others = before.filter((one) => one !== piece);
      if (others.length === before.length) return "";
      const next = instead && !others.includes(instead) ? before.map((one) => (one === piece ? instead : one)) : others;
      if (!line.write(next)) return UNSAVED;
      if (keep()) return "";
      line.write(before);
      return UNSAVED;
    },
  };
  return line;
}
