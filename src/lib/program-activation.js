// Duplicate activation guard for desktop icons. A fast double-click, a
// double-tap, a held key or mixed input all produce one navigation: while one
// opening is in flight, and for a short cooldown after it starts, further
// activations are ignored.
export const ACTIVATION_COOLDOWN_MS = 700;

export function createActivationGuard(cooldown = ACTIVATION_COOLDOWN_MS) {
  let busy = false;
  let last = -Infinity;
  return async function activate(action, now = Date.now()) {
    if (busy || now - last < cooldown) return false;
    busy = true;
    last = now;
    try {
      await action();
      return true;
    } finally {
      busy = false;
    }
  };
}