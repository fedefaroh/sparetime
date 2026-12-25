// What a restore brought back, carried over the one page load that follows it.
const KEY = "sparetime.restored";

export function noteRestored(names) {
  try {
    window.sessionStorage.setItem(KEY, names);
  } catch {
    // Only the message after the reload is lost.
  }
}

/** The names, once; null when nothing was just restored. */
export function takeRestored() {
  try {
    const names = window.sessionStorage.getItem(KEY);
    window.sessionStorage.removeItem(KEY);
    return names;
  } catch {
    return null;
  }
}
