// The forest as one real place: where every tree in it stands, how thick it is, and how far in among them a car can
// get. What you see, what throws a shadow and what you can drive into are all this one list. No React.
import { EDGE, homeward, landOf, speck, spreadOut } from "./night-drive-land.js";
import { HALF_ROAD, SEG, TAKES, VERGE, along, markerAt } from "./night-drive-roads.js";
import { seeded } from "./pixel-buffer.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
/** Whether it's a road through a forest made this way. Woods beside the other roads are as they were. */
export const hasWoods = (road) => (road.made ? !road.tangled && road.beside.includes("wood") : /^forest/.test(road.id));
const usual = (road) => road.from ?? road;

// What grows in each part of it: how much of it is which tree.
const KINDS = Object.freeze({
  mixed: [["beech", 0.42], ["fir", 0.33], ["birch", 0.25]],
  birch: [["birch", 0.86], ["beech", 0.14]],
  pines: [["pine", 0.9], ["fir", 0.1]],
  oaks: [["oak", 0.84], ["beech", 0.11], ["birch", 0.05]],
  firs: [["fir", 0.9], ["pine", 0.1]],
  dark: [["dead", 0.3], ["fir", 0.45], ["pine", 0.25]],
});
/** How thick each is at the foot, in metres from the middle, when it's as tall as it's drawn. */
export const GIRTH = Object.freeze({ birch: 0.17, beech: 0.36, fir: 0.25, pine: 0.3, oak: 0.58, dead: 0.3 });
export const MANY = 3; // shapes of each

const AMONG = 1.4; // what a wood already gives you beyond its verge: see `give` in the roads
const DEEP = 6.5; // and how much further in you can go
const ROOM = 2.8; // metres between two trunks you could get to, so there's always a way through
// How much room is left round what's worth seeing, in metres from its middle.
const CLEAR = { cabin: 10, hide: 4.2, tent: 6, logs: 4.5, hollow: 5.5, stump: 2, deer: 3.4, fox: 2.2, signpost: 2.4, gatepost: 1.6, lantern: 2, mushrooms: 2, slab: 2.6 };
// And how much of that stops a car.
const STOUT = { logs: 2, hollow: 1.15, stump: 0.62, signpost: 0.12, lantern: 0.14, hide: 1.2, gatepost: 0.55 };

const reaches = new WeakMap();
/** Metres you can go beyond the first of the trunks, at every reading, on the left and the right. */
function deepOf(road) {
  if (reaches.has(road)) return reaches.get(road);
  const made = [0, 1].map((which) => {
    const side = which ? 1 : -1;
    const { count } = road;
    const deep = Float32Array.from({ length: count }, (_, i) => {
      if (!(road.give[which][i] > 0)) return 0;
      // Never so far that the inside of a bend runs out.
      const inside = road.bend[i] * side > 0 ? 0.6 / Math.abs(road.bend[i]) - EDGE - AMONG : Infinity;
      const shared = road.near ? road.near[which][i] / 2 - EDGE - AMONG - 2 : Infinity; // nor as far as another part of the road
      return Math.max(0, Math.min(DEEP, inside, shared));
    });
    for (let n = 0; n < count * 2; n += 1) deep[(n + 1) % count] = Math.min(deep[(n + 1) % count], deep[n % count] + 1.3);
    for (let n = count * 2; n > 0; n -= 1) deep[(n - 1) % count] = Math.min(deep[(n - 1) % count], deep[n % count] + 1.3);
    return deep;
  });
  reaches.set(road, made);
  return made;
}
/** How much further than the edge of the road you can go in among the trees here. */
export function deepAt(road, at, across) {
  if (!hasWoods(road)) return 0;
  const here = homeward(road, { at, across, facing: 0 });
  return along(here.road, deepOf(here.road)[here.across > 0 ? 1 : 0], here.at);
}

const CELL = 8; // metres to a square, for finding what's near
const keyOf = (x, z) => Math.floor(x / CELL) * 100_003 + Math.floor(z / CELL);
const known = new WeakMap();
/**
 * Everything that grows: { trees, under, near }. A tree is { kind, which, x, y, z, size, turn, tone, r, i }: `size` is how big it is next
 * to its shape, and `turn` which way round it stands. `under` is the same for what grows beneath them. `near` gives what's solid round a place.
 */
export function woodsOf(any) {
  const road = usual(any);
  if (!known.has(road)) { const planting = growWoods(road); while (!planting.next().done); }
  return known.get(road);
}

/** The same, a patch at a time, so that nothing else has to wait for it. woodsOf has it all once this is done. */
export function* growWoods(any) {
  const road = usual(any);
  if (known.has(road)) return;
  const all = yield* plantAll(road);
  if (!known.has(road)) known.set(road, all);
}

