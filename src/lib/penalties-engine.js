// The rules of penalties, in pitch units (never screen pixels). Aim, bend, power and
// the world clock are read once, as the ball is struck, and the whole shot is
// worked out from them, so the same kick always gives the same result.
import { EXTRA_TIME, LAST, extraKick, findChapter } from "./penalties-chapters.js";

export const VIEW_W = 110;
export const VIEW_H = 100;
export const CX = 55;
export const BALL = { x: 55, y: 82 };
export const GOAL_Y = 38; // the goal line
export const BAR = 12; // how high the crossbar is
export const LIVES = 3; // misses allowed in extra time
const TICK = 1 / 60;
const AIM_STEP = 0.1;
const CHARGE_RATE = 0.62; // full power in about 1.6 seconds
const BEND = 13; // how far a bent ball swings out, at most
const RESULT_TIME = 1.5;
const REACTION = 0.24; // seconds before a keeper moves
const FOOLED = 0.09; // longer, for a bent ball
const POST = 1.4;

const tri = (t, period) => {
  const u = (((t / period) % 1) + 1) % 1;
  return u < 0.5 ? -1 + 4 * u : 3 - 4 * u;
};
export const blockerX = (blocker, clock) => blocker.x + (blocker.amp ? blocker.amp * tri(clock, blocker.period) : 0);
export const keeperX = (keeper, clock) => CX + keeper.amp * tri(clock, keeper.period);
export const windAt = (spec, clock) => (spec.wind ? spec.wind.base + spec.wind.gust * Math.sin((clock / spec.wind.period) * Math.PI * 2) : 0);
export const aimX = (spec, aim) => CX + aim * (spec.goalW / 2 + 8);

export function createRun(id, random = Math.random) {
  const extra = id === EXTRA_TIME;
  return {
    id,
    spec: extra ? extraKick(0, random) : findChapter(id),
    phase: "aim", // aim | flight | result | over | complete
    clock: 0,
    t: 0, // seconds into the flight or the result
    aim: 0,
    bend: 0, // -1 swings out left, 1 swings out right
    charge: 0,
    charging: false,
    goals: 0,
    kicks: [], // true for each goal, false for each miss
    shot: null,
  };
}

export const ballsLeft = (run) => (run.id === EXTRA_TIME ? LIVES - (run.kicks.length - run.goals) : run.spec.balls - run.kicks.length);

export function setAim(run, aim) {
  if (run.phase === "aim") run.aim = Math.max(-1, Math.min(1, Math.round(aim * 20) / 20));
}
export const stepAim = (run, direction) => setAim(run, run.aim + direction * AIM_STEP);
/** Aims at a point across the pitch, as when someone taps it. */
export const aimAt = (run, x) => setAim(run, (x - CX) / (run.spec.goalW / 2 + 8));

export function setBend(run, bend) {
  if (run.phase === "aim" && run.spec.bend) run.bend = bend;
}

export function startCharge(run) {
  if (run.phase !== "aim" || run.charging) return;
  run.charging = true;
  run.charge = 0;
}

export function cancelCharge(run) {
  run.charging = false;
  run.charge = 0;
}

/** Where the ball is, a fraction `f` of the way along its full path: x, y, and height z. */
export function pathAt({ x, bend, drift, top, arc }, f) {
  return {
    x: BALL.x + (x - BALL.x) * f + bend * BEND * Math.sin(Math.PI * Math.min(1, f)) + drift * f * f,
    y: BALL.y + (GOAL_Y - BALL.y) * f,
    z: Math.max(0, top * f + arc * Math.sin(Math.PI * Math.min(1, f))),
  };
}

/** Works out a whole kick. `end` is how far along the path the ball gets. */
export function planShot(spec, { aim, bend, power, clock }) {
  const lift = Math.max(0, Math.min(1, (power - spec.lo) / (spec.hi - spec.lo)));
  const over = power > spec.hi;
  const drift = windAt(spec, clock);
  const path = { x: aimX(spec, aim), bend, drift, top: over ? 18 : lift * 9.5, arc: 2 + lift * 8 };
  const time = (BALL.y - GOAL_Y) / (52 + power * 24); // seconds to the goal line
  const shot = { path, time, end: 1, label: "Goal", goal: true, keeper: null, blocker: null };
  const short = power < spec.lo;
  if (short) Object.assign(shot, { end: 0.3 + 0.6 * (power / spec.lo), label: "Short", goal: false, path: { ...path, top: 0, arc: 1.5 } });

  const blockers = [...(spec.blockers ?? [])].sort((a, b) => b.y - a.y);
  for (const blocker of blockers) {
    const f = (BALL.y - blocker.y) / (BALL.y - GOAL_Y);
    if (f > shot.end) continue;
    const at = pathAt(shot.path, f);
    if (Math.abs(at.x - blockerX(blocker, clock + f * time)) <= blocker.half + 1.2 && at.z <= blocker.height) {
      return { ...shot, end: f, label: "Blocked", goal: false, blocker: blocker.kind };
    }
  }

  const x = path.x + drift;
  if (spec.keeper) {
    const from = keeperX(spec.keeper, clock);
    const reach = spec.keeper.speed * Math.max(0, time - REACTION - (bend ? FOOLED : 0));
    const to = from + Math.max(-reach, Math.min(reach, x - from));
    shot.keeper = { from, to, high: lift > 0.55 };
    if (!short && !over && Math.abs(to - x) <= spec.keeper.half - lift * 1.5) return { ...shot, label: "Saved", goal: false };
  }
  if (short) return shot;
  if (over) return { ...shot, end: 1.25, label: "Over the bar", goal: false };
  const past = Math.abs(x - CX) - spec.goalW / 2;
  if (past > POST) return { ...shot, end: 1.25, label: "Wide", goal: false };
  if (past > 0) return { ...shot, label: "Off the post", goal: false };
  if (past > -POST) return { ...shot, label: "In off the post" };
  return shot;
}

/** Lets go: the ball is struck with whatever power has built up. */
export function kick(run) {
  if (!run.charging || run.phase !== "aim") return;
  run.shot = planShot(run.spec, { aim: run.aim, bend: run.bend, power: run.charge, clock: run.clock });
  run.charging = false;
  run.charge = 0;
  run.phase = "flight";
  run.t = 0;
}

function settle(run, random) {
  const { goal } = run.shot;
  const extra = run.id === EXTRA_TIME;
  if (run.id === LAST) run.phase = "complete"; // the story ends either way
  else if (!extra && run.goals >= run.spec.need) run.phase = "complete";
  else if (extra ? ballsLeft(run) === 0 : ballsLeft(run) < run.spec.need - run.goals) run.phase = "over";
  else {
    run.phase = "aim";
    run.shot = null;
    run.t = 0;
    if (extra && goal) Object.assign(run, { spec: extraKick(run.goals, random), aim: 0, bend: 0 });
  }
}

/** Moves the world on by 1/60 of a second. */
export function step(run, random = Math.random) {
  if (run.phase === "over" || run.phase === "complete") return;
  run.clock += TICK;
  if (run.phase === "aim") {
    if (run.charging) run.charge = Math.min(1, run.charge + CHARGE_RATE * TICK);
    return;
  }
  run.t += TICK;
  if (run.phase === "flight" && run.t >= run.shot.time * run.shot.end) {
    run.phase = "result";
    run.t = 0;
    run.kicks.push(run.shot.goal);
    if (run.shot.goal) run.goals += 1;
  } else if (run.phase === "result" && run.t >= RESULT_TIME) settle(run, random);
}
