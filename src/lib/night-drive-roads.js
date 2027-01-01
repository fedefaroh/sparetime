// Night Drive's roads. Each is a list of stretches, turned into one reading every few metres:
// how sharply it bends, how high it is, which way it heads and what stands beside it. No React.
import { plannedAs, turnRound } from "./night-drive-back.js";
import { levelsOf } from "./night-drive-levels.js";
import { seeded } from "./pixel-buffer.js";

export const SEG = 4; // metres between readings
export const WIDER = 1.6; // metres more road on each side than the places beside it were first measured from. Everything off the road stands this much further out: see outBy
export const HALF_ROAD = 4.3 + WIDER; // metres from the middle to the edge
export const LANE = 2.7; // metres from the middle, where a car keeps to its own side
/** Where something written so far from the middle really stands. In the middle of the road it's where it says. */
export const outBy = (m) => m + Math.max(-1, Math.min(1, m / 4)) * WIDER;
export const VERGE = 2.6; // metres of grass before whatever stops you
const wrap = (value, size) => ((value % size) + size) % size;

// [metres, degrees (right is above 0), metres climbed, what's beside it, and how the land lies on
// the left and on the right: + a bank, - a drop, 0 level]. Once round turns 360 degrees and climbs
// nothing, so the end meets the beginning.
const HILL = [
  [170, 0, 0, "houses", "00"], [110, -38, 3, "wall", "00"], [90, 30, 4, "wall", "+0"], [160, 0, 8, "open", "+-"],
  [70, 100, 5, "open", "+-"], [90, 0, 6, "open", "+-"], [64, -150, 5, "open", "+-"], [140, 8, 10, "open", "-+"], [66, 155, 5, "open", "-+"],
  [150, -20, 9, "wood", "+0"], [120, 45, 7, "wood", "+0"], [110, -60, 6, "wood", "0+"], [130, 35, 5, "wood", "00"],
  [220, 0, 4, "open", "00"], [150, 50, -8, "open", "-+"], [230, 60, -16, "open", "-+"], [160, -75, -12, "wall", "0+"], [90, 0, -6, "wall", "00"],
  [80, 85, -4, "wall", "00"], [130, -30, -8, "wood", "0+"], [100, -50, -6, "wood", "0+"], [110, 65, -6, "wood", "+0"],
  [150, 0, -6, "open", "00"], [84, 0, 0, "bridge", "--"], [130, 95, -2, "open", "00"], [150, 0, -3, "wall", "00"], [120, -35, 2, "wall", "00"], [130, 90, -2, "houses", "00"],
];
// What you'd call each part of it, from where it begins.
const HILL_NAMES = [
  [0, "The last houses"], [170, "Farm lane"], [370, "The climb"], [690, "The first hairpin"], [760, "Above the valley"], [890, "The second hairpin"],
  [960, "The wood"], [1470, "The top, by the stones"], [1690, "The long way down"], [2070, "The farm walls"], [2400, "The lower wood"],
  [2740, "Down to the river"], [2890, "The bridge"], [2974, "Chapel bend"], [3104, "Farm lane, the other end"], [3374, "The last houses"],
];
// [what, metres along, metres to the right of the middle]
const HILL_PLACES = [
  ["phone", 64, -8.3], ["shelter", 148, 8.8], ["gate", 214, 7.6], ["farmhouse", 250, -17], ["barn", 272, 19], ["bales", 304, 13], ["signpost", 352, 7.9],
  ["logs", 1130, 10], ["cabin", 1290, -14], ["deer", 1396, 10],
  ["stone", 1532, -13], ["stone", 1544, -26], ["slab", 1548, -9.8], ["lintel", 1564, -25], ["stone", 1564, -10], ["stone", 1580, -10.5], ["stone", 1588, -24], ["slab", 1596, -15], ["cairn", 1504, 13], ["lookout", 1648, 9.4],
  ["bales", 2244, -14], ["gate", 2262, -7.6], ["farmhouse", 2292, -18], ["tractor", 2316, -12], ["barn", 2352, 20], ["gate", 2380, 7.6], ["deer", 2452, -10], ["logs", 2568, -10.5],
  ["bales", 2776, 15], ["gate", 2800, -7.6], ["watermill", 2872, 17], ["lantern", 2884, -7.3], ["lantern", 2976, 7.3], ["signpost", 2992, 8], ["chapel", 3050, -17], ["lantern", 3064, -7.4], ["gate", 3150, 7.6], ["barn", 3228, -19], ["bales", 3260, 14],
];
// Where the verge opens out: [from, to, which side, metres more at its widest]. The gateways and the lay-bys, where you can pull off and stop.
// The town has its kerbs and the airfield its barrels, so they have none.
const HILL_BAYS = [[192, 236, 1, 3.4], [1612, 1668, 1, 5.6], [2240, 2284, -1, 3.4], [3016, 3076, -1, 4.8], [3128, 3172, 1, 3.4]];
// Where the clock is read on the way round, and where Just Drive can set off from.
// Against the Clock a road is three parts, which end at two of those places (`parts.at`) and at home, so a time kept before there were parts has them too.
const HILL_CHECKS = [960, 1690, 2890];
const HILL_STARTS = [0, 960, 1470, 2890];
// The other places, written the same way. "~" is the sea.
const COAST_BAYS = [[976, 1040, -1, 5.2], [1464, 1536, -1, 5.6], [2876, 2920, 1, 3.4]];
const FOREST_BAYS = [[448, 500, 1, 4.8], [1196, 1252, -1, 4.8], [2544, 2592, 1, 4.8]];
const MAST_BAYS = [[196, 236, 1, 3.4], [1808, 1860, -1, 5.6], [2060, 2112, -1, 5.6], [3988, 4032, -1, 3.4]];
const TOWN = [
  [160, 0, 0, "street", "00"], [38, 90, 0, "street", "00"], [130, 0, 3, "street", "00"], [40, 90, 2, "street", "00"], [90, 0, 0, "street", "00"], [38, -90, -1, "street", "00"],
  [150, 0, 0, "street", "00"], [40, 90, -2, "street", "00"], [70, -60, 0, "street", "00"], [70, 60, 0, "street", "00"], [110, 0, 0, "bridge", "--"], [42, 90, 0, "street", "00"],
  [120, 0, -1, "street", "00"], [40, -90, 0, "street", "00"], [100, 0, 0, "street", "00"], [40, 90, -1, "street", "00"], [170, 0, 0, "street", "00"], [44, 90, 0, "street", "00"], [130, 0, 0, "street", "00"],
];
const COAST = [
  [200, 0, 0, "houses", "00"], [130, 50, 4, "wall", "+~"], [180, -35, 9, "open", "+~"], [120, 60, 6, "open", "+~"], [160, -55, 8, "open", "+~"], [90, 110, 3, "open", "+~"],
  [240, 0, 2, "open", "0~"], [150, -70, -4, "open", "+~"], [130, 75, -6, "open", "+~"], [200, 0, -6, "wall", "0~"], [80, -95, -4, "open", "+~"], [140, 60, -3, "open", "+~"],
  [110, 0, 0, "bridge", "~~"], [120, 80, 3, "open", "+~"], [260, -20, 8, "wall", "+~"], [130, 90, 4, "wood", "00"], [220, 0, -4, "wood", "00"], [100, -60, -5, "wood", "00"],
  [240, 10, -6, "open", "00"], [140, 85, -5, "wall", "00"], [200, 0, -4, "wall", "00"], [110, 75, 0, "houses", "00"], [140, 0, 0, "houses", "00"],
];
const FOREST = [
  [120, 0, 0, "wood", "00"], [90, 70, 3, "wood", "00"], [80, -80, 3, "wood", "00"], [110, 50, 4, "wood", "+0"], [140, 0, 8, "wood", "00"], [80, -100, -3, "wood", "00"], [70, 95, -5, "wood", "0+"],
  [90, -60, 3, "wood", "00"], [160, 25, 9, "wood", "0+"], [90, 90, 4, "wood", "00"], [120, -70, -6, "wood", "00"], [150, 0, -9, "open", "00"], [80, 110, -4, "wood", "00"], [100, -85, 3, "wood", "+0"],
  [120, 60, 6, "wood", "+0"], [180, 0, -10, "wood", "00"], [90, 80, -3, "wood", "00"], [80, -90, -2, "wood", "00"], [130, 70, -4, "wood", "0+"], [100, 45, 0, "bridge", "--"], [90, 80, 1, "wood", "00"],
  [160, -30, -2, "wood", "00"], [90, 100, 4, "wood", "00"], [130, 0, 0, "wood", "00"],
];
const AIRFIELD = [
  [420, 0, 0, "field", "00"], [90, 90, 0, "field", "00"], [160, 0, 0, "field", "00"], [80, -70, 0, "field", "00"], [80, 70, 0, "field", "00"], [300, 0, 0, "field", "00"], [110, 130, 0, "field", "00"],
  [240, -20, 0, "field", "00"], [70, -80, 0, "field", "00"], [90, 100, 0, "field", "00"], [520, 0, 0, "field", "00"], [100, 80, 0, "field", "00"], [180, 0, 0, "field", "00"], [60, -60, 0, "field", "00"],
  [60, 60, 0, "field", "00"], [160, 0, 0, "field", "00"], [100, 60, 0, "field", "00"], [240, 0, 0, "field", "00"],
];
const MAST = [
  [150, 0, 2, "houses", "00"], [160, 40, 8, "wall", "00"], [180, -30, 12, "wood", "+0"], [90, 140, 6, "wood", "+0"], [170, 0, 12, "wood", "+0"], [90, -150, 6, "open", "-+"], [200, 20, 14, "open", "-+"],
  [80, 150, 5, "open", "-+"], [190, -15, 14, "open", "+-"], [80, -150, 5, "open", "+-"], [240, 30, 16, "open", "-+"], [150, 60, 8, "open", "-0"], [260, 0, 8, "open", "00"], [120, 60, 0, "open", "00"],
  [200, 0, -6, "open", "0-"], [160, -50, -12, "open", "+-"], [240, 20, -20, "open", "+-"], [90, 130, -6, "open", "+-"], [260, 0, -20, "open", "+-"], [100, -110, -7, "open", "+-"], [210, 40, -15, "wood", "0+"],
  [120, 80, -8, "wood", "0+"], [240, -30, -14, "wood", "00"], [150, 70, -6, "wall", "00"], [180, 0, -4, "wall", "00"], [110, 55, 0, "houses", "00"], [180, 0, 2, "houses", "00"],
];
// And one that never bends: the same few miles of open country, laid end to end for as long as you drive (`endless`, in night-drive-endless.js).
const STRAIGHT = [
  [800, 0, 0, "open", "00"], [700, 0, 3, "open", "00"], [700, 0, -4, "open", "00"], [800, 0, 7, "open", "00"],
  [700, 0, -2, "open", "00"], [700, 0, -6, "open", "00"], [700, 0, 4, "open", "00"], [660, 0, -2, "open", "00"],
];
const LAND = { "+": 1, 0: 0, "-": -1, "~": -1 };
const SHARP = 1 / 60; // a bend tighter than this has arrow boards
const LAMPS = 1 / 95; // and one tighter than this has a street lamp
const EASE = 0.28; // the share of a bend spent winding in, and again winding out

