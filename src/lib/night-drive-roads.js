// Night Drive's roads. Each is a list of stretches, turned into one reading every few metres:
// how sharply it bends, how high it is, which way it heads and what stands beside it. No React.
import { seeded } from "./pixel-buffer.js";

export const SEG = 4; // metres between readings
export const HALF_ROAD = 4.3; // metres from the middle to the edge
export const VERGE = 2.6; // metres of grass before whatever stops you

// [metres, degrees (right is above 0), metres climbed, what's beside it]. Once round turns 360
// degrees and climbs nothing, so the end meets the beginning.
const HILL = [
  [170, 0, 0, "houses"], [110, -38, 3, "wall"], [90, 30, 4, "wall"], [160, 0, 8, "open"],
  [70, 100, 5, "open"], [90, 0, 6, "open"], [64, -150, 5, "open"], [140, 8, 10, "open"], [66, 155, 5, "open"],
  [150, -20, 9, "wood"], [120, 45, 7, "wood"], [110, -60, 6, "wood"], [130, 35, 5, "wood"],
  [220, 0, 4, "open"], [150, 50, -8, "open"], [230, 60, -16, "open"], [160, -75, -12, "wall"], [90, 0, -6, "wall"],
  [80, 85, -4, "wall"], [130, -30, -8, "wood"], [100, -50, -6, "wood"], [110, 65, -6, "wood"],
  [150, 0, -6, "open"], [84, 0, 0, "bridge"], [130, 95, -2, "open"], [150, 0, -3, "wall"], [120, -35, 2, "wall"], [130, 90, -2, "houses"],
];
const SHARP = 1 / 60; // a bend tighter than this has arrow boards
const EASE = 0.28; // the share of a bend spent winding in, and again winding out

function build(id, name, about, stretches, seed) {
  const length = stretches.reduce((sum, [metres]) => sum + metres, 0);
  const count = Math.round(length / SEG);
  const bend = new Float32Array(count);
  const height = new Float32Array(count);
  const heading = new Float32Array(count);
  const beside = new Array(count);
  const boards = new Int8Array(count); // which side an arrow board stands on
  let at = 0;
  let from = 0;
  let base = 0;
  for (const [metres, degrees, climb, side] of stretches) {
    const sharpest = (degrees * Math.PI) / 180 / (metres * (1 - EASE));
    for (; at < count && at * SEG < from + metres; at += 1) {
      const t = (at * SEG - from) / metres;
      const eased = Math.min(1, t / EASE, (1 - t) / EASE);
      bend[at] = sharpest * eased;
      const round = (at / count) * Math.PI * 2;
      height[at] = base + climb * t * t * (3 - 2 * t) + Math.sin(round * 41) * 0.28 + Math.sin(round * 23 + 1) * 0.45;
      beside[at] = side;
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
  // Rain gathers in some places. You can see them shine.
  const random = seeded(seed);
  const puddles = Array.from({ length: Math.round(count * SEG / 260) }, (_, index) => ({
    at: 90 + index * 260 + random() * 120, across: (random() - 0.5) * 5, long: 5 + random() * 6, wide: 1.1 + random() * 0.9,
  }));
  return Object.freeze({ id, name, about, count, length: count * SEG, bend, height, heading, beside, boards, puddles });
}

export const ROADS = Object.freeze([
  build("hill", "The hill road", "Up from the last houses, round the two hairpins, through the wood and down past the farm walls.", HILL, 7),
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
