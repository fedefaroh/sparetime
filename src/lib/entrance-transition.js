// Coming in: the key goes down, the computer's casing passes the edges of the screen, and its window settles on the wall
// at home (useComingIn), with a note for each of its four panes. No React; the route wires this to the screen.
export const RING_DOTS = 8;
export const STEP_MS = 90;
export const SLOW_MS = 400; // the lamp only blinks when getting ready takes longer than this

export const PANES = 4;
export const PANE_START_MS = 60;
export const PANE_MS = 200;
export const PANE_RETURN_MS = 90; // shorter once you have been here before

export const COMING_MS = 950;
export const COMING_BACK_MS = 760;

/** How large the casing gets, from the middle of its screen, for all of it to be off yours. */
export function pastTheEdges({ w, h, open }) {
  const [cx, cy] = [open.x + open.w / 2, open.y + open.h / 2];
  return Math.max(cx / (cx - open.x), (w - cx) / (open.x + open.w - cx), cy / (cy - open.y), (h - cy) / (open.y + open.h - cy)) * 1.04;
}

/** Fills `out` with the window as its mist clears outward from the key: `passed` runs from 0 to 1. */
export function clearsAt({ open, key }) {
  const [kx, ky] = [key.x + key.w / 2 - open.x, key.y - open.y];
  const far = Math.max(...[[0, 0], [open.w, 0], [0, open.h], [open.w, open.h]].map(([x, y]) => Math.hypot(x - kx, y - ky)));
  const near = Math.max(0, ky - open.h);
  return (out, { width, height, misted, clear }, passed) => {
    const reach = near + (far + 40 - near) * passed;
    for (let y = 0, i = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1, i += 1) {
        const ragged = ((x * 7 + y * 13 + ((x * y) & 7) * 5) % 32) + 4; // its edge breaks up into dots
        out[i] = Math.hypot(x - kx, y - ky) + ragged < reach ? clear[i] : misted[i];
      }
    }
  };
}

/** When each note sounds, in ms from the start. */
export const paneTimes = (returning) =>
  Array.from({ length: PANES }, (_, index) => PANE_START_MS + index * (returning ? PANE_RETURN_MS : PANE_MS));

/**
 * start() runs once; later calls do nothing. onPhase gets "waking", then "buffer" if
 * the preload is slow, with onStep counting so the lamp can blink. onEnter fires once, when the
 * preload settles (a failed one counts). Reduced motion enters at once. cancel() stops
 * everything; onEnter never fires after it.
 */
export function createEntranceTransition({
  reduceMotion = false,
  preload,
  onPhase = () => {},
  onStep = () => {},
  onEnter,
  schedule = (fn, ms) => setTimeout(fn, ms),
  cancelTimer = (id) => clearTimeout(id),
}) {
  let state = "idle"; // idle | running | entered | cancelled
  let timer = null;
  let head = 0;

  const stop = () => {
    if (timer !== null) cancelTimer(timer);
    timer = null;
  };
  const finish = () => {
    if (state !== "idle" && state !== "running") return;
    stop();
    state = "entered";
    onEnter();
  };
  const step = () => {
    timer = schedule(() => {
      head = (head + 1) % RING_DOTS;
      onStep(head);
      step();
    }, STEP_MS);
  };

  return {
    start() {
      if (state !== "idle") return;
      if (reduceMotion) {
        finish();
        return;
      }
      state = "running";
      onPhase("waking");
      timer = schedule(() => {
        onPhase("buffer");
        step();
      }, SLOW_MS);
      Promise.resolve().then(preload).then(finish, finish);
    },
    cancel() {
      if (state === "entered") return;
      state = "cancelled";
      stop();
    },
  };
}
