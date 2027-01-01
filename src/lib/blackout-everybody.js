// Last One Up. You and some others, loose in the same place, and nobody's with anybody. They see, hear and shoot at each
// other just as they do at you. No drawing in here.
import { BOTTLES, HARD, beside, boards, clear, covers, createNight, fitted, held, hide, hurt, hush, lightAt, look, open, path, person, pierce, reach, settle, stand, tallOf, toss, visit, walk } from "./blackout-rules.js";

import { beam, lit, waits } from "./blackout-beam.js";
import { landed } from "./blackout-hits.js";
const { abs, atan2, cos, hypot, max, min, PI, sin } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const turn = (a) => atan2(sin(a), cos(a));
/** How each gun's used by somebody who isn't you. `much` is what a hit takes, `near` and `far` how close they like to be. */
const USED = {
  rifle: { aim: 0.5, burst: 4, gap: 0.16, hit: 0.56, much: 21, rest: [0.9, 1.8], near: 8, far: 26, mag: 20 },
  smg: { aim: 0.34, burst: 7, gap: 0.085, hit: 0.4, much: 13, rest: [0.7, 1.4], near: 4, far: 13, mag: 30 },
  shotgun: { aim: 0.4, burst: 1, gap: 0.8, hit: 0.85, much: 62, rest: [0.7, 1.1], near: 3, far: 8, mag: 6, short: 9 },
  long: { aim: 1.45, burst: 1, gap: 1.2, hit: 0.5, much: 84, rest: [2.4, 3.8], near: 17, far: 48, mag: 5 },
  pistol: { aim: 0.36, burst: 3, gap: 0.2, hit: 0.5, much: 20, rest: [0.7, 1.3], near: 6, far: 17, mag: 12 },
  revolver: { aim: 0.5, burst: 2, gap: 0.46, hit: 0.55, much: 40, rest: [1, 1.8], near: 6, far: 20, mag: 6 },
  stub: { aim: 0.28, burst: 2, gap: 0.32, hit: 0.85, much: 58, rest: [1.6, 2.2], near: 2.5, far: 6, mag: 2, short: 6 },
};
/** Who's out there. You know them by their hats, and each has a way of going about it, which `does` puts in words. `ears` is how well they hear. */
export const OTHERS = [
  { name: "Flat Cap", kind: "steady", gun: "rifle", way: "careful", pace: 3.4, ears: 1, does: "A rifle, and in no hurry." },
  { name: "Bobble Hat", kind: "rush", gun: "shotgun", way: "bold", pace: 4.9, ears: 1.1, does: "A shotgun, and comes straight at you." },
  { name: "Top Hat", kind: "steady", hat: "top", gun: "long", way: "far", pace: 3, ears: 1, does: "A long rifle, from as far off as possible." },
  { name: "Hard Hat", kind: "lamp", gun: "smg", way: "open", pace: 3.2, ears: 0.9, does: "A quick gun and a big lamp." },
  { name: "Hood", kind: "round", gun: "revolver", quiet: true, way: "dark", pace: 3.9, ears: 1.3, does: "A revolver, and keeps to the dark." },
  { name: "Earmuffs", kind: "rush", hat: "muffs", gun: "pistol", way: "open", pace: 4.4, ears: 0.35, does: "A pistol, and can’t hear you coming." },
  { name: "Straw Hat", kind: "steady", hat: "straw", gun: "stub", way: "wait", pace: 3.4, ears: 1.1, does: "Two barrels, and waits for you to come close." },
  { name: "Night Cap", kind: "round", hat: "night", gun: "rifle", quiet: true, way: "dark", pace: 3.6, ears: 1.2, does: "A rifle, and hardly makes a sound." },
  { name: "Bowler Hat", kind: "steady", hat: "bowler", gun: "smg", way: "bold", pace: 4.2, ears: 1, does: "A quick gun, and plenty of nerve." },
  { name: "Rain Hat", kind: "steady", hat: "rain", gun: "rifle", way: "doors", pace: 3.5, ears: 1.1, does: "A rifle, and watches the doors." },
];
/** When the switch was thrown, if they chose to start with the lights on: long enough ago that they've settled. */
export const LONG_ON = -20;
const USUAL = [0, 1, 2, 3, 4, 5, 6];
export const othersLeft = (w) => w.crew.filter((e) => !e.dead).length;
/** Whether they've got the better of you, so they should be somewhere else. Not once it's gone on long enough. */
const shy = (e) => e.hp < 42 && e.way0 !== "bold" && !e.late;
const about = (w, much) => (w.random() - 0.5) * 2 * much;

