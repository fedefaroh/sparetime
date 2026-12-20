// Mothlight rules. Everything here is in course units, never screen pixels, so
// scaling the playfield cannot change distances, collisions or scoring.
// Movement is advanced in fixed 1/120 s steps from elapsed time, so the run
// plays the same at any refresh rate.
export const VIEW_W = 110;
export const VIEW_H = 100;
export const GROUND = 92;
export const CEIL = 3;
export const SPEED = 30; // horizontal units per second while airborne
export const CLIMB = 34; // fastest rise while holding
export const FALL = 24; // fastest descent while released
export const ACC = 170; // how quickly vertical speed follows the input
const STEP = 1 / 120;

// x and y are the perch centre and surface; w is its width. The start is a plain
// porch; the six lit porch lights follow, each farther and narrower than the last.
export const START = { x: 14, y: 66, w: 26 };
export const LIGHTS = [
  { x: 58, y: 66, w: 28 },
  { x: 110, y: 58, w: 22 },
  { x: 168, y: 70, w: 18 },
  { x: 230, y: 52, w: 16 },
  { x: 298, y: 68, w: 14 },
  { x: 372, y: 56, w: 14 },
];
export const COURSE_END = LIGHTS[LIGHTS.length - 1].x + 40;

export function createRun() {
  return {
    phase: "perched", // perched | flying | over | complete
    x: START.x,
    y: START.y,
    vy: 0,
    held: false,
    score: 0,
    started: false,
    reason: null, // missed | ground | porch
    acc: 0,
  };
}

/** The deliberate start of a flight. Does nothing unless the moth is perched. */
export function press(run) {
  if (run.phase === "perched") {
    run.phase = "flying";
    run.started = true;
    run.vy = 0;
    run.acc = 0;
  }
  run.held = run.phase === "flying";
}

export function release(run) {
  run.held = false;
}

function land(run, light) {
  run.score += 1;
  run.x = light.x;
  run.y = light.y;
  run.vy = 0;
  run.held = false;
  run.phase = run.score === LIGHTS.length ? "complete" : "perched";
}

function end(run, reason) {
  run.phase = "over";
  run.reason = reason;
  run.held = false;
}

function tick(run, dt) {
  const target = run.held ? -CLIMB : FALL;
  const delta = ACC * dt;
  run.vy = run.vy < target ? Math.min(target, run.vy + delta) : Math.max(target, run.vy - delta);
  const prevY = run.y;
  run.x += SPEED * dt;
  run.y += run.vy * dt;
  if (run.y < CEIL) {
    run.y = CEIL;
    if (run.vy < 0) run.vy = 0;
  }

  const light = LIGHTS[run.score];
  const left = light.x - light.w / 2;
  const right = light.x + light.w / 2;
  if (run.x >= left && run.x <= right) {
    if (prevY <= light.y && run.y >= light.y) return land(run, light);
    if (run.y > light.y) return end(run, "porch");
  } else if (run.x > right) {
    return end(run, "missed");
  }
  if (run.y >= GROUND) end(run, "ground");
}

/** Advance a flying run by `seconds` of real time. */
export function advance(run, seconds) {
  if (run.phase !== "flying") return;
  run.acc += Math.min(seconds, 0.1);
  while (run.acc >= STEP && run.phase === "flying") {
    run.acc -= STEP;
    tick(run, STEP);
  }
}