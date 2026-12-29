// The ground in Plot: what every cell is made of, how it lay before you came, and how light gets about in it. No drawing, no React.
const { abs, floor, hypot, max, min, sin } = Math;
export const N = 128, H = 48, EDGE = 24, LAST = N - EDGE - 1, LEVEL = 14; // the plot is EDGE..LAST each way; the rest is over the wall
export const TILES = 8; // across and down the sheet of patterns
export const at = (x, y, z) => (y * N + z) * N + x;

/** Everything there is. `dig` is seconds; `tiles` are top, side, bottom; `gives` is what you get. `shapes` can be laid six ways. */
export const MATS = [null,
  { id: "turf", name: "Turf", dig: 0.3, tiles: [0, 1, 2], gives: "earth", sound: "earth" },
  { id: "earth", name: "Earth", dig: 0.3, tiles: [2, 2, 2], sound: "earth" },
  { id: "stone", name: "Rough stone", dig: 0.7, tiles: [3, 3, 3], shapes: true, sound: "stone" },
  { id: "walling", name: "Walling", dig: 0.55, tiles: [4, 4, 4], shapes: true, sound: "stone" },
  { id: "sand", name: "Sand", dig: 0.28, tiles: [5, 5, 5], sound: "earth" },
  { id: "log", name: "Log", dig: 0.55, tiles: [7, 6, 7], shapes: true, sound: "wood" },
  { id: "boards", name: "Boards", dig: 0.4, tiles: [8, 8, 8], shapes: true, sound: "wood" },
  { id: "leaves", name: "Leaves", dig: 0.12, tiles: [9, 9, 9], see: true, dims: 2, sound: "leaves" },
  { id: "brick", name: "Brick", dig: 0.55, tiles: [10, 10, 10], shapes: true, sound: "stone" },
  { id: "slate", name: "Slate", dig: 0.45, tiles: [11, 11, 11], shapes: true, sound: "stone" },
  { id: "glass", name: "Glass", dig: 0.25, tiles: [12, 12, 12], see: true, shapes: true, sound: "glass" },
  { id: "lamp", name: "Lamp", dig: 0.2, tiles: [13, 13, 13], glow: 14, sound: "glass" },
  { id: "whitewash", name: "Whitewash", dig: 0.4, tiles: [14, 14, 14], shapes: true, sound: "stone" },
  { id: "clay", name: "Clay", dig: 0.35, tiles: [15, 15, 15], sound: "earth" },
  { id: "gravel", name: "Gravel", dig: 0.3, tiles: [16, 16, 16], sound: "stone" },
  { id: "water", name: "Water", tiles: [17, 17, 17], see: true, dims: 2, wet: true },
  { id: "door", name: "Door", dig: 0.35, tiles: [18, 18, 18], sound: "wood" },
  { id: "ladder", name: "Ladder", dig: 0.2, tiles: [19, 19, 19], see: true, sound: "wood" },
  { id: "thatch", name: "Thatch", dig: 0.25, tiles: [20, 20, 20], shapes: true, sound: "leaves" },
  { id: "grass", name: "Long grass", dig: 0.05, tiles: [21, 21, 21], see: true, plant: true, sound: "leaves" },
  { id: "daisies", name: "Daisies", dig: 0.05, tiles: [22, 22, 22], see: true, plant: true, sound: "leaves" },
  { id: "find", name: "Something in the earth", dig: 0.5, tiles: [26, 26, 26], sound: "earth" },
  // Things that grow. `stages` are the pictures as they come up; `hours` is about how long each one takes.
  { id: "acorn", name: "Acorns", dig: 0.05, tiles: [27, 27, 27], stages: [28, 29, 30], hours: 11, tree: true, see: true, plant: true, sound: "leaves" },
  { id: "cone", name: "Pine cones", dig: 0.05, tiles: [31, 31, 31], stages: [32, 33, 34], hours: 11, tree: true, see: true, plant: true, sound: "leaves" },
  { id: "barley", name: "Barley seed", dig: 0.05, tiles: [35, 35, 35], stages: [36, 37, 38, 39], hours: 7, see: true, plant: true, sound: "leaves" },
  { id: "bulbs", name: "Bulbs", dig: 0.05, tiles: [40, 40, 40], stages: [41, 42, 43, 44], hours: 8, see: true, plant: true, sound: "leaves" },
  // What's in the ground from before you came.
  ...[["key", "Door key", "The door it fitted went long ago.", "glass"], ["bell", "Sheep bell", "It’s still got its clapper.", "glass"], ["pipe", "Clay pipe", "Somebody used to sit out here of an evening.", "stone"], ["shoe", "Horseshoe", "Worn thin on one side.", "glass"], ["cup", "China cup", "No handle, and no saucer.", "glass"], ["car", "Tin car", "The paint’s gone, but the wheels still turn.", "glass"],
    ["bottle", "Ginger beer bottle", "From the town. It’s empty.", "glass"], ["tin", "Tobacco tin", "There’s a photograph in it: the cottage, with its roof on.", "glass"], ["penny", "Old penny", "Too worn to read.", "glass"], ["knight", "Chess knight", "The rest of the set isn’t here.", "wood"], ["cock", "Weathercock", "It must have come off the chimney.", "glass"], ["watch", "Pocket watch", "It stopped at ten past four.", "glass"],
  ].map(([id, name, about, sound], i) => ({ id, name, about, sound, dig: 0.15, tiles: [45 + i, 45 + i, 45 + i], see: true, thing: true })),
];
export const M = Object.assign(Object.create(null), Object.fromEntries(MATS.map((m, i) => [m?.id ?? "air", i])));
export const SHAPES = ["Block", "Half", "Step", "Slope", "Post", "Thin wall"];
export const [BLOCK, HALF, STEP, SLOPE, POST, THIN] = [0, 1, 2, 3, 4, 5];
/** The four ways to face: away from you when you look north, west, south and east. */
export const WAYS = [[0, -1], [-1, 0], [0, 1], [1, 0]];
// A cell is one number: what it's made of, how it's laid, which way it faces, whether it's the upper half (or an open door), and whether it grew there.
export const cell = (mat, shape = 0, turn = 0, up = 0, grew = 0) => mat | (shape << 6) | (turn << 9) | (up << 11) | (grew << 12);
export const matOf = (c) => c & 63, shapeOf = (c) => (c >> 6) & 7, turnOf = (c) => (c >> 9) & 3, upOf = (c) => (c >> 11) & 1, grewOf = (c) => (c >> 12) & 1;
/** Half a block of the ground itself. What you build goes into it, not on top of it. */
export const bankOf = (c) => grewOf(c) && shapeOf(c) === HALF;
/** Whether nothing at all gets past it: no light, and no sight of the face behind it. */
export const SHUT = new Uint8Array(65536);
const DIMS = new Uint8Array(65536);
for (let c = 0; c < 8192; c++) { const m = MATS[matOf(c)]; SHUT[c] = m && !m.see && shapeOf(c) === 0 && m.id !== "door" ? 1 : 0; DIMS[c] = m?.dims ?? 0; }

