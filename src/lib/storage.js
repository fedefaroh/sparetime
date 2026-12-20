// Local storage is optional in Sparetime: private modes, blocked storage and
// quota errors must never stop entry or program use. Every read falls back and
// every write is swallowed, so the in-memory value stays authoritative for the
// current session.

export function readStoredBool(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    return raw === "1";
  } catch {
    return null;
  }
}

export function readStoredString(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStoredString(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Ignore: the preference stays in memory for this session only.
  }
}

export function writeStoredBool(key, value) {
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Ignore: the preference stays in memory for this session only.
  }
}