// The valley you look down into from the hill, and the river at the bottom of it. It's a real place under the
// road: fields, hedges, farms and a village that stay where they are while you climb round them. No React.
import { seeded } from "./pixel-buffer.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const speck = (x, y = 0) => {
  const h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263, 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const SEG = 4; // metres between readings, as in the roads
const BELOW = 15; // metres from the lowest part of the road to the fields
const [GORGE, HALF_RIVER] = [5, 27]; // how far under its bridge the river is, and half how wide

const known = new WeakMap();
/** Where every reading of a road is on the map, the river that goes under its bridge, and everyone who lives there. */
export function valleyOf(road) {
  if (known.has(road)) return known.get(road);
  if (road.back) {
    const map = valleyOf(road.from); // the same places, with the road through them the other way
    known.set(road, { ...map, x: map.x.slice().reverse(), z: map.z.slice().reverse() });
    return known.get(road);
  }
  const [x, z] = [new Float32Array(road.count + 1), new Float32Array(road.count + 1)];
  for (let i = 0; i < road.count; i += 1) {
    x[i + 1] = x[i] + Math.sin(road.heading[i]) * SEG;
    z[i + 1] = z[i] + Math.cos(road.heading[i]) * SEG;
  }
  // The end is where it began. Whatever's left over is shared out all the way round.
  const [overX, overZ] = [x[road.count], z[road.count]];
  for (let i = 0; i <= road.count; i += 1) {
    if (road.endless) break; // that one only ever goes on
    x[i] -= (overX * i) / road.count;
    z[i] -= (overZ * i) / road.count;
  }
  const first = road.beside.indexOf("bridge");
  const middle = first < 0 ? null : first + Math.floor((road.beside.lastIndexOf("bridge") - first + 1) / 2);
  const bridge = middle === null ? null : { x: x[middle], z: z[middle], sin: Math.sin(road.heading[middle]), cos: Math.cos(road.heading[middle]), floor: road.height[middle] - GORGE };
  // A made road can have more than one, each with a river of its own.
  const bridges = !road.made ? [] : road.beside.flatMap((kind, i) => {
    if (kind !== "bridge" || road.beside[(i + road.count - 1) % road.count] === "bridge") return [];
    let on = i;
    while (on - i < road.count && road.beside[(on + 1) % road.count] === "bridge") on += 1;
    for (let k = i; k <= on; k += 1) if (road.over?.[k % road.count]) return []; // it's only going over another part of the road
    const half = Math.floor((i + on + 1) / 2) % road.count;
    return [{ from: i, to: on + 1, i: half, x: x[half], z: z[half], sin: Math.sin(road.heading[half]), cos: Math.cos(road.heading[half]), floor: road.height[half] - GORGE }];
  });
  const homes = [];
  const random = seeded(47);
  const [left, right, near, far] = [Math.min(...x) - 520, Math.max(...x) + 520, Math.min(...z) - 520, Math.max(...z) + 520];
  let lake = null;
  if (road.lake) {
    const [metres, aside, ahead, across] = road.lake;
    const at = Math.floor(metres / SEG);
    const [sin, cos] = [Math.sin(road.heading[at]), Math.cos(road.heading[at])];
    lake = { x: x[at] + aside * cos + ahead * sin, z: z[at] - aside * sin + ahead * cos, wide: across };
  }
  const clearOf = (hx, hz) => { if (lake && Math.hypot(hx - lake.x, hz - lake.z) < lake.wide * 1.15) return false; for (let i = 0; i < road.count; i += 3) if ((x[i] - hx) ** 2 + (z[i] - hz) ** 2 < 55 ** 2) return false; return true; };
  // Villages where the road looks out over them, the first with a church, and farms wherever there's room.
  const add = (hx, hz, kind, n) => clearOf(hx, hz) && homes.push({ x: hx, z: hz, kind, n });
  (road.valley ?? []).forEach(([metres, aside, ahead], which) => {
    const at = Math.floor(metres / SEG);
    const [sin, cos] = [Math.sin(road.heading[at]), Math.cos(road.heading[at])];
    const [vx, vz] = [x[at] + aside * cos + ahead * sin, z[at] - aside * sin + ahead * cos];
    if (!which) add(vx, vz, "church", 1);
    for (let n = which * 40; n < which * 40 + (which ? 16 : 34); n += 1) add(vx + (random() - 0.5) * 210, vz + (random() - 0.5) * 210, "house", n);
  });
  if (road.valley?.length) for (let n = 0; n < 90; n += 1) add(mix(left, right, random()), mix(near, far, random()), n % 3 ? "house" : "farm", n + 90);
  const made = { x, z, bridge, bridges, homes: road.endless ? homes.filter((home) => home.z >= 0 && home.z < road.length) : homes, lake, floor: road.low - BELOW };
  known.set(road, made);
  return made;
}

