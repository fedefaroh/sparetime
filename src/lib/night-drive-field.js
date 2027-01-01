// The airfield as one open place: where its runways and its stands lie, what's concrete and what's grass, what's in the way,
// and the fence round all of it. You can drive anywhere inside that. No React.
import { homeward, landOf } from "./night-drive-land.js";
import { fieldStands } from "./night-drive-field-things.js";
import { HALF_ROAD, SEG, along } from "./night-drive-roads.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const usual = (road) => (road.back ? road.from : road);

/** Whether a road's the kind you can leave altogether. Roads made in the Road Maker keep to what they were. */
export const hasField = (road) => !road.made && !road.from?.made && /^airfield/.test(road.id);

export const TRACK = HALF_ROAD + 1.3; // metres from the middle of the road to the last of what it's laid on
const FENCE = 62; // metres from the outermost concrete to the fence
export const MOST = 16; // how many pieces of concrete there can be

const known = new WeakMap();
/**
 * What's laid out on it: { slabs, runways, fence, inside, gapAt, hardAt }. A slab is { x, z, h, long, wide, round }, half as long and half as wide as
 * it is, and the first four are the runways. `gapAt` is how many metres from the edge of the nearest concrete a place is, and less than nothing on it.
 */
export function fieldMap(any) {
  const road = usual(any);
  if (!known.has(road)) known.set(road, lay(road));
  return known.get(road);
}

const between = ([ax, az], [bx, bz], more, wide, round = 1) => ({ x: (ax + bx) / 2, z: (az + bz) / 2, h: Math.atan2(bx - ax, bz - az), long: Math.hypot(bx - ax, bz - az) / 2 + more, wide, round });