const TAPER = 5; // readings a lay-by takes to open out, and to close
/** How much wider the verge is at each reading, on the left and on the right. */
const openedOut = (bays, count) => [-1, 1].map((side) => Float32Array.from({ length: count }, (_, i) => bays.reduce((most, [from, to, which, wide]) => {
  const into = Math.min(i - Math.floor(from / SEG), Math.ceil(to / SEG) - i) / TAPER + 1;
  return which === side && into > 0 ? Math.max(most, wide * Math.min(1, into)) : most;
}, 0)));
// How far out from its middle a thing can be driven into. Only what stands in a lay-by ever is.
const STOUT = { lookout: 1.5, shelter: 1.5, hide: 1.4, logs: 1.8, van: 2.2 };
// Where there's nothing to stop you but grass, you can leave the road and drive on it: metres more than the verge, by what's there.
const OPEN = { open: 9, field: 14 };
const AMONG = 1.4; // and in a wood, as far as the first of the trunks
// How much room the biggest things take, in metres from their middle. Anything else takes two.
export const TAKES = { airliner: 12, bomber: 12, hangar: 11, tower: 7, huts: 8, observatory: 8, farmhouse: 8, barn: 8, biplane: 7, radar: 6, tail: 6, mast: 6, cabin: 5, tank: 5, caravan: 3.5, bowser: 4, engine: 3, cairn: 3 };
/** How much open ground there is at each reading, on the left and the right. It narrows for anything that stands there, for street lamps, and next to a lay-by. */
function openGround({ count, roomy, beside, land, sea, bend, lamps, wide, places, near: others = null }) {
  return [0, 1].map((which) => {
    const side = which ? 1 : -1;
    const room = Float32Array.from({ length: count }, (_, i) => {
      if (Math.abs(land[which][i]) > 0.12 || sea[which][i] || lamps[i] === which + 1) return 0;
      const inside = bend[i] * side > 0 ? 0.55 / Math.abs(bend[i]) - HALF_ROAD - VERGE : Infinity; // never as far as the middle of the bend
      const shared = others ? others[which][i] / 2 - HALF_ROAD - VERGE - 0.8 : Infinity; // nor past half way to another part of the road
      return Math.max(0, Math.min(roomy ?? OPEN[beside[i]] ?? 0, inside, shared));
    });
    const narrow = (at, by, most) => {
      for (let near = -by; near <= by; near += 1) room[(at + near + count) % count] = Math.min(room[(at + near + count) % count], Math.max(0, most));
    };
    for (const [kind, metres, out] of places) {
      if (Math.sign(out) !== side || Math.abs(out) < 8) continue; // the small things by the road are moved back
      const takes = TAKES[kind] ?? 2;
      narrow(Math.floor(metres / SEG), Math.ceil(takes / SEG) + 1, Math.abs(outBy(out)) - takes - HALF_ROAD - VERGE);
    }
    for (let i = 0; i < count; i += 1) if (wide?.[which][i] > 0) narrow(i, 3, 0);
    // It opens out and closes in gently.
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < count * 2; i += 1) room[(i + 1) % count] = Math.min(room[(i + 1) % count], room[i % count] + 1.6);
      for (let i = count * 2; i > 0; i -= 1) room[(i - 1) % count] = Math.min(room[(i - 1) % count], room[i % count] + 1.6);
    }
    return room;
  });
}
export const BOOTH = 8; // metres from the middle to a telephone box that stands against a wall in town
/** What you can drive into: [{ at, out, round }]. */
export const solidIn = (landmarks, wide, beside) => Object.entries(landmarks).flatMap(([i, all]) => all.flatMap(({ kind, out }) => {
  const [room, round] = [wide[out > 0 ? 1 : 0][i], STOUT[kind]];
  if (kind === "phone" && beside[i] === "street") return [{ at: i * SEG, out: Math.sign(out) * BOOTH, round: 0.5 }];
  return round && room > 0.3 && Math.abs(outBy(out)) - round < HALF_ROAD + VERGE + room ? [{ at: i * SEG, out: outBy(out), round, ...(kind === "van" ? { long: 4.35 } : {}) }] : [];
}));