/** Where the camera is over the map, and a way to find the place on the ground under any pixel. */
export function overValley(road, { start, across, facing, eye }) {
  const all = valleyOf(road);
  const i = Math.floor(start / SEG) % road.count;
  const far = (one) => { const gap = Math.abs((road.back ? road.count - one.i : one.i) - i); return Math.min(gap, road.count - gap); };
  const map = all.bridges.length ? { ...all, bridge: all.bridges.reduce((near, one) => (far(one) < far(near) ? one : near)) } : all;
  const [h, on] = [road.heading[i], (start % SEG) / SEG];
  const camera = { x: mix(map.x[i], map.x[i + 1], on) + across * Math.cos(h), z: mix(map.z[i], map.z[i + 1], on) - across * Math.sin(h), sin: Math.sin(facing), cos: Math.cos(facing) };
  const under = (row, column, floor) => {
    const deep = ((eye.up - floor) * eye.reach) / Math.max(0.5, row + 0.5 - eye.horizon);
    const side = ((column - eye.middle) * deep) / eye.reach;
    return [camera.x + side * camera.cos + deep * camera.sin, camera.z - side * camera.sin + deep * camera.cos, deep];
  };
  return { map, camera, under };
}

/** Fields, hedges and tracks at a place on the map. `coarse` is how many metres a pixel covers there. */
function ground(x, z, coarse, moon, dark, snow) {
  // Edges that wander, so no two fields are the same shape.
  const [a, b] = [(x + Math.sin(z / 97) * 26 + Math.sin(z / 41) * 7) / 58, (z + Math.sin(x / 113) * 34 + Math.sin(x / 47) * 8) / 76];
  const [m, n] = [Math.floor(a), Math.floor(b)];
  const [u, v] = [a - m, b - n];
  const kind = speck(m, n);
  const thick = (2.6 + speck(m * 3, n) * 1.6 + coarse * 0.4) / 58;
  if (u < thick || v < thick * 0.75) {
    // A hedge, with a tree standing up in it here and there.
    return (speck(Math.floor(z / 9), Math.floor(x / 9)) > 0.72 ? 0.62 : 0.24) * moon * (0.7 + speck(x / 2, z / 2) * 0.6);
  }
  if (kind > 0.86) return mix((0.2 + speck(x / 4, z / 4) * 0.34) * moon, dark, snow * 0.4); // a copse
  const rows = kind < 0.4 && coarse < 2.4 ? (Math.floor((kind < 0.2 ? x : z) / 3.2) & 1) * 0.16 : 0;
  return mix((0.52 + kind * 0.62 - rows) * moon * (0.92 + speck(x / 3, z / 3) * 0.16), 0.5 + dark * 0.6, snow * 0.75);
}

/** Paints the land beyond the edge of the road. `at(row, column)` gives a tone. */
export function valleyPaint(view, eye, air, shine = 0, shineAt = 0) {
  const { under, map } = view;
  const moon = 0.21 + air.dark * 0.64 + air.moon * 0.42; // eyes that have got used to it see more than you'd think
  return (row, column) => {
    const [x, z, deep] = under(row, column, map.floor);
    if (map.lake) {
      // A lake, with the sky in it.
      const [dx, dz] = [(x - map.lake.x) / map.lake.wide, (z - map.lake.z) / map.lake.wide];
      const out = Math.hypot(dx, dz * 1.35) + Math.sin(Math.atan2(dz, dx) * 3 + 1) * 0.12 + Math.sin(Math.atan2(dz, dx) * 7) * 0.04;
      if (out < 1) {
        const line = Math.floor(Math.log(deep) * 60);
        const path = shine * Math.exp(-(((column - shineAt) / eye.g / 22) ** 2)) * (speck(line, Math.floor(column / eye.g / 5) + line) > 0.35 ? 0.6 : 0.2);
        const still = out > 0.97 ? 0.16 + air.dark * 0.7 : 0.1 + air.low * 0.42 + air.moon * 0.08 + air.dark * 0.3 + (speck(line, Math.floor(column / eye.g / 11)) > 0.8 ? 0.03 : 0);
        return mix(still + path, air.haze * 1.05, 1 - Math.exp(-deep / (air.clear * 3.2)));
      }
    }
    const tone = ground(x, z, deep / eye.reach * (deep / Math.max(8, eye.up - map.floor)), moon, air.dark, air.snow);
    // Mist lying in the low places, which is most of what shows in the small hours.
    const lying = clamp(Math.sin(x / 150 + 1) * Math.sin(z / 190) * 1.6 - 0.45) * 0.5 * (1 - Math.exp(-deep / 260));
    const fog = 1 - Math.exp(-deep / (air.clear * 3.2));
    return mix(mix(tone, moon * 1.15 + 0.03, lying), air.haze * 1.05, fog);
  };
}