function lay(road) {
  const land = landOf(road);
  const at = (metres, across = 0) => { const { x, z } = land.placeAt(metres, across); return [x, z]; };
  // Three that cross, as they always do, and the long one. The road runs down two of them.
  const runways = [
    between(at(2880, -8), at(408, 5), 84, 24),
    between(at(1668, 5), at(2140, 5), 84, 23),
    between(at(262), at(1900), 46, 20),
    between(at(1000, -46), [430, 10], 24, 17),
  ];
  const slabs = [...runways];
  // The hangars stand in a row, whatever the road does in front of them, with concrete under them and out to the road. And there's some under the tower.
  const row = hangarsOf(road, at);
  if (row) slabs.push({ ...between(row.apron[0], row.apron[1], 22, 36), round: 5 });
  slabs.push({ ...between(at(380, -19), at(428, -19), 6, 15), round: 5 });
  // Somewhere round for each aeroplane to have been left.
  for (const [i, list] of Object.entries(road.landmarks)) for (const { kind, out } of list) {
    if (!["airliner", "bomber", "biplane"].includes(kind) || slabs.length >= MOST) continue;
    const r = kind === "biplane" ? 10 : 19;
    const [x, z] = at(i * SEG, out + Math.sign(out) * (kind === "bomber" ? 6 : 3));
    slabs.push({ x, z, h: 0, long: r, wide: r, round: r });
  }
  const turned = slabs.map((slab) => ({ ...slab, sin: Math.sin(slab.h), cos: Math.cos(slab.h) }));
  const gapTo = ({ x, z, sin, cos, long, wide, round }, px, pz) => {
    const [u, v] = [Math.abs((px - x) * sin + (pz - z) * cos) - long + round, Math.abs((px - x) * cos - (pz - z) * sin) - wide + round];
    return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v)) - round;
  };
  const gapAt = (x, z) => turned.reduce((least, slab) => Math.min(least, gapTo(slab, x, z)), Infinity);

  // The fence: straight runs, outside everything.
  const ends = turned.slice(0, 4).flatMap(({ x, z, sin, cos, long, wide }) => [-1, 1].flatMap((a) => [-1, 1].map((b) => [x + sin * long * a + cos * wide * b, z + cos * long * a - sin * wide * b])));
  const fence = round([...Array.from({ length: Math.ceil(road.count / 3) }, (_, n) => at(n * 3 * SEG)), ...ends]);
  /** Metres to the fence from inside it; less than nothing beyond it. */
  const inside = (x, z) => fence.reduce((least, [ax, az], n) => {
    const [bx, bz] = fence[(n + 1) % fence.length];
    const size = Math.hypot(bx - ax, bz - az);
    return Math.min(least, ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / size);
  }, Infinity);
  return { slabs: turned, runways: turned.slice(0, 4), fence, inside, gapAt, hangars: row?.stands ?? [] };
}
/** Where the hangars stand: { stands, apron }, each of them { x, z, h } with its back to the fields, as far out as it takes for the road to go by. */
function hangarsOf(road, at) {
  const places = Object.entries(road.landmarks).flatMap(([i, list]) => list.filter(({ kind }) => kind === "hangar").map(({ out }) => [i * SEG, Math.sign(out)]));
  if (!places.length) return null;
  const side = places[0][1];
  const [a, b] = [at(places[0][0] - 12), at(places.at(-1)[0] + 12)];
  const h = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const [ox, oz] = [Math.cos(h) * side, -Math.sin(h) * side];
  const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const stand = (k, off) => { const on = (k - (places.length - 1) / 2) * 40; return [middle[0] + Math.sin(h) * on + ox * off, middle[1] + Math.cos(h) * on + oz * off]; };
  let off = 16;
  const clear = () => places.every((_, k) => [-14, 0, 14].every((w) => [4, 20, 36].every((deep) => { const [x, z] = stand(k, off + deep); return Math.abs(roadFrom(road, x + Math.sin(h) * w, z + Math.cos(h) * w).across) > 15; })));
  while (!clear() && off < 90) off += 2;
  return { stands: places.map((_, k) => { const [x, z] = stand(k, off); return { x, z, h: h + (side * Math.PI) / 2 }; }), apron: [stand(0, off + 8), stand(places.length - 1, off + 8)] };
}
/** The fewest straight lines round all of these, and FENCE metres out from them. */
function round(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const line = [];
    for (const p of list) {
      while (line.length > 1 && (line.at(-1)[0] - line.at(-2)[0]) * (p[1] - line.at(-2)[1]) - (line.at(-1)[1] - line.at(-2)[1]) * (p[0] - line.at(-2)[0]) <= 0) line.pop();
      line.push(p);
    }
    return line.slice(0, -1);
  };
  const hull = [...half(sorted), ...half(sorted.reverse())];
  // Corners close together become one, so it's a dozen runs and not a curve.
  const few = hull.filter((p, n) => { const q = hull[(n + 1) % hull.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 30; });
  const [mx, mz] = [0, 1].map((axis) => few.reduce((sum, p) => sum + p[axis], 0) / few.length);
  return few.map(([x, z]) => { const away = Math.hypot(x - mx, z - mz); return [x + ((x - mx) / away) * FENCE * 1.15, z + ((z - mz) / away) * FENCE * 1.15]; });
}

/** Whether there's concrete here, or the road. `gone` is how far from the middle of the road it is. */
export const hardAt = (road, x, z, gone) => Math.abs(gone) < TRACK || fieldMap(road).gapAt(x, z) < 0;
/** Off the road altogether, from 0 to 1. What the road does matters less and less. */
export const astray = (across) => clamp((Math.abs(across) - 10) / 8);

// ---- where on the road a place is
/**
 * The nearest bit of the road to a place: { at, across, h }, so that placeAt gives the place back. `before` is where it was on the road a moment
 * ago: it keeps to that part until another's clearly nearer, and going from one part to another is never counted as going round.
 */
