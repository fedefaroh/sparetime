// Dead Hours. The clock strikes, and they come out of the doorways, more of them every hour until six. You've only the
// rounds you can find. No drawing in here.
import { isLow, leftTo, limb } from "./blackout-limbs.js";
import { SINGERS, SMITH, loom, sing, spareOne } from "./blackout-callers.js";
import { empty, leave, pick } from "./blackout-finds.js";
import { boarded, climb, comeTo, freshWays, gatesOf, hangWays, nail, nicks, strain } from "./blackout-ways.js";
import { MAPS, BOTTLES, HARD, clear, createNight, eyes, field, fitted, hurt, lean, lightAt, nextBy, settle, squareOf, stand, tallOf, toss, visit } from "./blackout-rules.js";

const { abs, atan2, cos, exp, hypot, max, min, PI, round, sin } = Math;
const turn = (a) => atan2(sin(a), cos(a));
/** The six sorts. `slow` is how they go until something wakes them properly, `grab` is how long you have once they've reached you. */
export const DEAD = {
  walker: { hp: 100, slow: 1.25, pace: 2.35, hurt: 24, grab: 0.55, tall: 1, wide: 1 },
  crawler: { hp: 70, slow: 1.3, pace: 2.7, hurt: 16, grab: 0.45, tall: -0.72, wide: 1 }, // low down, where you aren't looking
  runner: { hp: 60, slow: 2, pace: 5, hurt: 15, grab: 0.34, tall: 0.94, wide: 0.95 },
  big: { hp: 520, slow: 1.2, pace: 1.95, hurt: 46, grab: 0.8, tall: 1.5, wide: 1.4 },
  singer: { hp: 80, slow: 1.5, pace: 2.5, hurt: 12, grab: 0.5, tall: 1.12, wide: 0.9 }, // calls the others to you, and has to be stopped first
  smith: { hp: SMITH.fair, slow: 2, pace: 2.55, hurt: 45, grab: 0.9, tall: 2.6, wide: 1.9 }, // one, at five o'clock
};
const HUGE = { big: 1, smith: 1 };
const LOW = { slow: 0.85, pace: 1.5 }; // somebody you've put on the ground
/** Who comes each hour, in the order they do. */
const COME = [
  ["walker", "walker", "walker", "walker"],
  ["walker", "crawler", "walker", "walker"],
  ["walker", "runner", "walker", "crawler"],
  ["walker", "walker", "crawler", "runner"],
  ["runner", "walker", "crawler", "walker", "runner"],
  ["walker", "runner", "crawler", "walker", "runner"],
];
const MANY = [10, 15, 20, 26, 32, 30], BIG = [0, 0, 1, 1, 2, 2], CROWD = { easy: 12, fair: 18, hard: 22 }, QUICK = { easy: 0.86, fair: 1, hard: 1.1 };
/** How many rounds you have in your pockets for each to begin with. A box is two thirds of that. */
export const ROUNDS = { rifle: 60, pistol: 36, shotgun: 18, smg: 90, long: 15, revolver: 24, stub: 16 };
export const BLAZE = 12, WARM = 1; // seconds: how long every light stays on, and how long the switch takes
const FIRST = 14, QUIET = 22;
export const HOURS = ["Midnight", "One o’clock", "Two o’clock", "Three o’clock", "Four o’clock", "Five o’clock", "Six o’clock"];
/** How many are still about, or still to come. */
export const leftOf = (w) => w.hours.due.length + w.crew.filter((e) => !e.dead).length;

