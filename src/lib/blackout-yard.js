// The practice yard behind the shed: walls all round, wooden boards to shoot at, and nobody shooting back. No drawing in here.
import { HARD, createNight, eyes, person } from "./blackout-rules.js";

const { abs, hypot, max, min, PI, round } = Math;
export const boxes = [];
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "") => boxes.push({ x0, x1, y0, y1, z0, z1, tone, kind });
export const EDGE = 10, END = -58, SHED = 3.4;
/** The line you shoot from is at 0, and the numbers on the walls are how far it is from there. */
export const MARKS = [10, 20, 30, 40, 50];

box(-EDGE - 0.5, -EDGE, 0, 3.2, END, SHED, 0.42, "brick"); box(EDGE, EDGE + 0.5, 0, 3.2, END, SHED, 0.42, "brick");
box(-EDGE - 0.5, EDGE + 0.5, 0, 3.2, END - 0.5, END, 0.42, "brick");
box(-EDGE - 0.5, EDGE + 0.5, 0, 3, SHED, SHED + 0.4, 0.42, "shed");
box(-EDGE, EDGE, 0, 1.1, END, END + 1.8, 0.5, "bank"); box(-EDGE, EDGE, 1.1, 2, END, END + 0.9, 0.5, "bank"); // earth, to stop what goes past
/** Every gun there is, on a wall of its own by the shed. */
export const RACK = { x0: -8.4, x1: -4.4, z: -3.2, high: 2.35 };
box(RACK.x0, RACK.x1, 0, RACK.high, RACK.z - 0.16, RACK.z, 0.5, "rack");
box(4.6, 7.2, 0, 0.98, -1.5, -0.7, 0.5, "table"); // to lean on
box(7.9, 9.1, 0, 1.7, -4.2, -3, 0.5, "wood"); // and one to lean round
/** What the pop-ups are behind. */
export const COVER = [[-6.6, -4.6, -20.6, "wood"], [0.9, 2.9, -23.6, "bags"], [5.4, 7.4, -20.6, "wood"], [-4, -2, -34.6, "bags"]];
for (const [x0, x1, z, kind] of COVER) box(x0, x1, 0, 0.8, z - 0.5, z + 0.5, 0.5, kind);

/** Lamps down both sides on arms from the wall, one over the guns and one over the shed door, each on the near side of what it lights. `much` is for the ones close to things. Shoot one out and it's put right. */
export const LAMPS = [[-6.4, 2.62, -1.2, 9, 2.95, 0.3], [1.9, 2.65, 2.7, 13, 3, 0.8], [7.4, 3.7, -4.6, 13, 4.1], [-7.4, 3.7, -12.6, 13, 4.1], [7.4, 3.7, -20, 13, 4.1], [-7.4, 3.7, -29, 13, 4.1], [7.4, 3.7, -39, 13, 4.1], [-7.4, 3.7, -48, 13, 4.1]].map(([x, y, z, r, hang, much = 1]) => ({ x, y, z, r, hang, much }));

/** The boards. `rail` is how far it runs each way and how quick; `pop` ones keep down until it's their turn. */
export const BOARDS = [
  { x: -3, z: -8 }, { x: -0.5, z: -9.5 }, { x: 3.6, z: -8 },
  { x: 0, z: -16, rail: [6.6, 1.6] }, { x: 0, z: -29, rail: [7.4, 3.2] },
  { x: -5.6, z: -21.6, pop: true }, { x: 1.9, z: -24.6, pop: true }, { x: 6.4, z: -21.6, pop: true }, { x: -3, z: -35.6, pop: true },
  { x: -5, z: -44 }, { x: 1.6, z: -50 }, { x: 7, z: -55 },
];
const START = { x: 0, z: 1, yaw: 0 };
export const YARD = {
  id: "yard", name: "the yard", START, STARTS: [START], SWITCH: { x: 0, y: 1, z: SHED }, CREW: [], LAMPS, LOOSE: [], boxes, parts: [99],
  grid: { x: -11, z: -59, wide: 22, deep: 63 }, inside: (x, z) => abs(x) < EDGE - 0.1 && z < SHED - 0.1 && z > END, most: 4000, sky: 0.2,
  floor: (x, z) => (z > -4.6 ? "stone" : "grass"), rise: { y: 4, z: -20 },
};

