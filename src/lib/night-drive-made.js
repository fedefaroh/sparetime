// The land round a road from the Road Maker, made up to suit whatever's been asked for: a rock face here and the sea there, a river
// under every bridge, and the same road going over itself. It's one real place all the same, which the picture, the trees and the car
// all go by. Pure. No React.
import { cragTop } from "./night-drive-mountain.js";
import { HALF_ROAD, SEG, VERGE } from "./night-drive-roads.js";
import { SEA, rocksOf } from "./night-drive-shore.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const ease = (t) => t * t * (3 - 2 * t);
const EDGE = HALF_ROAD + VERGE;
const BED = -11; // the bottom of the sea
const WATER = -3.6; // and how high a lake or a river lies, out in the fields
const [CELL, REACH] = [40, 120]; // metres to a square of the map, and how far off a road has any say in the ground
const SPREAD = 118; // and how far off it's blended from, for the slopes between
const [WIDE, SPARE] = [24, 560]; // metres to a square of the rougher map, and how far it goes beyond the road
const FACE = 4.6; // metres of rock, before its top goes up and down
const BANK = 3.4; // and of grass
const [RUNWAY, RUN] = [15, 170]; // half how wide a runway across the road is, and how far it goes either way

/** How high the rock, or the grass bank, stands beside each reading, on each side. */
export const banksOf = (road) => road.land.map((side) => side.map((land, i) => {
  if (road.over[i]) return 0;
  const bank = Math.max(0, land);
  return bank < 0.12 ? 0 : road.turf[i] ? bank * BANK : bank * FACE * cragTop(i * SEG) * 0.78;
}));