/** Bends a road the least bit all the way round, so that its end comes to where it began. Nobody could tell, and everything along it is as far apart as it says. */
function meet(bend) {
  const count = bend.length;
  const turnAt = ([a, b], i) => { const round = (i / count) * Math.PI * 2; return a * (Math.cos(round) - 1) + b * Math.sin(round); };
  const end = (by) => {
    let [x, z, way] = [0, 0, 0];
    for (let i = 0; i < count; i += 1) { const h = way + turnAt(by, i); x += Math.sin(h) * SEG; z += Math.cos(h) * SEG; way += bend[i] * SEG; }
    return [x, z];
  };
  let by = [0, 0];
  for (let n = 0; n < 40; n += 1) {
    const [here, a, b] = [end(by), end([by[0] + 1e-4, by[1]]), end([by[0], by[1] + 1e-4])];
    const [p, q, r, s] = [a[0] - here[0], b[0] - here[0], a[1] - here[1], b[1] - here[1]].map((change) => change / 1e-4);
    const whole = p * s - q * r;
    const go = [(s * here[0] - q * here[1]) / whole, (p * here[1] - r * here[0]) / whole];
    const share = Math.min(1, 0.2 / (Math.hypot(...go) || 1)); // a little at a time
    by = [by[0] - go[0] * share, by[1] - go[1] * share];
  }
  const was = bend.slice();
  for (let i = 0; i < count; i += 1) bend[i] = was[i] + (turnAt(by, i + 1) - turnAt(by, i)) / SEG;
}

