// Mothlight's rules. Everything here is in course units, never screen pixels, so
// scaling the playfield cannot change distances, collisions or scoring. The run
// moves in fixed 1/120 s ticks, so it plays the same at any refresh rate.
import { ENDLESS, START, extendRoute, findNight } from "./mothlight-nights.js";

export const VIEW_W = 110;
export const VIEW_H = 100;
export const GROUND = 92;
const CEIL = 3;
const SPEED = 30; // horizontal units per second while airborne
const CLIMB = 34; // fastest rise while holding
const FALL = 24; // fastest descent while released
const ACC = 170; // how quickly vertical speed follows the input
const TICK = 1 / 120;
const BAT_REACH = { x: 5, y: 4 };
const AHEAD = 4; // lights an endless route keeps ready past the moth

const wave = ({ range, period }, time) => range * Math.sin((time / period) * Math.PI * 2);
export const lightY = (light, time) => light.y + (light.sway ? wave(light.sway, time) : 0);
export const batY = (bat, time) => bat.y + wave(bat, time);
export const isMiddle = (light, x) => Math.abs(x - light.x) <= Math.max(2.5, light.w * 0.18);

export function createRun(nightId, random = Math.random) {
  const night = findNight(nightId);
  const route = { lights: [], breezes: [], bats: [], ...night };
  if (nightId === ENDLESS) while (route.lights.length < AHEAD) extendRoute(route, random);
  return {
    night: nightId,
    route,
    phase: "perched", // perched | flying | over | complete
    time: 0,
    x: START.x,
    y: START.y,
    slide: 0, // how far from the middle it landed; it walks in as this shrinks
    vy: 0,
    held: false,
    score: 0,
    bright: [], // the lights landed on in the middle, by number
    started: false,
    reason: null, // missed | ground | porch | bat
  };
}

/** The deliberate start of a flight. Does nothing unless the moth is perched. */
export function press(run) {
  if (run.phase === "perched") {
    run.phase = "flying";
    run.started = true;
    run.vy = 0;
    run.slide = 0;
  }
  run.held = run.phase === "flying";
}

export function release(run) {
  run.held = false;
}

function land(run, light, y, random) {
  if (isMiddle(light, run.x)) run.bright.push(run.score);
  run.score += 1;
  run.slide = run.x - light.x;
  run.x = light.x;
  run.y = y;
  run.vy = 0;
  run.held = false;
  if (run.night === ENDLESS) extendRoute(run.route, random);
  run.phase = run.score === run.route.lights.length ? "complete" : "perched";
}

function end(run, reason) {
  run.phase = "over";
  run.reason = reason;
  run.held = false;
}

function tick(run, random) {
  const before = run.time;
  run.time += TICK;
  if (run.phase === "perched") {
    run.slide = Math.abs(run.slide) < 0.2 ? 0 : run.slide * 0.96;
    if (run.score) run.y = lightY(run.route.lights[run.score - 1], run.time);
    return;
  }
  const target = run.held ? -CLIMB : FALL;
  const delta = ACC * TICK;
  run.vy = run.vy < target ? Math.min(target, run.vy + delta) : Math.max(target, run.vy - delta);
  const breeze = run.route.breezes.find(({ x, w }) => run.x >= x && run.x <= x + w);
  const prevY = run.y;
  run.x += SPEED * TICK;
  run.y += (run.vy + (breeze?.push ?? 0)) * TICK;
  if (run.y < CEIL) {
    run.y = CEIL;
    if (run.vy < 0) run.vy = 0;
  }

  if (run.route.bats.some((bat) => Math.abs(bat.x - run.x) < BAT_REACH.x && Math.abs(batY(bat, run.time) - (run.y - 3)) < BAT_REACH.y)) return end(run, "bat");

  const light = run.route.lights[run.score];
  const surface = lightY(light, run.time);
  if (run.x > light.x + light.w / 2) return end(run, "missed");
  if (run.x >= light.x - light.w / 2) {
    if (prevY <= lightY(light, before) && run.y >= surface) return land(run, light, surface, random);
    if (run.y > surface) return end(run, "porch");
  }
  if (run.y >= GROUND) end(run, "ground");
}

/** Moves a run on by 1/60 of a second. Lights and bats keep moving while the moth rests. */
export function step(run, random = Math.random) {
  for (let i = 0; i < 2 && (run.phase === "flying" || run.phase === "perched"); i += 1) tick(run, random);
}