/** The river under the bridge, with its banks: `shine` is the light the sky lays on it, and at which column. */
export function riverPaint(view, eye, air, tick, shine, shineAt) {
  const { under, map: { bridge } } = view;
  const moon = 0.06 + air.dark * 0.55;
  return (row, column) => {
    const [x, z, deep] = under(row, column, bridge.floor);
    const [dx, dz] = [x - bridge.x, z - bridge.z];
    const [along, down] = [dx * bridge.sin + dz * bridge.cos, dx * bridge.cos - dz * bridge.sin];
    const bank = Math.abs(along + Math.sin(down / 31) * 6) - HALF_RIVER - Math.sin(down / 11) * 1.4;
    const fog = 1 - Math.exp(-deep / (air.clear * 1.4));
    if (bank > 0) return mix(mix((bank < 1.6 ? 0.9 + speck(x * 2, z * 2) * 0.7 : 0.45 + speck(x * 1.5, z * 1.5) * 0.5) * moon, 0.6, air.snow * 0.6), air.haze, fog);
    // Stones with white water round them, then ripples, longer the further off they are.
    const [cx, cz] = [Math.floor(along / 7), Math.floor(down / 9)];
    if (speck(cx, cz) > 0.8) {
      const away = Math.hypot(along - (cx + 0.5) * 7, (down - (cz + 0.5) * 9) * 0.8) / (0.7 + speck(cz, cx) * 1.1);
      if (away < 1) return mix((1.2 - away * 0.5) * moon * 1.5, air.haze, fog);
      if (away < 1.5) return mix(0.32 + air.dark * 0.8 + speck(x * 3, z * 3 + (tick >> 3)) * 0.2, air.haze, fog);
    }
    const line = Math.floor(Math.log(deep + 4) * 26 + tick * 0.01);
    const run = (column / eye.g) / (4 + (row - eye.horizon) / eye.g * 0.16) + speck(line, 3) * 9;
    const ripple = Math.abs(run - Math.floor(run) - 0.5) < 0.42 ? speck(line, Math.floor(run) + Math.floor((tick + line * 7) / 40) * 31) : 0;
    const path = shine * Math.exp(-(((column - shineAt) / eye.g / 17) ** 2)) * (ripple > 0.42 ? 0.62 : 0.12);
    return mix(0.05 + air.low * 0.34 + air.moon * 0.03 + (ripple > 0.74 ? 0.05 + air.low * 0.18 + air.moon * 0.09 : 0) + path, air.haze, fog * 0.8);
  };
}

