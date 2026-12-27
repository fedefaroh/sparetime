// Night Drive's roads. Each is a list of stretches, turned into one reading every few metres:
// how sharply it bends, how high it is, which way it heads and what stands beside it. No React.
import { seeded } from "./pixel-buffer.js";

export const SEG = 4; // metres between readings
export const HALF_ROAD = 4.3; // metres from the middle to the edge
export const VERGE = 2.6; // metres of grass before whatever stops you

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
  ["phone", 64, -8.3], ["shelter", 148, 8.8], ["barn", 262, 19], ["signpost", 352, 7.9], ["stone", 1540, -13], ["stone", 1552, -18], ["stone", 1566, -12.5], ["stone", 1580, -17],
  ["barn", 2290, -18], ["barn", 2352, 21], ["chapel", 3050, -17], ["signpost", 2978, 8],
];
// Where the clock is read on the way round, and where Just Drive can set off from.
const HILL_CHECKS = [960, 1690, 2890];
const HILL_STARTS = [0, 960, 1470, 2890];
const LAND = { "+": 1, 0: 0, "-": -1 };
const SHARP = 1 / 60; // a bend tighter than this has arrow boards
const EASE = 0.28; // the share of a bend spent winding in, and again winding out

function build(id, name, about, stretches, names, places, checks, starts, seed) {
  const length = stretches.reduce((sum, [metres]) => sum + metres, 0);
  const count = Math.round(length / SEG);
  const bend = new Float32Array(count);
  const height = new Float32Array(count);
  const heading = new Float32Array(count);
  const beside = new Array(count);
  const boards = new Int8Array(count); // which side an arrow board stands on
  const lies = [new Float32Array(count), new Float32Array(count)]; // left and right
  let at = 0;
  let from = 0;
  let base = 0;
  for (const [metres, degrees, climb, side, lie] of stretches) {
    const sharpest = (degrees * Math.PI) / 180 / (metres * (1 - EASE));
    for (; at < count && at * SEG < from + metres; at += 1) {
      const t = (at * SEG - from) / metres;
      const eased = Math.min(1, t / EASE, (1 - t) / EASE);
      bend[at] = sharpest * eased;
      const round = (at / count) * Math.PI * 2;
      height[at] = base + climb * t * t * (3 - 2 * t) + Math.sin(round * 41) * 0.28 + Math.sin(round * 23 + 1) * 0.45;
      beside[at] = side;
      lies.forEach((list, which) => (list[at] = LAND[lie[which]]));
      if (Math.abs(sharpest) > SHARP && eased > 0.4 && at % 3 === 0) boards[at] = -Math.sign(sharpest);
    }
    from += metres;
    base += climb;
  }
  // The rounding that turns stretches into readings is put back evenly.
  const turned = bend.reduce((sum, value) => sum + value * SEG, 0);
  let facing = 0;
  for (let i = 0; i < count; i += 1) {
    bend[i] += (Math.PI * 2 - turned) / (count * SEG);
    heading[i] = facing;
    facing += bend[i] * SEG;
  }
  // The land goes from one shape to the next, not all at once.
  const land = lies.map((list) => list.map((_, i) => {
    let sum = 0;
    for (let near = -3; near <= 3; near += 1) sum += list[(i + near + count) % count];
    return sum / 7;
  }));
  const landmarks = {};
  for (const [kind, metres, out] of places) (landmarks[Math.floor(metres / SEG)] ??= []).push({ kind, out });
  // Rain gathers in some places. You can see them shine.
  const random = seeded(seed);
  const puddles = Array.from({ length: Math.round(count * SEG / 260) }, (_, index) => ({
    at: 90 + index * 260 + random() * 120, across: (random() - 0.5) * 5, long: 5 + random() * 6, wide: 1.1 + random() * 0.9,
  }));
  return Object.freeze({ id, name, about, count, length: count * SEG, bend, height, heading, beside, boards, land, landmarks, names, checks, starts, puddles, low: Math.min(...height), high: Math.max(...height) });
}

export const ROADS = Object.freeze([
  build("hill", "The hill road", "Up from the last houses, round the two hairpins, through the wood and down past the farm walls.", HILL, HILL_NAMES, HILL_PLACES, HILL_CHECKS, HILL_STARTS, 7),
]);
export const findRoad = (id) => ROADS.find((road) => road.id === id) ?? ROADS[0];

const wrap = (value, size) => ((value % size) + size) % size;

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

/** What the part of the road you're on is called. */
export const nameAt = (road, metres) => road.names.findLast(([from]) => from <= wrap(metres, road.length))[1];
