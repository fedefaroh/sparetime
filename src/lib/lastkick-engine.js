// Last Kick rules, in pitch units (never screen pixels). Aim and power are
// committed on release and the whole shot is worked out from them and the world
// clock at that moment, so the same aim, power and defender position always give
// the same result at any frame rate.
export const VIEW_W = 110;
export const VIEW_H = 100;
export const CX = 55;
export const BALL = { x: 55, y: 82 };
export const GOAL_Y = 38; // goal line
export const BAR_Y = 26; // crossbar
export const AIM_STEP = 0.2;
const SPEED = 70; // ball speed, units per second
const CHARGE_RATE = 0.7; // full charge in about 1.4 seconds
const RESULT_TIME = 1.1;

// lo: below this power the ball is short. hi: above it the ball goes over the bar.
export const SCENES = [
  { id: "practice", name: "Wet practice field", attempts: 3, goalW: 56, lo: 0.3, hi: 1, mover: null },
  { id: "court", name: "Concrete pickup court", attempts: 3, goalW: 36, lo: 0.5, hi: 0.95,
    mover: { kind: "defender", y: 58, amp: 20, period: 2.6, half: 6 } },
  { id: "lights", name: "Under the lights", attempts: 1, goalW: 42, lo: 0.5, hi: 0.92,
    mover: { kind: "keeper", y: GOAL_Y + 1, amp: 14, period: 2.2, half: 6 } },
];

const tri = (t, period) => {
  const u = (((t / period) % 1) + 1) % 1;
  return u < 0.5 ? -1 + 4 * u : 3 - 4 * u;
};
export const moverX = (mover, clock) => CX + mover.amp * tri(clock, mover.period);
export const aimX = (scene, aim) => CX + aim * (scene.goalW / 2 + 8);

export function createRun() {
  return { scene: 0, used: 0, aim: 0, charge: 0, charging: false, source: null, phase: "aim", // aim | flight | result | failed | end
    clock: 0, phaseT: 0, shot: null, label: null, scored: false };
}
export const cloneRun = (run) => ({ ...run, charging: false, charge: 0, source: null, shot: run.shot ? { ...run.shot } : null });

export function stepAim(run, direction) {
  if (run.phase !== "aim") return;
  run.aim = Math.max(-1, Math.min(1, Math.round((run.aim + direction * AIM_STEP) * 10) / 10));
}

export function startCharge(run, source) {
  if (run.phase !== "aim" || run.charging) return;
  run.charging = true;
  run.source = source;
  run.charge = 0;
}

export function cancelCharge(run) {
  run.charging = false;
  run.charge = 0;
  run.source = null;
}

const lerp = (a, b, f) => a + (b - a) * f;
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

function plan(run) {
  const scene = SCENES[run.scene];
  const power = run.charge;
  const tx = aimX(scene, run.aim);
  const mover = scene.mover;
  const goalTarget = { x: tx, y: GOAL_Y };
  let label = "Goal";
  let to = { x: tx, y: GOAL_Y - 6 };
  let arc = 5;

  if (power < scene.lo) {
    const frac = 0.3 + 0.6 * (power / scene.lo);
    to = { x: lerp(BALL.x, tx, frac), y: lerp(BALL.y, GOAL_Y, frac) };
    return { label: "Short", to, arc: 3 };
  }
  const far = power > scene.hi ? { x: tx, y: 14 } : goalTarget;
  if (mover?.kind === "defender") {
    const frac = (BALL.y - mover.y) / (BALL.y - far.y);
    const bx = lerp(BALL.x, far.x, frac);
    const arrives = (frac * dist(BALL, far)) / SPEED;
    if (Math.abs(bx - moverX(mover, run.clock + arrives)) <= mover.half + 1) {
      return { label: "Blocked", to: { x: bx, y: mover.y }, arc: 2 };
    }
  }
  if (power > scene.hi) return { label: "Over", to: far, arc: 14 };
  if (Math.abs(tx - CX) > scene.goalW / 2) return { label: "Wide", to: { x: tx, y: GOAL_Y - 4 }, arc };
  if (mover?.kind === "keeper") {
    const arrives = dist(BALL, goalTarget) / SPEED;
    if (Math.abs(moverX(mover, run.clock + arrives) - tx) <= mover.half + 1.5) {
      label = "Saved";
      to = { x: tx, y: GOAL_Y + 1 };
    }
  }
  return { label, to, arc };
}

/** Release: commit aim and power and start exactly one shot. */
export function release(run, source) {
  if (!run.charging || run.source !== source || run.phase !== "aim") return;
  const result = plan(run);
  const len = dist(BALL, result.to);
  run.shot = { to: result.to, arc: result.arc, t: 0, dur: len / SPEED, label: result.label };
  run.charging = false;
  run.charge = 0;
  run.source = null;
  run.used += 1;
  run.phase = "flight";
}

function settle(run) {
  const scene = SCENES[run.scene];
  const label = run.label;
  run.shot = null;
  run.label = null;
  run.phaseT = 0;
  if (run.scored && run.scene < SCENES.length - 1) {
    run.scene += 1;
    run.used = 0;
    run.scored = false;
    run.phase = "aim";
  } else if (run.scene === SCENES.length - 1) {
    run.phase = "end";
    run.label = label; // the closing outcome stays on screen
  } else {
    run.phase = run.used >= scene.attempts ? "failed" : "aim";
  }
}

export function retryScene(run) {
  run.used = 0;
  run.scored = false;
  run.shot = null;
  run.label = null;
  run.phase = "aim";
}

/** Advance the world by `seconds` of real time. Only call while unpaused. */
export function advance(run, seconds) {
  const dt = Math.min(seconds, 0.25);
  run.clock += dt;
  if (run.phase === "aim" && run.charging) run.charge = Math.min(1, run.charge + CHARGE_RATE * dt);
  if (run.phase === "flight") {
    run.shot.t += dt;
    if (run.shot.t >= run.shot.dur) {
      run.shot.t = run.shot.dur;
      run.label = run.shot.label;
      run.scored = run.label === "Goal";
      run.phase = "result";
      run.phaseT = 0;
    }
  } else if (run.phase === "result") {
    run.phaseT += dt;
    if (run.phaseT >= RESULT_TIME) settle(run);
  }
}