export function roadFrom(any, x, z, before = null) {
  const road = usual(any);
  const { length } = road;
  const land = landOf(road);
  const back = Boolean(any.back);
  const last = before === null ? null : back ? length - before : before;
  const settle = (from) => {
    let at = from;
    let here;
    let [most, way] = [6, 0];
    for (let n = 0; n < 40; n += 1) {
      here = land.placeAt(at);
      const on = (x - here.x) * here.sin + (z - here.z) * here.cos;
      const across = (x - here.x) * here.cos - (z - here.z) * here.sin;
      here.across = across;
      if (Math.abs(on) < 1e-5) break;
      if (way && Math.sign(on) !== way) most *= 0.5; // gone past it: closer each time
      way = Math.sign(on);
      at += clamp(on / Math.max(0.25, 1 - across * along(road, road.bend, at)), -most, most);
    }
    return { at, across: here.across, h: here.h };
  };
  let found = last === null ? null : settle(last);
  if (!found || Math.abs(found.across) > 12) {
    const { map } = land;
    let [least, nearest] = [Infinity, 0];
    for (let i = 0; i < road.count; i += 2) { const away = (map.x[i] - x) ** 2 + (map.z[i] - z) ** 2; if (away < least) [least, nearest] = [away, i]; }
    if (!found || Math.abs(found.at - last) > 30 || Math.sqrt(least) < Math.abs(found.across) - 2) {
      const other = settle(nearest * SEG);
      if (!found || Math.abs(other.across) < Math.abs(found.across) + 1) {
        const near = last === null ? 0 : Math.abs(wrapped(other.at - last, length)) < 60 ? other.at + Math.round((last - other.at) / length) * length : ((other.at % length) + length) % length + Math.floor(last / length) * length;
        found = { ...other, at: last === null ? other.at : near };
      }
    }
  }
  return back ? { at: length - found.at, across: -found.across, h: found.h + Math.PI } : found;
}
const wrapped = (by, length) => by - Math.round(by / length) * length;
/** Where a car is on the map, and which way it's pointing: { x, z, way }. */
export function spotOf(road, { at, across, facing }) {
  const here = homeward(road, { at, across, facing });
  const { x, z, h } = landOf(here.road).placeAt(here.at, here.across);
  return { x, z, way: h + here.facing };
}

/** Whether a car's still inside the fence. */
export function withinFence(road, drive) {
  const { x, z } = spotOf(road, drive);
  return fieldMap(road).inside(x, z) > 0;
}

// ---- what's in the way
const CELL = 16;
const keyOf = (x, z) => Math.floor(x / CELL) * 100_003 + Math.floor(z / CELL);
const standing = new WeakMap();
/** Everything that's solid, by where it is: boxes { x, z, sin, cos, long, wide } and round things { x, z, r }, and what only falls over, with an `id`. */
function inTheWay(road) {
  if (standing.has(road)) return standing.get(road);
  const { solids, loose } = fieldStands(road);
  const { fence } = fieldMap(road);
  const all = [...solids, ...loose];
  fence.forEach(([ax, az], n) => {
    const [bx, bz] = fence[(n + 1) % fence.length];
    const size = Math.hypot(bx - ax, bz - az);
    const [sin, cos] = [(bx - ax) / size, (bz - az) / size];
    // A run of fence is a good many short boxes, so that only what's near is ever looked at. They go back a way, so there's no getting through.
    for (let d = 0; d < size; d += 12) { const on = Math.min(size, d + 12); const m = (d + on) / 2; all.push({ x: ax + sin * m + cos * 2, z: az + cos * m - sin * 2, sin, cos, long: (on - d) / 2 + 0.5, wide: 2 }); }
  });
  const cells = new Map();
  for (const one of all) {
    const reach = (one.r ?? Math.hypot(one.long, one.wide)) + 3;
    for (let a = Math.floor((one.x - reach) / CELL); a <= Math.floor((one.x + reach) / CELL); a += 1) for (let b = Math.floor((one.z - reach) / CELL); b <= Math.floor((one.z + reach) / CELL); b += 1) {
      const key = a * 100_003 + b;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(one);
    }
  }
  const found = { all, near: (x, z) => cells.get(keyOf(x, z)) ?? [] };
  standing.set(road, found);
  return found;
}
export const solidsOn = (any) => inTheWay(usual(any));