const kept = new Map();
/** The solid parts of a cell, as boxes from 0 to 1. A slope is four small steps to your feet. */
export function boxesOf(c) {
  let out = kept.get(c);
  if (out) return out;
  const m = MATS[matOf(c)], t = turnOf(c), up = upOf(c);
  const spun = ([x0, y0, z0, x1, y1, z1], n = t) => { for (let i = 0; i < n; i++) [x0, z0, x1, z1] = [z0, 1 - x1, z1, 1 - x0]; return [x0, y0, z0, x1, y1, z1]; };
  if (!m || m.wet || m.plant || m.thing) out = [];
  else if (m.id === "door") out = [spun([0, 0, 0.02, 1, 1, 0.14], up ? t + 1 : t)];
  else if (m.id === "ladder") out = [spun([0.06, 0, 0, 0.94, 1, 0.1])];
  else out = [
    () => [[0, 0, 0, 1, 1, 1]],
    () => [[0, up * 0.5, 0, 1, 0.5 + up * 0.5, 1]],
    () => [[0, 0, 0, 1, 0.5, 1], spun([0, 0.5, 0, 1, 1, 0.5])],
    () => [0, 1, 2, 3].map((i) => spun([0, i / 4, 0, 1, (i + 1) / 4, 1 - i / 4])),
    () => [[0.34, 0, 0.34, 0.66, 1, 0.66]],
    () => [spun(m.id === "glass" ? [0, 0, 0.45, 1, 1, 0.55] : [0, 0, 0.4, 1, 1, 0.6], t & 1)],
  ][shapeOf(c)]();
  kept.set(c, out);
  return out;
}

