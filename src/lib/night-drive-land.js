// The land a road goes through, as one real place: where every metre of the road is on the map, and how high the
// ground is anywhere round it. The road itself is as it always was; this only says where it lies. No React.
import { banksOf, groundsOf } from "./night-drive-made.js";
import { beyondOf, openCountry } from "./night-drive-endless.js";
import { cragTop } from "./night-drive-mountain.js";
import { hasPeak, peakOf } from "./night-drive-peak.js";
import { HALF_ROAD, SEG, VERGE, WIDER } from "./night-drive-roads.js";
import { SEA, shoreOf } from "./night-drive-shore.js";
import { KERB, LIFT, behindTown, canalOf, hasStreets, pavedAt } from "./night-drive-streets.js";
import { valleyOf } from "./night-drive-valley.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
/** The same scatter of numbers the painted roads use, so the same trees stand in the same places. */
export const NOISE = Float32Array.from({ length: 4096 }, (_, i) => {
  let h = Math.imul(i + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
});
export const speck = (a, b = 0) => NOISE[(a * 157 + b * 2713) & 4095];

export const EDGE = HALF_ROAD + VERGE; // metres from the middle to whatever stops you
export const BANK = 3.4; // metres, at its highest
const STONEWORK = 0.82; // how much of that the stone holding it back is
export const DROP = -0.35; // how far the land falls away before you see over the edge
export const FLOOR = -2; // the bottom of the valley
export const WATER = -3.6; // and the river and the lake in it
const [LAKE, HALF_RIVER] = [92, 19]; // metres across, from the middle
const STREAM = { water: -8, lake: 26, half: 5, inward: 0.34 }; // and in the forest: a stream down under the bridge, out of a pool among the trees
const BARRIERS = new Set(["wall", "bridge", "houses", "wood", "field", "street"]);

const known = new WeakMap();
/** `road` is always the one going the usual way: see homeward. */
export function landOf(road) {
  if (!known.has(road)) known.set(road, survey(road));
  return known.get(road);
}
/** A place on a road, or on the same road the other way round, as one on the road going the usual way. */
export function homeward(road, { at, across, facing }) {
  return road.back ? { road: road.from, at: road.length - at, across: -across, facing: facing + Math.PI } : { road, at, across, facing };
}

function survey(road) {
  const { count, length } = road;
  const map = valleyOf(road);
  const round = (i) => ((i % count) + count) % count;
  const curve = (list, i, t) => {
    const [a, b, c, d] = [list[round(i - 1)], list[round(i)], list[round(i + 1)], list[round(i + 2)]];
    return [b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), 0.5 * (c - a + 2 * t * (2 * a - 5 * b + 4 * c - d) + 3 * t * t * (3 * (b - c) + d - a))];
  };
  const town = hasStreets(road);
  const wood = !road.made && /^forest/.test(road.id);
  const streets = road.made && road.beside.includes("street") ? Uint8Array.from({ length: count }, (_, i) => (pavedAt(road, i) || pavedAt(road, round(i - 1)) ? 1 : 0)) : null; // where a made road has a pavement
  const peak = hasPeak(road) ? peakOf(road, map) : null; // where it goes up a mountain
  const turf = peak ? peak.turf : road.turf;
  const [water, lake, halfRiver] = wood ? [STREAM.water, STREAM.lake, STREAM.half] : [WATER, LAKE, HALF_RIVER];
  /** Where it is, `across` metres from the middle: { x, y, z, h, sin, cos }, `h` being the way the road goes there. */
  const endless = road.endless ? openCountry(road, { edgeOf, low: FLOOR + 1.6, heightAt(metres) { const along = (((metres % length) + length) % length) / SEG; return curve(road.height, Math.floor(along), along % 1)[0]; } }) : null;
  const placeAt = endless ? endless.placeAt : (metres, across = 0) => {
    const along = (((metres % length) + length) % length) / SEG;
    const [i, t] = [Math.floor(along), along % 1];
    const [[x, dx], [z, dz], [y]] = [curve(map.x, i, t), curve(map.z, i, t), curve(road.height, i, t)];
    const h = Math.atan2(dx, dz);
    const [sin, cos] = [Math.sin(h), Math.cos(h)];
    const paved = town ? 1 : streets ? mix(streets[i], streets[round(i + 1)], t) : 0;
    return { x: x + across * cos, y: paved ? y + paved * LIFT * clamp((Math.abs(across) - KERB) / 0.1) : y, z: z - across * sin, h, sin, cos }; // in town there's a pavement, up a kerb
  };
  /** How far from the middle whatever stops you is, on the left (0) or the right (1). */
  function edgeOf(which, i) { return EDGE + (road.wide?.[which][round(i)] ?? 0); }
  // How high the bank stands at each reading, on each side.
  const banks = peak ? peak.banks : road.made ? banksOf(road) : road.land.map((side) => side.map((land, i) => {
    const bank = Math.max(0, land) * BANK;
    return bank < 0.4 ? bank : turf?.[i] ? bank : bank * cragTop(i * SEG) * STONEWORK;
  }));
  const shoreline = shoreOf(road, map, placeAt); // where there's a sea
  const canal = town || (road.made && !road.tangled) ? canalOf(road, placeAt) : null;
  const steep = (which, i) => (road.beside[i] === "bridge" ? -1 : road.land[which][i]);
  /** How much higher the ground is than the road, `out` metres beyond its edge. */
  const rising = (which, i, out) => {
    const land = steep(which, i);
    const far = Math.max(0, out);
    // A grass bank slopes up from the road; one held back with stone stands straight up beside it.
    const bank = banks[which][i] * (turf?.[i] ? clamp((out - 0.5) / 3.6) : 1);
    return bank + (land > 0 ? land * 0.26 * Math.min(far, 70) : land * (0.75 * Math.min(far, 60)) - (BARRIERS.has(road.beside[i]) ? 0 : 0.25));
  };

  // The lake in the bottom of the valley, and the river that runs out of it, under the bridge and away.
  const middle = [map.x.reduce((sum, x) => sum + x, 0) / map.x.length, map.z.reduce((sum, z) => sum + z, 0) / map.z.length];
  const river = [];
  if (wood && map.bridge) { const t = STREAM.inward; middle[0] = mix(map.bridge.x, middle[0], t); middle[1] = mix(map.bridge.z, middle[1], t); }
  const { bridge } = map;
  if (bridge && !town && !road.made) {
    const [fx, fz] = [bridge.cos, -bridge.sin]; // across the road there
    const inward = Math.sign((middle[0] - bridge.x) * fx + (middle[1] - bridge.z) * fz) || 1;
    for (let n = 0; n <= 40; n += 1) {
      const t = n / 40;
      const [ax, az] = [bridge.x + fx * inward * (wood ? 30 : 130) * t * 3, bridge.z + fz * inward * (wood ? 30 : 130) * t * 3];
      const ease = t * t * (3 - 2 * t);
      river.push([mix(ax, middle[0], ease), mix(az, middle[1], ease)]);
    }
    for (let n = 1; n <= 90; n += 1) river.unshift([bridge.x - fx * inward * n * 14 + Math.sin(n / 6) * n * 1.1 * bridge.sin, bridge.z - fz * inward * n * 14 + Math.sin(n / 6) * n * 1.1 * bridge.cos]);
  }
  const lengths = river.map(([x, z], n) => (n ? Math.hypot(x - river[n - 1][0], z - river[n - 1][1]) : 0));
  /** Metres from the edge of the water: less than nothing is in it. */
  const shoreAt = (x, z) => {
    if (peak) return peak.tarnAt(x, z);
    if (canal) return canal.shoreAt(x, z);
    if (!river.length) return 999;
    const turn = Math.atan2(z - middle[1], x - middle[0]);
    let nearest = Math.hypot(x - middle[0], z - middle[1]) - lake * (1 + Math.sin(turn * 3 + 1) * 0.16 + Math.sin(turn * 7) * 0.05);
    for (let n = 1; n < river.length; n += 1) {
      const [ax, az] = river[n - 1];
      const reach = nearest + halfRiver + lengths[n] + 0.01;
      if (reach < 0 || (x - ax) ** 2 + (z - az) ** 2 > reach * reach) continue; // no part of it could be nearer
      const [dx, dz] = [river[n][0] - ax, river[n][1] - az];
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
      nearest = Math.min(nearest, Math.hypot(x - ax - dx * t, z - az - dz * t) - halfRiver);
    }
    return nearest;
  };
  const [sins, coss] = [new Float32Array(count), new Float32Array(count)];
  for (let i = 0; i < count; i += 1) ({ sin: sins[i], cos: coss[i] } = placeAt(i * SEG));

  const made = road.made && !road.tangled ? groundsOf(road, map, { placeAt, edgeOf, rising, sins, coss, canal }) : null; // and if somebody made it, its land's made to suit
  const shore = made ? made.shore : shoreline;
  /** The ground at a place on the map: { y, out, i, which }, `out` metres beyond the edge of the nearest road, on its left (0) or right (1). */
  const groundAt = endless ? endless.groundAt : made ? made.groundAt : peak ? peak.ground({ rising, edgeOf, sins, coss, water }) : shore ? (x, z) => {
    let [sum, all, least, nearest] = [0, 0, Infinity, 0];
    let far = null;
    for (let i = 0; i < count; i += 1) {
      const [dx, dz] = [x - map.x[i], z - map.z[i]];
      const away = dx * dx + dz * dz;
      if (away < least) [least, nearest] = [away, i];
      if (away > 90_000) continue;
      const which = dx * coss[i] - dz * sins[i] > 0 ? 1 : 0;
      const weight = 1 / (away + 1) ** 3;
      const out = Math.sqrt(away) - edgeOf(which, i);
      let y;
      if (road.sea[which][i] || road.beside[i] === "bridge") y = shore.fallsTo(i, out);
      else {
        const share = clamp((out - shore.lies[which][0][i]) / shore.lies[which][1][i]);
        y = road.height[i] + rising(which, i, out);
        if (share > 0) y = mix(y, (far ??= shore.farAt(x, z)), share * share * (3 - 2 * share));
      }
      sum += weight * y;
      all += weight;
    }
    const which = (x - map.x[nearest]) * coss[nearest] - (z - map.z[nearest]) * sins[nearest] > 0 ? 1 : 0;
    const y = shore.raised(x, z, all ? sum / all : shore.farAt(x, z), road.sea[which][nearest] && !(shore.beach[nearest] > 0.5) && least < 6400 ? road.height[nearest] : null);
    return { y, out: Math.sqrt(least) - edgeOf(which, nearest), i: nearest, which, shore: (y - SEA) * 6 };
  } : (x, z) => {
    let [sum, all, least, nearest] = [0, 0, Infinity, 0];
    for (let i = 0; i < count; i += 1) {
      const [dx, dz] = [x - map.x[i], z - map.z[i]];
      const away = dx * dx + dz * dz;
      if (away < least) [least, nearest] = [away, i];
      if (away > 90_000) continue;
      const which = dx * coss[i] - dz * sins[i] > 0 ? 1 : 0;
      const weight = 1 / (away + 1) ** 3;
      sum += weight * (road.height[i] + rising(which, i, Math.sqrt(away) - edgeOf(which, i)));
      all += weight;
    }
    const which = (x - map.x[nearest]) * coss[nearest] - (z - map.z[nearest]) * sins[nearest] > 0 ? 1 : 0;
    const out = Math.sqrt(least) - edgeOf(which, nearest);
    const share = road.bare?.[nearest] ? clamp((out - 9) / 170) : clamp((out - 45) / 230); // up on the top it falls away sooner, so you can see over
    const low = FLOOR + 1.6 + Math.sin(x / 71 + 1) * Math.sin(z / 93) * 1.5;
    let y = all ? mix(sum / all, low, share * share * (3 - 2 * share)) : low;
    y = Math.max(y, low - 0.5);
    if (canal) {
      // A canal has straight sides, with the quays level beside it.
      const wet = canal.shoreAt(x, z);
      if (wet < 0.3) y = canal.level - 2.2; else if (wet < 14) y = Math.min(y, canal.quay - 0.12);
      return { y, out, i: nearest, which, shore: wet };
    }
    // Down to the water, wherever there's some.
    const wet = y < 30 || road.beside[nearest] === "bridge" ? shoreAt(x, z) : 999;
    if (wet < 26) y = Math.min(y, mix(water - 1.6, Math.max(y, water), clamp((wet + 6) / 32) ** 0.8));
    return { y, out, i: nearest, which, shore: wet };
  };
  return { road, map, water: made ? made.water : water, wood, peak, made, craggy: peak ? peak.craggy : made ? road.turf.map((grass) => 1 - grass) : null, turf, placeAt, edgeOf, banks, rising, groundAt, shoreAt: made ? made.shoreAt : shoreAt, middle, round, shore, canal, homes: made ? made.homes : peak ? peak.homes : wood ? [] : shore?.homes ?? (town ? behindTown(road, map, canal) : map.homes) };
}
/** Metres from the middle for something measured the way the roads' own places are. */
export const spreadOut = (m) => m + clamp(m / 4, -1, 1) * WIDER;