const AGAIN = 2.2, SHOWN = 2.8, LIFT = 7; // seconds down, seconds a pop-up gives you, and how quick they come up
const PARTS = { head: [1.59, 0.19], body: [1.21, 0.3], legs: [0.67, 0.25] }; // where each is on the board, and how big: the same as the rules have it

/** Where a line from your eye crosses the board, as [across, up], with right as you see it. */
function across(e, [x, y, z], [dx, dy, dz]) {
  const t = (e.z - z) / dz;
  return t > 0 && t < 200 ? [(x + dx * t - e.x) * (dz < 0 ? 1 : -1), y + dy * t, t] : null;
}
/** The part of the board a hole's in, brought in if the edge of it was only clipped. */
function placed(u, v, head) {
  const part = head ? "head" : hypot(u, v - PARTS.body[0]) / 0.3 <= hypot(u, v - PARTS.legs[0]) / 0.25 ? "body" : "legs", [cy, r] = PARTS[part], d = hypot(u, v - cy), k = d > r * 0.92 ? (r * 0.92) / d : 1;
  return { u: u * k, v: cy + (v - cy) * k, part };
}
/** Which side of the middle something is, in words: "high and to the left", or nothing if it's near enough. */
function side(u, v, near) {
  const up = v > near ? "high" : v < -near ? "low" : "", over = u > near ? "to the right" : u < -near ? "to the left" : "";
  return up && over ? `${up} and ${over}` : up || over;
}
const NAMES = { head: "Head", body: "Body", legs: "Legs" };
const shots = (n) => `${n} ${n === 1 ? "shot" : "shots"}`;
/** Where one landed. */
function landed({ u, v, part }) {
  const [cy, r] = PARTS[part], off = side(u, v - cy, r * 0.36);
  return off ? `${NAMES[part]}, ${off}` : part === "legs" ? "In the legs" : `Middle of the ${part}`;
}
/** Where one went that didn't. `gap` is how much it missed by. */
function wide(u, v, gap) {
  const just = gap < 0.15 ? "Just " : "", way = v > 1.78 && abs(u) < v - 1.59 ? "over the top" : v < 0.42 && abs(u) < 0.5 ? "under it" : u > 0 ? "past the right side" : "past the left side";
  return just ? just + way : way[0].toUpperCase() + way.slice(1);
}

/** Works out what the last shot did, for the slate: which board, where on it, and how many it's had. */
function mark(w, shot) {
  const from = eyes(w), ways = shot.marks.map(({ at }) => { const d = at.map((v, i) => v - from[i]), long = hypot(...d) || 1; return d.map((v) => v / long); });
  const many = shot.marks.length, whole = [0, 1, 2].map((i) => ways.reduce((sum, d) => sum + d[i], 0) / many);
  const on = new Map();
  shot.marks.forEach((m, k) => {
    if (!m.who) return;
    const hole = across(m.who, from, ways[k]); if (!hole) return;
    on.set(m.who, [...(on.get(m.who) ?? []), placed(hole[0], hole[1], m.head)]);
  });
  for (const [e, holes] of on) { e.holes.push(...holes); e.tried++; e.took++; }
  if (on.size) {
    const [e, holes] = [...on].sort((a, b) => b[1].length - a[1].length)[0], far = round(hypot(e.x - w.x, e.z - w.z)), down = Boolean(e.dead), missed = e.tried - e.took;
    const count = (part) => holes.filter((one) => one.part === part).length, most = ["head", "body", "legs"].sort((a, b) => count(b) - count(a))[0];
    const where = many === 1 ? landed(holes[0]) : `${holes.length} of ${many} landed, ${count(most) === holes.length ? "all" : "most"} in the ${most}`;
    w.yard.note = { e, down, holes: e.holes.slice(-40), fresh: holes.length, title: down ? `Down in ${shots(e.took)}` : where, line: `${down ? `${where}. ` : `${shots(e.took)} so far. `}${far}\u00a0m away.${down && missed ? ` ${missed} went wide.` : ""}` };
    return;
  }
  // Nothing hit: which one was it nearest?
  let best = null;
  for (const e of w.crew) {
    const at = e.dead ? null : across(e, from, whole); if (!at) continue;
    const [u, v, t] = at, gap = min(...Object.values(PARTS).map(([cy, r]) => hypot(u, v - cy) - r));
    if (gap < min(1.1, 0.25 + t * 0.05) && (!best || gap < best.gap)) best = { e, u, v, t, gap };
  }
  if (!best) return;
  const { e, u, v, t, gap } = best, short = shot.marks.every((m) => m.far < t - 0.4);
  e.tried++;
  w.yard.note = { e, down: false, holes: e.holes.slice(-40), fresh: 0, title: short ? "Stopped short of it" : wide(u, v, max(0, gap)), line: `${e.took ? `${shots(e.took)} so far. ` : ""}${round(hypot(e.x - w.x, e.z - w.z))}\u00a0m away.` };
}

