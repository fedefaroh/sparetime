// The thirty houses of Lamplight from the front, each drawn as itself, and the lantern that's carried from one to the next.
// A house is drawn in its own units, forty to its width, so the same one stands in the lane and beside its open rooms. No React.
import { seeded } from "./pixel-buffer.js";

/** roof, walls, how wide and tall (in units), its windows [x, up, w, h], its door's middle, and what's about it. */
const HOMES = {
  "cottages-1": ["thatch", "plaster", 36, 17, [[4, 6, 8, 7], [25, 6, 8, 7]], 18, "ferns"],
  "cottages-2": ["gable", "stone", 26, 24, [[4, 14, 6, 6], [16, 14, 6, 6], [16, 4, 6, 6]], 7, "gate"],
  "cottages-3": ["slope", "stone", 40, 13, [[3, 4, 7, 6], [22, 4, 7, 6], [31, 4, 6, 6]], 16, "wall"],
  "cottages-4": ["slope", "board", 28, 15, [[3, 5, 9, 8], [13, 5, 5, 8]], 23, "pots"],
  "cottages-5": ["slope", "brick", 24, 27, [[3, 16, 6, 7], [15, 16, 6, 7], [14, 4, 7, 7]], 6, "one"],
  "cottages-6": ["thatch", "plaster", 34, 21, [[3, 4, 13, 9], [4, 15, 5, 4], [25, 15, 5, 4]], 25, "wheel"],
  "street-1": ["gable", "brick", 32, 28, [[4, 18, 7, 7], [21, 18, 7, 7], [3, 4, 15, 8]], 25, "loaves"],
  "street-2": ["gable", "stone", 28, 31, [[3, 17, 6, 7], [19, 17, 6, 7], [3, 4, 12, 8]], 21, "clock"],
  "street-3": ["flat", "brick", 34, 26, [[3, 16, 6, 7], [14, 16, 6, 7], [25, 16, 6, 7], [3, 4, 11, 8]], 26, "post"],
  "street-4": ["flat", "plaster", 26, 30, [[3, 19, 7, 7], [16, 19, 7, 7], [3, 4, 12, 9]], 20, "pole"],
  "street-5": ["gable", "plaster", 36, 25, [[4, 16, 6, 6], [15, 16, 6, 6], [26, 16, 6, 6], [3, 4, 18, 8]], 28, "tables"],
  "street-6": ["pediment", "stone", 34, 24, [[4, 5, 5, 14], [25, 5, 5, 14]], 17, "books"],
  "farm-1": ["slope", "stone", 36, 17, [[3, 6, 6, 6], [11, 6, 6, 6], [28, 6, 6, 6]], 22, "churns"],
  "farm-2": ["slope", "stone", 34, 19, [[4, 7, 6, 6], [26, 7, 5, 6]], 18, "anvil"],
  "farm-3": ["cap", "stone", 20, 34, [[3, 24, 5, 5], [12, 16, 5, 6], [3, 7, 5, 6]], 13, "sails"],
  "farm-4": ["gable", "board", 32, 18, [[3, 7, 6, 6], [23, 7, 6, 6]], 16, "boat"],
  "farm-5": ["barn", "board", 40, 20, [[4, 11, 5, 5], [31, 11, 5, 5], [17.5, 21, 5, 5]], 20, "hay"],
  "farm-6": ["slope", "brick", 28, 25, [[3, 15, 6, 7], [18, 15, 6, 7], [18, 4, 6, 7]], 8, "apples"],
  "hill-1": ["slope", "brick", 40, 18, [[3, 5, 6, 9], [11, 5, 6, 9], [30, 5, 6, 9]], 23, "bell"],
  "hill-2": ["spire", "stone", 30, 20, [[14, 5, 4, 10], [20, 5, 4, 10], [3.5, 20, 5, 5]], 6, "graves"],
  "hill-3": ["slope", "plaster", 32, 23, [[3, 13, 7, 7], [21, 13, 7, 7], [21, 3, 7, 7]], 9, "cross"],
  "hill-4": ["dome", "plaster", 30, 15, [[3, 5, 6, 6], [21, 5, 6, 6]], 15, "steps"],
  "hill-5": ["pediment", "brick", 38, 23, [[3, 5, 5, 12], [10, 5, 5, 12], [24, 5, 5, 12], [31, 5, 5, 12]], 19, "ivy"],
  "hill-6": ["flat", "board", 22, 14, [[3, 5, 7, 6]], 15, "mast"],
  "hotel-1": ["under", "stone", 40, 19, [[4, 6, 6, 5], [30, 6, 6, 5]], 20, "barrels"],
  "hotel-2": ["floor", "stone", 40, 23, [[3, 5, 6, 12], [11, 5, 5, 12], [25, 5, 5, 12], [32, 5, 6, 12]], 20, "canopy"],
  "hotel-3": ["floor", "plaster", 40, 21, [[4, 5, 6, 11], [13, 5, 6, 11], [22, 5, 6, 11], [31, 5, 6, 11]], null, "balcony"],
  "hotel-4": ["floor", "plaster", 40, 21, [[4, 6, 5, 8], [13, 6, 5, 8], [22, 6, 5, 8], [31, 6, 5, 8]], null, "boxes"],
  "hotel-5": ["floor", "plaster", 40, 21, [[3, 5, 8, 10], [16, 5, 8, 10], [29, 5, 8, 10]], null, "shades"],
  "hotel-6": ["mansard", "plaster", 40, 9, [[5, 11, 5, 6], [17.5, 11, 5, 6], [30, 11, 5, 6]], null, "flag"],
};
export const homeOf = (id) => { const [roof, wall, wide, tall, windows, door, about] = HOMES[id]; return { roof, wall, wide, tall, windows, door, about }; };
/** How much taller than its walls each roof stands. */
const RISE = { thatch: 12, slope: 10, gable: 13, flat: 3, pediment: 9, cap: 9, barn: 15, spire: 28, dome: 14, under: 3, floor: 3, mansard: 15 };
export const heightOf = (id) => { const { roof, tall, about } = homeOf(id); return Math.max(tall + RISE[roof], about === "mast" ? 42 : 0, about === "sails" ? 48 : 0); };

