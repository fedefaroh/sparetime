// Cancellable capture timing shared by the Camera self-timer and the Photo
// Booth sequence (Phase 2A). No React. Every run gets a token; each timer
// checks it before acting, and cancel bumps it and clears the pending timer,
// so nothing fires late, twice or after the program has gone.

export const SHOTS = 4;
export const BOOTH_COUNTDOWN = 3;
export const CONFIRM_MS = 700;
export const SELF_TIMER_OPTIONS = [0, 3, 10];

export function createSequencer({ schedule = setTimeout, unschedule = clearTimeout } = {}) {
  let token = 0;
  let handle = null;
  const cancel = () => {
    token += 1;
    if (handle !== null) unschedule(handle);
    handle = null;
  };
  return {
    begin() {
      cancel();
      return token;
    },
    later(id, ms, fn) {
      if (id !== token) return;
      handle = schedule(() => {
        handle = null;
        if (id === token) fn();
      }, ms);
    },
    cancel,
    isCurrent: (id) => id === token,
  };
}

// Counts `seconds` down one second at a time, then calls onDone once. With 0
// seconds it fires at once. The run ends (token spent) as onDone is called, so
// a stale timer can never trigger a second capture.
export function startCountdown(seq, seconds, { onTick = () => {}, onDone }) {
  const id = seq.begin();
  const step = (left) => {
    if (left <= 0) {
      seq.cancel();
      onDone(id);
      return;
    }
    onTick(left);
    seq.later(id, 1000, () => step(left - 1));
  };
  step(seconds);
  return id;
}

// The Photo Booth sequence: four exposures, a 3-second countdown before each
// and a short confirmation after. `grab()` returns a processed frame, or null
// when no valid frame from the current camera session is available. The first
// exposure fixes the frame size; a different size later (the device turned)
// stops the sequence rather than produce a stretched strip.
export function createBoothSequence({
  seq,
  grab,
  onUpdate = () => {},
  onShot = () => {},
  onComplete,
  onAbort = () => {},
  shots = SHOTS,
  countdown = BOOTH_COUNTDOWN,
  confirmMs = CONFIRM_MS,
}) {
  let frames = [];
  let size = null;
  let running = false;

  const abort = (reason, notify = true) => {
    seq.cancel();
    const was = running;
    running = false;
    frames = [];
    size = null;
    if (was && notify) onAbort(reason);
  };

  const count = (id, shot, left) => {
    onUpdate({ shot, count: left, confirm: false });
    seq.later(id, 1000, () => (left > 1 ? count(id, shot, left - 1) : capture(id, shot)));
  };

  const capture = (id, shot) => {
    const frame = grab();
    if (!frame || !frame.width || !frame.height) {
      abort("interrupted");
      return;
    }
    if (size && (frame.width !== size.width || frame.height !== size.height)) {
      abort("orientation");
      return;
    }
    size = size ?? { width: frame.width, height: frame.height };
    frames.push(frame);
    onShot(frame, shot - 1);
    if (shot >= shots) {
      const done = frames;
      frames = [];
      size = null;
      running = false;
      seq.cancel();
      onComplete(done);
      return;
    }
    onUpdate({ shot, count: 0, confirm: true });
    seq.later(id, confirmMs, () => count(id, shot + 1, countdown));
  };

  return {
    start() {
      if (running) return false;
      running = true;
      frames = [];
      size = null;
      count(seq.begin(), 1, countdown);
      return true;
    },
    cancel: (reason = "cancelled") => abort(reason),
    dispose: () => abort(null, false),
    isRunning: () => running,
  };
}