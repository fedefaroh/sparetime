// The mountain the mast stands on: how its slopes fall, the hollow in the middle of it with a tarn at the bottom, the rock the road is
// cut into, and who lives in the valley all round. Pure, so the picture and the tests go by the same ground. No React.
import { cragTop } from "./night-drive-mountain.js";
import { seeded } from "./pixel-buffer.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const ease = (share) => share * share * (3 - 2 * share);
const SEG = 4; // metres between readings, as in the roads

/** Whether a road goes up it. */
export const hasPeak = (road) => !road.made && /^mast/.test(road.id);
export const CROWN = 2.4; // metres: how much further back the top of a rock face is than its foot
const BARE_ROCK = ["The first turn", "The second turn", "The third turn", "The fourth turn", "Over the edge", "The elbow", "The shelf", "The hook"]; // where the road is cut into it
const FACE = 4.6; // metres of it, before its top goes up and down
const BUILT_UP = ["mast", "observatory", "refuge", "weather", "van", "cairn", "lookout"];
const TARN = 96; // metres across, from the middle
// Where people live, out on the valley floor: [x, z, how far it spreads, how many houses].
const VILLAGES = [[-250, 560, 150, 26], [420, 960, 170, 30], [1330, 640, 150, 24], [1470, 130, 130, 22], [1400, -420, 130, 18], [640, -820, 170, 28], [-330, -420, 130, 16]];

/** Metres from the middle of the river that goes by on the far side of the valley. The picture draws it by the same sum. */
export const riverAt = (x, z) => Math.abs(x - 1660 - Math.sin(z / 210) * 90 - Math.sin(z / 77) * 34);
const speck = (a, b) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** A number from 0 to 1 that goes smoothly from place to place. */
function rolling(x, z, seed) {
  const [a, b] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [ease(x - a), ease(z - b)];
  const at = (i, j) => speck(a + i + seed * 101, b + j + seed * 57);
  return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v);
}
/** Ridges and gullies: 1 along the top of a rib of rock, and down to 0 between them. */
const ribbed = (x, z, seed) => 1 - Math.abs(rolling(x, z, seed) * 2 - 1);

