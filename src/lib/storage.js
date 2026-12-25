// Local storage is optional in Sparetime: private modes, blocked storage and
// quota errors must never stop entry or program use. Every read falls back and
// every write is caught, so the in-memory value stays authoritative for the
// current session. Writes report whether they were saved.

// "1" → true, "0" → false; missing, blocked or anything else → null (use the default).
export function readStoredBool(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === "1") return true;
    if (raw === "0") return false;
    return null;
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

/** Every key this browser holds for the site; none when storage is blocked. */
export function storedKeys() {
  try {
    return Array.from({ length: window.localStorage.length }, (_, index) => window.localStorage.key(index));
  } catch {
    return [];
  }
}

/** Whether this browser keeps anything at all: writes and removes one short test entry. */
export function canStore() {
  const key = "sparetime.test";
  try {
    window.localStorage.setItem(key, "1");
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function writeStoredString(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false; // the preference stays in memory for this session only
  }
}

export function writeStoredBool(key, value) {
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
    return true;
  } catch {
    return false; // the preference stays in memory for this session only
  }
}