const NOSE = 1.95; // metres from the middle of a car to either end of it
/** How far a car and a box are into each other, and the shortest way out: null, or { deep, ahead, side, at, beside } from the driver's seat. */
function boxed(one, dx, dz, sin, cos, half) {
  const [on, aside] = [dx * sin + dz * cos, dx * cos - dz * sin]; // the middle of it, from the driver's seat
  const [s, c] = [one.sin * cos - one.cos * sin, one.sin * sin + one.cos * cos]; // how it's turned next to the car: its length runs (c ahead, s aside)
  let best = null;
  for (const [a, b, mine, its] of [
    [1, 0, NOSE, Math.abs(c) * one.long + Math.abs(s) * one.wide],
    [0, 1, half, Math.abs(s) * one.long + Math.abs(c) * one.wide],
    [c, s, Math.abs(c) * NOSE + Math.abs(s) * half, one.long],
    [-s, c, Math.abs(s) * NOSE + Math.abs(c) * half, one.wide],
  ]) {
    const apart = on * a + aside * b;
    const deep = mine + its - Math.abs(apart);
    if (deep <= 0) return null;
    if (!best || deep < best.deep - 1e-6) { const way = apart > 0 ? -1 : 1; best = { deep, ahead: a * way, side: b * way }; }
  }
  // Where they touch: the middle of whatever corners are furthest in.
  const into = [];
  for (const [a, b] of [[NOSE, half], [NOSE, -half], [-NOSE, half], [-NOSE, -half]]) {
    const [u, v] = [(a - on) * c + (b - aside) * s, -(a - on) * s + (b - aside) * c];
    if (Math.abs(u) <= one.long + 0.02 && Math.abs(v) <= one.wide + 0.02) into.push([a, b]);
  }
  for (const [u, v] of [[one.long, one.wide], [one.long, -one.wide], [-one.long, one.wide], [-one.long, -one.wide]]) {
    const [a, b] = [on + u * c - v * s, aside + u * s + v * c];
    if (Math.abs(a) <= NOSE + 0.02 && Math.abs(b) <= half + 0.02) into.push([a, b]);
  }
  const [at, beside] = [0, 1].map((n) => (into.length ? into.reduce((sum, p) => sum + p[n], 0) / into.length : 0));
  return { ...best, at, beside };
}
function rounded({ r }, dx, dz, sin, cos, half) {
  const [on, aside] = [dx * sin + dz * cos, dx * cos - dz * sin];
  const [at, beside] = [clamp(on, -NOSE, NOSE), clamp(aside, -half, half)];
  const gap = Math.hypot(on - at, aside - beside);
  if (gap >= r) return null;
  if (gap > 1e-4) return { deep: r - gap, ahead: (at - on) / gap, side: (beside - aside) / gap, at, beside };
  const [byEnd, bySide] = [NOSE - Math.abs(on), half - Math.abs(aside)];
  return byEnd < bySide ? { deep: r + byEnd, ahead: -Math.sign(on) || -1, side: 0, at, beside } : { deep: r + bySide, ahead: 0, side: -Math.sign(aside) || -1, at, beside };
}
/**
 * What a car standing here is up against: null, or { deep, ahead, side, at, beside, dx, dz } - how far in it's got, which way it's pushed from the
 * driver's seat, how far ahead of the driver and to the right it was hit, and the same push on the map. Whatever falls over is given to `topple`.
 */
export function meetsField(any, { x, z, way }, half, fallen = [], topple = null) {
  const [sin, cos] = [Math.sin(way), Math.cos(way)];
  let worst = null;
  for (const one of solidsOn(any).near(x, z)) {
    if (one.id !== undefined && fallen.includes(one.id)) continue;
    const [dx, dz] = [one.x - x, one.z - z];
    const met = one.r ? rounded(one, dx, dz, sin, cos, half) : boxed(one, dx, dz, sin, cos, half);
    if (!met) continue;
    if (one.id !== undefined) topple?.(one, met);
    else if (!worst || met.deep > worst.deep) worst = met;
  }
  return worst && { ...worst, dx: worst.ahead * sin + worst.side * cos, dz: worst.ahead * cos - worst.side * sin };
}
