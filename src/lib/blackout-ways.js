// The ways in, in Dead Hours: every doorway and every empty shop window, and what's nailed across them. A board stops anybody getting
// through, you as well, but you can see and shoot between them. They pull them off one at a time. No drawing in here.
import { squareOf } from "./blackout-rules.js";
const { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math;
const turn = (a) => atan2(sin(a), cos(a)), clamp = (v, lo, hi) => max(lo, min(hi, v));
/** How many boards it takes, and how long each is to put up, and to pull off for one of them on their own. */
export const BOARDS = 4, NAIL = 0.72, TEAR = 2.5;
const REACH = 1.55, KICK = 0.4, PLANK = 30, OVER = 14; // the last two are how far round they'd sooner go than pull off a board, or climb in: 10 is a metre
const TEARS = { walker: 1, crawler: 0.55, runner: 0.85, big: 2.6, singer: 0.6, smith: 1 }, MOST = 2.8, CLIMBS = { walker: 1.35, crawler: 1.9, runner: 0.75, big: 1.9, singer: 1.3, smith: 1.5 }, BLOW = 0.75; // how long the smith takes over each swing at them
/** A place with boards to put up, made from one with `dead.gaps`: the same place, and something solid in each way for when it's boarded. */
export function boarded(place) {
  const ways = [...place.dead.gaps, ...place.doors.map((d, i) => ({ x: d.x, z: d.z, along: d.along, wide: d.wide, y0: 0, y1: 2.2, door: i }))].map((way, n) => {
    const [a, c] = way.along === "x" ? [way.wide / 2, 0.09] : [0.09, way.wide / 2];
    return { ...way, n, box: { x0: way.x - a, x1: way.x + a, y0: way.y0, y1: way.y1, z0: way.z - c, z1: way.z + c, tone: 0.5, kind: "door", wire: true, open: true } };
  });
  return { ...place, boxes: [...place.boxes, ...ways.map((way) => way.box)], ways };
}
/** Where a point is from a way: how far through it, and how far along it. */
const from = (way, x, z) => (way.along === "x" ? [z - way.z, x - way.x] : [x - way.x, z - way.z]);
const spot = (way, through, along) => (way.along === "x" ? [way.x + along, way.z + through] : [way.x + through, way.z + along]);
/** What's up on a new night. Somebody had started on two of the windows. */
export const freshWays = (place) => place.ways.map((way) => ({ up: place.dead.begun.includes(way.n) ? 2 : 0, tear: 0, nail: 0, side: -Math.sign(way.x) || 1, at: -9 }));
/** Makes what's solid in the place agree with this night. */
export function hangWays(w) { w.place.ways.forEach((way, n) => { const shut = w.ways[n].up > 0; way.box.open = !shut; if (way.door !== undefined) w.doors[way.door].barred = shut; }); }

/** What it costs them to come in each way, for `field` and `nextBy`. `plank` is what each board adds. */
export function gatesOf(w, plank = PLANK) {
  const cost = new Map(), links = new Map();
  w.place.ways.forEach((way, n) => {
    const { up } = w.ways[n]; way.squares ??= squares(way);
    if (up) for (const c of way.squares.over) cost.set(c, up * plank);
    for (const [a, b] of way.squares.links) { links.set(a, [b, OVER + up * plank]); links.set(b, [a, OVER + up * plank]); }
  });
  return { cost, links };
}
function squares(way) {
  const over = new Set(), links = [];
  for (let u = -way.wide / 2 + 0.1; u < way.wide / 2; u += 0.2) { const c = squareOf(...spot(way, 0, u)); if (c >= 0) over.add(c); }
  if (way.climb) for (let u = -way.wide / 2 + 0.6; u <= way.wide / 2 - 0.5; u += 0.5) { const [a, b] = [-0.8, 0.8].map((d) => squareOf(...spot(way, d, u))); if (a >= 0 && b >= 0 && !links.some(([p]) => p === a)) links.push([a, b]); }
  return { over, links };
}
/** The way between somebody and where they're going next, if they're up against one: how far through it they are, or nothing. */
function between(w, e, to) {
  if ((e.y ?? 0) > 1) return null;
  for (const way of w.place.ways) {
    const [d, u] = from(way, e.x, e.z); if (abs(d) > 1.15 || abs(u) > way.wide / 2 + 0.3) continue;
    const [d1, u1] = from(way, ...to); if (d * d1 >= 0) continue;
    if (abs(u + ((u1 - u) * d) / (d - d1)) < way.wide / 2 + 0.2) return { way, on: w.ways[way.n], d };
  }
  return null;
}
/** Somebody coming to a way in on their way to `to`. They pull at it, or start to climb through, and it's true if that's all they can do for now. */
export function comeTo(w, e, to, strength, dt) {
  const at = between(w, e, to); if (!at) return false;
  const { way, on, d } = at, side = Math.sign(d) || 1;
  if (on.up) {
    if (abs(d) > 0.95) return false;
    if (e.kind === "smith") { // two at a time
      e.tearing = w.time; e.blow = (e.blow ?? 0) + dt; if (e.blow < BLOW) return true;
      e.blow = 0; w.events.push({ type: "pound", n: way.n, x: way.x, z: way.z }); loosen(w, way, on, "snap"); if (on.up) loosen(w, way, on, "snap"); return true;
    }
    on.pull = (on.pull ?? 0) + TEARS[e.kind] * strength; e.tearing = w.time; return true;
  }
  if (!way.climb || abs(d) > 1.1) return false;
  const u = clamp(from(way, e.x, e.z)[1], -way.wide / 2 + 0.35, way.wide / 2 - 0.35);
  if (w.crew.some((o) => o !== e && !o.dead && o.climb && o.climb.n === way.n && abs(o.climb.u - u) < 0.8)) return true; // one at a time
  e.climb = { n: way.n, u, t: 0, long: CLIMBS[e.low ? "crawler" : e.kind], from: [e.x, e.z], to: spot(way, -side * 0.72, u), over: way.y0 }; e.grab = 0; e.moving = 0;
  w.events.push({ type: "climb", x: e.x, z: e.z });
  return true;
}
/** Somebody on their way over a sill. */
export function climb(e, dt) {
  const c = e.climb, t = (c.t = min(1, c.t + dt / c.long)), k = t * t * (3 - 2 * t);
  e.x = c.from[0] + (c.to[0] - c.from[0]) * k; e.z = c.from[1] + (c.to[1] - c.from[1]) * k; e.y = c.over * min(1, sin(PI * t) * 1.5); e.stride += dt * 0.7; e.moving = 0.8;
  const off = turn(atan2(-(c.to[0] - c.from[0]), -(c.to[1] - c.from[1])) - e.yaw); e.yaw += clamp(off, -6 * dt, 6 * dt);
  if (t >= 1) { e.climb = null; e.y = 0; }
}
/** Boards coming off, once everybody's had their pull at them. */
export function strain(w, dt) {
  w.place.ways.forEach((way, n) => {
    const on = w.ways[n], pull = min(MOST, on.pull ?? 0); on.pull = 0;
    if (!pull || !on.up) { on.tear = on.up ? max(0, on.tear - dt * 0.15) : 0; return; }
    const was = on.tear, beat = (v) => floor((v * TEAR) / (0.62 * max(1, pull * 0.8))); on.tear += (dt / TEAR) * pull;
    if (on.tear >= 1) { loosen(w, way, on, "snap"); return; }
    if (beat(on.tear) !== beat(was)) { on.at = w.time; w.events.push({ type: "tear", n, x: way.x, z: way.z, left: on.up, near: on.tear }); }
  });
}
function loosen(w, way, on, type) {
  on.up--; on.tear = 0; on.nail = 0; on.at = w.time; hangWays(w);
  w.events.push({ type, n: way.n, x: way.x, z: way.z, left: on.up });
}
/** Which way in you're at and looking at. */
export function wayBy(w) {
  if (w.y > 1) return null;
  let best = null, close = REACH;
  for (const way of w.place.ways) {
    const [d, u] = from(way, w.x, w.z); if (abs(d) > REACH) continue;
    const along = clamp(u, -way.wide / 2 + 0.2, way.wide / 2 - 0.2), far = hypot(d, u - along); if (far > close || abs(d) < 0.3) continue;
    const [x, z] = spot(way, 0, along); if (abs(turn(atan2(-(x - w.x), -(z - w.z)) - w.yaw)) > 0.8) continue;
    close = far; best = { way, on: w.ways[way.n], x, z, side: Math.sign(d) };
  }
  return best;
}
/** Nailing one up, for as long as you hold it, and running at some that are up, which kicks them out again. */
export function nail(w, i, dt) {
  const at = wayBy(w), other = [...w.loose, ...w.hours.boxes.filter((b) => b.full)].some((b) => hypot(b.x - w.x, b.z - w.z) < 2 && abs(turn(atan2(-(b.x - w.x), -(b.z - w.z)) - w.yaw)) < 0.5);
  w.boarding = at && !(other && at.on.up < BOARDS) ? at : null; w.nailing = false;
  if (!w.boarding) return;
  if (at.on.up < BOARDS) i.take = false; // it's this you're looking at, and not what's on the counter behind you
  const { way, on, side } = at, clearOf = !w.crew.some((e) => !e.dead && abs(from(way, e.x, e.z)[0]) < 0.36 && abs(from(way, e.x, e.z)[1]) < way.wide / 2);
  if (i.use && on.up < BOARDS && clearOf) {
    const was = on.nail; on.nail += dt / NAIL; w.nailing = true; w.gap = max(w.gap, 0.22); w.hush = max(w.hush, 0.55); if (!on.up) on.side = side;
    for (const t of [0.3, 0.58, 0.84]) if (was < t && on.nail >= t) w.events.push({ type: "nail", n: way.n, x: at.x, z: at.z });
    if (on.nail >= 1) { on.up++; on.nail = 0; on.tear = 0; hangWays(w); w.events.push({ type: "nailed", n: way.n, x: at.x, z: at.z, left: on.up }); }
    return;
  }
  on.nail = 0;
  if (on.up && i.run && i.my > 0.3 && abs(from(way, w.x, w.z)[0]) < 0.62 && w.time > (w.kicked ?? 0)) { w.kicked = w.time + KICK; loosen(w, way, on, "kicked"); }
}
/** The boards a shot goes through on its way, and the marks it makes. */
export function nicks(w, at, way, far) {
  const out = [];
  w.place.ways.forEach((one, n) => {
    const { up, side } = w.ways[n]; if (!up) return;
    const k = one.along === "x" ? 2 : 0, o = 2 - k; if (abs(way[k]) < 1e-6) return;
    const t = ((k ? one.z : one.x) - at[k]) / way[k]; if (t <= 0 || t > far) return;
    const hit = at.map((v, j) => v + way[j] * t), u = hit[o] - (k ? one.x : one.z); if (abs(u) > one.wide / 2 || !boardsOf(one, up).some((b) => abs(hit[1] - b.y - u * sin(b.turn)) < b.high / 2)) return;
    out.push({ at: hit, normal: [0, 0, 0].map((_, j) => (j === k ? -Math.sign(way[k]) : 0)), stuff: "wood", out: 0.02, bare: true, side });
  });
  return out;
}
const speck = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
/** Where each board goes: how high its middle is, how deep it is top to bottom, and how crooked. The first goes across the middle. */
export function boardsOf({ n, y0, y1, wide }, many = BOARDS) {
  const step = (y1 - y0 - 0.1) / BOARDS;
  return [2, 1, 3, 0].slice(0, many).map((row, k) => ({ row, y: y0 + 0.08 + step * (row + 0.5), high: min(0.24, step * 0.52) * (0.85 + speck(n, row) * 0.3), turn: ((speck(n + 5, row) - 0.5) * 0.3) / max(1, wide * 0.6), long: wide + 0.24 + speck(n + 9, row) * 0.14, k }));
}
