// What goes on in Plot whether you're doing anything or not: the weather, and things growing. No drawing.
import { get, litAt, placeOf, read } from "./plot-beyond.js";
import { H, M, MATS, boxesOf, cell, chance, matOf, noise, shapeOf, treeOf } from "./plot-land.js";
const { floor, hypot, max } = Math;
const soft = (a, b, v) => { const t = max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The weather at an hour since you came: { cloud, rain, mist }, each from 0 to 1. The first day's always fair. */
export function weatherAt(hours, seed = 1) {
  const settled = soft(21, 27, hours), n = noise(hours / 8, seed * 0.37, 120) * 0.75 + noise(hours / 2.7, seed * 0.53, 121) * 0.25, cloud = soft(0.42, 0.62, n) * settled, rain = soft(0.61, 0.7, n) * settled;
  const day = floor(hours / 24), h = hours % 24, mist = day > 0 && chance(day, seed, 122) < 0.4 ? soft(4, 5.6, h) * (1 - soft(7.4, 9.6, h)) * (1 - rain) : 0;
  return { cloud, rain, mist };
}
export const since = (w) => w.day * 24 + w.hour;
/** What's come up, for whoever's asking: a word for it, or nothing if it's fair. */
export const weatherWord = ({ cloud, rain, mist }) => (rain > 0.25 ? "rain" : mist > 0.4 ? "mist" : cloud > 0.7 ? "cloud" : "");

/** Keeps a note of what could grow. */
export function watch(w, i) { const m = MATS[matOf(read(w, i))]; if (m?.stages) w.growing.add(i); else w.growing.delete(i); if (m?.id === "earth") w.bare.add(i); else w.bare.delete(i); }
/** One hour goes by. `change(list, relight)` is how it alters the ground. */
export function hourly(w, change) {
  const t = floor(since(w)), wet = weatherAt(t, w.seed).rain > 0.3 ? 1.6 : 1, small = []; let tree = null;
  for (const i of w.growing) {
    const [x, y, z] = placeOf(i), c = get(w, x, y, z), m = MATS[matOf(c)], stage = shapeOf(c), sky = litAt(w, "sky", x, y, z); if (!m?.stages) { w.growing.delete(i); continue; }
    if (max(sky, litAt(w, "lamp", x, y, z)) < 9 || chance(i, t, 123) > (sky > 13 ? wet : 1) / m.hours) continue;
    if (stage < m.stages.length - 1) small.push([x, y, z, cell(matOf(c), stage + 1)]);
    else if (m.tree && !tree) {
      const list = treeOf(x, y - 1, z, i, m.id === "cone", 4 + floor(chance(i, t, 124) * 4)), trunk = list.filter((p) => matOf(p[3]) === M.log), free = (p) => p[1] < H - 1 && [0, M.leaves, M.grass, M.daisies].includes(matOf(get(w, p[0], p[1], p[2])));
      if (hypot(w.x - x - 0.5, w.z - z - 0.5) > 1.6 && trunk.slice(1).every(free)) tree = [...trunk, ...list.filter((p) => matOf(p[3]) === M.leaves && p[1] < H - 1 && !get(w, p[0], p[1], p[2]))];
    }
  }
  // Turf comes back over bare earth from whatever's growing beside it.
  for (const i of w.bare) {
    const [x, y, z] = placeOf(i), c = get(w, x, y, z); if (matOf(c) !== M.earth) { w.bare.delete(i); continue; }
    if (y >= H - 1 || get(w, x, y + 1, z) || litAt(w, "sky", x, y + 1, z) < 12 || chance(i, t, 125) > 0.09 * wet) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => [-1, 0, 1].some((d) => matOf(get(w, x + a, y + d, z + b)) === M.turf))) small.push([x, y, z, (c & ~63) | M.turf]);
  }
  if (small.length) change(small, false); if (tree) { change(tree, true); w.events.push({ type: "grown", x: tree[0][0], y: tree[0][1], z: tree[0][2] }); }
}
/** What you get for pulling up something that was planted. */
export function crop(c, rich) { const m = MATS[matOf(c)], ripe = shapeOf(c) === m.stages.length - 1; if (m.id === "bush") return ripe ? { bush: 1, berries: 3 } : { bush: 1 }; return m.id === "barley" ? (ripe ? { barley: rich ? 3 : 2, thatch: 2 } : { barley: 1 }) : { [m.id]: m.id === "bulbs" && ripe ? 2 : 1 }; }
/** Something can stand here if there's a top to stand it on. */
export const topUnder = (c) => boxesOf(c).reduce((n, b) => max(n, b[4]), 0);
