// Where the land meets the sea, on a road that runs beside it. Its sea is always on the same side, so the road goes
// round a bay: the cliffs drop into it, the pines come down to it, and the causeway crosses its mouth with the open sea outside. No React.
import { SEG } from "./night-drive-roads.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const ease = (t) => t * t * (3 - 2 * t);
export const SEA = -2.6; // how high the water is
const BED = -11;
const OPEN_SEA = [0.35, 0.94, 575]; // which way the open sea is, and how far from the start
export const SEAWARD = [-0.85, 1.2]; // the bearings between which there's nothing but sea
const QUAY = 24; // metres from the edge of the road to the harbour's own wall
const KNOLL = 14; // how high the rock is that the lighthouse stands on
const ROCKS = { rocks: 7, stack: 9 }; // metres round their feet where the water's shallow

/** What stands out in the water, { feet, light }, and how they raise the ground round them: `raised` is given how high it would be. */
export function rocksOf(road, placeAt) {
  // What stands out in the water, and the rock the lighthouse is on.
  const feet = [];
  let light = null;
  for (const [i, all] of Object.entries(road.landmarks)) for (const { kind, out } of all) {
    const across = out + Math.sign(out) * 1.6;
    const { x, z } = placeAt(i * SEG, across);
    if (ROCKS[kind]) feet.push({ x, z, round: ROCKS[kind], kind, n: Number(i) });
    if (kind === "lighthouse") {
      const edge = placeAt(i * SEG, Math.sign(out) * 9);
      light = { x, z, from: [edge.x, edge.z, road.height[i]] };
    }
  }
  // Rock's never smooth: it stands out in buttresses, with gullies between.
  const craggy = (x, z) => Math.sin(x / 6.1 + Math.sin(z / 9.7) * 1.7) * 1.25 + Math.sin(z / 5.3 + Math.sin(x / 11.3) * 1.9 + 1) * 1.25 + Math.sin((x + z) / 2.9) * 0.5;
  const raised = (x, z, y, top = null) => {
    let up = y;
    if (top !== null && y > SEA - 1 && y < top) up += craggy(x, z) * clamp((top - y - 1.5) / 6) * clamp((y - SEA + 1) / 5);
    for (const foot of feet) up = Math.max(up, SEA - 0.6 - Math.max(0, Math.hypot(x - foot.x, z - foot.z) - foot.round) * 0.42);
    if (!light) return up;
    const away = Math.hypot(x - light.x, z - light.z);
    if (away > 70) return up;
    const rough = Math.sin(x / 5.3) * Math.sin(z / 4.1 + 1) * 1.6;
    const knoll = KNOLL - Math.max(0, away - 15.5 + rough) * 2.1;
    // A path out to it, down from the road.
    const [ax, az, high] = light.from;
    const [dx, dz] = [light.x - ax, light.z - az];
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    const neck = mix(high - 1.2, KNOLL, ease(clamp(t * 1.5))) - Math.max(0, Math.hypot(x - ax - dx * t, z - az - dz * t) - 2.6 + rough * 0.4) * 1.9;
    const best = Math.max(knoll, neck);
    const foot = SEA + 1.4;
    return Math.max(up, best > foot ? best : foot - (foot - best) * 0.3);
  };
  return { feet, light, raised };
}
/** Everything about the shore of `road`, or null if it hasn't got one. `placeAt` is the land's own. */
export function shoreOf(road, map, placeAt) {
  if (road.made || !road.sea.some((side) => side.includes(1))) return null;
  const { count } = road;
  const called = (i) => road.names.findLast(([from]) => from <= i * SEG)[1];
  const wave = (i, slow, from) => Math.sin(((i * slow) / count) * Math.PI * 2 + from);
  // Inside a tight bend the cliffs are steeper, so the sea gets in between them.
  const tight = Array.from({ length: count }, (_, i) => { let most = 0; for (let near = -8; near <= 8; near += 1) most = Math.max(most, Math.abs(road.bend[(i + near + count) % count]) * (1 - Math.abs(near) / 9)); return most; });
  // How each part of it goes down to the water.
  const parts = Array.from({ length: count }, (_, i) => {
    const name = called(i);
    return { beach: name === "Shingle beach" || name === "The cove" ? 1 : 0, wall: name === "The sea wall" ? 1 : 0, ledge: 2.6 + wave(i, 37, 1) * 1.1 + wave(i, 83, 2) * 0.7, steep: 1.75 + wave(i, 29, 0) * 0.45 + wave(i, 61, 4) * 0.3 + clamp(tight[i] * 45 - 0.2) * 2.2 };
  });
  const smooth = (list, by) => list.map((_, i) => { let sum = 0; for (let near = -by; near <= by; near += 1) sum += list[(i + near + count) % count]; return sum / (by * 2 + 1); });
  const [beach, wall] = [smooth(parts.map((part) => part.beach), 6), smooth(parts.map((part) => part.wall), 1)];
  // How far the land goes on as high as the road, and how far it takes to come down.
  const isHarbour = (i) => road.beside[i] === "houses";
  const lies = [0, 1].map((which) => {
    const kinds = Array.from({ length: count }, (_, i) => {
      const at = i * SEG;
      if (which) return isHarbour(i) ? [QUAY, 2] : called(i) === "The pines" ? [26, 120] : [60, 190];
      return at > 1640 && at < 2060 ? [12, 60] : at > 600 && at < 2330 ? [34, 110] : [45, 230];
    });
    const quay = (i) => which && isHarbour(i);
    return [0, 1].map((n) => { const soft = smooth(kinds.map((kind) => kind[n]), 12); return soft.map((value, i) => (quay(i) ? kinds[i][n] : value)); });
  });
  /** How high the ground is `out` metres beyond the edge, where the sea's on that side. */
  const fallsTo = (i, out) => {
    const top = road.height[i];
    if (road.beside[i] === "bridge") return out < 0 ? top - 14 : BED;
    const far = Math.max(0, out);
    const { ledge, steep } = parts[i];
    const cliff = (() => {
      const y = top - 0.25 - Math.min(far, ledge) * 0.14 - Math.max(0, far - ledge) * steep;
      const foot = SEA + 1.4;
      return y > foot ? y : foot - (foot - y) * 0.3; // rocks at the foot of it, going on under the water
    })();
    const sand = (() => {
      const y = top - 0.25 - Math.min(far, 3) * 0.1 - Math.max(0, far - 3) * 1.05;
      const foot = SEA + 2.3;
      return y > foot ? y : foot - (foot - y) * 0.13;
    })();
    const y = mix(mix(cliff, sand, beach[i]), Math.min(top - far * 4, SEA - 0.7 - far * 0.12), wall[i]);
    return Math.max(BED, y);
  };

  const inside = (x, z) => {
    let odd = false;
    for (let i = 0; i < count; i += 3) {
      const j = i + 3 >= count ? 0 : i + 3;
      if (map.z[i] > z !== map.z[j] > z && x < ((map.x[j] - map.x[i]) * (z - map.z[i])) / (map.z[j] - map.z[i]) + map.x[i]) odd = !odd;
    }
    return odd;
  };
  const beyond = (x, z) => ease(clamp((x * OPEN_SEA[0] + z * OPEN_SEA[1] - OPEN_SEA[2] + Math.sin(x / 130) * 45 + Math.sin(x / 47 + 2) * 14 + 60) / 120));
  /** The land a long way from the road: fields to the south, and nothing but sea to the north. */
  const farAt = (x, z) => (inside(x, z) ? BED : mix(3.4 + Math.sin(x / 71 + 1) * Math.sin(z / 93) * 2, BED, beyond(x, z)));

  const { feet, light, raised } = rocksOf(road, placeAt);

  // The harbour's houses go on behind the ones along the road, and there are farms further round.
  const homes = [];
  const chance = (n) => { const h = Math.sin(n * 91.7 + 3) * 43758.5453; return h - Math.floor(h); };
  for (let n = 0; n < 26; n += 1) {
    const { x, z } = placeAt(road.length - 250 + chance(n) * 440, -(36 + chance(n + 50) * 92));
    if (homes.every((home) => Math.hypot(home.x - x, home.z - z) > 17)) homes.push({ x, z, kind: "house", n: n + 300 });
  }
  { const { x, z } = placeAt(20, -74); const clear = homes.filter((home) => Math.hypot(home.x - x, home.z - z) > 26); homes.splice(0, homes.length, { x, z, kind: "church", n: 1 }, ...clear); }
  for (const [n, [at, out]] of [[2790, 92], [2990, -80], [3150, -110], [250, -120], [420, -150], [2440, -150], [2600, -120], [3080, 74]].entries()) { const { x, z } = placeAt(at, out); homes.push({ x, z, kind: "farm", n: n + 400 }); }

  return { SEA, BED, lies, fallsTo, farAt, raised, feet, light, homes, isHarbour, quay: QUAY, beach, wall };
}
/** How far under the water the ground is, as a sheet to look it up on: { data, wide, deep, left, near, step }. A dot is (metres under + 3) / 14. */
export function depthsOf({ place, grid: { left, near, wide, deep, step, parts } }) {
  const data = new Float32Array(wide * deep).fill(NaN);
  for (let n = 0; n < place.length; n += 3) data[Math.round((place[n + 2] - near) / step) * wide + Math.round((place[n] - left) / step)] = place[n + 1];
  // Where the ground's in big squares, what's between their corners.
  for (let b = 0; b + parts < deep; b += parts) for (let a = 0; a + parts < wide; a += parts) {
    const at = b * wide + a;
    const [p, q, r, s] = [data[at], data[at + parts], data[at + parts * wide], data[at + parts * wide + parts]];
    for (let v = 0; v <= parts; v += 1) for (let u = 0; u <= parts; u += 1) if (Number.isNaN(data[at + v * wide + u])) data[at + v * wide + u] = mix(mix(p, q, u / parts), mix(r, s, u / parts), v / parts);
  }
  return { data: Uint8Array.from(data, (y) => clamp((SEA - (Number.isNaN(y) ? BED : y) + 3) / 14) * 255), wide, deep, left, near, step };
}