/** A wall's own grain, from -1 to 1, at a pixel. */
export function grainOf(kind, x, y, k = 1) {
  const brick = Math.max(3, Math.round(3 * k)), long = brick * 2 + 2;
  if (kind === "brick") { const row = Math.floor(y / brick); return y % brick === 0 || (x + (row % 2) * (long >> 1)) % long === 0 ? -1 : ((row * 7 + Math.floor((x + (row % 2) * (long >> 1)) / long) * 5) % 4) / 5; }
  if (kind === "stone") { const row = Math.floor(y / (brick + 2)), wide = long + 4 + ((row * 5) % 4); return y % (brick + 2) === 0 || (x + row * 5) % wide === 0 ? -0.8 : ((row * 3 + Math.floor((x + row * 5) / wide) * 7) % 5) / 6; }
  if (kind === "board") return x % (brick + 1) === 0 ? -1 : ((Math.floor(x / (brick + 1)) * 5) % 3) / 5;
  return (x * 7 + y * 13 + ((x * y) % 11)) % 29 === 0 ? -0.5 : 0;
}

/** A lantern standing at `foot`, `s` high. `flame` is how brightly it burns, or 0 when it's out. */
export function drawLantern(p, cx, foot, s, flame = 1, edge = 0.03) {
  const w = Math.max(5, Math.round(s * 0.58)) | 1, half = w >> 1, x = Math.round(cx) - half, y = Math.round(foot - s), cap = Math.max(2, Math.round(s * 0.16)), ring = Math.max(2, Math.round(s * 0.2)), base = Math.max(2, Math.round(s * 0.14)), glass = Math.round(s) - ring - cap - base;
  p.rect(x + half - Math.max(1, half >> 1), y, Math.max(1, half >> 1) * 2 + 1, 1, edge); p.rect(x + half - Math.max(1, half >> 1), y, 1, ring, edge); p.rect(x + half + Math.max(1, half >> 1), y, 1, ring, edge);
  for (let i = 0; i < cap; i += 1) { const out = Math.round(((i + 1) / cap) * half); p.rect(x + half - out, y + ring + i, out * 2 + 1, 1, edge); }
  if (s > 14) p.rect(x + 2, y + ring + cap - 1, w - 4, 1, 0.42);
  const post = s > 20 ? 2 : 1; p.rect(x, y + ring + cap, w, glass, edge); p.rect(x + post, y + ring + cap, w - post * 2, glass, flame ? 0.99 : 0.22);
  if (flame) { const tall = Math.max(2, Math.round(glass * 0.55 * flame)), fat = Math.max(1, Math.round(w * 0.2)); for (let i = 0; i < tall; i += 1) { const out = Math.round(fat * Math.sin(((i + 0.6) / tall) * Math.PI * 0.86) * 0.7); p.rect(x + half - out, y + ring + cap + glass - 1 - i, out * 2 + 1, 1, i < tall * 0.45 ? 0.1 : 0.42); } } else p.rect(x + half, y + ring + cap + glass - 3, 1, 3, edge);
  if (s > 20) p.rect(x, y + ring + cap + Math.round(glass * 0.3), w, 1, edge);
  p.rect(x - 1, y + Math.round(s) - base, w + 2, base, edge); if (base > 2) p.rect(x, y + Math.round(s) - base + 1, w, 1, 0.42);
}