const carry = (w) => { for (const g of w.guns) g.spare ??= ROUNDS[g.kind]; };
/** Two more boxes with something in them, not where there's one already. */
function stock(w) {
  const { boxes } = w.hours;
  for (let n = 0; n < 2; n++) {
    const empty = boxes.filter((b) => !b.full && !b.last); if (!empty.length) break;
    empty[Math.floor(w.random() * empty.length)].full = true;
  }
  for (const b of boxes) b.last = false;
}
/** What you'd have again if you went down before the next one strikes. */
const mark = (w) => { w.hours.kept = { guns: w.guns.map((g) => ({ ...g })), loose: w.loose.map((l) => ({ ...l })), bottles: w.bottles, full: w.hours.boxes.map((b) => b.full), up: w.ways.map((one) => one.up), find: { ...w.hours.find } }; };
function rest(w, long) { Object.assign(w.hours, { phase: "quiet", until: w.time + long, ready: true }); stock(w); leave(w, ROUNDS); mark(w); }
function strike(w) {
  const { hours } = w, { n } = hours, many = max(4, round(MANY[n] * w.hard.many)), all = Array.from({ length: many }, (_, i) => COME[n][i % COME[n].length]);
  for (let k = 0; k < BIG[n]; k++) all.splice(round(many * (0.45 + k * 0.35)), 0, "big");
  for (let k = 0; k < SINGERS[n]; k++) all.splice(round(many * (0.2 + k * 0.4)), 0, "singer");
  if (n === 5) all.splice(round(many * 0.5), 0, "smith");
  Object.assign(hours, { phase: "out", due: all, all: all.length, next: w.time + 1.2 });
  w.events.push({ type: "strike", n: n || 12 });
}
/** Out of a doorway you aren't looking at, and never next to you. */
function rise(w, kind) {
  const [ex, ey, ez] = eyes(w), spots = w.place.dead.doors.map(([x, z]) => ({ x, z, d: hypot(x - w.x, z - w.z) }))
    .filter(({ x, z, d }) => d > 11 && !w.crew.some((e) => !e.dead && hypot(e.x - x, e.z - z) < 0.9) && !(d < 34 && abs(turn(atan2(-(x - w.x), -(z - w.z)) - w.yaw)) < 0.8 && clear(ex, ey, ez, x, 1.4, z)))
    .sort((a, b) => (kind === "smith" ? b.d - a.d : a.d - b.d)).slice(0, kind === "smith" ? 3 : 7); // the smith's a long way off, and you hear them coming
  if (!spots.length) return false;
  const { x, z } = spots[Math.floor(w.random() * spots.length)], k = DEAD[kind];
  w.crew.push({ kind, look: Math.floor(w.random() * 3), x, z, part: 0, state: "up", hp: kind === "smith" ? SMITH[w.hours.hard] : k.hp, tall: k.tall, wide: k.wide, yaw: atan2(-(w.x - x), -(w.z - z)), stride: w.random() * 2, moving: 0, dead: 0, hurt: 0, flash: 0, aim: 0, shots: 0, gap: 0, up: 0, roused: 0, grab: 0, rest: 0, vx: 0, vz: 0, blind: 0, sees: false, at: w.random() * 0.2, way: w.random() * 7, slow: 1 });
  w.events.push({ type: "groan", x, z, kind });
  return true;
}
const hear = (w, x, z, far) => { for (const e of w.crew) if (!e.dead && hypot(e.x - x, e.z - z) < far) e.roused = max(e.roused, 7); };
/** Broken glass, and whoever hears it and hasn't got hold of you goes to it instead. */
function lure(w, x, z, far) {
  const by = field(x, z, 0, w.hours.gates);
  for (const e of w.crew) if (!e.dead && hypot(e.x - x, e.z - z) < far && hypot(e.x - w.x, e.z - w.z) > 2.2) e.lure = { x, z, by, until: w.time + 6 + w.random() * 2 };
}
/** Whoever's near enough in front of you to push off. */
export const close = (w) => w.crew.filter((e) => !e.dead && e.kind !== "smith" && hypot(e.x - w.x, e.z - w.z) < 1.95 + (e.wide - 1) && abs(turn(atan2(-(e.x - w.x), -(e.z - w.z)) - w.yaw)) < 0.95 && abs(w.y - (e.y ?? 0)) < 1.6);
function heave(w) {
  const all = close(w).sort((a, b) => hypot(a.x - w.x, a.z - w.z) - hypot(b.x - w.x, b.z - w.z)).slice(0, 3);
  if (!all.length || w.time < (w.heaved ?? 0)) return all.length > 0;
  w.heaved = w.time + 0.7; w.hush = 1; w.gap = max(w.gap, 0.3);
  for (const e of all) {
    const d = hypot(e.x - w.x, e.z - w.z) || 1, [dx, dz] = [(e.x - w.x) / d, (e.z - w.z) / d], hard = e.kind === "big" ? 2 : 7.5;
    Object.assign(e, { vx: dx * hard, vz: dz * hard, hurt: 1, grab: 0, rest: e.kind === "big" ? 0.4 : 0.95 }); e.hp -= 27;
    if (e.hp <= 0) { e.dead = 1e-6; e.fall = [dx, dz]; w.downs++; w.events.push({ type: "down", e }); }
  }
  w.events.push({ type: "shove" });
  return true;
}

