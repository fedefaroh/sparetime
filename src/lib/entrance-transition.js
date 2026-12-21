// The entrance sequence: blur, buffer, then enter. No React; the route wires it
// to the screen. The glitch itself is CSS on the desktop (see index.css).

export const BLUR_MS = 400;
export const BLUR_PX = 10;
export const OVERSCAN_PX = 32; // the blurred layer extends past the screen
export const RING_SIZE_PX = 48;
export const RING_DOTS = 8;
export const STEP_MS = 90;
// Slow buffering: runs of one-dot steps with holds between them.
export const BUFFER_PATTERN = Object.freeze([{ steps: 8 }, { hold: 380 }, { steps: 5 }, { hold: 550 }, { steps: 10 }]);
export const GLITCH_FRAME_MS = 50;
export const GLITCH_MS = GLITCH_FRAME_MS * 3;

const TIMELINE = BUFFER_PATTERN.flatMap((part) =>
  part.steps ? Array.from({ length: part.steps }, () => ({ wait: STEP_MS, step: true })) : [{ wait: part.hold, step: false }],
);
export const BUFFER_MS = TIMELINE.reduce((total, event) => total + event.wait, 0);

/**
 * start() runs the sequence once; later calls do nothing. onPhase gets "blur"
 * then "buffer"; onStep gets the ring's head dot; onEnter fires once, when the
 * pattern ends and the preload has settled (it repeats the pattern until then;
 * a failed preload counts as settled). Reduced motion enters at once.
 * cancel() stops everything; onEnter never fires after it.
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
  let ready = false;
  let head = 0;

  const later = (ms, fn) => {
    timer = schedule(() => {
      timer = null;
      if (state === "running") fn();
    }, ms);
  };
  const finish = () => {
    state = "entered";
    onEnter();
  };
  const run = (index) => {
    if (index === TIMELINE.length) {
      if (ready) finish();
      else run(0);
      return;
    }
    const { wait, step } = TIMELINE[index];
    later(wait, () => {
      if (step) {
        head = (head + 1) % RING_DOTS;
        onStep(head);
      }
      run(index + 1);
    });
  };

  return {
    start() {
      if (state !== "idle") return;
      if (reduceMotion) {
        finish();
        return;
      }
      state = "running";
      const settle = () => {
        ready = true;
      };
      Promise.resolve().then(preload).then(settle, settle);
      onPhase("blur");
      later(BLUR_MS, () => {
        onPhase("buffer");
        run(0);
      });
    },
    cancel() {
      if (state === "entered") return;
      state = "cancelled";
      if (timer !== null) cancelTimer(timer);
      timer = null;
    },
  };
}