/** Turns stretches into a road. `more.bays` is where the verge opens out, and `fenced` when it has a white fence and not a steel rail. `more.made` is for one from the Road Maker (night-drive-maker.js): its bends come to exactly what was asked, it can be `loose` while its ends don't meet, and it says for itself where its lamps are. */
export function build(id, name, about, stretches, names, places, checks, starts, seed, more) {
  const length = stretches.reduce((sum, [metres]) => sum + metres, 0);
  const count = Math.round(length / SEG);
  const bend = new Float32Array(count);
  const height = new Float32Array(count);
  const heading = new Float32Array(count);
  const beside = new Array(count);
  const boards = new Int8Array(count); // which side an arrow board stands on
  const { made = false, turns = 1, tilt = 0, lit = null } = more;
  const lies = [new Float32Array(count), new Float32Array(count)]; // left and right
  const sea = [new Uint8Array(count), new Uint8Array(count)];
  let at = 0;
  let from = 0;
  let base = 0;
  for (const [metres, degrees, climb, side, lie] of stretches) {
    const began = at;
    const sharpest = (degrees * Math.PI) / 180 / (metres * (1 - EASE));
    for (; at < count && at * SEG < from + metres; at += 1) {
      const t = (at * SEG - from) / metres;
      const eased = Math.min(1, t / EASE, (1 - t) / EASE);
      bend[at] = sharpest * eased;
      const round = (at / count) * Math.PI * 2;
      height[at] = base + climb * t * t * (3 - 2 * t) + (Math.sin(round * 41) * 0.28 + Math.sin(round * 23 + 1) * 0.45) * Math.min(1, length / 3500);
      beside[at] = side;
      lies.forEach((list, which) => (list[at] = LAND[lie[which]]));
      sea.forEach((list, which) => (list[at] = lie[which] === "~" ? 1 : 0));
      if (Math.abs(sharpest) > SHARP && eased > 0.4 && at % 3 === 0) boards[at] = -Math.sign(sharpest);
    }
    if (made && degrees) {
      const sum = bend.subarray(began, at).reduce((total, value) => total + value * SEG, 0);
      if (sum) for (let i = began; i < at; i += 1) bend[i] *= (degrees * Math.PI) / 180 / sum;
    }
    from += metres;
    base += climb;
  }
  // The rounding that turns stretches into readings is put back evenly.
  const turned = bend.reduce((sum, value) => sum + value * SEG, 0);
  if (!more.loose) for (let i = 0; i < count; i += 1) bend[i] += (Math.PI * 2 * turns - turned) / (count * SEG);
  const planned = bend.slice();
  if (more.meets) meet(bend);
  let facing = 0;
  for (let i = 0; i < count; i += 1) {
    height[i] -= tilt * i * SEG;
    heading[i] = facing;
    facing += bend[i] * SEG;
  }
  const levels = made ? settled({ heading, height, beside, lies, sea, loose: more.loose }) : null;
  // The land goes from one shape to the next, not all at once.
  const land = lies.map((list) => list.map((_, i) => {
    let sum = 0;
    for (let near = -3; near <= 3; near += 1) sum += list[(i + near + count) % count];
    return sum / 7;
  }));
  // Street lamps: turn about where people live, all along a road that's `lamped`, and at the bends everywhere
  // but the airfield, on the outside where they show you the way round. 1 is the left, 2 the right.
  const lamps = new Uint8Array(count);
  let last = -99;
  for (let i = 0; i < count; i += 1) {
    if (levels?.over[i] || levels?.under[i]) continue; // there's a bridge in the way
    if (lit?.[i] === "none") continue;
    if (lit?.[i] === "all") lamps[i] = i % 10 === 0 ? 2 : i % 10 === 5 ? 1 : 0;
    else if (beside[i] === "houses" || beside[i] === "street") lamps[i] = i % 10 === 0 ? 2 : i % 10 === 5 ? 1 : 0;
    else if (beside[i] !== "field" && i - last >= 9 && (Math.abs(planned[i]) > LAMPS || ((more.lamped || lit?.[i] === "some") && beside[i] !== "wood" && i % 11 === 0))) lamps[i] = sea[1][i] || planned[i] > LAMPS ? 1 : 2;
    if (lamps[i]) last = i;
  }
  // How much of their light falls on each side, all the way along.
  const lamplit = [1, 2].map((which) => bend.map((_, i) => {
    let sum = 0;
    for (let near = -6; near <= 6; near += 1) if (lamps[(i + near + count) % count] === which) sum += Math.exp(-(((near * SEG) / 9.5) ** 2));
    return sum;
  }));
  const landmarks = {};
  // Where a bank is grass and not rock, and where nothing taller than heather grows.
  const called = (list) => Uint8Array.from({ length: count }, (_, i) => (list.includes(names.findLast(([from]) => from <= i * SEG)[1]) ? 1 : 0));
  const turf = more.stony ? called(more.stony).map((stony) => 1 - stony) : null;
  const bare = more.open ? called(more.open) : null;
  const woods = more.trees ? Array.from({ length: count }, (_, i) => more.trees[names.findLast(([from]) => from <= i * SEG)[1]] ?? "mixed") : null;
  const grown = more.grown ?? { turf, bare, woods };
  const bays = more.bays ? openedOut(more.bays, count) : null;
  const ground = openGround({ count, roomy: more.roomy, beside, land, sea, bend, lamps, wide: bays, places, near: levels?.near });
  const wide = ground.map((list, which) => list.map((room, i) => Math.max(room, bays?.[which][i] ?? 0)));
  const grassy = ground.map((list) => Uint8Array.from(list, (room) => (room > 0 ? 1 : 0))); // where it's open ground and not a lay-by
  const give = land.map((list) => list.map((lie, i) => (beside[i] === "wood" && Math.abs(lie) < 0.12 ? AMONG : 0)));
  for (const [kind, metres, out] of places) {
    const i = Math.floor(metres / SEG);
    const room = Math.abs(out) < 8 ? wide[out > 0 ? 1 : 0][i] : 0; // what stands by the road stands at the back of a lay-by
    (landmarks[i] ??= []).push({ kind, out: out + Math.sign(out) * (room && room + 1) });
  }
  // Rain gathers in some places. You can see them shine.
  const random = seeded(seed);
  const puddles = Array.from({ length: Math.round(count * SEG / 260) }, (_, index) => ({
    at: 90 + index * 260 + random() * 120, across: (random() - 0.5) * 7.4, long: 5 + random() * 6, wide: 1.1 + random() * 0.9,
  }));
  return Object.freeze({ ...more, ...grown, wide, grassy, give, ...(levels ? { over: levels.over, under: levels.under, near: levels.near, tangled: levels.tangled } : {}), solid: solidIn(landmarks, wide, beside), id, name, about, count, sea, length: count * SEG, bend, height, heading, beside, boards, lamps, lamplit, land, landmarks, names, checks, starts, puddles, low: Math.min(...height), high: Math.max(...height) });
}