function one(w, e, dt) {
  if (e.low && e.tall > DEAD.crawler.tall) e.tall = max(DEAD.crawler.tall, e.tall - dt * 4.2);
  if (e.dead) { e.dead = min(1, e.dead + dt / 0.55); e.gone = (e.gone ?? 0) + dt; if (e.climb && isLow(e)) e.y = max(0, e.y - dt * 3); return; }
  const k = DEAD[e.kind], [dx, dz] = [w.x - e.x, w.z - e.z], high = w.y - (e.y ?? 0), d = hypot(dx, dz, abs(high) > 1.5 ? high : 0);
  e.up = min(1, e.up + dt / 0.9); e.hurt = max(0, e.hurt - dt * 2.6); e.roused = max(0, e.roused - dt); e.rest -= dt; e.moving = 0;
  if (e.kind === "smith") loom(w, e, dt);
  // Every so often: whether they can see you, and how much light they're standing in.
  if ((e.at -= dt) <= 0) {
    e.at = 0.16; const out = abs(e.x) < 8.3 || e.z < -62;
    e.sees = d < 26 && clear(e.x, max(0.5, tallOf(e) - 0.2), e.z, w.x, w.eye - 0.3, w.z);
    if (e.sees && d < 9) e.roused = max(e.roused, 2.5);
    e.blind = w.power && out ? 1 : 0;
    e.slow = w.power || e.kind === "smith" ? 1 : 1 - 0.42 * min(1, lightAt(w, e.x, (e.y ?? 0) + 1.2, e.z) * 1.5); // they don't like the lamps either
  }
  e.cover = (e.cover ?? 0) + (e.blind - (e.cover ?? 0)) * min(1, dt * 6);
  if (e.low && e.off[0] && e.off[1] && (e.hp -= dt * 7) <= 0) { e.dead = 1e-6; e.fall = [-sin(e.yaw), -cos(e.yaw)]; w.downs++; w.events.push({ type: "down", e }); return; } // nothing left to come with
  if (e.climb) { climb(e, dt * (e.hurt > 0.15 ? 0.4 : 1) * (e.blind ? 0.3 : 1)); return; }
  // Pushed off, and getting their feet back.
  if (abs(e.vx) + abs(e.vz) > 0.2) { e.x += e.vx * dt; e.z += e.vz * dt; const ease = exp(-dt * 5.5); e.vx *= ease; e.vz *= ease; settle(e, dt); lean(w, e, dt); }
  if (e.lure && (w.time > e.lure.until || d < 2)) e.lure = null;
  const low = isLow(e), within = d < 1.3 + (e.wide - 1) * 0.6 + (high > 0.8 ? 0.45 : 0) && high < (low ? 1 : 2.6), blind = e.blind && !HUGE[e.kind];
  if (blind) { e.grab = max(0, e.grab - dt * 3); return; }
  if (e.kind === "singer" && e.grab <= 0 && e.rest <= 0) { if (e.cry || e.sees) face(e, dx, dz, dt, 3); if (sing(w, e, d, dt)) return; }
  if (e.grab > 0 || (within && e.rest <= 0 && e.sees && !e.lure)) { // arms up, and then they have you, unless you've gone
    e.grab += dt; face(e, dx, dz, dt, 5);
    if (e.grab < k.grab * leftTo(e, "grab")) return;
    e.grab = 0; e.rest = 0.75; w.events.push({ type: "swipe", x: e.x, z: e.z });
    if (d < 1.75 + (e.wide - 1) * 0.7 + (high > 0.8 ? 0.45 : 0) && high < (low ? 1 : 2.6) && e.sees) hurt(w, e, (e.low ? min(k.hurt, DEAD.crawler.hurt) : k.hurt) * leftTo(e, "hurt") * w.hard.hit);
    return;
  }
  if (e.rest > 0.25 || (within && e.sees && !e.lure)) { face(e, dx, dz, dt, 4); return; }
  // Coming.
  const goal = e.lure ?? w, near = e.lure ? hypot(goal.x - e.x, goal.z - e.z) : d;
  if (e.lure && near < 1.1) { e.yaw += sin(w.time * 1.7 + e.way) * dt; return; } // looking for whoever it was
  let to = !e.lure && d < 4 && e.sees ? [w.x, w.z] : e.kind === "smith" && w.hours.straight && !e.lure ? nextBy(w.hours.straight, e.x, e.z, e.y, w.hours.through) : nextBy(e.lure ? e.lure.by : w.hours.by, e.x, e.z, e.y, w.hours.gates); to ??= [goal.x, goal.z];
  face(e, to[0] - e.x, to[1] - e.z, dt, e.kind === "runner" && !e.low ? 8 : 4.5);
  if (comeTo(w, e, to, leftTo(e, "tear"), dt)) return;
  const pace = (e.low ? (e.roused || e.lure ? LOW.pace : LOW.slow) * (e.kind === "runner" ? 1.35 : 1) : e.roused || e.lure ? k.pace : k.slow) * (low ? leftTo(e, "crawl") : 1) * (1 - 0.45 * (e.limp ?? 0)) * w.quick * e.slow * (e.hurt > 0.15 && !HUGE[e.kind] ? 0.3 : 1) * (e.blind ? 0.3 : 1) * (e.kind === "runner" ? 1 : 1 + 0.4 * sin(e.stride * PI * 2)) * e.up;
  const off = abs(turn(atan2(-(to[0] - e.x), -(to[1] - e.z)) - e.yaw)), s = min(near, pace * dt * max(0.15, cos(min(1.5, off)))), [fx, fz] = [to[0] - e.x, to[1] - e.z], long = hypot(fx, fz) || 1;
  const was = [e.x, e.z], slips = (o) => (o.slip ?? 0) > w.time;
  e.x += (fx / long) * s; e.z += (fz / long) * s; e.stride += s / 1.25; e.moving = pace;
  if (!slips(e) && e.kind !== "smith") for (const o of w.crew) if (o !== e && !o.dead && !slips(o) && abs((o.y ?? 0) - (e.y ?? 0)) < 1.2) { const [ox, oz] = [e.x - o.x, e.z - o.z], q = hypot(ox, oz), room = 0.32 * (e.wide + o.wide); if (q < room && q > 0.01) { e.x += (ox / q) * (room - q) * 0.35; e.z += (oz / q) * (room - q) * 0.35; } }
  settle(e, dt); lean(w, e, dt);
  // A few of them at once can jam in a doorway. Whoever's got nowhere for a moment squeezes by.
  e.jam = hypot(e.x - was[0], e.z - was[1]) < s * 0.25 ? (e.jam ?? 0) + dt : max(0, (e.jam ?? 0) - dt * 2);
  const { past } = e; // and two can shove each other back and forth and get nowhere, so it's how far they've come as well
  if (!past || w.time > past.until + 0.5) e.past = { x: e.x, z: e.z, until: w.time + 1.6 };
  else if (w.time > past.until) { if (hypot(e.x - past.x, e.z - past.z) < 0.22) e.jam = 2; e.past = null; }
  if (e.jam > 1) { e.jam = 0; e.slip = w.time + 1.2; }
}
const face = (e, dx, dz, dt, quick) => { const off = turn(atan2(-dx, -dz) - e.yaw); e.yaw += max(-quick * dt, min(quick * dt, off)); };

