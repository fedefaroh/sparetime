// Desktop loading after the entrance: icons arrive in small groups, each
// picture drawn in by quarters. No React; timers are injectable for tests.

export const GROUPS = [3, 2, 3, 2, 2];
export const WAITS_MS = [300, 500, 550, 450, 550];
export const EXTRA_GROUP = 2;
export const EXTRA_WAIT_MS = 500;
export const DRAW_MS = 320;

/** [{ at, shown }]: at `at` ms after the start, the first `shown` icons are visible. */
export function loadingPlan(count) {
  const plan = [];
  let at = 0;
  let shown = 0;
  for (let i = 0; shown < count; i += 1) {
    at += WAITS_MS[i] ?? EXTRA_WAIT_MS;
    shown = Math.min(count, shown + (GROUPS[i] ?? EXTRA_GROUP));
    plan.push({ at, shown });
  }
  return plan;
}

/** Time from the start until the last group has finished drawing in. */
export function loadingDuration(count) {
  const plan = loadingPlan(count);
  return plan.length ? plan[plan.length - 1].at + DRAW_MS : 0;
}

/**
 * Runs the plan. `finish()` shows everything at once (any key, click or tap);
 * `cancel()` stops without finishing. `onDone` runs once.
 */
export function createDesktopLoading({
  count,
  delay = 0,
  onShow,
  onDone,
  schedule = setTimeout,
  cancelTimer = clearTimeout,
}) {
  let timers = [];
  let state = "idle";
  const stop = () => {
    timers.forEach(cancelTimer);
    timers = [];
  };
  const finish = () => {
    if (state === "done") return;
    stop();
    state = "done";
    onShow(count);
    onDone();
  };
  return {
    start() {
      if (state !== "idle") return;
      state = "running";
      for (const step of loadingPlan(count)) timers.push(schedule(() => onShow(step.shown), delay + step.at));
      timers.push(schedule(finish, delay + loadingDuration(count)));
    },
    finish,
    cancel() {
      stop();
      state = "done";
    },
  };
}