const [BY_SEA, INLAND] = [3.6, 1.2]; // metres, for the lowest part of a road somebody's made: how far above the sea, or the fields, it is
/** Puts a made road where it can be a real place: one part over another where they cross, and the lowest of it just above the ground. Changes what it's given. */
function settled({ heading, height, beside, lies, sea, loose }) {
  const levels = loose ? { over: [], under: [], near: null, tangled: true } : levelsOf(heading, height);
  const lowest = height.reduce((least, high, i) => Math.min(least, high + (levels.lift?.[i] ?? 0)), Infinity) - (sea.some((side) => side.includes(1)) ? BY_SEA : INLAND);
  for (let i = 0; i < height.length; i += 1) {
    height[i] += (levels.lift?.[i] ?? 0) - lowest;
    if (levels.tangled) continue;
    if (levels.over[i]) { beside[i] = "bridge"; for (const list of lies) list[i] = -1; }
    if (levels.under[i] && !levels.over[i] && beside[i] === "bridge") beside[i] = "wall"; // it can't be over a river and under a road
    if (levels.over[i] || levels.under[i]) for (const list of sea) list[i] = 0;
    if (levels.under[i] && !levels.over[i]) for (const list of lies) list[i] = 0;
    // Where there's no room for a row of houses, or for trees, there's a wall.
    const least = Math.min(levels.near[0][i], levels.near[1][i]);
    if ((beside[i] === "street" && least < 30) || (beside[i] === "houses" && least < 40) || (beside[i] === "wood" && least < 27)) beside[i] = "wall";
  }
  return levels;
}

const written = {};
const write = (id, name, about, stretches, names, places, ...rest) => {
  written[id] = { stretches, names, places, more: rest.at(-1) };
  return build(id, name, about, stretches, names, places, ...rest);
};
/** How one of the valley's roads was written down, for a copy to be made from: { stretches, names, places, more }. */
export const writtenAs = (id) => written[id];