const known = new WeakMap();
/** What there is to know of it: { turf, craggy, banks, hollow(x, z), tarn, tarnAt(x, z), homes, ground }. `map` is where the road goes. */
export function peakOf(road, map) {
  if (known.has(road)) return known.get(road);
  const { count } = road;
  const nameOf = (i) => road.names.findLast(([from]) => from <= i * SEG)[1];
  const craggy = Uint8Array.from({ length: count }, (_, i) => (BARE_ROCK.includes(nameOf(i)) ? 1 : 0));
  const banks = road.land.map((side) => side.map((land, i) => { const bank = Math.max(0, land); return bank < 0.12 ? 0 : craggy[i] ? bank * FACE * cragTop(i * SEG) * 0.78 : bank * 3.4; }));
  // The hollow is what the road goes round. The tarn lies where it's furthest from all of it.
  const xs = Array.from({ length: count / 2 }, (_, k) => map.x[k * 2]);
  const zs = Array.from({ length: count / 2 }, (_, k) => map.z[k * 2]);
  const within = (x, z) => {
    let inside = false;
    for (let k = 0, j = xs.length - 1; k < xs.length; j = k, k += 1) if (zs[k] > z !== zs[j] > z && x < ((xs[j] - xs[k]) * (z - zs[k])) / (zs[j] - zs[k]) + xs[k]) inside = !inside;
    return inside;
  };
  const gap = (x, z) => { let least = Infinity; for (let k = 0; k < xs.length; k += 1) least = Math.min(least, (xs[k] - x) ** 2 + (zs[k] - z) ** 2); return Math.sqrt(least); };
  let tarn = { x: 0, z: 0, room: 0 };
  for (let x = Math.min(...xs); x < Math.max(...xs); x += 24) for (let z = Math.min(...zs); z < Math.max(...zs); z += 24) if (within(x, z)) { const room = gap(x, z); if (room > tarn.room) tarn = { x, z, room }; }
  /** Metres from the edge of the tarn: less than nothing is in it. */
  const tarnAt = (x, z) => {
    const turn = Math.atan2(z - tarn.z, x - tarn.x);
    return Math.hypot(x - tarn.x, z - tarn.z) - TARN * (1 + Math.sin(turn * 2 + 0.6) * 0.2 + Math.sin(turn * 5) * 0.07);
  };
  const random = seeded(61);
  const homes = [];
  const add = (x, z, kind, n) => { if (!within(x, z) && gap(x, z) > 120 && riverAt(x, z) > 40 && !homes.some((one) => Math.hypot(one.x - x, one.z - z) < 17)) homes.push({ x, z, kind, n }); };
  VILLAGES.forEach(([vx, vz, wide, many], which) => {
    if (which % 2 === 0) add(vx, vz, "church", which);
    // Along a street and a lane that crosses it, and a few behind.
    const way = speck(which, 9) * 3;
    for (let n = 0; n < many; n += 1) {
      const lane = n % 3 === 2 ? 1.6 : 0;
      const [on, off] = [(random() - 0.5) * wide * 2, (n % 2 ? 1 : -1) * (13 + random() * (n % 5 === 0 ? 70 : 12))];
      add(vx + Math.sin(way + lane) * on + Math.cos(way + lane) * off, vz + Math.cos(way + lane) * on - Math.sin(way + lane) * off, "house", which * 40 + n + 7);
    }
  });
  const [left, right, near, far] = [Math.min(...xs) - 480, Math.max(...xs) + 480, Math.min(...zs) - 480, Math.max(...zs) + 480];
  for (let n = 0; n < 70; n += 1) add(mix(left, right, random()), mix(near, far, random()), n % 2 ? "house" : "farm", n + 400);

  /** The ground everywhere, as night-drive-land wants it. `rising` is how it goes up or down beside the road, and `edgeOf` where that begins. */
  // Whatever's been built up there was built on the level: [left, right] of each reading, how many metres out it stays so.
  const level = [0, 1].map((which) => Float32Array.from({ length: count }, (_, i) => {
    let most = 5;
    for (const [at, all] of Object.entries(road.landmarks)) for (const { kind, out } of all) {
      if (!BUILT_UP.includes(kind) || (out > 0 ? 1 : 0) !== which) continue;
      const gone = Math.min((Number(at) - i + count) % count, (i - Number(at) + count) % count) * SEG;
      most = Math.max(most, mix(5, Math.abs(out) * 1.12 + 11, ease(clamp((64 - gone) / 36))));
    }
    return most;
  }));
  const ground = ({ rising, edgeOf, sins, coss, water }) => (x, z) => {
    let [sum, all, least, nearest, tall, sheer, flat] = [0, 0, Infinity, 0, 0, 0, 0];
    for (let i = 0; i < count; i += 1) {
      const [dx, dz] = [x - map.x[i], z - map.z[i]];
      const away = dx * dx + dz * dz;
      if (away < least) [least, nearest] = [away, i];
      if (away > 90_000) continue;
      const which = dx * coss[i] - dz * sins[i] > 0 ? 1 : 0;
      const weight = 1 / (away + 1) ** 3;
      sum += weight * (road.height[i] + rising(which, i, Math.sqrt(away) - edgeOf(which, i)));
      all += weight;
      tall += weight * road.height[i];
      flat += weight * level[which][i];
      sheer += weight * clamp(0.35 - road.land[which][i] * 2.2 + (road.bare?.[i] ? 0.65 : 0));
    }
    const which = (x - map.x[nearest]) * coss[nearest] - (z - map.z[nearest]) * sins[nearest] > 0 ? 1 : 0;
    const out = Math.sqrt(least) - edgeOf(which, nearest);
    const shore = tarnAt(x, z);
    // In the hollow it drops away sooner and ends in rough ground that runs down to the water. Outside it goes all the way down to the fields.
    const inside = out > 9 && within(x, z);
    const high = all ? tall / all : road.height[nearest];
    // Where there's nothing above it the hill falls straight away from the edge of the road, and eases off further down.
    const slowly = ease(inside ? clamp((out - 9) / (70 + high * 1.1)) : clamp((out - 22) / (110 + high * 1.5)));
    const atOnce = 1 - (1 - clamp((out - (all ? flat / all : 5)) / ((inside ? 60 : 85) + high * 1.15))) ** 2.1;
    const share = mix(slowly, atOnce, all ? ease(sheer / all) : 0);
    const low = inside ? mix(water + 0.6, 15, clamp(shore / 210)) + rolling(x / 26, z / 26, 4) * clamp(shore / 30) * 5 : -0.4 + Math.sin(x / 71 + 1) * Math.sin(z / 93) * 1.5;
    let y = all ? mix(sum / all, low, share) : low;
    // Ribs of rock and the gullies between them, deepest half way down, and none where there's nothing to fall from.
    const steep = 4 * share * (1 - share) * clamp((out - (all ? flat / all : 5)) / 30) * clamp(Math.abs((all ? sum / all : low) - low) / 40);
    if (steep > 0.01) y += steep * ((ribbed(x / 64, z / 64, 1) - 0.5) * 24 + (ribbed(x / 23, z / 23, 2) - 0.5) * 8 + (rolling(x / 8, z / 8, 3) - 0.5) * 2.4);
    if (!inside) y = Math.max(y, -2.2);
    if (shore < 30) y = Math.min(y, mix(water - 2.4, Math.max(y, water), clamp((shore + 8) / 34) ** 0.8));
    return { y, out, i: nearest, which, shore };
  };
  const made = { turf: craggy.map((rock) => 1 - rock), craggy, banks, within, tarn, tarnAt, homes, ground };
  known.set(road, made);
  return made;
}

// ---- a face of rock
const DIP = 0.34; // how much the beds in it lean
/** How far back from the edge of the road a face is, `up` metres up one that's `high` there. It's never nearer than the edge, which is what
 * you'd run into. It's laid down in beds that lean, each broken into blocks, and some of them stand out further than others. */
export function faceAt(metres, up, high) {
  const share = clamp(up / Math.max(1, high));
  const warp = (rolling(metres / 17, up / 9, 6) - 0.5) * 1.3;
  const standing = (thick, long, seed) => {
    const across = (up * 0.95 + metres * DIP + warp) / thick;
    const bed = Math.floor(across);
    const out = (n) => {
      const run = metres / long + speck(n, seed) * 9;
      const block = Math.floor(run);
      return mix(speck(n * 31 + seed, block), speck(n * 31 + seed, block + 1), ease(clamp((run - block - 0.72) / 0.28)));
    };
    // From one to the next it goes in quickly, and not all at once: the picture couldn't follow that.
    return mix(out(bed), out(bed + 1), ease(clamp((across - bed - 0.45) / 0.55)));
  };
  const rough = standing(1.9, 6.2, 11) * 1.15 + standing(1.1, 3.4, 12) * 0.35;
  const bulge = (rolling(metres / 11, up / 6, 7) * 0.9 + rolling(metres / 4.6, up / 3.4, 8) * 0.55);
  return 0.04 + CROWN * share * 0.5 + (rough + bulge) * clamp(up / 0.9, 0.12, 1) * (1 - share * 0.35);
}