/**
 * A house from the front, its middle at `cx` and its foot at `foot`, `k` pixels to a unit. `on` says which windows are lit (a number of
 * them, or true). `near` is the light of somebody's lantern on it, from 0 to 1. With `far` it's too small for what's about it, and `plain` leaves that and its door off, for a hotel's other bays.
 */
export function drawHome(p, id, cx, foot, k, { on = 0, near = 0, far = false, plain = false, time = 0, day = false } = {}) {
  const home = homeOf(id), { roof, wall, wide, tall, windows } = home, door = plain ? null : home.door, about = plain && !["balcony", "boxes", "shades"].includes(home.about) ? null : home.about, left = cx - (wide * k) / 2, count = on === true ? windows.length : on, any = count > 0;
  const X = (a) => Math.round(left + a * k), Y = (b) => Math.round(foot - b * k), dim = (v) => v * (1 + near * 1.1) + near * 0.05;
  const box = (a, b, w, h, v) => { const [x, y] = [X(a), Y(b + h)]; p.rect(x, y, Math.max(1, X(a + w) - x), Math.max(1, Y(b) - y), typeof v === "function" ? v : dim(v)); };
  const poly = (points, v) => p.shape(points.map(([a, b]) => [X(a), Y(b)]), typeof v === "function" ? v : dim(v));
  const line = (a, b, c, d, v) => p.line(X(a), Y(b), X(c), Y(d), dim(v));
  const face = (kind, base) => (x, y) => { const g = far ? 0 : grainOf(kind, x - X(0) + 400, Y(0) - y + 400, k > 1.7 ? 1.4 : 1); return dim(base + g * 0.055 + (any ? 0.07 : 0)); };
  const tiles = (base) => (x, y) => dim(base + (far ? 0 : ((y - Y(0) + 900) % Math.max(3, Math.round(2.4 * k)) === 0 ? 0.09 : (x + ((y >> 2) % 2) * 3) % 7 === 0 ? -0.03 : 0)));
  const mid = wide / 2;
  if (about === "mast") { for (const s of [-1, 1]) line(wide + 5, 42, wide + 5 + s * 6, 0, 0.4); for (let b = 4; b < 40; b += 6) { const w = (1 - b / 42) * 6; line(wide + 5 - w, b, wide + 5 + w, b, 0.4); if (!far) line(wide + 5 - w, b, wide + 5 + w * 0.85, b + 6, 0.28); } box(wide + 4.4, 42, 1.2, 1.4, Math.floor(time * 0.8) % 2 ? 0.99 : 0.5); }
  if (["slope", "thatch", "gable"].includes(roof)) { const cxs = about === "one" ? 3 : wide - 8; box(cxs, tall + 3, 4, RISE[roof] - (roof === "slope" ? 0 : 2), face("brick", 0.2)); box(cxs - 0.6, tall + RISE[roof] + (roof === "slope" ? 2 : 0.4), 5.2, 1.2, 0.3); if (any && !far) for (let i = 0; i < 4; i += 1) { const up = ((time * 0.16 + i / 4) % 1); p.disc(X(cxs + 2 + Math.sin(up * 5 + i) * 1.6 + up * 3), Y(tall + RISE[roof] + 3 + up * 4.6), 0.6 + up * 1.7 * k * 0.6, (day ? 0.78 : 0.3) - up * (day ? 0.05 : 0.17)); } }
  if (about === "bell") { box(mid - 3, tall + 9, 6, 6, 0.2); box(mid - 1.8, tall + 9.6, 3.6, 4.4, 0.03); box(mid - 0.9, tall + 10.6, 1.8, 2, 0.62); poly([[mid - 4, tall + 15], [mid + 4, tall + 15], [mid, tall + 19]], 0.13); }
  // The walls, and the roof on them.
  if (roof === "cap") { poly([[0, 0], [wide, 0], [wide - 3, tall], [3, tall]], face(wall, 0.25)); poly([[1, tall], [wide - 1, tall], [mid + 1.5, tall + 9], [mid - 1.5, tall + 9]], tiles(0.12)); }
  else box(0, 0, wide, tall, face(wall, { plaster: 0.3, brick: 0.21, stone: 0.24, board: 0.18 }[wall]));
  if (!far && roof !== "cap") { box(0, tall - 1.4, wide, 1.4, 0.09); box(0, 0, wide, 1.2, 0.12); }
  roofOn(roof, wall, wide, tall, { box, poly, line, face, tiles, p, X, Y, k, dim, far, windows });
  // Windows: dark ones have a little of the sky in them.
  windows.forEach(([a, b, w, h], i) => {
    const lit = i < count, [x, y, r, d] = [X(a), Y(b + h), X(a + w), Y(b)];
    if (!far) p.rect(x - 1, y - 1, r - x + 2, d - y + 2, dim(lit ? 0.5 : 0.42));
    p.rect(x, y, Math.max(1, r - x), Math.max(1, d - y), lit ? (c, e) => 0.99 - ((e - y) / Math.max(1, d - y)) * 0.1 : (c, e) => 0.04 + (c - x + (e - y) < (r - x) * 0.7 && !far ? 0.05 : 0) + near * 0.1);
    if (far) return;
    const bar = lit ? 0.3 : dim(0.34); p.rect((x + r) >> 1, y, 1, d - y, bar); p.rect(x, Math.round(y + (d - y) * 0.45), r - x, 1, bar);
    if (lit) { for (let j = 0; j < (d - y) * 0.8; j += 1) { const c = Math.max(1, Math.round((r - x) * 0.17 * (1 - (j / (d - y)) * 0.5))); p.rect(x, y + j, c, 1, 0.66); p.rect(r - c, y + j, c, 1, 0.66); } }
    p.rect(x - 2, d + 1, r - x + 4, 1, dim(0.5));
  });
  if (door !== null) { box(door - 3, 0, 6, about === "canopy" ? 13 : 10.5, 0.06); box(door - 2.2, 0, 4.4, about === "canopy" ? 12 : 9.6, far ? 0.08 : (x) => dim((x - X(door)) % Math.max(3, Math.round(k * 1.4)) === 0 ? 0.1 : 0.2)); if (!far) { box(door + 1, 4.4, 0.8, 0.8, 0.8); box(door - 3.6, 0, 7.2, 0.9, 0.4); if (any) box(door - 1.4, 7, 2.8, 1.6, () => 0.95); } }
  if (far) { if (about === "sails") sails(line, mid, tall, time); return; }
  about_(about, { box, poly, line, X, Y, p, dim, wide, tall, door, mid, k, any, time });
}
/** The roof of a house `wide` units across, standing on `tall`. `h` is how many pixels a unit of its height takes, where that isn't `k`. */
function roofOn(roof, wall, wide, tall, { box, poly, line, face, tiles, p, X, Y, k, h = k, dim, far, windows = [] }) {
  const mid = wide / 2;
  if (roof === "slope") poly([[-2, tall], [wide + 2, tall], [wide - 3, tall + 10], [3, tall + 10]], tiles(0.13));
  if (roof === "thatch") { poly([[-3, tall - 1.5], [wide + 3, tall - 1.5], [wide - 5, tall + 11], [5, tall + 11]], (x, y) => dim(0.25 + (far ? 0 : ((x * 5 + y * 3) % 7 < 2 ? -0.07 : 0)))); if (!far) { box(4, tall + 10, wide - 8, 2, 0.16); for (let a = -2; a < wide + 2; a += 3) box(a, tall - 2.4, 1.6, 1.2, 0.2); } }
  if (roof === "gable") { poly([[0, tall], [wide, tall], [mid, tall + 12]], face(wall, { plaster: 0.3, brick: 0.21, stone: 0.24, board: 0.18 }[wall])); for (let i = 0; i < 3; i += 1) { line(-2, tall - 0.6 + i * 0.7, mid, tall + 12 + i * 0.7, i ? 0.13 : 0.06); line(mid, tall + 12 + i * 0.7, wide + 2, tall - 0.6 + i * 0.7, i ? 0.13 : 0.06); } }
  if (roof === "flat") { box(-1.2, tall, wide + 2.4, 2.6, 0.15); box(-1.2, tall + 2, wide + 2.4, 0.8, 0.34); }
  if (roof === "pediment") { box(-1, tall, wide + 2, 2, 0.34); poly([[-1, tall + 2], [wide + 1, tall + 2], [mid, tall + 9]], 0.28); poly([[4, tall + 2.8], [wide - 4, tall + 2.8], [mid, tall + 7.4]], 0.16); }
  if (roof === "barn") poly([[-2, tall - 1], [wide + 2, tall - 1], [wide - 4, tall + 9], [mid + 5, tall + 15], [mid - 5, tall + 15], [4, tall + 9]], tiles(0.13));
  if (roof === "spire") { poly([[11, tall], [wide + 1, tall], [wide - 1, tall + 8], [11, tall + 8]], tiles(0.13)); box(0, 0, 12, tall + 9, face("stone", 0.27)); poly([[-1, tall + 9], [13, tall + 9], [6, tall + 27]], tiles(0.12)); line(6, tall + 27, 6, tall + 31, 0.6); line(4.6, tall + 29.6, 7.4, tall + 29.6, 0.6); }
  if (roof === "dome") { for (let i = 0; i < 13 * h; i += 1) { const w = Math.sqrt(Math.max(0, 1 - (i / (13 * h)) ** 2)) * 13; p.rect(X(mid - w), Y(tall) - i - 1, X(mid + w) - X(mid - w), 1, (x) => dim(0.36 - ((x - X(mid - w)) / (26 * k)) * 0.22)); } poly([[mid + 1, tall + 4], [mid + 4, tall + 3], [mid + 7, tall + 11.5], [mid + 5, tall + 12.6]], 0.03); line(mid + 3, tall + 6, mid + 11, tall + 17, 0.62); line(mid + 3.6, tall + 5.6, mid + 11.6, tall + 16.6, 0.4); }
  if (roof === "floor" || roof === "under") { box(-1, tall, wide + 2, 2.4, 0.36); box(-1, tall, wide + 2, 0.7, 0.1); }
  if (roof === "mansard") { box(0, tall, wide, 13, tiles(0.13)); box(0, tall + 13, wide, 1.6, 0.3); for (const [a, b, w, h] of windows) poly([[a - 1.4, b + h], [a + w + 1.4, b + h], [a + w / 2, b + h + 3.4]], 0.3); }
}
/** Only the roof of a house, over walls from `x` to `x + w` at `y`, in `h` pixels. */
export function drawRoof(p, id, x, y, w, h) {
  const { roof: own, wall } = homeOf(id), roof = { cap: "slope", dome: "dome", under: "floor" }[own] ?? own, rise = { slope: 12, thatch: 13, gable: 14, flat: 3.4, pediment: 10, barn: 16, spire: 32, dome: 18, floor: 3, mansard: 15 }[roof], k = w / 40, high = Math.min(h / rise, k * 1.25, roof === "floor" || roof === "flat" ? 3.4 : 99);
  const X = (a) => Math.round(x + a * k), Y = (b) => Math.round(y - b * high), dim = (v) => v, box = (a, b, c, d, v) => p.rect(X(a), Y(b + d), Math.max(1, X(a + c) - X(a)), Math.max(1, Y(b) - Y(b + d)), v), poly = (points, v) => p.shape(points.map(([a, b]) => [X(a), Y(b)]), v), line = (a, b, c, d, v) => p.line(X(a), Y(b), X(c), Y(d), v);
  const face = (kind, base) => (c, r) => base + grainOf(kind, c - X(0) + 400, y - r + 400, Math.min(2, k / 3)) * 0.055, course = Math.max(4, Math.round(high * 1.7)), tiles = (base) => (c, r) => base + ((y - r + 900) % course === 0 ? 0.1 : (c + (Math.floor((y - r + 900) / course) % 2) * 5) % 11 === 0 ? -0.05 : 0);
  if (["slope", "thatch", "gable"].includes(roof) && h > 14) { box(29, 4, 5, rise - 3, face("brick", 0.2)); box(28.4, rise + 1, 6.2, 1.2, 0.32); }
  roofOn(roof, wall, 40, 0, { box, poly, line, face, tiles, p, X, Y, k, h: high, dim, far: false, windows: [] });
  if (roof === "floor" && h > 14) {
    // A floor of the hotel has the rest of the hotel on top of it, as much as there's room for.
    const bays = Math.max(3, Math.ceil((w * 24) / (40 * (h - 4)))), size = w / 40 / bays; let foot = Y(3);
    for (let n = Number(id.at(-1)) + 1; n <= 6; n += 1) { const { roof: its, tall } = homeOf(`hotel-${n}`), up = (tall + (its === "mansard" ? 14.6 : 2.4)) * size; if (y - foot + up > h + 1) break; for (let i = 0; i < bays; i += 1) drawHome(p, `hotel-${n}`, x + ((i + 0.5) * w) / bays, foot, size, { plain: true }); foot = Math.round(foot - up); }
  }
  return { x: X(31.5), y: Y(rise + 2), smokes: ["slope", "thatch", "gable"].includes(roof) && h > 14 };
}
function sails(line, mid, tall, time) { for (let i = 0; i < 4; i += 1) { const a = time * 0.25 + 0.4 + (i * Math.PI) / 2, [c, s] = [Math.cos(a), Math.sin(a)], y = tall + 3; line(mid, y, mid + c * 17, y + s * 17, 0.66); for (const o of [2, 4]) line(mid + c * 5 - s * o, y + s * 5 + c * o, mid + c * 16 - s * o, y + s * 16 + c * o, 0.42); for (let r = 5; r <= 16; r += 3.6) line(mid + c * r, y + s * r, mid + c * r - s * 4, y + s * r + c * 4, 0.42); } }
function about_(about, { box, poly, line, X, Y, p, dim, wide, tall, door, mid, k, any, time }) {
  const pot = (a, w = 3) => { poly([[a - w / 2, 3], [a + w / 2, 3], [a + w * 0.36, 0], [a - w * 0.36, 0]], 0.4); box(a - w / 2 - 0.3, 2.6, w + 0.6, 0.9, 0.5); };
  const awning = (a, b, w, drop = 3) => { for (let i = 0; i < w * k; i += 1) p.rect(X(a) + i, Y(b), 1, Math.round((drop + (Math.floor(i / (2 * k)) % 2 ? 0 : 0.5)) * k), dim(Math.floor(i / (2 * k)) % 2 ? 0.62 : 0.1)); };
  const barrel = (a, b, r = 3) => { box(a - r, b, r * 2, r * 2.2, 0.24); box(a - r, b + 0.8, r * 2, 0.6, 0.46); box(a - r, b + r * 1.5, r * 2, 0.6, 0.46); };
  const bush = (a, r, v = 0.13) => { p.disc(X(a), Y(r * 0.7), r * k, dim(v)); for (let i = 0; i < 5; i += 1) box(a - r * 0.6 + ((i * 7) % 5) * r * 0.3, r * (0.4 + ((i * 3) % 5) * 0.25), 0.8, 0.8, v + 0.14); };
  if (about === "ferns") for (const a of [door - 6.5, door + 6.5]) { pot(a, 4); for (let i = -3; i <= 3; i += 1) line(a, 3, a + i * 1.4, 7 - Math.abs(i) * 0.8, 0.36); }
  if (about === "gate") { for (const a of [wide + 2, wide + 10]) { box(a, 0, 2.4, 13, 0.36); box(a - 0.5, 13, 3.4, 1.2, 0.5); } for (let i = 0; i < 6; i += 1) line(wide + 3 + i * 1.6, 13 + Math.sin(((i + 0.5) / 7) * Math.PI) * 3, wide + 4.6 + i * 1.6, 13 + Math.sin(((i + 1.5) / 7) * Math.PI) * 3, 0.5); for (let i = 0; i < 4; i += 1) box(wide + 4.8 + i * 1.4, 0, 0.6, 9, 0.5); box(wide + 4.4, 6, 5.6, 0.6, 0.5); }
  if (about === "wall") { box(-4, 0, 8, 3.4, 0.3); box(wide - 5, 0, 9, 3.4, 0.3); box(-4, 3.4, 8, 0.8, 0.44); box(wide - 5, 3.4, 9, 0.8, 0.44); bush(-3, 3.4); }
  if (about === "pots") { for (const [a, w] of [[-3, 4], [2, 3], [32, 4], [36, 3]]) pot(a, w); line(-3, 3, -3.6, 8, 0.4); box(-5, 7, 2.6, 2, 0.6); line(32, 3, 32, 7, 0.4); box(31, 7, 2.4, 2, 0.6); line(39, 0, 40, 13, 0.4); box(38.4, 0, 2.4, 3.6, 0.34); }
  if (about === "one") { box(door - 0.5, 6, 1.1, 2.6, 0.95); bush(20, 3); box(-3, 0, 1, 6, 0.4); box(-4.4, 5.6, 3.8, 3, 0.5); }
  if (about === "wheel") { for (let i = 0; i < 16; i += 1) { const [a, b] = [i, i + 1].map((n) => (n * Math.PI) / 8); line(-4 + Math.cos(a) * 5, 5.4 + Math.sin(a) * 5, -4 + Math.cos(b) * 5, 5.4 + Math.sin(b) * 5, 0.6); if (i % 2 === 0) line(-4, 5.4, -4 + Math.cos(a) * 5, 5.4 + Math.sin(a) * 5, 0.42); } line(-4, 5.4, 0, 0, 0.5); line(-4, 5.4, -8, 0, 0.5); }
  if (about === "loaves") { awning(2, 15.6, 17); for (const a of [5, 9, 13]) { box(a, 4, 3.2, 1.8, any ? () => 0.4 : 0.3); } box(wide - 8, 13.4, 7, 3, 0.62); box(wide - 7, 14, 5, 1.8, 0.2); }
  if (about === "clock") { p.disc(X(mid), Y(tall + 3), 3.8 * k, 0.03); p.disc(X(mid), Y(tall + 3), 3 * k, any ? 0.98 : dim(0.5)); line(mid, tall + 3, mid, tall + 5.2, 0.02); line(mid, tall + 3, mid + 1.5, tall + 2.4, 0.02); awning(2, 14.4, 14, 2); }
  if (about === "post") { box(-6, 0, 5, 11, 0.2); box(-6.6, 10, 6.2, 1.6, 0.36); box(-5.2, 7.4, 3.4, 0.9, 0.03); box(-5.2, 3.6, 3.4, 2.6, 0.62); box(3, 13, 13, 2.6, 0.62); box(5, 13.8, 9, 0.9, 0.12); }
  if (about === "pole") { for (let i = 0; i < 12 * k; i += 1) p.rect(X(-3), Y(3) - i, Math.round(2.2 * k), 1, (x) => (((x + i + Math.floor(time * 5)) % Math.round(4 * k)) < 2 * k ? 0.92 : 0.12)); box(-3.4, 2, 3, 1.2, 0.6); box(-3.4, 15, 3, 1.4, 0.6); line(0, 14, -1, 14, 0.5); awning(2, 16, 14, 2.4); }
  if (about === "tables") { awning(2, 15, 20); for (const a of [-4, 40]) { box(a - 3, 5, 6, 0.9, 0.62); box(a - 0.4, 0, 0.9, 5, 0.5); box(a - 0.7, 6, 1.6, 1.4, 0.8); box(a + (a < 0 ? 4 : -5), 0, 0.8, 7, 0.4); box(a + (a < 0 ? 2.4 : -5), 3, 2.6, 0.7, 0.4); } }
  if (about === "books" || about === "ivy") { for (const a of about === "books" ? [1, 11, 21.6, 31.6] : [0.6, 16, 20.8, 35.6]) { box(a, 1.4, 1.8, tall - 2.6, 0.5); } box(mid - 8, 0, 16, 1, 0.44); box(mid - 7, 1, 14, 0.8, 0.52); if (about === "books") { box(-6, 0, 1, 8, 0.4); box(-8, 7, 5, 4, 0.62); box(-5.7, 7.4, 0.5, 3.2, 0.1); } else { const r = seeded(6); for (let i = 0; i < 46; i += 1) { const a = r() * 9; box(wide - 8 + a * 0.9, r() * (tall + 1) * (0.4 + a / 15), 1, 1, 0.1 + r() * 0.14); } } }
  if (about === "churns") for (const a of [-5, 0.6, 38]) { box(a - 2, 0, 4, 5.4, 0.5); box(a - 1.3, 5.4, 2.6, 1.6, 0.4); box(a - 1.8, 6.8, 3.6, 0.9, 0.7); box(a - 2, 3, 4, 0.6, 0.3); }
  if (about === "anvil") { box(-8, 0, 3, 3, 0.26); box(-9.4, 3, 6, 2.2, 0.5); poly([[-3.4, 5.2], [-3.4, 3.6], [0, 5.2]], 0.5); if (any) for (let i = 0; i < 5; i += 1) box(12 + ((i * 7 + Math.floor(time * 6)) % 12), 11 + ((i * 5 + Math.floor(time * 9)) % 8), 0.7, 0.7, () => 0.9); for (const [a, r] of [[wide + 4, 2.4], [wide + 8, 3.2]]) { p.disc(X(a), Y(r), r * k, dim(0.4)); p.disc(X(a), Y(r), (r - 1) * k, dim(0.12)); } }
  if (about === "sails") sails(line, mid, tall, time);
  if (about === "boat") { box(-9, -1.4, 58, 1.8, (x, y) => ((x + Math.floor(time * 4) + (y % 3) * 5) % 9 < 3 ? 0.42 : 0.12)); poly([[-9, 4], [6, 4], [3, 0], [-6, 0]], 0.44); box(-9, 3.6, 15, 0.8, 0.66); line(0, 4, -5, 12, 0.5); box(wide + 1, 0, 1, 9, 0.44); box(wide + 6, 0, 1, 9, 0.44); box(wide, 5, 9, 0.9, 0.44); }
  if (about === "hay") { for (const s of [-1, 1]) { box(mid + (s < 0 ? -6 : 0), 0, 6, 13, 0.14); line(mid, 0, mid + s * 6, 13, 0.42); line(mid + s * 6, 0, mid, 13, 0.42); } box(mid - 6, 13, 12, 0.8, 0.42); box(-7, 0, 6, 3.4, 0.4); box(-6, 3.4, 4.6, 3, 0.48); }
  if (about === "apples") for (const [a, r] of [[-7, 6], [wide + 7, 7]]) { box(a - 0.8, 0, 1.6, 7, 0.24); p.disc(X(a), Y(7 + r * 0.7), r * k, dim(0.14)); for (let i = 0; i < 7; i += 1) box(a - r * 0.7 + ((i * 5) % 7) * r * 0.22, 5 + r * 0.4 + ((i * 3) % 7) * r * 0.16, 1.1, 1.1, 0.62); }
  if (about === "bell") { for (let a = -7; a < 0; a += 1.8) box(a, 0, 0.7, 6, 0.4); box(-7.6, 4, 8, 0.6, 0.4); }
  if (about === "graves") for (const [a, h] of [[wide + 3, 5], [wide + 8, 4], [-5, 4.6]]) { box(a - 1.6, 0, 3.2, h, 0.4); box(a - 1, h, 2, 0.8, 0.4); box(a - 0.7, h - 2, 1.4, 0.5, 0.16); }
  if (about === "cross") { box(door - 2.4, 11.6, 4.8, 4.4, 0.7); box(door - 0.5, 12.2, 1, 3.2, 0.05); box(door - 1.6, 13.3, 3.2, 1, 0.05); box(-4, 0, 0.9, 9, 0.42); box(-5.6, 8.4, 4.2, 3.4, 0.6); bush(wide + 4, 3.6); }
  if (about === "steps") for (let i = 0; i < 3; i += 1) box(mid - 6 + i, i * 0.9, 12 - i * 2, 0.9, 0.5 - i * 0.06);
  if (about === "barrels") { for (const a of [13, 27]) barrel(a, 1, 2.6); box(-6, 14, 6, 1, 0.24); for (let i = 0; i < 6; i += 1) box(door - 7 + i * 0.4, 15.4 + i * 0, 0, 0, 0.2); for (const a of [3, 29]) for (let i = 0; i < 4; i += 1) box(a + 1 + i * 2, 6, 0.5, 5, 0.03); }
  if (about === "canopy") { box(door - 8, 14, 16, 2.6, 0.62); for (let i = 0; i < 8; i += 1) box(door - 8 + i * 2, 13, 1, 1.4, 0.2); for (const a of [door - 7.4, door + 6.6]) box(a, 0, 0.9, 14, 0.56); box(door - 6, 0, 12, 0.7, 0.6); }
  if (about === "balcony") for (const a of [3, 12, 21, 30]) { box(a, 3.6, 8, 0.7, 0.6); for (let i = 0; i < 5; i += 1) box(a + 0.4 + i * 1.7, 0.8, 0.6, 3, 0.5); box(a - 0.4, 0.2, 8.8, 0.8, 0.42); }
  if (about === "boxes") for (const a of [4, 13, 22, 31]) { box(a - 0.6, 3, 6.2, 1.8, 0.2); for (let i = 0; i < 4; i += 1) box(a + i * 1.5, 4.8 + (i % 2), 1, 1, 0.66); }
  if (about === "shades") for (const a of [3, 16, 29]) awning(a - 0.8, 17.4, 9.6, 3);
  if (about === "flag") { line(mid, tall + 14, mid, tall + 26, 0.62); for (let i = 0; i < 8 * k; i += 1) p.rect(X(mid) + 1 + i, Y(tall + 26) + Math.round(Math.sin(i * 0.4 / k - time * 3) * 0.7 * k), 1, Math.round(4 * k), dim(0.6)); }
}
