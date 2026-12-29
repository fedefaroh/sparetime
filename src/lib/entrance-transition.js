// Coming in: the words go, the desktop gets ready behind the misted window, then the window draws back
// to its place on the wall at home (useComingIn), with a note for each of its four panes. No React; the
// route wires this to the screen.
export const RING_SIZE_PX = 48;
export const RING_DOTS = 8;
export const STEP_MS = 90;
export const SLOW_MS = 400; // the ring only shows when getting ready takes longer than this

export const PANES = 4;
export const PANE_START_MS = 60;
export const PANE_MS = 260;
export const PANE_RETURN_MS = 90; // shorter once you have been here before

export const COMING_MS = 1100;
export const COMING_BACK_MS = 700;

/** When each note sounds, in ms from the start. */
export const paneTimes = (returning) =>
  Array.from({ length: PANES }, (_, index) => PANE_START_MS + index * (returning ? PANE_RETURN_MS : PANE_MS));

/**
 * start() runs once; later calls do nothing. onPhase gets "waking", then "buffer" if
 * the preload is slow, with onStep moving the ring's head. onEnter fires once, when the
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
