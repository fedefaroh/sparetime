// How you go out of the shed, moment by moment. No pictures here, and nothing that needs them, so the sounds can go by it too.
import { clear } from "./blackout-rules.js";

export const OUT = 2.5; // seconds
export const WIDE = 1.02; // the door
export const DOOR_AT = 0;
const END = -1.15, FROM = [0.2, 2.9]; // you finish just outside, and begin at the bench
const ease = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const PUSH = 0.62, SWING = 0.75; // when the door goes, and how long it takes
const STEPS = 5;
/** Where your eye is, { x, z, up, yaw, pitch, roll }, and how far `open` the door is, from 0 to 1. Out is down z, past the door at 0, and you come to rest where the night begins. */
export function outAt(t) {
  const go = Math.max(0, Math.min(1, (t - 0.12) / (OUT - 0.12))), along = go + (Math.sin(go * Math.PI * 2) / (Math.PI * 2)) * -0.55; // off gently, and to a stop
  const turn = 1 - ease(t / 0.72), step = go * STEPS * Math.PI, sway = Math.sin(go * Math.PI);
  return {
    x: FROM[0] * (1 - ease(go * 2)), z: FROM[1] + (END - FROM[1]) * along, up: Math.abs(Math.sin(step)) * 0.032 * sway, yaw: turn * 1.3, pitch: -0.05 * turn, roll: Math.sin(step) * 0.005 * sway,
    open: ease((t - PUSH) / SWING), low: 1 - ease((t - OUT + 0.75) / 0.75),
  };
}
/** What's heard between two moments of it: "latch", "door", "board" for a foot indoors and "foot" for one outside. */
export function heardOut(from, to) {
  const all = [], past = (at) => from < at && to >= at;
  if (past(PUSH - 0.08)) all.push("latch");
  if (past(PUSH + 0.04)) all.push("door");
  for (let n = 1; n <= STEPS; n += 1) { const at = 0.12 + ((n - 0.15) / STEPS) * (OUT - 0.12); if (past(at)) all.push(outAt(at).z > DOOR_AT ? "board" : "foot"); }
  return all;
}
/** Which way the door should face: the way you'd have been looking, or the nearest to it that isn't straight at a wall. */
export function openWay(w) {
  const y = 1.3, far = (yaw) => { for (let d = 2; d <= 14; d += 2) if (!clear(w.x, y, w.z, w.x - Math.sin(yaw) * d, y, w.z - Math.cos(yaw) * d)) return d - 2; return 14; };
  let best = [w.yaw, -Infinity];
  for (let i = 0; i < 24; i += 1) {
    const turn = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 12), yaw = w.yaw + turn;
    const score = Math.min(far(yaw), far(yaw - 0.28) + 2, far(yaw + 0.28) + 2) - Math.abs(turn) * 1.6;
    if (score > best[1] + 1e-6) best = [yaw, score];
  }
  return Math.atan2(Math.sin(best[0]), Math.cos(best[0]));
}
