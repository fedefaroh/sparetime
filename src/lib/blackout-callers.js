// Two in Dead Hours who aren't like the rest. The singer from the Regal stands off and cries out, and everybody comes. The smith, at
// five o'clock, is nearly three metres tall and goes through boards as if they weren't there. No drawing in here.
import { clear, settle } from "./blackout-rules.js";
const { abs, hypot, max, min } = Math;

/** How many singers there are each hour. */
export const SINGERS = [0, 0, 1, 1, 2, 2];
/** Seconds: the breath before, which is when a shot stops it, the cry itself, and how long until the next. */
export const BREATH = 0.95, CRY = 1.5, AGAIN = 9;
const HEARD = 45, SEES = 22, NEAR = 8, FAR = 14;

/** The singer's turn. It's true if that's all they're doing for now. */
export function sing(w, e, d, dt) {
  if (e.low || e.climb) { e.cry = 0; return false; }
  const alone = !w.hours.due.length && !w.crew.some((o) => o.kind !== "singer" && !o.dead); // nobody to call, so they come themselves
  if (e.cry) {
    const was = e.cry; e.cry += dt;
    if (was < BREATH && e.hurt > 0.9) { e.cry = 0; e.sung = w.time + 3.5; e.rest = 0.5; w.events.push({ type: "hushed", x: e.x, z: e.z }); return true; }
    if (was < BREATH && e.cry >= BREATH) {
      w.events.push({ type: "cry", x: e.x, z: e.z, e });
      for (const o of w.crew) if (o !== e && !o.dead && hypot(o.x - e.x, o.z - e.z) < HEARD) { o.roused = max(o.roused, 9); o.lure = null; }
      w.hours.next = min(w.hours.next, w.time); w.hours.hurry = 3; // and the next few don't wait their turn
    }
    if (e.cry >= BREATH + CRY) { e.cry = 0; e.sung = w.time + AGAIN; }
    return true;
  }
  if (alone || !e.sees || e.lure || d < 1.7) return false;
  if (d < SEES && w.time > (e.sung ?? 0) && e.up >= 1 && e.hurt < 0.2) { e.cry = 1e-6; w.events.push({ type: "breath", x: e.x, z: e.z }); return true; }
  if (d > FAR) return false;
  if (d < NEAR) { // and not letting you get to them
    const [ax, az] = [(e.x - w.x) / d, (e.z - w.z) / d], s = 2.3 * dt * e.slow * w.quick * (e.hurt > 0.15 ? 0.4 : 1);
    if (clear(e.x, 0.5, e.z, e.x + ax * 0.6, 0.5, e.z + az * 0.6)) { e.x += ax * s; e.z += az * s; e.stride -= s / 1.25; e.moving = 1.8; settle(e, dt); }
  }
  return true;
}

/** How much the smith can take, and how far down each doorway makes them come. */
export const SMITH = { easy: 1000, fair: 1400, hard: 1900 };
const TALL = 2.6, DUCK = 1.05, REEL = 320;
/** What goes on for the smith whatever else they're doing: ducking, feet, and being knocked back on their heels. */
export function loom(w, e, dt) {
  const under = w.place.rooms?.some((r) => e.x > r.x0 - 0.9 && e.x < r.x1 + 0.9 && e.z > r.z0 && e.z < r.z1) || w.place.ways.some((way) => abs(e.x - way.x) < 1.7 && abs(e.z - way.z) < 1.7);
  e.stoop = (e.stoop ?? 0) + max(-dt * 2.4, min(dt * 3.4, (under ? 1 : 0) - (e.stoop ?? 0))); e.tall = TALL - DUCK * e.stoop; e.roused = 2;
  const foot = Math.floor(e.stride); if (foot !== e.foot) { if (e.foot !== undefined) w.events.push({ type: "stomp", x: e.x, z: e.z }); e.foot = foot; }
  e.mark ??= e.hp;
  if (e.mark - e.hp >= REEL && w.time > (e.reeled ?? 0)) { e.mark = e.hp; e.reeled = w.time + 5; e.rest = 1.1; e.grab = 0; w.events.push({ type: "reel", x: e.x, z: e.z }); }
}
/** Somewhere to put a few more rounds if you're nearly out and the smith's still up. */
export function spareOne(w) {
  const { boxes } = w.hours; if (w.time < (w.hours.spared ?? 0) || boxes.some((b) => b.full) || w.guns.reduce((n, g) => n + g.ammo + g.spare, 0) > 14) return;
  w.hours.spared = w.time + 20; const far = [...boxes].sort((a, b) => hypot(b.x - w.x, b.z - w.z) - hypot(a.x - w.x, a.z - w.z)); far[1 + Math.floor(w.random() * 2)].full = true;
}