export const ROADS = Object.freeze([
  write("hill", "The hill road", "Up from the last houses, round the two hairpins, through the wood and down past the farm walls.", HILL, HILL_NAMES, HILL_PLACES, HILL_CHECKS, HILL_STARTS, 7, { parts: { at: [0, 1], names: ["The hairpins", "The wood", "The way down"] }, kind: "Hairpins and a fast way down", view: 772, valley: [[640, 130, 290], [1800, -130, 330]], bays: HILL_BAYS, stony: ["The first hairpin", "Above the valley", "The second hairpin", "The wood", "The long way down", "The lower wood"], open: ["The top, by the stones"] }),
  write("town", "The town", "Square corners and lit windows. Everyone’s in bed but the lamps.", TOWN, [
    [0, "The square"], [198, "Market Street"], [368, "The narrows"], [496, "Station Road"], [686, "The dog-leg"], [826, "The canal bridge"], [978, "Mill Lane"], [1138, "The arcade"], [1278, "Long Row"], [1492, "The square"],
  ], [["fountain", 92, -15], ["phone", 60, 6.95], ["clocktower", 780, -14], ["chimney", 1046, -17], ["phone", 1018, 6.95]], [496, 826, 1278], [0, 496, 826, 1278], 21, { parts: { at: [0, 2], names: ["The square", "The canal", "Long Row"] }, kind: "Short, with square corners", view: 210 }),
  write("coast", "The coast road", "The sea on your right all the way out, and the pines on the way home.", COAST, [
    [0, "The harbour"], [200, "The sea wall"], [330, "The cliff road"], [790, "Lighthouse point"], [1120, "The cliffs"], [1400, "Shingle beach"], [1600, "The cove"], [1820, "The causeway"], [1930, "The long climb"], [2310, "The pines"], [2760, "Over the fields"], [3000, "Down to the harbour"], [3340, "The harbour"],
  ], [["boat", 70, 10], ["boat", 140, 11], ["phone", 170, -8.4], ["rocks", 420, 42], ["stack", 560, 70], ["rocks", 700, 34], ["rocks", 800, 55], ["lighthouse", 1040, 38], ["stack", 1220, 75], ["rocks", 1330, 38], ["rocks", 1560, 50], ["stack", 2100, 80], ["rocks", 2160, 40], ["shelter", 1500, -9], ["barn", 2900, 18], ["signpost", 2790, 8], ["gate", 2898, 7.6]], [790, 1820, 2760], [0, 880, 1400, 2310], 33, { bays: COAST_BAYS, fenced: true, parts: { at: [0, 1], names: ["The cliff road", "The lighthouse", "The pines"] }, kind: "Long sweeping bends", view: 905, lamped: true, sunset: 2.75 }),
  write("forest", "The forest road", "Bend after bend under the trees, with a few that hide over a rise.", FOREST, [
    [0, "The forest gate"], [120, "The first trees"], [400, "The ride"], [540, "The twist"], [780, "The old oaks"], [1150, "The clearing"], [1300, "The switchbacks"], [1600, "The long drop"], [1780, "Fox bends"], [2080, "The stream"], [2270, "The dark part"], [2520, "The forest gate"],
  ], [
    ["gatepost", 12, -7.6], ["gatepost", 12, 7.6], ["signpost", 28, 8.4], ["logs", 76, -10], ["stump", 176, 8.6], ["hide", 480, 11], ["stump", 590, -8.6], ["hollow", 980, -12], ["mushrooms", 1052, 8.4],
    ["logs", 1180, 10.5], ["cabin", 1222, -14], ["tent", 1256, 14], ["slab", 1284, -12], ["deer", 1640, -10.5], ["fox", 1812, 8.6], ["fox", 1900, -8.8], ["fox", 1912, -11],
    ["lantern", 2072, -7.4], ["lantern", 2192, 7.4], ["mushrooms", 2318, -8.4], ["hollow", 2392, 12], ["stump", 2470, 8.8], ["logs", 2560, 10], ["gatepost", 2636, -7.6], ["gatepost", 2636, 7.6],
  ], [780, 1300, 2080], [0, 780, 1150, 2080], 45, {
    meets: true, bays: FOREST_BAYS, parts: { at: [1, 2], names: ["The old oaks", "The switchbacks", "The stream"] }, kind: "Never straight for long", view: 960, valley: [], stony: [],
    trees: { "The first trees": "birch", "The ride": "pines", "The old oaks": "oaks", "The switchbacks": "pines", "The long drop": "pines", "Fox bends": "birch", "The dark part": "dark" },
  }),
  write("airfield", "The old airfield", "Flat, wide and very fast. Nobody has landed here for years.", AIRFIELD, [
    [0, "The main runway"], [420, "Tower corner"], [670, "The chicane"], [830, "The taxiway"], [1130, "The big bend"], [1480, "The hangars"], [1640, "The long runway"], [2160, "The far end"], [2440, "The barrels"], [2720, "The last turn"], [2820, "The main runway"],
  ], [
    ["caravan", 26, -12], ["airliner", 150, 22], ["sock", 214, -27], ["engine", 330, 14], ["tower", 404, -22], ["huts", 452, -40], ["radar", 610, 18], ["sock", 660, -13], ["biplane", 868, -17], ["bomber", 930, 25], ["bowser", 1010, -15], ["tail", 1072, 17],
    ["hare", 1180, -9.5], ["hare", 1196, -12], ["hare", 1330, 9], ["hangar", 1500, 25], ["engine", 1532, 15], ["hangar", 1560, 27], ["bowser", 1590, 14], ["hangar", 1622, 25], ["caravan", 1652, -13], ["biplane", 1772, 15], ["airliner", 1980, -22], ["bomber", 2100, 25],
    ["lights", 2196, -13], ["lights", 2196, 13], ["lights", 2232, -13], ["lights", 2232, 13], ["sock", 2310, 12], ["tail", 2500, -20], ["searchlight", 2600, -14], ["tank", 2735, 17], ["biplane", 2880, 19], ["airliner", 2960, -22],
  ], [830, 1640, 2440], [0, 830, 1640, 2440], 57, {
    meets: true, parts: { at: [0, 1], names: ["The runway", "The hangars", "The far end"] }, kind: "Flat out, then hard on the brakes", view: 330, crossings: [262, 1000, 1900],
    grounds: { "The main runway": "runway", "Tower corner": "tower", "The taxiway": "taxiway", "The hangars": "hangars", "The long runway": "runway", "The barrels": "barrels" },
  }),
  write("mast", "The mast road", "The long way up to the red light, and the longer way down.", MAST, [
    [0, "The bottom gate"], [150, "The farm walls"], [310, "Under the trees"], [490, "The first turn"], [750, "The second turn"], [1040, "The third turn"], [1310, "The fourth turn"], [1630, "The shoulder"], [1780, "The top"], [2040, "By the mast"], [2160, "Over the edge"], [2520, "The long descent"], [2760, "The elbow"], [2850, "The shelf"], [3110, "The hook"], [3210, "Into the trees"], [3780, "The lower walls"], [4110, "The bottom gate"],
  ], [
    ["barrier", 6, -7.8], ["signpost", 130, 8], ["farmhouse", 196, -18], ["gate", 216, 7.6], ["barn", 262, 20], ["tractor", 286, 12], ["logs", 352, 10], ["deer", 640, 10],
    ["lookout", 1120, 9.4], ["owl", 1240, 6.95], ["cairn", 1392, -10], ["owl", 1700, -6.95],
    ["boulder", 1796, 11], ["refuge", 1836, -14], ["goat", 1872, 10], ["goat", 1880, 13], ["cairn", 1916, -11], ["weather", 1950, 12], ["observatory", 2010, 21], ["boulder", 2040, -12], ["van", 2084, -11], ["mast", 2110, -19], ["goat", 2204, -9.5], ["boulder", 2240, -12], ["cairn", 2310, -10],
    ["owl", 2700, 6.95], ["owl", 3000, 6.95], ["cabin", 3330, -14], ["logs", 3372, -10.5], ["deer", 3440, -10.5], ["stump", 3640, 8.8], ["deer", 3720, 10],
    ["gate", 3812, 7.6], ["barn", 3880, 18], ["bales", 3912, 13], ["farmhouse", 3972, -18], ["gate", 4010, -7.6], ["bales", 4060, 13], ["barrier", 4390, -7.8],
  ], [1040, 2040, 3210], [0, 1040, 2040, 3210], 69, {
    meets: true, bays: MAST_BAYS, parts: { at: [1, 2], names: ["Up to the mast", "The shelf", "Into the trees"] }, kind: "The longest and highest", view: 2020, summit: true, poles: true, falls: [900, 1560, 2806, 3140],
    valley: [[900, -330, 460], [1210, 300, 420], [2600, 330, 260]], lake: [1500, -430, 330, 250],
    stony: ["The first turn", "The second turn", "The third turn", "The fourth turn", "The elbow", "The hook"],
    open: ["The shoulder", "The top", "By the mast", "Over the edge"],
    trees: { "Under the trees": "pines", "The first turn": "firs", "Into the trees": "firs" },
  }),
  write("straight", "The straight road", "Dead straight and wide open. It never bends, and it never ends.", STRAIGHT, [
    [0, "The white gate"], [800, "The open fields"], [1500, "The lone barn"], [2200, "The long rise"], [3000, "The big sky"], [3700, "The empty bus stop"], [4400, "The standing stones"], [5100, "The far farm"],
  ], [
    ["gate", 64, 24], ["signpost", 96, -7.9], ["bales", 620, 34], ["tractor", 980, -33], ["bales", 1180, 36], ["barn", 1560, 38], ["bales", 1604, 34], ["phone", 2130, 25], ["gate", 2290, -24],
    ["lookout", 2940, 26], ["deer", 3240, -28], ["deer", 3252, -31], ["shelter", 3760, 25.5], ["gate", 4080, 24],
    ["stone", 4470, -34], ["stone", 4484, -44], ["slab", 4490, -31], ["stone", 4504, -32], ["lintel", 4504, -43], ["cairn", 4560, 30], ["farmhouse", 5196, -40], ["barn", 5236, -42], ["tractor", 5262, -33], ["bales", 5420, 35],
  ], [1500, 3000, 4400], [0, 1500, 3000, 4400], 83, {
    endless: true, turns: 0, roomy: 14, parts: { at: [0, 1], names: ["The open fields", "The long rise", "The big sky"] }, kind: "Straight ahead, for as long as you like", view: 2330,
    valley: [[1250, -390, 0], [3900, 400, 0]], open: ["The open fields", "The big sky", "The standing stones"],
  }),
]);
// Roads from the Road Maker, by an id that belongs to one exact plan, so a drive you left is still on the road as it was.
const made = new Map();
const MOST_MADE = 80;
let latest = null; // the last one asked for, which is most of the asking
/** Keeps a made road where findRoad can find it. The ones nobody's asked for in a while are forgotten, and made again when they're wanted. */
export function keepRoad(road) {
  made.delete(road.id);
  made.set(road.id, road);
  if (made.size > MOST_MADE) made.delete(made.keys().next().value);
  return road;
}
function findMade(id) {
  if (latest?.id === id) return latest;
  const usual = id.replace(/-back$/, "");
  const road = made.get(usual);
  if (!road) return null;
  keepRoad(road);
  if (id !== usual && !made.has(id)) made.set(id, turnRound(road));
  latest = id === usual ? road : keepRoad(made.get(id));
  return latest;
}
export const isMade = (id) => typeof id === "string" && id.startsWith("own-");