/** A clean board, ready to stand up. */
const board = (from) => ({ ...person({ ...from, kind: "board" }), yaw: PI, up: from.pop ? 0 : 1, dead: from.pop ? 1 : 0, want: from.pop ? 0 : 1, until: 0, holes: [], took: 0, tried: 0, way: 1 });

function step(w, i, dt) {
  const { yard } = w;
  for (const event of w.events) if (event.type === "shot" && !event.marked) { event.marked = true; mark(w, event); }
  if (i.take) { i.take = false; w.events.push({ type: "rack" }); } // the guns are never far off
  yard.byGuns = w.z > RACK.z && w.z < 1.5 && w.x < RACK.x1 + 1.2;
  for (const l of w.lamps) if (!l.on) { l.out = (l.out ?? 0) + dt; if (l.out > 8) { l.on = true; l.out = 0; } }
  if (w.time > yard.next) { // one of the pop-ups, never the same twice running
    const all = w.crew.filter((e) => e.pop && !e.want && e.up < 0.02 && e !== yard.last), e = all[Math.floor(w.random() * all.length)];
    if (e) { yard.last = e; e.want = 1; e.hp = 100; e.until = w.time + SHOWN; w.events.push({ type: "board", x: e.x, z: e.z }); }
    yard.next = w.time + 1.7 + w.random() * 2.2;
  }
  for (const e of w.crew) {
    e.hurt = max(0, e.hurt - dt * 4);
    if (e.dead && e.want) { // hit, or coming up
      if (e.hp <= 0) { e.want = 0; e.until = w.time + AGAIN; }
      else if (e.up > 0.75) e.dead = 0;
    } else if (!e.want && !e.pop && w.time > e.until) { e.want = 1; w.events.push({ type: "board", x: e.x, z: e.z }); }
    else if (e.want && e.pop && w.time > e.until) { e.want = 0; e.dead = 1; }
    if (e.want && e.up < 0.02) Object.assign(e, { hp: 100, holes: [], took: 0, tried: 0 }); // a clean one each time
    e.up = max(0, min(1, e.up + (e.want ? 1 : -1.3) * LIFT * dt * (e.want ? 0.55 : 1)));
    if (e.rail && e.up > 0.9) {
      const [far, pace] = e.rail; e.x += e.way * pace * dt;
      if (abs(e.x) > far) { e.x = e.way * far; e.way *= -1; }
    }
  }
}

/** The yard, with these two guns in your hands. `going` is where you were off to when you came out here. */
export function createYard({ random = Math.random, kit, going = "street" } = {}) {
  const w = createNight({ random, kit, place: YARD });
  return Object.assign(w, { hard: HARD.fair, going, crew: BOARDS.map(board), game: { step, hear() {}, lure() {}, again() {} }, yard: { next: 2.5, last: null, note: null, byGuns: false } });
}