// --- how the land lies
const hash = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export const chance = hash;
const soft = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const noise = (x, z, s) => { const X = floor(x), Z = floor(z), u = x - X, v = z - Z, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(X, Z, s) * (1 - a) + hash(X + 1, Z, s) * a) * (1 - b) + (hash(X, Z + 1, s) * (1 - a) + hash(X + 1, Z + 1, s) * a) * b; };
const rough = (x, z, s) => noise(x, z, s) * 0.6 + noise(x * 2.1, z * 2.1, s + 1) * 0.27 + noise(x * 4.3, z * 4.3, s + 2) * 0.13;
/** How far you are from the water's edge: less than nothing is in it. A pond, and the stream that fills it from the east. */
export function shore(x, z) {
  const pond = (hypot((x - 82) / 1.35, z - 82) - 8.5 + (noise(x / 5, z / 5, 9) - 0.5) * 3) * 1.1, line = 80 + 5 * sin(x / 13) + (x > 128 ? 0 : 0);
  return min(pond, x > 82 ? abs(z - line) - 1.7 - noise(x / 4, 3, 5) : 99);
}
export const HOUSE = { x: 48, z: 56, wide: 10, deep: 7, y: 19 };
export const GATE = 58;
/** How high the ground is, here and all the way out to the hills. */
export function land(x, z) {
  const out = max(0, max(abs(x - 64), abs(z - 64)) - 46), near = 17.2 + (rough(x / 34, z / 34, 1) - 0.5) * 9;
  let y = near + soft(52, 22, z) * 11 * (0.55 + 0.75 * noise(x / 17, 1, 4)) + soft(40, 24, x) * 2; // the hill's at the north end
  y += soft(30, 330, out) * ((rough(x / 190, z / 190, 20) - 0.42) * 120 + 16 * soft(0, -300, z)) - soft(20, 200, out) * soft(80, 300, z) * 14;
  const house = soft(13, 7, hypot((x - 53) * 0.85, z - 59.5)); y += (HOUSE.y + 0.2 - y) * house;
  const s = shore(x, z), wet = out > 260 ? 0 : soft(11, 0, s); y += (LEVEL + 0.6 - y) * wet * 0.96;
  return s < 0 && out < 260 ? min(y, LEVEL - 0.4 - min(2.6, -s * 0.8)) : y;
}