const turned = Object.fromEntries(ROADS.map((road) => [`${road.id}-back`, road]));
/** A road by its id, or the other way round with "-back" on the end. That way is only for Just Drive. */
export function findRoad(id) {
  if (isMade(id)) return findMade(id) ?? ROADS[0];
  if (!Object.hasOwn(turned, id)) return ROADS.find((road) => road.id === id) ?? ROADS[0];
  if (!turned[id].back) turned[id] = turnRound(turned[id]);
  return turned[id];
}
export const roadId = (road, back) => (back ? `${road}-back` : road);


/** A reading anywhere along a road, smoothed between the ones either side. */
export function along(road, list, metres) {
  const place = wrap(metres, road.length) / SEG;
  const from = Math.floor(place) % road.count;
  const share = place - Math.floor(place);
  return list[from] * (1 - share) + list[(from + 1) % road.count] * share;
}
/** How steep it is: metres up for each metre on. */
export const slopeAt = (road, metres) => (along(road, road.height, metres + SEG) - along(road, road.height, metres - SEG)) / (2 * SEG);
/** How it bows: above 0 in a dip, below 0 over a crest. */
export const bowAt = (road, metres) =>
  (along(road, road.height, metres + SEG * 2) + along(road, road.height, metres - SEG * 2) - 2 * along(road, road.height, metres)) / (SEG * 2) ** 2;