/** The farms and the village, only where the land that was painted can be seen: `open` marks it. */
export function drawHomes(p, view, eye, air, open) {
  if (air.clear < 90) return;
  const { map, camera } = view;
  const seen = [];
  for (const home of map.homes) {
    const [dx, dz] = [home.x - camera.x, home.z - camera.z];
    const [side, deep] = [dx * camera.cos - dz * camera.sin, dx * camera.sin + dz * camera.cos];
    if (deep > 60 && deep < 1300 && Math.abs(side) < deep * 1.6) seen.push([deep, side, home]);
  }
  const put = (x, y, w, h, tone, slope = 0) => {
    const [left, right] = [Math.max(p.left, Math.floor(x)), Math.min(p.right, Math.ceil(x + Math.max(1, w)))];
    for (let row = Math.max(0, Math.floor(y)); row < Math.min(p.height, Math.ceil(y + Math.max(1, h))); row += 1) {
      const inset = slope ? ((y + h - row) / h) * slope : 0;
      for (let column = Math.max(left, Math.floor(x + inset)); column < Math.min(right, x + Math.max(1, w) - inset); column += 1) if (row < eye.horizon || open[row * p.width + column]) p.level[row * p.width + column] = tone;
    }
  };
  for (const [deep, side, { kind, n }] of seen.sort((a, b) => b[0] - a[0])) {
    const s = eye.reach / deep;
    const [x, y] = [eye.middle + side * s, eye.horizon + (eye.up - map.floor) * s];
    if (x < -20 * s || x > p.width + 20 * s) continue;
    const fog = 1 - Math.exp(-deep / (air.clear * 3.2));
    const airy = (tone) => mix(tone, air.haze, fog);
    const wall = airy(0.24 + air.dark * 0.8 + air.moon * 0.14);
    const roof = airy(mix(0.08 + air.dark * 0.35, 0.75, air.snow));
    const lamp = 0.95 - fog * 0.35;
    if (kind === "church") {
      put(x - 14 * s, y - 7 * s, 17 * s, 7 * s, wall);
      put(x - 15 * s, y - 12 * s, 19 * s, 5 * s, roof, 2 * s);
      put(x + 2 * s, y - 15 * s, 6 * s, 15 * s, wall * 1.2);
      put(x + 1 * s, y - 28 * s, 8 * s, 13 * s, roof, 3.8 * s);
      for (const at of [-12, -8, -4]) put(x + at * s, y - 5.5 * s, 1.6 * s, 3.4 * s, lamp);
      continue;
    }
    const wide = kind === "farm" ? 15 : 9 + speck(n, 5) * 3;
    put(x, y - 5 * s, wide * s, 5 * s, wall);
    put(x - 0.6 * s, y - 8.6 * s, (wide + 1.2) * s, 3.6 * s, roof, 2.6 * s);
    if (kind === "farm") {
      put(x + 18 * s, y - 6 * s, 12 * s, 6 * s, wall * 0.8);
      put(x + 17 * s, y - 10 * s, 14 * s, 4 * s, roof, 3 * s);
    }
    for (const at of [0.16, 0.6]) if (speck(n * 37 + 5, at * 1000) < air.lit * 0.9 + 0.08) put(x + wide * at * s, y - 3.6 * s, 1.9 * s, 1.9 * s, lamp);
  }
}

export const TERRACES = 7; // a bank is drawn as this many rows of grass, each further back and higher
/**
 * One row of a grass bank, `row` of TERRACES from the front: its near and far ends, and how high the whole bank is
 * at each. Its top edge is blades and tufts, and it only covers down to the row in front.
 */
export function drawTurf(p, row, near, far, tall, nextTall, metres, long, [shade, other], [haze, fog], snow, floor) {
  const [[x, y, size], [nx, ny, ns]] = [near, far];
  const wide = nx - x;
  if (Math.abs(wide) < 0.01) return;
  const [first, last] = [Math.max(p.left, Math.ceil(Math.min(x, nx))), Math.min(p.right - 1, Math.floor(Math.max(x, nx)))];
  const [from, to] = [Math.max(0, (row - 1.1) / TERRACES), (row + 1) / TERRACES];
  for (let column = first; column <= last; column += 1) {
    const share = clamp((column - x) / wide);
    const here = mix(size, ns, share);
    const along = metres + ((share * ns) / here) * long;
    const foot = mix(y, ny, share);
    const high = mix(tall, nextTall, (share * ns) / here);
    const light = mix(shade, other, share);
    const seed = row * 53;
    const tuft = Math.sin(along * 0.37 + seed) * 0.2 + Math.sin(along * 1.1 + seed * 2) * 0.12 + speck(along * 2.2, seed) * 0.12 + speck(along * 7, seed + 1) * 0.12 + speck(along * 26, seed + 2) * 0.13;
    const top = foot - (high * to + tuft * Math.min(1, high / 2) - 0.12) * here;
    const clump = speck(along * 0.7, seed + 3);
    const base = (0.27 + clump * 0.2 + (row / TERRACES) * 0.12) * light;
    const until = Math.min(p.height, floor, Math.ceil(foot - high * from * here));
    for (let at = Math.max(0, Math.ceil(top)); at < until; at += 1) {
      const down = (at - top) / here; // metres below the tips
      const blade = here > 7 ? speck((along + down * 0.3) * 24, seed + Math.floor(down * 4)) * 0.4 + 0.72 : 0.92;
      const tone = base * blade * (1.22 - Math.min(0.5, down * 0.95) * (1 - snow * 0.6));
      p.level[at * p.width + column] = mix(mix(Math.min(0.8, tone), Math.min(0.74, 0.62 * light), snow * (0.3 + clamp(1 - down * 1.1) * 0.5)), haze, fog);
    }
  }
}