/** You, as they see you. */
export const me = (w) => Object.assign(w.me, { x: w.x, z: w.z, y: w.y, top: w.eye, low: w.crouch, lit: w.lit, going: hypot(w.vx, w.vz), dead: w.state !== "play" });
/** Which floor somebody's on, as how high it is. */
export const up = (w, o) => (w.place.ramp ? ((o.y ?? 0) > 0.5 ? o.y : 0) : (o.y ?? 0) > 1.4 ? w.place.upper ?? 0 : 0);
/** Whether two of them are on the same side. Nobody is in Last One Up. */
export const together = (w, a, b) => Boolean(w.sides) && a.side === b.side;
/** Everybody somebody would shoot at. */
export const everyone = (w, e) => [w.me, ...w.crew].filter((o) => o !== e && !o.dead && !together(w, e, o));
const topOf = (o) => (o.you ? o.top : tallOf(o) - 0.15);
/** Something that's happened. `by`, `of` and `gun` are for when it's somebody getting somebody, and `big` is for what you should stop and read. */
export const news = (w, text, more) => { w.news.push({ at: w.time, text, ...more }); };
/** Who got whom, and with what: nothing, if it was quietly. */
export const gotBy = (w, e, by) => ({ by: by.you ? "You" : by.name, of: e.you ? "you" : e.name, gun: by.you ? (w.hush > 0.9 ? null : held(w).kind) : by.gun, mine: Boolean(by.you || e.you) });
const COUNT = ["Nobody", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
/** Somebody's down. `by` is whoever did it. */
function fell(w, e, by) {
  const left = othersLeft(w); if (e.told) return; e.told = true;
  if (w.sides) w.game.count(w, e, by); else news(w, `${by.you ? "You" : by.name} got ${e.name}. ${left ? `${COUNT[left]} left.` : ""}`.trim(), gotBy(w, e, by));
  forget(w, e);
}
/** Nobody's after them any more. */
export function forget(w, e) {
  for (const o of w.crew) if (o.foe === e) { o.foe = null; o.spot = null; o.aim = 0; o.shots = 0; o.way = []; o.know = 0; o.wait = 0.5 + w.random(); }
}
/** Everybody who can hear a shot, or a footstep, and who made it. */
function heard(w, x, z, far, sure, who) {
  for (const e of w.crew) {
    if (e.dead || e === who || (who && together(w, e, who))) continue;
    const d = hypot(e.x - x, e.z - z); if (d > far * e.ears) continue;
    if (!e.foe && (sure || d < 6 || !e.noise || w.time - e.noise.at > 3)) e.noise = { y: who ? up(w, who) : 0, x: x + about(w, d * 0.09), z: z + about(w, d * 0.09), at: w.time, sure, new: true };
  }
}
const hear = (w, x, z, far, sure) => heard(w, x, z, far, sure, w.me);
const lure = (w, x, z, far) => { for (const e of w.crew) if (!e.dead && !e.foe && e.side !== 0 && hypot(e.x - x, e.z - z) < far * e.ears) e.noise = { x, z, at: w.time, sure: true, new: true }; };
/** You've hit somebody, or worse. */
function struck(w, e) {
  if (e.dead) { fell(w, e, w.me); return; }
  turnOn(w, e, w.me);
}
/** Being shot at settles who you're fighting, unless there's somebody nearer. */
export function turnOn(w, e, by) {
  if (together(w, e, by)) return;
  if (e.foe === by) { e.know = 1; e.last = [by.x, by.z, up(w, by)]; e.lost = 0; return; }
  if (e.foe && hypot(e.foe.x - e.x, e.foe.z - e.z) < hypot(by.x - e.x, by.z - e.z) * 0.6) return;
  Object.assign(e, { foe: by, know: 0.8, last: [by.x + about(w, 1.5), by.z + about(w, 1.5), up(w, by)], lost: 0, spot: null, aim: 0, shots: 0, way: [], wait: 0.15 + w.random() * 0.25 });
}

/** Looks round for somebody. Whoever's nearest and best lit, and whoever it was before if there's not much in it. */
function watch(w, e) {
  let best = null, top = 0; e.sees = null; if (w.time < 5) return; // a moment to get your bearings
  for (const o of everyone(w, e)) {
    const [dx, dz] = [o.x - e.x, o.z - e.z], d = hypot(dx, dz), far = (4.8 + min(1, o.lit) * 34) * (e.foe ? 1.4 : 1.15) * (o.low ? 0.75 : 1) * (e.way0 === "far" ? 1.25 : 1) * (w.place.match.sight ?? 1);
    if (d > far || (abs(turn(atan2(-dx, -dz) - e.yaw)) > 1.2 && d > 1.5)) continue;
    if (!clear(e.x, topOf(e), e.z, o.x, topOf(o), o.z) && !clear(e.x, topOf(e), e.z, o.x, topOf(o) - 0.5, o.z)) continue;
    const worth = (1.3 - d / far) * (o === e.foe ? 1.7 : 1) + (d < 5 ? 0.6 : 0);
    if (worth > top) { top = worth; best = o; }
  }
  e.sees = best; e.clear = top;
}
/** Somewhere to go when there's nobody to go after. */
function roam(w, e) {
  if (errand(w, e) || climb(w, e) || w.game.roam?.(w, e)) return;
  const m = w.place.match, all = covers(), far = (x, z) => hypot(x - e.x, z - e.z); let best = null, top = -1e9;
  for (let t = 0; t < 14; t++) {
    const [x, z] = all[Math.floor(w.random() * all.length)], d = far(x, z); if (d < 7) continue;
    if (m.within && !m.within(x, z)) continue;
    const mid = abs(z - m.mid) / m.half, inside = m.inside(x, z), light = w.place.sky + (e.way0 === "dark" || e.way0 === "open" ? lightAt(w, x, 1.2, z) : 0);
    const near = w.crew.some((o) => o !== e && !o.dead && o.goal && hypot(o.goal[0] - x, o.goal[1] - z) < 5) ? 6 : 0;
    const score = w.random() * 5 - d * 0.1 - near + { careful: (abs(x - m.line(z)) > 6 ? 3 : 0) - mid * 3, bold: -mid * 6, open: -mid * 5 + light * 3, dark: -light * 9 - mid * 3, far: (inside ? -4 : 2) + mid * 5, wait: (inside ? 7 : 0) - mid * 2, doors: byDoor(w, x, z) * 6 - mid * 4 }[e.way0];
    if (score > top) { top = score; best = [x, z]; }
  }
  if (!best) return;
  e.goal = best; e.way = path(e.x, e.z, ...best, e.way0 === "dark" ? (x, z) => (abs(x - m.line(z)) < 5 ? 1.5 : 0) + (m.dear?.(x, z) ?? 0) : m.dear ?? null, e.y);
  e.stay = { careful: 3.5, bold: 0.8, open: 1.6, dark: 3, far: 11, wait: 13, doors: 6 }[e.way0] * (0.7 + w.random() * 0.6) * (w.late ? 0.35 : 1);
}

/** Whether a spot's outside somebody's door, 0 or 1, or near whatever there is to hang about by where there are no doors. */
const byDoor = (w, x, z) => Number(w.place.rooms ? w.place.rooms.some((r) => abs(hypot(r.out[0] - x, r.out[1] - z) - 3) < 2) : w.place.match.haunts.some(([a, b]) => hypot(a - x, b - z) < 5));
/** The one who likes to be a long way off goes up where you can see everything, if there's anywhere like that. Somewhere that's nearly all up, `climb` says who else would, and how often. */
function climb(w, e) {
  const { perch, dear, climb: who = { far: 0.6 } } = w.place.match, much = who[e.way0]; e.perched = false; if (!perch || !much || e.y > 1 || (w.place.ramp && e.by) || w.random() > much) return false; // whoever's with you stays with you
  const to = perch[Math.floor(w.random() * perch.length)]; if (w.place.ramp && w.crew.some((o) => o !== e && !o.dead && o.goal === to)) return false; const way = path(e.x, e.z, to[0], to[1], dear, e.y, to[2]); if (!way.length) return false;
  Object.assign(e, { goal: to, way, stay: 20 + w.random() * 14, perched: true }); return true;
}
/** The ones who like it light go and put it on, sooner or later. */
function errand(w, e) {
  const { SWITCH } = w.place;
  if (e.way0 !== "open" || w.power || w.time < 25 || (!e.sent && w.random() > 0.3)) return false;
  const { lever } = w.place.match, to = lever ? beside(...lever) : beside(SWITCH.x, SWITCH.z + 1.2); e.way = path(e.x, e.z, to[0], to[1], null, e.y, to[2]); if (!e.way.length) return false;
  e.goal = to; e.stay = 1.6; return true;
}
/** The switch, which anybody can throw, and which lights the place for everybody until it's shot out a lamp at a time. */
function throwing(w, i, dt) {
  const { SWITCH } = w.place, at = (o) => hypot(o.x - SWITCH.x, o.z - SWITCH.z) < 1.9 && (SWITCH.y < 3 || (o.y ?? 0) > SWITCH.y - 2), on = (who) => { w.use = 0; w.power = w.time; w.events.push({ type: "power" }); if (who) news(w, `${who} put the lights on.`); };
  w.atSwitch = !w.power && !w.back && w.state === "play" && at(w);
  if (w.atSwitch && i.use) { w.use += dt / 1.2; if (w.use >= 1) on(); } else w.use = max(0, w.use - dt * 2);
  if (w.power) return;
  for (const e of w.crew) if (!e.dead && !e.foe && e.way0 === "open" && !e.way.length && at(e)) { e.pull = (e.pull ?? 0) + dt; if (e.pull > 1.2) { on(e.name); return; } }
}

function one(w, e, dt) {
  if (e.dead) { e.dead = min(1, e.dead + dt / 0.55); return; }
  const { k } = e;
  e.moving = 0; e.flash = max(0, e.flash - dt * 7); e.hurt = max(0, e.hurt - dt * 3); e.gap -= dt; e.wait -= dt; e.lost += dt; e.loud = max(0, e.loud - dt * 1.4);
  if (w.time - e.hitAt > 6 && !w.late) e.hp = min(100, e.hp + dt * 11);
  if ((e.at -= dt) <= 0) { e.at = 0.14; e.shine = lightAt(w, e.x, (w.place.ramp ? e.y : 0) + 1.2, e.z); e.lit = clamp(e.shine + (e.kind === "lamp" ? 0.42 : 0) + e.loud * 0.8); watch(w, e); }
  // Making their mind up about whoever they can see.
  if (e.sees) {
    if (e.sees !== e.foe) {
      e.know = e.mind === e.sees ? e.know + dt * (0.6 + e.clear * 2.2) : 0.1; e.mind = e.sees;
      if (e.know > 0.35 && !e.foe) look(e, e.sees.x - e.x, e.sees.z - e.z, dt, 4);
      if (e.know >= 1) Object.assign(e, { foe: e.sees, last: [e.sees.x, e.sees.z, up(w, e.sees)], lost: 0, spot: null, aim: 0, shots: 0, way: [], wait: 0.2 + w.random() * 0.35, noise: null });
      else if (!e.foe && e.know > 0.35) { e.tall += (1 - e.tall) * dt * 6; return; }
    } else { e.know = min(1, e.know + dt * 3); e.last = [e.foe.x, e.foe.z, up(w, e.foe)]; e.lost = 0; }
  }
  e.state = e.foe ? "fight" : "calm";
  if (!e.foe) { quietly(w, e, dt); return; }
  const { foe } = e, could = e.sees === foe, [dx, dz] = [foe.x - e.x, foe.z - e.z], d = hypot(dx, dz);
  // Lost them: go and look where they were, or leave it if that's not how you do things.
  if (e.lost > (shy(e) ? 3.5 : 5)) { const [x, z, y] = e.last; Object.assign(e, { foe: null, mind: null, know: 0, spot: null, aim: 0, shots: 0, way: [], wait: 0.3, noise: shy(e) ? null : { x, z, y, at: w.time, sure: true, new: true }, goal: null }); return; }
  if (e.mag <= 0 && !e.way.length) { e.shots = 0; rest(w, e); }
  if (e.shots > 0) { fire(w, e, foe, d, could, dt); return; }
  if (e.wait > 0 && !e.way.length) { look(e, e.last[0] - e.x, e.last[1] - e.z, dt, 7); if (e.spot?.low) e.tall += (0 - e.tall) * dt * 9; return; }
  if (!e.spot) {
    e.spot = shy(e) ? away(w, e) : null; const here = { x: e.x, z: e.z, out: [e.x, e.z], low: false, open: true };
    if (w.place.match.perch && e.y > 1.4 && d > 6 && !shy(e)) e.spot = here; // there's no better place to shoot from
    const press = !e.spot && e.late && d > 5, round = !press && !e.spot && (w.place.trees || w.place.match.round) ? treed(w, e, d) : null; if (round) e.spot = round; // late on, nobody trades shots from behind things for ever
    if (!e.spot && (press || e.way0 === "bold" || (e.way0 === "wait" && d < 9))) { const a = atan2(e.x - e.last[0], e.z - e.last[1]) + about(w, 0.8), r = press ? max(2.5, d * 0.45) : 3 + w.random() * 2.5, [x, z, y] = beside(e.last[0] + sin(a) * r, e.last[1] + cos(a) * r, e.last[2]); e.spot = { x, z, out: [x, z], low: false, open: true }; e.way = path(e.x, e.z, x, z, null, e.y, y); }
    else if (!e.spot && e.way0 === "dark" && !e.been && d > 7) { e.been = true; const s = e.last[0] > 0 ? -1 : 1, [x, z] = beside(clamp(e.last[0] + s * 5, -w.place.match.side, w.place.match.side), clamp(e.last[1] + (w.random() < 0.5 ? 7 : -7), ...w.place.match.long)); e.spot = { x, z, out: [x, z], low: false, open: true }; e.way = path(e.x, e.z, x, z, open(e.last), e.y); }
    else { e.spot ??= hide(w, e) ?? here; e.way = e.spot === here ? [] : e.spot.round ? path(e.x, e.z, e.spot.x, e.spot.z, open(e.last), e.y) : path(e.x, e.z, e.spot.x, e.spot.z, null, e.y); }
    e.wait = 0;
  }
  if (e.way.length) {
    e.tall += (1 - e.tall) * dt * 8;
    if (could && e.know >= 1 && e.gap <= 0 && !shy(e) && d < min(e.late ? 7 : 13, k.far) && (d < 6 || e.spot.open)) { e.way = []; e.spot = { x: e.x, z: e.z, out: [e.x, e.z], low: false, open: true }; }
    else {
      walk(w, e, e.pace * 1.12, dt, !could); step(w, e, true);
      if (could) { look(e, dx, dz, dt, 8); e.snap = (e.snap ?? 0.6) - dt; if (e.snap <= 0 && e.gap <= 0 && e.mag > 0 && d < k.far + 6 && k.burst > 1) { e.snap = 0.35 + w.random() * 0.6; e.shots = 1; fire(w, e, foe, d, could, dt, 0.5); e.shots = 0; } }
      return;
    }
  }
  const [ox, oz] = e.spot.out, off = hypot(ox - e.x, oz - e.z);
  e.stuck = off > 0.19 ? (e.stuck ?? 0) + dt : 0; if (e.stuck > 1.5) { e.stuck = 0; e.spot = { x: e.x, z: e.z, out: [e.x, e.z], low: false, open: true }; return; } // something's in the way of there
  if (off > 0.12) { const s = min(off, 2.6 * dt); e.x += ((ox - e.x) / off) * s; e.z += ((oz - e.z) / off) * s; e.moving = 2; settle(e, dt); }
  e.tall += (1 - e.tall) * dt * 8;
  if (look(e, e.last[0] - e.x, e.last[1] - e.z, dt, 6) < 0.2 && e.tall > 0.85 && off < 0.2) {
    e.aim += dt / (foe.you ? w.hard.aim : 1);
    if (e.aim < k.aim * (e.way0 === "far" && d < 12 ? 0.6 : 1)) return;
    if (could && e.know >= 1 && e.gap <= 0 && d < k.far * 1.7) { e.shots = min(k.burst, e.mag); e.first = foe.you && w.time > (w.warned ?? 0); if (e.first) w.warned = w.time + 6; }
    else if (e.aim > k.aim + (e.way0 === "far" ? 3 : 1.3)) { e.aim = 0; rest(w, e); e.spot = null; }
  }
}
/** If one of their own is on the way into a room with more than one way in, they take another. Gives back how much worse the door is, for `path`, or null. */
function otherWay(w, e, [x, z]) {
  const room = w.sides && w.place.match.rooms?.find((r) => r.ways > 1 && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1); if (!room) return null;
  const pal = w.crew.find((o) => o !== e && !o.dead && o.side === e.side && o.way.length && o.goal && o.goal[0] > room.x0 && o.goal[0] < room.x1 && o.goal[1] > room.z0 && o.goal[1] < room.z1); if (!pal) return null;
  w.game.going?.(w, e, pal); return (a, b) => (hypot(a - room.door[0], b - room.door[1]) < 1.4 ? 14 : 0);
}
/** Somebody up at a window, or on their way there, isn't fetched down by a noise a long way off. */
const keeps = (w, e) => e.perched && (w.sides || !w.late) && hypot(e.noise.x - e.x, e.noise.z - e.z) > 9;
/** Nobody to fight: listening, going somewhere, or waiting there. */
function quietly(w, e, dt) {
  e.tall += ((e.crept && !e.way.length ? 0.15 : 1) - e.tall) * dt * 6;
  if (e.noise?.new && !(e.wait > 0) && !(e.sent && !w.power) && !keeps(w, e)) { // somebody on their way to the switch isn't drawn off by a noise
    e.noise.new = false; const { x, z, sure, y = 0 } = e.noise, d = hypot(x - e.x, z - e.z);
    e.facing = [x, z]; e.wait = 0.35 + w.random() * 0.5; e.crept = false;
    const go = shy(e) ? 0 : { careful: sure ? 0.45 : 0.3, bold: 1, open: 0.75, dark: 0.85, far: d > 30 ? 0.3 : 0, wait: d < 14 ? 0.5 : 0, doors: 0.6 }[e.way0] + (w.late || w.sides ? 0.4 : 0);
    if (w.random() < go) { const a = atan2(e.x - x, e.z - z) + about(w, 0.7), r = w.late ? 1.4 : min(d * 0.6, e.way0 === "bold" ? 2 : e.k.near * 0.8), to = beside(x + sin(a) * r, z + cos(a) * r, y); e.goal = to; e.way = path(e.x, e.z, to[0], to[1], e.way0 === "dark" ? open([x, z]) : otherWay(w, e, to) ?? w.place.match.dear ?? null, e.y, to[2]); e.stay = 2 + w.random() * 2; e.after = true; }
    return;
  }
  if (e.wait > 0 && !e.way.length) { if (e.facing) look(e, e.facing[0] - e.x, e.facing[1] - e.z, dt, 5); return; }
  if (waits(w, e)) { look(e, e.way[0][0] - e.x, e.way[0][1] - e.z, dt, 5); return; }
  if (e.way.length) { walk(w, e, e.after && e.way0 !== "dark" ? e.pace : e.pace * (e.way0 === "dark" ? 0.55 : 0.72), dt); step(w, e, false); return; }
  if (e.goal) { e.goal = null; e.after = false; e.until = w.time + e.stay; e.crept = e.way0 === "wait" || e.way0 === "far" || shy(e); { const { mid } = w.place.match; e.mid = atan2(e.x, e.z - mid + (abs(e.z - mid) < 8 ? about(w, 20) : 0)); } }
  if (w.time < (e.until ?? 0)) { const a = e.mid + sin(w.time * 0.7 + e.x) * (e.way0 === "far" ? 0.45 : 1.2); e.yaw += clamp(turn(a - e.yaw), -1.6 * dt, 1.6 * dt); return; }
  if (shy(e)) { e.spot = null; e.until = w.time + 4; return; }
  roam(w, e); if (!e.goal) e.until = w.time + 1;
}
/** Their feet, which can be heard like yours. */
function step(w, e, running) {
  const at = Math.floor(e.stride); if (at === e.trod) return; e.trod = at;
  const loud = running || e.moving > 3.6 ? 12 : e.way0 === "dark" ? 2 : 5; heard(w, e.x, e.z, loud, false, e);
  const d = hypot(e.x - w.x, e.z - w.z); if (d < loud * 1.4) w.events.push({ type: "tread", x: e.x, z: e.z, near: 1 - d / (loud * 1.4) });
}
/**
 * Where there are trees to go between, nobody stays behind one for long: they go round to another that sees you from the side, by way of the ones in
 * between, and keep out of the light as they do. On a side, whoever's with them keeps your head down while they go. Gives back a spot, or null.
 */
function treed(w, e, d) {
  if (shy(e) || d < 6 || w.time - (e.wentAt ?? -9) < 3) return null;
  const pal = w.sides ? w.crew.find((o) => o !== e && !o.dead && o.side === e.side && o.foe === e.foe && !o.spot?.round && hypot(o.x - e.x, o.z - e.z) < 22) : null;
  if (w.random() > (pal ? 0.75 : e.way0 === "far" ? 0.15 : 0.45)) return null;
  const { lanes } = w.place.match, [px, pz, high = 0] = e.last, from = atan2(e.x - px, e.z - pz); let best = null, top = -1e9;
  for (const [x, z] of covers()) {
    const far = hypot(x - e.x, z - e.z), to = hypot(x - px, z - pz); if (far > 15 || far < 2.5 || to < max(4, e.k.near * 0.7) || to > d + 3 || w.random() < 0.5) continue;
    const off = abs(turn(atan2(x - px, z - pz) - from)); if (off < 0.4 || off > (w.place.match.round ? 3 : 1.7)) continue;
    const score = off * 4 - far * 0.35 - abs(to - (e.k.near + e.k.far) / 2) * 0.2 - (w.power ? lightAt(w, x, 1.2, z) * 5 : 0) + w.random() * 2 + (lanes ? (abs(x - e.x) < 1.5 ? 1.6 : 0) + (lanes.some((at) => abs(at - x) < 0.8) ? 0.8 : 0) : 0); if (score <= top) continue; // down a row, there's a trunk between you and them every few steps
    if (w.crew.some((o) => o !== e && !o.dead && hypot((o.spot?.x ?? o.x) - x, (o.spot?.z ?? o.z) - z) < 1.8) || clear(x, 0.85, z, px, 1.5 + high, pz)) continue;
    const out = [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].map(([i, j]) => [x + i, z + j]).find(([a, b]) => clear(a, 1.6, b, px, 1.5 + high, pz) && beside(a, b).every((v, k) => k > 1 || abs(v - [a, b][k]) < 0.6)); if (!out) continue;
    top = score; best = { x, z, out, low: out[0] === x && out[1] === z, round: true };
  }
  if (best) { e.wentAt = w.time; if (pal) { w.game.going?.(w, e, pal); pal.wait = 0; pal.shots = max(pal.shots, 3); } }
  return best;
}
/** Out of sight of whoever's winning, and further off. */
function away(w, e) {
  let best = null, top = -1e9; const [px, pz] = e.last;
  for (const [x, z] of covers()) { const d = hypot(x - e.x, z - e.z); if (d > 15 || w.random() < 0.6) continue; const score = hypot(x - px, z - pz) - d * 0.8 + w.random() * 3; if (score > top && !clear(x, 1.4, z, px, 1.5, pz)) { top = score; best = { x, z, out: [x, z], low: true }; } }
  return best;
}
function rest(w, e) {
  const { k } = e; e.aim = 0; e.wait = (k.rest[0] + w.random() * (k.rest[1] - k.rest[0])) * (e.late && e.way0 === "far" ? 0.35 : 1);
  if (e.mag <= 0) { e.mag = k.mag; e.wait += 1.2; }
  if (e.spot && !e.spot.low && !e.spot.open) e.way = [[e.spot.x, e.spot.z]];
  if (e.spot?.open || shy(e) || w.random() < 0.35) e.spot = null;
}
/** Whether one of their own side's in the way, you included. */
function between(w, e, foe) {
  const [dx, dz] = [foe.x - e.x, foe.z - e.z], d = hypot(dx, dz) || 1;
  return [w.me, ...w.crew].some((o) => { if (o === e || o === foe || o.dead || o.side !== e.side || abs((o.y ?? 0) - (e.y ?? 0)) > 1.2) return false; const t = ((o.x - e.x) * dx + (o.z - e.z) * dz) / d; return t > 0.2 && t < d && abs((o.x - e.x) * dz - (o.z - e.z) * dx) / d < 0.45; });
}
/** One shot from somebody who isn't you, at whoever they're after. */
function fire(w, e, foe, d, could, dt, less = 1) {
  look(e, e.last[0] - e.x, e.last[1] - e.z, dt, 5);
  if (e.gap > 0) return;
  if (w.sides && between(w, e, foe)) { e.gap = 0.15; if ((e.held = (e.held ?? 0) + 0.15) > 0.7) { e.held = 0; rest(w, e); e.spot = null; } return; }
  const { k } = e; e.held = 0; e.gap = k.gap; e.shots--; e.mag--; e.flash = 1; e.loud = e.quiet ? 0.3 : 1;
  const y = tallOf(e) - 0.35, aim = topOf(foe), odds = k.hit * less * clamp(1.15 - d / (k.far * 2.2), 0.15, 1) * (foe.going > 5 || foe.moving > 5 ? 0.45 : foe.going > 1.5 || foe.moving > 1.5 ? 0.7 : 1) * (foe.low ? 0.8 : 1) * (0.55 + 0.45 * clamp(foe.lit * 1.6)) * (foe.you && w.time - w.hurtAt < 0.25 ? 0.4 : 1) * (foe.you ? 1 : w.edge?.[e.side] ?? 1);
  const hit = could && !e.first && w.random() < odds; e.first = false;
  const wide = hit ? 0 : 0.35 + w.random() * 0.7, a = w.random() * PI * 2, [tx, ty, tz] = hit ? [foe.x, aim - 0.25, foe.z] : [e.last[0] + cos(a) * wide, aim - 0.1 + sin(a) * wide * 0.6, e.last[1] + sin(a) * wide];
  let [dx, dy, dz] = [tx - e.x, ty - y, tz - e.z]; const n = hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
  const wall = pierce(e.x, y, e.z, dx, dy, dz, 90), floor = dy < 0 ? -y / dy : 1e9, long = hit ? n : min(wall?.t ?? 90, floor);
  const at = [e.x + dx * long, y + dy * long, e.z + dz * long], normal = hit ? null : long === floor ? [0, 1, 0] : wall ? [wall.nx, wall.ny, wall.nz] : null;
  const wood = boards(w, [e.x, y, e.z], [dx, dy, dz], long); w.events.push({ type: "theirs", e, through: wood, hit: hit && foe.you, from: [e.x + dx * 0.6, y, e.z + dz * 0.6], at, normal, ...landed(w, [e.x, y, e.z], at, normal, long === floor ? null : wall?.box), past: could && !hit && Boolean(foe.you) });
  const loud = fitted(e.gun, e.quiet ? "quiet" : "plain").loud; heard(w, e.x, e.z, loud * 1.25, true, e);
  if (e.side !== 0 && hypot(e.x - w.x, e.z - w.z) < loud * 1.6) w.shots.push({ x: e.x, z: e.z, at: w.time });
  if (hit) {
    const much = k.much * (k.short ? clamp(1.25 - d / (k.short * 2), 0.2, 1) : 1);
    if (foe.you) { w.by = e; hurt(w, e, min(much * (e.way0 === "far" ? 0.8 : 0.62), 68) * w.hard.hit); }
    else {
      foe.hp -= much * 0.62; foe.hurt = 1; foe.hitAt = w.time; foe.aim = 0; foe.gap = max(foe.gap, 0.25);
      if (foe.hp <= 0) { foe.dead = 1e-6; foe.fall = [dx, dz]; w.events.push({ type: "fell", x: foe.x, z: foe.z }); fell(w, foe, e); } else turnOn(w, foe, e);
    }
  }
  if (e.shots <= 0 && less === 1) rest(w, e);
}

/** Everything but you, for one step of it. */
export function every(w, i, dt) {
  if (w.state === "done") return;
  w.hush = max(0, w.hush - dt * 2.6);
  toss(w, i, dt);
  w.behind = reach(w);
  if (i.take && w.behind) { hush(w, w.behind); w.behind = null; i.take = false; }
  me(w);
  throwing(w, i, dt);
  if (w.sweep) beam(w, dt, { tell: (x, z, far, who) => heard(w, x, z, far, true, who), news: (text) => news(w, text, { big: true }) });
  if (!w.sides) w.late ||= w.time > 100 || othersLeft(w) <= 2; // it's gone on long enough: they all start looking
  if ((w.late || (w.sides && w.time > 9)) && w.time > (w.nudge ?? 0)) { // whoever's got nothing to go on gets a rough idea of where somebody is
    w.nudge = w.time + 9; for (const e of w.crew) { if (e.dead || e.foe || e.noise?.new || e.by) continue; const o = everyone(w, e).sort((a, b) => hypot(a.x - e.x, a.z - e.z) - hypot(b.x - e.x, b.z - e.z))[0]; if (o) { e.noise = { y: up(w, o), x: o.x + about(w, 5), z: o.z + about(w, 5), at: w.time, sure: true, new: true }; e.wait = w.random() * 1.2; e.until = 0; } }
  }
  w.shots = w.shots.filter((s) => w.time - s.at < 1.6); w.news = w.news.filter((n) => w.time - n.at < 6.5);
  for (const e of w.crew) { e.late = w.late; one(w, e, dt); if (w.state !== "play" && !w.sides) return; }
  if (!w.sides && !othersLeft(w)) { w.ended ??= w.time; if (w.time - w.ended > 1.4) { w.back = w.time; w.state = "done"; w.events.push({ type: "power" }); } }
}
/** Everybody somewhere different, as far from each other as they can be. */
function spread(w, many) {
  const spots = [...w.place.apart], out = [spots.splice(Math.floor(w.random() * spots.length), 1)[0]];
  while (out.length < many) { let k = 0, top = -1; spots.forEach(([x, z], n) => { const d = min(...out.map(([a, b]) => hypot(a - x, b - z))) * (0.85 + w.random() * 0.3); if (d > top) { top = d; k = n; } }); out.push(spots.splice(k, 1)[0]); }
  return out;
}
/** Facing the middle of the place from somewhere in it. */
export const middle = (w, [x, z]) => atan2(x, z - w.place.match.mid);
/** One of OTHERS, standing somewhere and not after anybody yet. */
export const somebody = (w, o, [x, z]) => ({ ...person({ kind: o.kind, x, z, part: 0 }), ...o, way0: o.way, way: [], k: USED[o.gun], mag: USED[o.gun].mag, yaw: middle(w, [x, z]), foe: null, sees: null, mind: null, clear: 0, noise: null, goal: null, hitAt: -9, loud: 0, lit: 0, shine: 0, at: w.random() * 0.14, until: 1.5 + w.random() * 3, mid: middle(w, [x, z]) });
/** What's the same however they're playing it. */
export const loose = (w, hard, game) => Object.assign(w, { job: null, wits: null, fuse: null, pump: null, search: null, sweep: lit(w.place), mend: null, raise: null, hard: HARD[hard], bottles: BOTTLES, news: [], shots: [], late: false, me: { you: true, name: "you" }, game: { step: every, hear, lure, struck, dark: (one) => news(one, "You shot the searchlight out."), behind: true, mend: 5, ...game } });
/** `who` is which of OTHERS are out there, and can be anything from one of them to all ten. */
export function createEverybody({ random = Math.random, hard = "fair", kit, place = "street", who = USUAL, lights = false } = {}) {
  const w = loose(createNight({ random, hard, kit, place }), hard), out = OTHERS.filter((_, n) => who.includes(n));
  visit(w.place); w.all = out.length; if (lights) w.power = LONG_ON;
  const [mine, ...theirs] = spread(w, out.length + 1).sort(() => random() - 0.5);
  const { perch } = w.place.match, n = perch ? out.findIndex((o) => o.way === "far") : -1;
  if (n >= 0) { const by = ([x, z]) => hypot(x - perch[0][0], z - perch[0][1]), k = theirs.indexOf([...theirs].sort((a, b) => by(a) - by(b))[0]); [theirs[n], theirs[k]] = [theirs[k], theirs[n]]; } // whoever wants to be up high starts where they might get there
  w.crew = out.map((o, n) => somebody(w, o, theirs[n]));
  stand(w, { x: mine[0], z: mine[1], yaw: middle(w, mine) });
  me(w);
  return w;
}
/** How many that is, in a word. */
export const countOf = (n) => COUNT[n];