export function inPuddle(road, metres, across) {
  const here = wrap(metres, road.length);
  return road.puddles.some((pool) => ((here - pool.at) / pool.long) ** 2 + ((across - pool.across) / pool.wide) ** 2 < 1);
}

// Marker posts, along the edge, and arrow boards at the sharp bends.
const NO_POSTS = ["houses", "street", "field", "bridge"];
/** What marks the edge at a reading, on the left (-1) or the right (1): "board", "post" or null. The same from either way round. */
export function markerAt(road, i, side) {
  if (road.boards[i] === side) return "board";
  if (NO_POSTS.includes(road.beside[i]) || (road.wide?.[side > 0 ? 1 : 0][i] ?? 0) > 0.3) return null;
  return plannedAs(road, i, side)[0] % 5 === 0 ? "post" : null;
}
/** One post's own number, whichever way you come. */
export const postOf = (road, i, side) => {
  const [planned, which] = plannedAs(road, i, side);
  return planned * 2 + (which > 0 ? 1 : 0);
};
/** How far from the middle whatever stops you is, on the side you're on. */
export const edgeAt = (road, metres, side) => HALF_ROAD + VERGE + along(road, road.wide[side > 0 ? 1 : 0], metres) + along(road, road.give[side > 0 ? 1 : 0], metres);
/** Whether this is a lay-by, and not only the verge. */
export function inBay(road, metres, across) {
  const which = across > 0 ? 1 : 0;
  return Math.abs(across) > HALF_ROAD && !road.grassy[which][Math.floor(wrap(metres, road.length) / SEG) % road.count] && along(road, road.wide[which], metres) > 1;
}

/** What the part of the road you're on is called. */
export const nameAt = (road, metres) => road.names.findLast(([from]) => from <= wrap(metres, road.length))[1];
/** The first place on it, for the middle of a sentence: "the last houses". */
export const homeOf = (road) => road.names[0][1].replace(/^The/, "the");

/** The road seen from above, as [x, y] points that fit a box this big with the first at the start. */
export function outlineOf(road, size) {
  if (road.endless) return [[size / 2, size], [size / 2, 0]]; // right off the map at both ends
  let [x, y] = [0, 0];
  const points = [];
  for (let i = 0; i < road.count; i += 1) {
    if (i % 4 === 0) points.push([x, y]);
    x += Math.sin(road.heading[i]) * SEG;
    y -= Math.cos(road.heading[i]) * SEG;
  }
  // The end is brought back to the beginning a little at a time.
  const closed = points.map(([px, py], i) => [px - (x * i) / points.length, py - (y * i) / points.length]);
  const [xs, ys] = [closed.map(([px]) => px), closed.map(([, py]) => py)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = size / Math.max(right - left, bottom - top);
  return closed.map(([px, py]) => [(px - (left + right) / 2) * scale + size / 2, (py - (top + bottom) / 2) * scale + size / 2]);
}
/** How far it is once round, as people say it: "2.2". */
export const milesRound = ({ length }) => (length / 1609.3).toFixed(1);
