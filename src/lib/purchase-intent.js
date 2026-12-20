// The purchase a guest chose before signing in, so it can resume afterward.
const KEY = "sparetime-purchase-intent";

export function saveIntent(scope) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(scope));
  } catch {
    // Storage blocked: the visitor simply chooses again after signing in.
  }
}

export function takeIntent() {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}