/** A whole tree standing on ground at height h, as [x, y, z, what], the trunk first. */
export function treeOf(x, h, z, i, pine, tall) {
  const LOG = cell(M.log, 0, 0, 0, 1), LEAF = cell(M.leaves, 0, 0, 0, 1), out = [];
  for (let y = 1; y <= tall + (pine ? 2 : 0); y++) out.push([x, h + y, z, LOG]);
  if (pine) for (let y = 2; y <= tall + 4; y++) { const r = (tall + 4.6 - y) * 0.42 * (y % 2 ? 0.7 : 1.05); for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) if (hypot(a, c) <= r) out.push([x + a, h + y, z + c, LEAF]); }
  else { const R = 2 + hash(i, 6, 50) * 1.1, Y0 = h + tall + 0.4; for (let a = -3; a <= 3; a++) for (let b = -2; b <= 3; b++) for (let c = -3; c <= 3; c++) if (hypot(a, b * 1.15, c) < R + (hash(x + a, z + c, b + 60) - 0.5) * 0.9) out.push([x + a, floor(Y0 + b), z + c, LEAF]); }
  return out;
}
/** Which old thing is in which cell of the ground. Filled in with the land. */
export const BURIED = new Map();
/** The plot as it was the day you came. */
export function newLand() {
  const cells = new Uint16Array(N * N * H), high = new Uint8Array(N * N), put = (x, y, z, c) => { if (x >= 0 && z >= 0 && x < N && z < N && y >= 0 && y < H) cells[at(x, y, z)] = c; };
  const path = (x, z) => z > 63 && abs(x - (GATE + 0.5 - 4.5 * soft(100, 66, z) + sin(z / 6) * 0.8)) < 1.3;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const rise = max(2, min(H - 12, land(x + 0.5, z + 0.5))), h = floor(rise), s = shore(x + 0.5, z + 0.5), bare = h > 25 && noise(x / 6, z / 6, 30) > 0.52 - (h - 25) * 0.05; high[z * N + x] = h;
    const crust = 2 + floor(noise(x / 7, z / 7, 31) * 3);
    for (let y = 0; y <= h; y++) put(x, y, z, y < h - crust || bare ? M.stone : s < 1.6 && y >= h - 1 ? (noise(x / 5, z / 5, 33) > 0.62 ? M.clay : M.sand) : y === h ? (path(x + 0.5, z + 0.5) ? M.gravel : M.turf) : M.earth);
    for (let y = h + 1; y <= LEVEL; y++) put(x, y, z, M.water);
    // Half a block more where the ground's on its way up, so you walk up a hill and don't climb it.
    const half = rise - h >= 0.5 && h >= LEVEL ? 1 : 0; if (half) { const top = cells[at(x, h, z)]; put(x, h + 1, z, cell(top, HALF, 0, 0, 1)); if (top === M.turf) put(x, h, z, M.earth); }
    if (matOf(cells[at(x, h + half, z)]) === M.turf) { const thick = noise(x / 9, z / 9, 40), r = hash(x, z, 41); if (r < (thick - 0.42) * 0.8) put(x, h + 1 + half, z, cell(M.grass, 0, 0, 0, 1)); else if (r > 0.988 || (thick < 0.3 && r > 0.93)) put(x, h + 1 + half, z, cell(M.daisies, 0, 0, 0, 1)); }
  }
  // Trees: a wood down the east side, and a few standing about.
  const LOG = cell(M.log, 0, 0, 0, 1), stood = [];
  for (let i = 0; i < 520; i++) {
    const x = 3 + floor(hash(i, 1, 50) * (N - 6)), z = 3 + floor(hash(i, 2, 50) * (N - 6)), h = high[z * N + x], wood = noise(x / 15, z / 15, 51) + soft(74, 98, x) * 0.32 - soft(60, 72, z) * 0.12;
    if (wood < 0.63 && hash(i, 3, 50) > 0.035) continue;
    if (![M.turf, M.earth].includes(cells[at(x, h, z)]) || shore(x, z) < 2 || hypot(x - 53, z - 59) < 12 || abs(x - GATE) < 5 && z > 60 || abs(x - EDGE) < 2 || abs(x - LAST) < 2 || abs(z - EDGE) < 2 || abs(z - LAST) < 2 || stood.some(([a, c]) => hypot(a - x, c - z) < 4.2)) continue;
    stood.push([x, z]);
    for (const [X, Y, Z, c] of treeOf(x, h, z, i, hash(i, 5, 50) < 0.35, 4 + floor(hash(i, 4, 50) * 4))) if (c === LOG || (X >= 0 && Z >= 0 && X < N && Z < N && Y < H && !cells[at(X, Y, Z)])) put(X, Y, Z, c);
  }
  // The wall all the way round, and the gate. They aren't yours to move.
  const wall = (x, z) => { const h = high[z * N + x]; put(x, h, z, M.earth); put(x, h + 3, z, 0); put(x, h + 1, z, M.walling); put(x, h + 2, z, 0); if (hash(x, z, 70) > 0.12) put(x, h + 2, z, cell(M.walling, HALF)); };
  for (let i = EDGE - 1; i <= LAST + 1; i++) { wall(EDGE - 1, i); wall(LAST + 1, i); wall(i, EDGE - 1); if (i < GATE - 1 || i > GATE + 1) wall(i, LAST + 1); }
  for (const x of [GATE - 1, GATE, GATE + 1]) { const h = high[(LAST + 1) * N + x]; put(x, h + 1, LAST + 1, cell(M.boards, THIN)); }
  for (const x of [GATE - 2, GATE + 2]) for (const y of [1, 2, 3]) put(x, high[(LAST + 1) * N + x] + y, LAST + 1, cell(M.log, POST));
  // What's left of the cottage.
  const { x: X, z: Z, wide, deep, y: Y } = HOUSE;
  for (let x = X - 1; x <= X + wide; x++) for (let z = Z - 1; z <= Z + deep; z++) for (let y = Y + 1; y < Y + 9; y++) if (cells[at(x, y, z)] !== LOG) put(x, y, z, 0);
  for (let x = X; x < X + wide; x++) for (let z = Z; z < Z + deep; z++) {
    const side = x === X || x === X + wide - 1 || z === Z || z === Z + deep - 1; put(x, Y, z, side ? M.walling : hash(x, z, 80) < 0.62 ? M.boards : M.earth);
    if (!side) { if (hash(x, z, 81) < 0.16) put(x, Y + 1, z, cell(M.grass, 0, 0, 0, 1)); continue; }
    const left = 1 + floor(3.4 * min(1, noise(x / 2.6, z / 2.6, 82) * 1.25 + (x < X + 4 ? 0.3 : 0)));
    for (let y = 1; y <= min(3, left); y++) put(x, Y + y, z, M.walling);
    if (left < 3 && hash(x, z, 83) > 0.5) put(x, Y + left + 1, z, cell(M.walling, HALF));
  }
  const open = (x, z, from, to) => { for (let y = from; y <= to; y++) put(x, Y + y, z, 0); };
  open(X + 5, Z + deep - 1, 1, 3); open(X + 2, Z + deep - 1, 2, 2); open(X + 3, Z + deep - 1, 2, 2); open(X + 3, Z, 2, 2); open(X + 4, Z, 2, 2);
  for (let z = Z + 2; z < Z + 5; z++) for (let y = 1; y <= (z === Z + 3 ? 8 : 4); y++) put(X, Y + y, z, z === Z + 3 && y > 4 ? M.brick : M.walling);
  put(X + 1, Y + 1, Z + 3, cell(M.slate, HALF)); put(X + 8, Y + 1, Z + 1, M.log); put(X + 7, Y + 1, Z + 1, cell(M.log, HALF));
  // Old things, a spade or two down, well apart. The tin's under the hearth, where it was put.
  BURIED.clear(); const holes = [], hide = (id, x, y, z) => { const i = at(x, y, z); cells[i] = M.find; BURIED.set(i, id); holes.push([x, z]); };
  hide("tin", X + 2, Y - 1, Z + 3);
  ["key", "bell", "pipe", "shoe", "cup", "car", "bottle", "penny", "knight", "cock", "watch", "bulbs", "bulbs", "bulbs", "bulbs", "bulbs"].forEach((id, k) => {
    for (let t = 0; t < 400; t++) {
      const close = ["key", "cock", "cup"].includes(id), x = close ? X - 7 + floor(hash(k, t, 110) * 24) : EDGE + 4 + floor(hash(k, t, 110) * 72), z = close ? Z - 6 + floor(hash(k, t, 111) * 20) : EDGE + 4 + floor(hash(k, t, 111) * 72), y = high[z * N + x] - 1 - floor(hash(k, t, 112) * 2);
      if (cells[at(x, y, z)] !== M.earth || shore(x, z) < 2.5 || x >= X - 1 && x <= X + wide && z >= Z - 1 && z <= Z + deep || holes.some(([a, b]) => hypot(a - x, b - z) < 9) || [M.log, M.leaves].includes(matOf(cells[at(x, high[z * N + x] + 1, z)]))) continue;
      hide(id, x, y, z); break;
    }
  });
  return cells;
}