const [COARSE, FINE] = [12, 3]; // metres to a square: far from the road, and near it
/**
 * The ground as a sheet of triangles: { place, wild, index }, `wild` running from 0 at the roadside to 1 out in the fields.
 * It passes under the road and its verges, which are laid on top.
 */
export function sheetOf(land) {
  const laying = sheetSteps(land);
  let laid = laying.next();
  while (!laid.done) laid = laying.next();
  return laid.value;
}
/** The same, a few rows at a time. */
export function* sheetSteps(land, spare = 540, wildAt = null) {
  const { map, groundAt } = land;
  const beyond = beyondOf(land.road) * SEG;
  const [left, near] = [Math.min(...map.x) - spare, Math.min(...map.z) - spare - beyond];
  const [wide, deep] = [Math.ceil((Math.max(...map.x) + spare - left) / COARSE), Math.ceil((Math.max(...map.z) + spare + beyond - near) / COARSE)];
  const close = new Uint8Array(wide * deep); // the squares that are cut up small
  for (let b = 0; b < deep; b += 1) for (let a = 0; a < wide; a += 1) {
    if (a === 0) yield;
    const [x, z] = [left + (a + 0.5) * COARSE, near + (b + 0.5) * COARSE];
    let least = Infinity;
    if (beyond) least = x * x; else if (land.made && land.made.offAt(x, z) > 90) least = land.made.offAt(x, z) ** 2; else for (let i = 0; i < land.road.count; i += 2) least = Math.min(least, (map.x[i] - x) ** 2 + (map.z[i] - z) ** 2);
    if (least < (land.peak ? 84 : 38) ** 2 || (land.shore && least < 420 ** 2 && Math.abs(groundAt(x, z).y - SEA) < 6) || (land.made && least < 400 ** 2 && land.shoreAt(x, z) < 26)) close[b * wide + a] = 1; // and along the shore
  }
  yield;
  const [place, wild, index, seen] = [[], [], [], new Map()];
  const parts = COARSE / FINE;
  const isClose = (a, b) => a >= 0 && b >= 0 && a < wide && b < deep && close[b * wide + a] === 1;
  const heightAt = (x, z) => {
    const { y, out, i } = groundAt(x, z);
    // Under the road and the ground beside it, it's well out of the way.
    return [out < 4.4 ? Math.min(y, land.road.height[i]) - 2.6 : y, wildAt ? wildAt(x, z, out) : clamp((out - 14) / 70)];
  };
  const point = (u, v) => {
    const key = v * (wide * parts + 1) + u;
    if (seen.has(key)) return seen.get(key);
    const [x, z] = [left + u * FINE, near + v * FINE];
    // Where small squares meet a big one, its edge is kept straight, so there's never a gap to see through.
    const [onA, onB] = [u % parts === 0, v % parts === 0];
    const [a, b] = [Math.floor(u / parts), Math.floor(v / parts)];
    let made;
    const between = (from, to, share) => {
      const [one, two] = [point(...from), point(...to)];
      return [mix(place[one * 3 + 1], place[two * 3 + 1], share), mix(wild[one], wild[two], share)];
    };
    if (onA && !onB && !(isClose(a, b) && isClose(a - 1, b))) made = between([u, b * parts], [u, (b + 1) * parts], (v % parts) / parts);
    else if (onB && !onA && !(isClose(a, b) && isClose(a, b - 1))) made = between([a * parts, v], [(a + 1) * parts, v], (u % parts) / parts);
    else made = heightAt(x, z);
    const n = wild.length;
    place.push(x, made[0], z);
    wild.push(made[1]);
    seen.set(key, n);
    return n;
  };
  for (let b = 0; b < deep; b += 1) {
    for (let a = 0; a < wide; a += 1) {
      if (a % 16 === 0) yield;
      const step = close[b * wide + a] ? 1 : parts;
      for (let v = b * parts; v < (b + 1) * parts; v += step) for (let u = a * parts; u < (a + 1) * parts; u += step) {
        const [p, q, r, s] = [point(u, v), point(u + step, v), point(u + step, v + step), point(u, v + step)];
        index.push(p, q, r, p, r, s);
      }
    }
  }
  return { place: Float32Array.from(place), wild: Float32Array.from(wild), index: Uint32Array.from(index), grid: { left, near, step: FINE, parts, wide: wide * parts + 1, deep: deep * parts + 1 } };
}