/** The nearest ground to you that they can get to, so there's no corner to stand in that they can't make out a way to. */
function footing(w) {
  const { start } = w.place.dead, all = (w.hours.ground ??= field(start.x, start.z)), good = (x, z) => { const c = squareOf(x, z); return c >= 0 && all[c] < 1e9; };
  if (w.y > 0.3 || good(w.x, w.z)) return [w.x, w.z];
  let best = [w.x, w.z], near = 2.3;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const [x, z] = [w.x + i * 0.5, w.z + j * 0.5], d = hypot(i, j) * 0.5; if (d < near && good(x, z) && clear(w.x, 0.5, w.z, x, 0.5, z)) { near = d; best = [x, z]; } }
  return best;
}
/** Everything but you, for one step of it. */
function step(w, i, dt) {
  const { hours } = w, { SWITCH } = w.place;
  w.hush = max(0, w.hush - dt * 2.6);
  toss(w, i, dt);
  if (i.take && heave(w)) i.take = false;
  nail(w, i, dt);
  w.box = hours.boxes.find((b) => b.full && hypot(b.x - w.x, b.z - w.z) < 2) ?? null;
  if (i.take && w.box) {
    for (const g of w.guns) g.spare = min(round(ROUNDS[g.kind] * 1.5), g.spare + round((ROUNDS[g.kind] * 2) / 3));
    w.bottles = BOTTLES; w.box.full = false; w.box.last = true; w.box = null; i.take = false; w.events.push({ type: "stock" });
  }
  pick(w, i);
  // The big switch puts every light on for a bit, once an hour, and they can't look at it.
  w.atSwitch = hypot(w.x - SWITCH.x, w.z - SWITCH.z) < 1.9;
  if (w.atSwitch && hours.ready && !w.power && i.use) { w.use += dt / WARM; if (w.use >= 1) { w.use = 0; hours.ready = false; w.power = w.time; for (const e of w.crew) e.at = 0; w.events.push({ type: "power" }); } } else w.use = max(0, w.use - dt * 2);
  if (w.power && w.time - w.power > BLAZE) { w.power = 0; for (const e of w.crew) e.at = 0; w.events.push({ type: "cut" }); }
  // Which way you are from everywhere.
  if (!hours.by || w.time > hours.found) { hours.found = w.time + 0.3; hours.gates = gatesOf(w); hours.by = field(...footing(w), w.y, hours.gates); if (w.crew.some((e) => e.kind === "smith" && !e.dead)) { hours.through = gatesOf(w, 2); hours.straight = field(...footing(w), w.y, hours.through); } } // the smith doesn't go round
  if (hours.phase === "quiet" && w.time >= hours.until) strike(w);
  const about = w.crew.filter((e) => !e.dead).length;
  if (hours.phase === "out") {
    if (hours.due.length && w.time > hours.next && about < w.crowd) { if (rise(w, hours.due[0])) { hours.due.shift(); hours.next = w.time + (hours.hurry > 0 ? 0.3 : max(0.45, 1.5 - hours.n * 0.2) * (0.7 + w.random() * 0.6)); hours.hurry = max(0, (hours.hurry ?? 0) - 1); } else hours.next = w.time + 0.3; }
    if (w.crew.some((e) => e.kind === "smith" && !e.dead)) spareOne(w);
    if (!hours.due.length && about <= 3) for (const e of w.crew) e.roused = max(e.roused, 1); // the last few don't keep you waiting
  }
  for (const e of w.crew) { one(w, e, dt); if (w.state !== "play") return; }
  strain(w, dt);
  w.crew = w.crew.filter((e) => !e.dead || e.gone < 8);
  if (about && w.time > (hours.groan ?? 0)) { const all = w.crew.filter((e) => !e.dead && hypot(e.x - w.x, e.z - w.z) < 24), e = all[Math.floor(w.random() * all.length)]; hours.groan = w.time + 0.9 + w.random() * 1.6; if (e) w.events.push({ type: "groan", x: e.x, z: e.z, kind: e.kind }); }
  const gone = hours.phase === "out" ? 1 - leftOf(w) / hours.all : 0;
  hours.shown += (min(6, hours.n + gone) - hours.shown) * min(1, dt * 1.5);
  if (hours.phase === "out" && gone === 1) {
    hours.n++;
    if (hours.n < 6) { rest(w, QUIET); w.events.push({ type: "reached" }); return; }
    hours.phase = "over"; hours.shown = 6; w.back = w.power = w.time; w.state = "done"; w.events.push({ type: "dawn" });
  }
}
/** Up again, from when it last struck, with what you had then. */
function again(w) {
  const { hours } = w, { kept } = hours;
  stand(w, w.place.dead.start);
  w.guns = kept.guns.map((g) => ({ ...g, ammo: fitted(g.kind, g.fit).mag, spare: max(g.spare, round(ROUNDS[g.kind] * 0.75)) })); w.slot = w.to = 0;
  w.loose.forEach((l, k) => Object.assign(l, kept.loose[k])); hours.boxes.forEach((b, k) => { b.full = kept.full[k]; }); w.ways.forEach((one, k) => Object.assign(one, { up: kept.up[k], tear: 0, nail: 0 }));
  Object.assign(w, { crew: [], bottles: max(1, kept.bottles), part: null, thrown: [], hush: 0, power: 0, box: null });
  Object.assign(hours, { phase: "quiet", until: w.time + FIRST, due: [], ready: true, shown: hours.n, by: null, straight: null, find: { ...kept.find }, ups: hours.ups + 1 });
}

const PLACES = new Map(); // each place once, with somewhere to put the boards
const placeOf = (id) => { if (!PLACES.has(id)) PLACES.set(id, boarded(MAPS[id])); return PLACES.get(id); };
export function createDead({ random = Math.random, hard = "fair", kit, place = "street" } = {}) {
  const w = createNight({ random, hard, kit, place: placeOf(place) }), { dead } = w.place;
  visit(w.place);
  Object.assign(w, {
    job: null, wits: null, fuse: null, hard: HARD[hard], crew: [], quick: QUICK[hard], crowd: CROWD[hard],
    game: { step, hear, lure, again, carry, hang: hangWays, limb, nicks, mend: 4.5 }, ways: freshWays(w.place), boarding: null,
    hours: { hard, n: 0, shown: 0, phase: "quiet", until: 0, due: [], all: 0, ready: true, ups: 0, boxes: dead.boxes.map(([x, y, z]) => ({ x, y, z, full: false })) },
    loose: [...w.loose.map((l) => ({ ...l, spare: round((ROUNDS[l.kind] * 2) / 3) })), empty()],
  });
  stand(w, dead.start); carry(w); rest(w, FIRST);
  return w;
}