function* plantAll(road) {
  const land = landOf(road);
  const [deep, trees, under, grid] = [deepOf(road), [], [], new Map()];
  const sights = Object.entries(road.landmarks).flatMap(([i, all]) => all.map(({ kind, out }) => {
    const across = spreadOut(out);
    if (road.solid.some((thing) => thing.at === i * SEG && Math.sign(thing.out) === Math.sign(out))) return { kind, ...land.placeAt(i * SEG, across), clear: CLEAR[kind] ?? 2, met: true }; // what's in a lay-by is the road's own
    const back = { cabin: 2.5, hide: 1.2, logs: 2.6 }[kind] ?? 0; // they're measured from their fronts
    const { x, z } = land.placeAt(i * SEG, across + Math.sign(across) * back);
    return { kind, x, z, clear: CLEAR[kind] ?? (road.made ? (TAKES[kind] ?? 1) + 1.5 : 2) };
  }));
  const hold = (one) => { const key = keyOf(one.x, one.z); if (!grid.has(key)) grid.set(key, []); grid.get(key).push(one); };
  const about = (x, z, reach = 1) => { const list = []; for (let a = -reach; a <= reach; a += 1) for (let b = -reach; b <= reach; b += 1) list.push(...(grid.get(keyOf(x + a * CELL, z + b * CELL)) ?? [])); return list; };
  /** Whether it's the face of a bank. The long grass has that to itself, and the trees stand along the top. */
  const steep = (x, z, { i, y }) => {
    const [dx, dz] = [x - land.map.x[i], z - land.map.z[i]];
    const on = 1 + 0.7 / (Math.hypot(dx, dz) || 1);
    return Math.abs(land.groundAt(land.map.x[i] + dx * on, land.map.z[i] + dz * on).y - y) > 0.28;
  };
  /** One tree, if there's room for it. `least` is how near the next may be, trunk to trunk. */
  const stand = (kind, n, x, z, least, { lean = 0, big = 1, far = false } = {}) => {
    const size = (0.84 + speck(n, 24) * 0.36) * big;
    const r = GIRTH[kind] * size;
    if (sights.some((one) => Math.hypot(one.x - x, one.z - z) < one.clear + r)) return false;
    if (about(x, z).some((one) => Math.hypot(one.x - x, one.z - z) < Math.max(least, kind === "oak" && one.kind === "oak" ? 5.5 : 0) + r + one.r)) return false;
    const ground = land.groundAt(x, z);
    if (ground.out < (far ? 6 : 1.15) + r || ground.shore < 2.5) return false;
    if (land.made && (land.made.overhead(x, z) || (ground.out > 8 && land.homes.some((home) => Math.hypot(home.x - x, home.z - z) < 14)))) return false;
    if (road.made && ground.out < 24 && [-2, -1, 0, 1, 2].some((on) => ["houses", "street"].includes(road.beside[land.round(ground.i + on)]))) return false; // the next part along has houses in it
    if (!far && steep(x, z, ground)) return false;
    const one = { kind, which: Math.floor(speck(n, 31) * MANY) % MANY, x, y: ground.y - 0.12, z, size, turn: lean || speck(n, 32) * Math.PI * 2, tone: 0.86 + speck(n, 33) * 0.28, r, i: ground.i, out: ground.out };
    trees.push(one);
    hold(one);
    return true;
  };
  const low = (kind, n, x, z, size) => {
    const ground = land.groundAt(x, z);
    if (ground.out < -1.4 || ground.shore < 1 || sights.some((one) => one.kind !== "fox" && Math.hypot(one.x - x, one.z - z) < one.clear * 0.62)) return;
    if (steep(x, z, ground)) return; // half of it would hang in the air
    under.push({ kind, which: Math.floor(speck(n, 34) * MANY) % MANY, x, y: ground.y - 0.06, z, size, turn: speck(n, 35) * Math.PI * 2, tone: 0.84 + speck(n, 36) * 0.32, r: 0, i: ground.i });
  };
  const pickOf = (wood, n) => {
    let chance = speck(n, 22);
    return (KINDS[wood].find(([, share]) => (chance -= share) < 0) ?? KINDS[wood][0])[0];
  };
  /** The edge of the wood, where it's always been, at a reading and on a side. */
  const firstOf = (which, i) => EDGE + (road.wide[which][i] ?? 0) + (road.give[which][i] || 0);

  // The ones along the road first, from the road in, so that it's always the nearest that get their place.
  for (let row = 0; row < 15; row += 1) for (let i = 0; i < road.count; i += 1) for (const side of [-1, 1]) {
    if (i % 256 === 255 && side > 0) yield;
    const which = side > 0 ? 1 : 0;
    if (road.beside[i] !== "wood") continue;
    const wood = road.woods[i];
    const n = i * 17 + row * 131 + which * 7;
    const [first, more] = [firstOf(which, i), deep[which][i]];
    const kind = pickOf(wood, n);
    let out;
    let least = 1.5;
    if (row === 0) { if (speck(n, 21) > 0.66) continue; [out, least] = [first + 0.3 + GIRTH[kind] + speck(n, 23) * 1.5, ROOM]; }
    else if (row < 3) { if (more < 2.5 || speck(n, 21) > 0.3) continue; [out, least] = [first + 2.2 + speck(n, 23) * (more - 2.2), ROOM]; }
    else if (row < 5) { [out, least] = [first + more + (row - 3) * 0.9 + 0.3 + speck(n, 23) * 0.9, 0.75]; }
    else { if (speck(n, 21) > 0.8) continue; out = first + more + 2.6 + (row - 5) * 4.3 + speck(n, 23) * 4.2; }
    // Nowhere that a car could be pinned between one of them and the last of the trees.
    if (row < 3 && out + GIRTH[kind] * 1.3 > first + more - 2.3) { if (row) continue; out = first + more + 0.35 + GIRTH[kind]; least = 0.75; }
    const on = row < 3 ? speck(n, 26) : ((row % 2) * 0.5 + speck(n, 26) * 0.45) % 1;
    const { x, z, h } = land.placeAt((i + on) * SEG, side * out);
    // An oak by the road puts its longest limb out over it.
    stand(kind, n, x, z, least, { lean: kind === "oak" && row < 3 ? h + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (speck(n, 27) - 0.5) * 0.9 : 0, big: kind === "oak" && row < 3 ? 1.08 : 1 });
  }
  // Anywhere there'd be a gap in the last of them, something slim has grown up in it.
  for (let i = 0; i < road.count * 2; i += 1) for (const side of [-1, 1]) {
    const which = side > 0 ? 1 : 0;
    const at = Math.floor(i / 2);
    if (road.beside[at] !== "wood" || !(deep[which][at] > 0)) continue;
    const out = firstOf(which, at) + deep[which][at];
    const { x, z } = land.placeAt((i / 2) * SEG, side * (out + 0.7));
    if (about(x, z).some((one) => Math.hypot(one.x - x, one.z - z) < 1.5 + one.r)) continue;
    for (let k = 0; k < 4; k += 1) {
      const there = land.placeAt((i / 2 + k * 0.12) * SEG, side * (out + 0.55 + k * 0.5));
      if (stand(road.woods[at] === "pines" || road.woods[at] === "dark" ? "fir" : "birch", i * 41 + k + which * 3, there.x, there.z, 0.5)) break;
    }
  }
  // The oldest oak there is has somebody living in it: see standingOn.
  for (const one of sights) if (one.kind === "hollow") {
    const ground = land.groundAt(one.x, one.z);
    const road2 = land.placeAt(ground.i * SEG);
    const great = { kind: "oak", which: 1, x: one.x, y: ground.y - 0.15, z: one.z, size: 1.55, turn: Math.atan2(road2.x - one.x, road2.z - one.z), tone: 1.1, r: 1.05, i: ground.i, out: ground.out };
    trees.push(great);
    hold(great);
  }
  // What grows under them: ferns and brambles, thickest where it stops you.
  for (let i = 0; i < road.count; i += 1) for (const side of [-1, 1]) {
    if (i % 32 === 31 && side > 0) yield;
    const which = side > 0 ? 1 : 0;
    if (road.beside[i] !== "wood") continue;
    const [first, more, wood] = [firstOf(which, i), deep[which][i], road.woods[i]];
    for (let k = 0; k < 9; k += 1) {
      const n = i * 29 + k * 173 + which * 11;
      if (speck(n, 41) > (wood === "pines" ? 0.5 : 0.8)) continue;
      const { x, z } = land.placeAt((i + speck(n, 42)) * SEG, side * (first - 0.9 + speck(n, 43) ** 1.2 * (more + 9)));
      low(speck(n, 44) > 0.86 && k > 2 ? "bramble" : "fern", n, x, z, 0.7 + speck(n, 45) * 0.6);
    }
    for (let k = 0; k < 3; k += 1) {
      const n = i * 31 + k * 191 + which * 13;
      const { x, z } = land.placeAt((i + (k + speck(n, 42) * 0.7) / 3) * SEG, side * (first + more + 0.9 + speck(n, 43) * 1.1));
      low(speck(n, 44) > 0.45 ? "bramble" : "holly", n, x, z, 0.85 + speck(n, 45) * 0.5);
    }
  }
  // And the rest of the forest, all the way over the hills, with the clearing left open.
  const random = seeded(61);
  const { map } = land;
  const [left, right, near, far] = [Math.min(...map.x) - 230, Math.max(...map.x) + 230, Math.min(...map.z) - 230, Math.max(...map.z) + 230];
  for (let n = 0; n < 15_000; n += 1) {
    if (n % 500 === 499) yield;
    const [x, z] = [left + random() * (right - left), near + random() * (far - near)];
    const nearest = land.groundAt(x, z);
    if (land.made ? nearest.out > 130 || road.beside[nearest.i] !== "wood" : false) continue;
    if (nearest.out > 260 || (road.beside[nearest.i] === "open" ? nearest.out < 24 + speck(nearest.i, 51) * 9 : nearest.out < 40 && road.beside[nearest.i] === "wood")) continue;
    const part = Math.sin(x / 83 + 1) + Math.sin(z / 67) + Math.sin((x + z) / 131);
    stand(pickOf(part > 1 ? "pines" : part > 0 ? "firs" : part > -1 ? "mixed" : "oaks", n + 5), n + 9000, x, z, 1.8, { far: true, big: 1.08 });
  }
  const order = (a, b) => a.i - b.i;
  trees.sort(order);
  under.sort(order);
  const solid = new Map();
  const reach = HALF_ROAD + VERGE + AMONG + DEEP + 8;
  const standing = sights.filter(({ kind, met }) => STOUT[kind] && kind !== "hollow" && !met).map((one) => ({ ...one, r: STOUT[one.kind] }));
  // The arrow boards and the lamps are in the way as well.
  for (let i = 0; i < road.count; i += 1) for (const side of [-1, 1]) {
    const which = side > 0 ? 1 : 0;
    const by = (out, r) => standing.push({ ...land.placeAt(i * SEG, side * out), r });
    if (markerAt(road, i, side) === "board") by(land.edgeOf(which, i) - 0.3, 0.16);
    if (road.lamps[i] === which + 1) by(7.3 + road.wide[which][i], 0.12);
  }
  for (const one of [...trees, ...standing]) {
    if ((one.out ?? 0) > reach) continue;
    const key = keyOf(one.x, one.z);
    if (!solid.has(key)) solid.set(key, []);
    solid.get(key).push(one);
  }
  const close = (x, z) => { const list = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const some = solid.get(keyOf(x + a * CELL, z + b * CELL)); if (some) list.push(...some); } return list; };
  return { trees, under, near: close, sights };
}

