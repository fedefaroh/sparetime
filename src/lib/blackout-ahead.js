// The place you're going to, made while you're still in the shed choosing, so that it's there when you open the door. One at a time.
import { readyBlackout } from "./blackout-sound.js";

let ahead = null; // { key, canvas, made, ready, gone, failed, done }
const keyOf = (mode, w) => `${mode} ${w.place.id}`;

/** Forgets whichever's being made, if you aren't going there after all. */
export function dropAhead() {
  if (!ahead) return;
  ahead.gone = true;
  ahead.made?.dispose();
  ahead = null;
}
/** Begins on it, or goes on with it if it's the one already begun. `done` is when it can be walked out into, or when it turns out that it can't. */
export function makeAhead(mode, w) {
  const key = keyOf(mode, w);
  if (ahead?.key === key) return ahead;
  dropAhead();
  const one = { key, canvas: document.createElement("canvas"), made: null, ready: false, gone: false };
  one.done = (async () => {
    try {
      const { createView } = await import("./blackout-view.js");
      if (one.gone) return;
      one.made = createView(one.canvas, w);
      await Promise.all([one.made.prepare(true), readyBlackout(w)]);
      if (one.gone) return;
      one.made.out(0);
      one.made.draw(w, 0, true); // once where nobody can see, so the first one you do see isn't late
      one.ready = true;
    } catch {
      one.failed = true;
      if (!one.gone) dropAhead(); // the night tries for itself, and says so if it can't
    }
  })();
  ahead = one;
  return one;
}
/** Hands it over, if it's the right one, and it's good: { canvas, made }. Whoever takes it gives it back. */
export function takeAhead(mode, w) {
  const one = ahead;
  if (!one?.ready || one.key !== keyOf(mode, w) || one.made.gl.getContext().isContextLost()) { dropAhead(); return null; }
  ahead = null;
  return one;
}