// --- light. Two kinds: what comes from the sky, and what comes from lamps. Both fade a step at a time.
export const newLight = () => ({ sky: new Uint8Array(N * N * H).fill(15), lamp: new Uint8Array(N * N * H) });
const queue = new Int32Array(N * N * H * 2);
/** Works the light out again within `r` of a column, or everywhere. Gives back the chunks that look different. */
export function spread(cells, light, cx = N / 2, cz = N / 2, r = N) {
  const x0 = max(0, cx - r), x1 = min(N - 1, cx + r), z0 = max(0, cz - r), z1 = min(N - 1, cz + r), changed = new Set();
  for (const kind of ["sky", "lamp"]) {
    const a = light[kind], old = a.slice(), sky = kind === "sky"; let head = 0, tail = 0;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { let sun = sky; for (let y = H - 1; y >= 0; y--) { const i = at(x, y, z), c = cells[i]; if (sun && (SHUT[c] || DIMS[c])) sun = false; a[i] = sun ? 15 : sky ? 0 : MATS[c & 63]?.glow ?? 0; } }
    for (let z = max(0, z0 - 1); z <= min(N - 1, z1 + 1); z++) for (let x = max(0, x0 - 1); x <= min(N - 1, x1 + 1); x++) for (let y = 0; y < H; y++) { const i = at(x, y, z), v = a[i]; if (v > 1 && !(v === 15 && sky && (x === 0 || a[i - 1] === 15) && (x === N - 1 || a[i + 1] === 15) && (z === 0 || a[i - N] === 15) && (z === N - 1 || a[i + N] === 15) && (y === 0 || a[i - N * N] === 15))) queue[tail++] = i; }
    while (head < tail) {
      const i = queue[head++], v = a[i]; if (v < 2) continue; const x = i % N, z = floor(i / N) % N, y = floor(i / (N * N));
      const go = (j, X, Z) => { if (X < x0 || X > x1 || Z < z0 || Z > z1) return; const c = cells[j]; if (SHUT[c]) return; const n = v - 1 - DIMS[c]; if (n > a[j]) { a[j] = n; if (tail < queue.length) queue[tail++] = j; } };
      if (x > 0) go(i - 1, x - 1, z); if (x < N - 1) go(i + 1, x + 1, z); if (z > 0) go(i - N, x, z - 1); if (z < N - 1) go(i + N, x, z + 1); if (y > 0) go(i - N * N, x, z); if (y < H - 1) go(i + N * N, x, z);
    }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = 0; y < H; y++) { const i = at(x, y, z); if (a[i] !== old[i]) { changed.add((z >> 4) * 8 + (x >> 4)); for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + p, Z = z + q; if (X >= 0 && Z >= 0 && X < N && Z < N) changed.add((Z >> 4) * 8 + (X >> 4)); } } }
  }
  return changed;
}
