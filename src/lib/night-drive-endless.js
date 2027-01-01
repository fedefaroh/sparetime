// The straight road, which has no end. It's one stretch of country laid end to end: you drive off one and onto the next, and
// there's always the same again ahead and behind, further than you can see. No React.
import { SEG } from "./night-drive-roads.js";

const clamp = (value) => Math.max(0, Math.min(1, value));
/** How many readings of it are there to be seen beyond each end of the stretch you're on. */
export const BEYOND = 480;
/** How far that is for this road, in readings: none for any that comes round to where it began. */
export const beyondOf = (road) => (road.endless ? BEYOND : 0);
/** The same place along it, as near as can be to `here`. */
export const nearestTo = (road, at, here) => (road.endless ? at - Math.round((at - here) / road.length) * road.length : at);

/** How much of the hills round the edge of the world shows from it, in this direction: low to either side, and next to nothing where the road's going, or where it's been. */
export const farOff = (turn) => 0.05 + 0.34 * clamp((Math.abs(Math.sin(turn)) - 0.1) / 0.75) ** 1.4;

/** Where it is on the map, and the ground either side: it lies with the road, and goes down a little to the fields far out. `low` is how high those are. */
export function openCountry(road, { heightAt, edgeOf, low }) {
  const { length, count } = road;
  const placeAt = (metres, across = 0) => ({ x: across, y: heightAt(metres), z: metres, h: 0, sin: 0, cos: 1 });
  const groundAt = (x, z) => {
    const i = ((Math.floor(z / SEG) % count) + count) % count;
    const which = x > 0 ? 1 : 0;
    const out = Math.abs(x) - edgeOf(which, i);
    const share = clamp((out - 60) / 400);
    const far = low + Math.sin(x / 71 + 1) * Math.sin((z / length) * Math.PI * 20) * 1.5; // rising and falling a whole number of times, so it meets itself
    return { y: heightAt(z) - 0.25 + (far - heightAt(z) + 0.25) * share * share * (3 - 2 * share), out, i, which, shore: 999 };
  };
  return { placeAt, groundAt };
}

/** What's been made for one stretch of it, there again beyond both ends. `size` is how many numbers to a piece, with x, y and z first of every `each`. */
function again(list, size, length) {
  const more = BEYOND * SEG;
  const made = [];
  for (let n = 0; n < list.length; n += size) {
    const z = list[n + 2];
    for (const by of [z < more ? length : 0, z >= length - more ? -length : 0]) if (by) made.push([n, by]);
  }
  return made;
}
/** Everything that's been built along it: see standingOn. */
export function buildOn(road, standing) {
  const { length, count } = road;
  const { pile } = standing;
  for (const [n, by] of again(pile.place, 9, length)) { // a triangle at a time
    for (let k = 0; k < 9; k += 1) { pile.place.push(pile.place[n + k] + (k % 3 === 2 ? by : 0)); pile.normal.push(pile.normal[n + k]); pile.sort.push(pile.sort[n + k]); }
    for (let k = 0; k < 6; k += 1) pile.lay.push(pile.lay[(n / 9) * 6 + k]);
  }
  for (const [n, by] of again(standing.wires, 6, length)) for (let k = 0; k < 6; k += 1) standing.wires.push(standing.wires[n + k] + (k % 3 === 2 ? by : 0));
  for (const list of [pile.glows, standing.lights, standing.studs, standing.smoke]) for (const [n, by] of again(list.flatMap(([x, y, z]) => [x, y, z]), 3, length)) { const [x, y, z, ...rest] = list[n / 3]; list.push([x, y, z + by, ...rest]); }
  for (const post of [...standing.posts]) for (const by of [count, -count]) if (post.i + by >= -BEYOND && post.i + by < count + BEYOND) standing.posts.push({ ...post, i: post.i + by });
  return standing;
}
/** And everything that grows. */
export function growOn(road, all) {
  const { length, count } = road;
  const own = all.filter(({ z }) => z >= 0 && z < length);
  const more = again(own.flatMap(({ x, y, z }) => [x, y, z]), 3, length).map(([n, by]) => ({ ...own[n / 3], z: own[n / 3].z + by, i: own[n / 3].i + Math.sign(by) * count }));
  return [...own, ...more].sort((p, q) => p.i - q.i);
}