/** All about the ground: see `survey` in the land. `placeAt`, `edgeOf` and `rising` are the land's own. */
export function groundsOf(road, map, { placeAt, edgeOf, rising, sins, coss, canal }) {
  const { count } = road;
  const round = (i) => ((i % count) + count) % count;
  const wet = road.sea.some((side) => side.includes(1));
  const [xs, zs] = [map.x, map.z];
  const sides = (x, z, i) => ((x - xs[i]) * coss[i] - (z - zs[i]) * sins[i] > 0 ? 1 : 0);

  // ---- finding the road
  const cells = new Map();
  const keyOf = (a, b) => a * 10_007 + b;
  const overs = [];
  for (let i = 0; i < count; i += 1) {
    if (road.over[i]) { overs.push(i); continue; } // what's under a bridge belongs to the road beneath it
    const key = keyOf(Math.floor(xs[i] / CELL), Math.floor(zs[i] / CELL));
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
  }
  const grounded = Array.from({ length: count }, (_, i) => i).filter((i) => !road.over[i]);
  const thin = grounded.filter((_, n) => n % 3 === 0);
  // A rougher map of it all: which reading is nearest, how far off it is, and how much of what's there is sea.
  const [left, near] = [Math.min(...xs) - SPARE, Math.min(...zs) - SPARE];
  const [wide, deep] = [Math.ceil((Math.max(...xs) + SPARE - left) / WIDE) + 1, Math.ceil((Math.max(...zs) + SPARE - near) / WIDE) + 1];
  const [closest, away, salt, leaf, heath] = [new Int32Array(wide * deep), ...[0, 1, 2, 3].map(() => new Float32Array(wide * deep))];
  const [wooded, moors] = [road.beside.includes("wood"), road.bare.includes(1)];
  for (let b = 0; b < deep; b += 1) for (let a = 0; a < wide; a += 1) {
    const [x, z] = [left + a * WIDE, near + b * WIDE];
    let [least, which, sum, all, trees, moor, share] = [Infinity, 0, 0, 0, 0, 0, 0];
    for (const i of thin) {
      const d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2;
      if (d < least) [least, which] = [d, i];
      if ((wooded || moors) && d < 40_000) {
        const much = 1 / (d + 60) ** 2;
        share += much;
        if (road.beside[i] === "wood") trees += much;
        if (road.bare[i]) moor += much;
      }
      if (!wet) continue;
      const weight = 1 / (d + 400) ** 2.5;
      sum += weight * road.sea[sides(x, z, i)][i];
      all += weight;
    }
    const at = b * wide + a;
    const fades = clamp((170 - Math.sqrt(least)) / 60);
    [closest[at], away[at], salt[at], leaf[at], heath[at]] = [which, Math.sqrt(least), wet ? sum / all : 0, share ? (trees / share) * fades : 0, share ? (moor / share) * fades : 0];
  }
  // Where the sea's on the outside of the road there's nothing beyond it but more sea, however much land there is on the inside.
  const openings = [0, 1].flatMap((which) => grounded.filter((i, n) => n % 4 === 0 && road.sea[which][i]).flatMap((i) => {
    const side = which ? 1 : -1;
    const [nx, nz] = [side * coss[i], -side * sins[i]];
    const clear = [120, 240, 360, 500].every((far) => { const [a, b] = [Math.round((xs[i] + nx * far - left) / WIDE), Math.round((zs[i] + nz * far - near) / WIDE)]; return a < 0 || b < 0 || a >= wide || b >= deep || away[b * wide + a] > far * 0.72; });
    return clear ? [[xs[i], zs[i], nx, nz]] : [];
  }));
  const opened = openings.filter((_, n) => n % Math.ceil(openings.length / 16) === 0);
  if (opened.length) for (let b = 0; b < deep; b += 1) for (let a = 0; a < wide; a += 1) {
    const [x, z, at] = [left + a * WIDE, near + b * WIDE, b * wide + a];
    const i = closest[at];
    const room = road.sea[sides(x, z, i)][i] ? 1 : clamp((away[at] - 100) / 110);
    if (!room || salt[at] > 0.95) continue;
    for (const [ox, oz, nx, nz] of opened) { const [dx, dz] = [x - ox, z - oz]; salt[at] = Math.max(salt[at], room * clamp(((dx * nx + dz * nz) / (Math.hypot(dx, dz) || 1) - 0.36) / 0.25)); }
  }
  const between = (list, x, z) => {
    const [a, b] = [clamp((x - left) / WIDE, 0, wide - 1.001), clamp((z - near) / WIDE, 0, deep - 1.001)];
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const at = j * wide + i;
    return mix(mix(list[at], list[at + 1], a - i), mix(list[at + wide], list[at + wide + 1], a - i), b - j);
  };
  /** How much of a place is sea, from 0 to 1. */
  const seaAt = (x, z) => (wet ? ease(clamp((between(salt, x, z) - 0.4) / 0.2)) : 0);
  /** And how much of what's out on the horizon is, that way from the middle of it all. */
  const seaToward = (turn) => {
    const [mx, mz] = [left + ((wide - 1) * WIDE) / 2, near + ((deep - 1) * WIDE) / 2];
    let sum = 0;
    for (let n = -4; n <= 4; n += 1) {
      const [dx, dz] = [Math.sin(turn + n * 0.05), Math.cos(turn + n * 0.05)];
      const far = Math.min(((wide - 2) * WIDE) / 2 / Math.max(1e-6, Math.abs(dx)), ((deep - 2) * WIDE) / 2 / Math.max(1e-6, Math.abs(dz)));
      sum += seaAt(mx + dx * far, mz + dz * far);
    }
    return ease(sum / 9);
  };
  /** How much of a place is under trees, and how much is moor. */
  const coverAt = (x, z) => [wooded ? ease(clamp(between(leaf, x, z) * 1.8 - 0.4)) : 0, moors ? ease(clamp(between(heath, x, z) * 1.6 - 0.3)) : 0];
  /** Roughly how far the nearest part of the road is. */
  const offAt = (x, z) => between(away, x, z);
  const overhead = (x, z, spare = 4) => overs.some((i) => (xs[i] - x) ** 2 + (zs[i] - z) ** 2 < (EDGE + spare) ** 2);

  // ---- the country a long way off
  const fieldsAt = (x, z) => (wet ? 2.2 : 0) - 0.4 + Math.sin(x / 71 + 1) * Math.sin(z / 93) * 1.5;
  const farAt = (x, z) => mix(fieldsAt(x, z), BED, seaAt(x, z));
  // How far the land goes on as high as the road, and how far it takes to come down.
  const kinds = Array.from({ length: count }, (_, i) => (road.beside[i] === "field" ? [110, 200] : road.beside[i] === "street" || road.beside[i] === "houses" ? [64, 190] : road.bare[i] ? [9, 170] : [45, 230]));
  const lies = [0, 1].map((n) => kinds.map((_, i) => { let sum = 0; for (let by = -9; by <= 9; by += 1) sum += kinds[round(i + by)][n]; return sum / 19; }));
  const wave = (i, slow, from) => Math.sin((i * slow) / 90 + from);
  const wall = road.beside.map((kind, i) => (["wall", "houses"].includes(kind) && road.height[i] - SEA < 11 ? 1 : 0));
  const sandy = road.beside.map((kind, i) => (kind === "open" && road.height[i] - SEA < 9 ? 1 : 0));
  const beach = sandy.map((_, i) => { let sum = 0; for (let by = -6; by <= 6; by += 1) sum += sandy[round(i + by)]; return sum / 13; });
  /** How high the ground is `out` metres beyond the edge, where the sea's on that side. */
  const fallsTo = (i, out) => {
    const top = road.height[i];
    if (road.beside[i] === "bridge") return out < 0 ? Math.min(top - 14, BED) : BED;
    const far = Math.max(0, out);
    const under = (y, foot, soft) => (y > foot ? y : foot - (foot - y) * soft);
    const ledge = 2.6 + wave(i, 6.1, 1) * 1.1 + wave(i, 14, 2) * 0.7;
    const cliff = under(top - 0.25 - Math.min(far, ledge) * 0.14 - Math.max(0, far - ledge) * (1.85 + wave(i, 5, 0) * 0.45 + wave(i, 10, 4) * 0.3), SEA + 1.4, 0.3);
    const sand = under(top - 0.25 - Math.min(far, 3) * 0.1 - Math.max(0, far - 3) * 1.05, SEA + 2.3, 0.13);
    return Math.max(BED, mix(mix(cliff, sand, beach[i]), Math.min(top - far * 4, SEA - 0.7 - far * 0.12), wall[i]));
  };
  const { feet, light, raised } = rocksOf(road, placeAt);

  // ---- rivers and the lake
  // Each bridge has a river of its own. It rises in a spring on one side, and runs out into a pond, the lake or the sea on the other.
  const waters = [];
  const lowest = wet ? SEA : WATER;
  for (const bridge of map.bridges) {
    if (canal && bridge.from === canal.first) continue;
    if (road.sea[0][round(bridge.from)] || road.sea[1][round(bridge.from)]) continue;
    const span = (bridge.to - bridge.from) * SEG;
    const top = road.height[bridge.i];
    const level = Math.max(lowest + 0.3, top - clamp(span * 0.16, 4.2, 15));
    const half = clamp(span * 0.17, 2.6, 15);
    const mine = (i) => { const on = round(i - bridge.from + 12); return on < bridge.to - bridge.from + 24; };
    const clear = (x, z) => { let least = Infinity; for (const i of thin) if (!mine(i)) least = Math.min(least, (xs[i] - x) ** 2 + (zs[i] - z) ** 2); return Math.sqrt(least); };
    const arms = [1, -1].map((side) => {
      const points = [];
      let [x, z, way] = [bridge.x, bridge.z, Math.atan2(side * bridge.cos, -side * bridge.sin)];
      for (let n = 1; n <= 46; n += 1) {
        if (n > 4) {
          // It goes where there's room: on as it was if it can, with a wander.
          const choices = [-0.3, -0.15, 0, 0.15, 0.3].map((by) => { const h = way + by + Math.sin(n * 0.42 + bridge.i) * 0.05; return [Math.min(clear(x + Math.sin(h) * 60, z + Math.cos(h) * 60), 110) - Math.abs(by) * 50, h]; });
          way = choices.reduce((best, one) => (one[0] > best[0] ? one : best))[1];
        }
        x += Math.sin(way) * 9;
        z += Math.cos(way) * 9;
        const room = clear(x, z);
        if (n > 3 && room < EDGE + half + 20) break;
        points.push([x, z, room]);
        if (seaAt(x, z) > 0.9 || (road.lake && Math.hypot(x - map.lake.x, z - map.lake.z) < map.lake.wide * 0.8)) break;
      }
      return { points, low: points.length ? farAt(points.at(-1)[0], points.at(-1)[1]) - Math.min(1, points.length / 20) * 6 : 999 };
    });
    const [out, back] = arms[0].low <= arms[1].low ? arms : [arms[1], arms[0]];
    const pond = out.points.length && !(seaAt(...out.points.at(-1)) > 0.5);
    const down = (n) => mix(level, Math.min(level, Math.max(lowest + 0.1, level - out.points.length * 0.9)), ease(clamp((n + 1) / Math.max(1, out.points.length))));
    const points = [
      ...back.points.map(([x, z, room], n) => [x, z, level + Math.min(6, n * 0.16), Math.min(half * (1 - ((n + 1) / back.points.length) ** 2 * 0.92), room - EDGE - 8)]).reverse(),
      [bridge.x, bridge.z, level, half],
      ...out.points.map(([x, z, room], n) => [x, z, down(n), Math.min(half * (pond && n > out.points.length - 5 ? 1 + Math.sin(((n - out.points.length + 6) / 6) * Math.PI) * 1.5 : 1), room - EDGE - 8)]),
    ];
    waters.push({ points: points.filter(([, , , size]) => size > 0.15), middle: [bridge.x, bridge.z], bank: clamp((span / 2 - half) * 0.85, 4, 30), at: bridge.i });
  }
  const buckets = new Map();
  const findable = () => waters.forEach((water, w) => water.points.forEach(([x, z, , size], n) => {
    if (!n) return;
    const reach = Math.ceil((size + water.bank + 12) / CELL);
    const [a, b] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    for (let p = -reach; p <= reach; p += 1) for (let q = -reach; q <= reach; q += 1) { const key = keyOf(a + p, b + q); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push([w, n]); }
  }));
  const { lake } = map;
  const lakeAt = (x, z) => {
    if (!lake) return 999;
    const [dx, dz] = [(x - lake.x) / lake.wide, (z - lake.z) / lake.wide];
    const turn = Math.atan2(dz, dx);
    const off = (Math.hypot(dx, dz * 1.35) + Math.sin(turn * 3 + 1) * 0.12 + Math.sin(turn * 7) * 0.04 - 1) * lake.wide * 0.8;
    return off > 60 ? off : Math.max(off, 46 - offAt(x, z)); // if the road comes that way the water goes round it
  };
  /** The water nearest a place: [metres from the edge of it, how high it lies, how wide its banks are]. */
  const waterAt = (x, z) => {
    let best = [lakeAt(x, z), lowest, 34];
    for (const [w, n] of buckets.get(keyOf(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const { points, bank } = waters[w];
      const [[ax, az, ay, as], [bx, bz, by, bs]] = [points[n - 1], points[n]];
      const [dx, dz] = [bx - ax, bz - az];
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
      const off = Math.hypot(x - ax - dx * t, z - az - dz * t) - mix(as, bs, t);
      if (off < best[0]) best = [off, mix(ay, by, t), bank];
    }
    return best;
  };

  // ---- runways that go across the road
  const strips = road.crossings.map((metres) => {
    const from = placeAt(metres);
    const i = Math.floor(metres / SEG);
    const reach = [-1, 1].map((side) => {
      let far = 0;
      for (let out = EDGE; out <= RUN; out += 6) {
        const { x, z } = placeAt(metres, side * out);
        let least = Infinity;
        for (const k of grounded) if (Math.min(round(k - i), round(i - k)) > 16) least = Math.min(least, (xs[k] - x) ** 2 + (zs[k] - z) ** 2);
        if (Math.sqrt(least) < EDGE + RUNWAY + 16) break;
        far = out;
      }
      return far;
    });
    return { ...from, metres, reach };
  }).filter(({ reach }) => reach[0] + reach[1] > 40);

  const summit = Object.entries(road.landmarks).flatMap(([i, all]) => all.filter(({ kind }) => kind === "mast").map(({ out }) => placeAt(Number(i) * SEG, out + Math.sign(out) * 1.6)));

  const groundAt = (x, z) => {
    let [sum, all, least, nearest, level, soft, gentle, whole] = [0, 0, Infinity, -1, 0, 0, 0, 0];
    const far = farAt(x, z);
    const off = offAt(x, z);
    if (off < REACH + WIDE * 1.5) {
      const [a, b] = [Math.floor(x / CELL), Math.floor(z / CELL)];
      const reach = off < 50 ? 3 : 4;
      for (let p = a - reach; p <= a + reach; p += 1) for (let q = b - reach; q <= b + reach; q += 1) {
        const list = cells.get(keyOf(p, q));
        if (!list) continue;
        for (let n = 0; n < list.length; n += 1) {
          const i = list[n];
          const [dx, dz] = [x - xs[i], z - zs[i]];
          const d = dx * dx + dz * dz;
          if (d < least) [least, nearest] = [d, i];
          const which = dx * coss[i] - dz * sins[i] > 0 ? 1 : 0;
          const weight = 1 / (d + 1) ** 3;
          const out = Math.sqrt(d) - edgeOf(which, i);
          let y;
          if (road.sea[which][i]) y = fallsTo(i, out);
          else {
            const share = clamp((out - lies[0][i]) / lies[1][i]);
            y = road.height[i] + (road.beside[i] === "bridge" ? -0.3 : rising(which, i, out));
            y = Math.max(far - 0.5, share > 0 ? mix(y, far, ease(share)) : y);
          }
          sum += weight * y;
          all += weight;
          if (d < SPREAD * SPREAD) { const much = (1 - d / (SPREAD * SPREAD)) ** 2 / (d + 1) ** 1.5; gentle += much * y; whole += much; }
          level += weight * road.height[i];
          soft += weight * (road.sea[which][i] ? 1 : 0);
        }
      }
    }
    if (nearest < 0) { // a long way off, so it needn't be exactly the nearest
      nearest = closest[Math.round(clamp((z - near) / WIDE, 0, deep - 1)) * wide + Math.round(clamp((x - left) / WIDE, 0, wide - 1))];
      least = (xs[nearest] - x) ** 2 + (zs[nearest] - z) ** 2;
      const which = sides(x, z, nearest);
      const out = Math.sqrt(least) - EDGE;
      const share = ease(clamp((out - lies[0][nearest]) / lies[1][nearest]));
      [sum, all] = [road.sea[which][nearest] ? far : Math.max(far - 0.5, mix(road.height[nearest] + rising(which, nearest, out), far, share)), 1];
    }
    const which = sides(x, z, nearest);
    const out = Math.sqrt(least) - edgeOf(which, nearest);
    let y = sum / all;
    if (whole && out > 2) y = mix(y, gentle / whole, ease(clamp((out - 2) / 18)) * clamp((SPREAD - 15 - Math.sqrt(least)) / 30) * (1 - soft / all)); // between one part of the road and another far above it, it's a hill and not a wall
    for (const { x: sx, z: sz, y: sy, sin, cos, reach } of strips) {
      const [dx, dz] = [x - sx, z - sz];
      const [on, across] = [Math.abs(dx * sin + dz * cos), dx * cos - dz * sin];
      const beyond = Math.max(on - RUNWAY - 2, Math.abs(across) - reach[across > 0 ? 1 : 0] - 4);
      if (beyond < 26 && out > 0) y = mix(sy - 0.06, y, ease(clamp(beyond / 26)));
    }
    for (const one of summit) { const gone = Math.hypot(x - one.x, z - one.z); if (gone < 60) y += 3.2 * ease(clamp((60 - gone) / 52)) * clamp(out / 9); }
    if (wet || feet.length) y = raised(x, z, y, wet && all && soft / all > 0.5 && !(beach[nearest] > 0.5) && least < 6400 ? level / all : null);
    const [shore, lies2, bank] = waterAt(x, z);
    if (shore < bank) y = Math.min(y, mix(lies2 - 1.5, Math.max(y, lies2 + 0.1), clamp((shore + 3) / (bank + 3)) ** 0.8));
    if (canal) { // its sides are straight, with the quays level beside it
      const off2 = canal.shoreAt(x, z);
      if (off2 < 0.3) y = canal.level - 2.2; else if (off2 < 14) y = Math.min(y, canal.quay - 0.12);
      if (off2 < 60) return { y, out, i: nearest, which, shore: Math.min(off2, shore) };
    }
    return { y, out, i: nearest, which, shore: wet ? Math.min(shore, (y - SEA) * 6) : shore };
  };

  // A river only ever lies in the ground: where the land falls away it goes down with it, and it rises where there's ground for it to come out of.
  for (const water of waters) {
    const { points, middle } = water;
    const bridge = points.findIndex(([x, z]) => x === middle[0] && z === middle[1]);
    let level = points[bridge][2];
    let first = bridge;
    for (let n = bridge - 1; n >= 0; n -= 1) {
      const high = Math.min(points[n][2], groundAt(points[n][0], points[n][1]).y - 0.9);
      if (high < level - 0.05) break;
      level = points[n][2] = Math.max(level, high);
      first = n;
    }
    level = points[bridge][2];
    for (let n = bridge + 1; n < points.length; n += 1) level = points[n][2] = Math.max(lowest + 0.1, Math.min(level, points[n][2], groundAt(points[n][0], points[n][1]).y - 0.9));
    water.points = points.slice(first).map(([x, z, y, size], n) => [x, z, y, first ? Math.min(size, 1.2 + n * 1.6) : size]);
  }
  findable();

  // ---- who lives round about
  const homes = map.homes.filter(({ x, z }) => seaAt(x, z) < 0.05 && waterAt(x, z)[0] > 20 && offAt(x, z) > 50 && !(canal?.shoreAt(x, z) < 26));
  const streets = grounded.filter((i) => road.beside[i] === "street" || road.beside[i] === "houses");
  const some = (n, k) => { const h = Math.sin(n * 91.7 + k * 37.3) * 43758.5453; return h - Math.floor(h); };
  for (let n = 0, most = homes.length + Math.min(120, streets.length * 0.8); streets.length && n < 900 && homes.length < most; n += 1) {
    const i = streets[Math.floor(some(n, 1) * streets.length)];
    const { x, z } = placeAt(i * SEG, (some(n, 2) > 0.5 ? 1 : -1) * (42 + some(n, 3) * 74));
    if (offAt(x, z) < 40 || seaAt(x, z) > 0.05 || waterAt(x, z)[0] < 20 || canal?.shoreAt(x, z) < 80 || homes.some((one) => Math.hypot(one.x - x, one.z - z) < 17) || strips.some((one) => Math.hypot(one.x - x, one.z - z) < RUN)) continue;
    const { y, out } = groundAt(x, z);
    if (out < 27 || Math.abs(y - road.height[i]) > 9) continue;
    homes.push({ x, z, kind: homes.some(({ kind }) => kind === "church") ? "house" : "church", n: n + 300 });
  }
  const shore = wet ? { SEA, BED, fallsTo, farAt, raised, feet, light, homes, beach, wall, isHarbour: () => false } : null;
  return { groundAt, shoreAt: (x, z) => Math.min(waterAt(x, z)[0], canal ? canal.shoreAt(x, z) : 999), seaToward, seaAt, farAt, offAt, coverAt, overhead, waters, strips, homes, shore, lake, water: lowest, runway: RUNWAY };
}