const NOSE = 1.95; // metres from the middle of a car to either end of it
/**
 * What a car at this place on a road is up against: null, or { dx, dz, ahead, side } - which way it's pushed, as metres on along the road
 * and across it, and the same push seen from the driver's seat, one metre long - with `deep`, how far in it had got, and `at` and `beside`, how
 * far ahead of the driver and to the right it was hit.
 */
export function meetsTree(road, { at, across, facing }, half) {
  const here = homeward(road, { at, across, facing });
  if (Math.abs(here.across) < HALF_ROAD + VERGE - 2.6) return null; // nothing grows in the road
  const land = landOf(here.road);
  const place = land.placeAt(here.at, here.across);
  const way = place.h + here.facing;
  const [sin, cos] = [Math.sin(way), Math.cos(way)];
  let worst = null;
  for (const { x, z, r } of woodsOf(here.road).near(place.x, place.z)) {
    const [dx, dz] = [x - place.x, z - place.z];
    const [on, aside] = [dx * sin + dz * cos, dx * cos - dz * sin];
    if (Math.abs(on) > NOSE + r || Math.abs(aside) > half + r) continue;
    const [nearOn, nearAside] = [clamp(on, -NOSE, NOSE), clamp(aside, -half, half)];
    const gap = Math.hypot(on - nearOn, aside - nearAside);
    if (gap >= r) continue;
    let push; // from the trunk towards the car, from the driver's seat
    let deep = r - gap;
    if (gap > 1e-4) push = [(nearOn - on) / gap, (nearAside - aside) / gap];
    else {
      const [byEnd, bySide] = [NOSE - Math.abs(on), half - Math.abs(aside)];
      push = byEnd < bySide ? [-Math.sign(on) || -1, 0] : [0, -Math.sign(aside) || -1];
      deep = r + Math.min(byEnd, bySide);
    }
    if (!worst || deep > worst.deep) worst = { ahead: push[0], side: push[1], deep, at: nearOn, beside: nearAside };
  }
  if (!worst) return null;
  // The same push, along the road and across it.
  const [s, c] = [Math.sin(facing), Math.cos(facing)];
  return { ...worst, on: worst.ahead * c - worst.side * s, out: worst.ahead * s + worst.side * c };
}
