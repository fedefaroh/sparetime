// The country round the field, for as far as anybody'd go: hills, lakes, woods and caves, a road, a town, farms, and the mast.
// It's made a square at a time as you come to it, the same every time, and only what you change is saved. No drawing, no React.
import { EDGE, GATE, H, HALF, LAST, LEVEL, M, N, POST, SLOPE, cell, chance, noise, rough, shore, soft, treeOf } from "./plot-land.js";
const { abs, exp, floor, hypot, max, min, round, sin } = Math;

export const TOWN = [-190, 300], MAST = [150, -360];
const TOWN_FLOOR = 17, from0 = (x, z) => max(0, max(abs(x - 64), abs(z - 64)) - 46);

/** How high the ground is with nothing done to it: the valley as it always looked, but with floors to the low places. */
function lies(x, z) {
  const out = from0(x, z), near = 17.2 + (rough(x / 34, z / 34, 1) - 0.5) * 9;
  let y = near + soft(52, 22, z) * 11 * (0.55 + 0.75 * noise(x / 17, 1, 4)) + soft(40, 24, x) * 2;
  y += soft(30, 330, out) * ((rough(x / 190, z / 190, 20) - 0.42) * 120 + 16 * soft(0, -300, z)) - soft(20, 200, out) * soft(80, 300, z) * 14;
  const open = soft(18, 60, out); if (open && y < 20) { const low = 15.3 + 4.7 * exp((y - 20) / 4.7); y += (low - y) * open; const lake = noise(x / 74, z / 74, 201); if (lake > 0.6) y -= min(7, (lake - 0.6) * 44) * open * soft(20, 17.5, y); }
  const s = shore(x, z), stream = 1 - soft(200, 256, out), wet = soft(11, 0, s) * stream; y += (LEVEL + 0.6 - y) * wet * 0.96;
  return s < 0 && stream > 0 ? y + (min(y, LEVEL - 0.4 - min(2.6, -s * 0.8)) - y) * stream : y;
}
const MAST_FLOOR = floor(lies(...MAST));
export function lie(x, z) {
  let y = lies(x, z); const way = road(x, z); if (way < 12 && y < LEVEL + 2.2) y += (LEVEL + 2.2 - y) * soft(12, 3.5, way); // the road's banked up where it crosses a lake
  const town = soft(1.35, 1, max(abs(x - TOWN[0]) / 66, abs(z - TOWN[1]) / 40)); if (town) y += (TOWN_FLOOR + 0.2 - y) * town;
  const mast = soft(16, 9, hypot(x - MAST[0], z - MAST[1])); return mast ? y + (MAST_FLOOR + 0.2 - y) * mast : y;
}
/** The road from the gate down to the town: how far you are from the middle of it. */
export function road(x, z) {
  if (z < 104 || z > 303) return 99; const t = soft(140, 296, z), slope = z > 140 && z < 296 ? (248.5 / 156) * 6 * ((z - 140) / 156) * (1 - (z - 140) / 156) : 0;
  return abs(x - (GATE + 0.5 - 248.5 * t + sin(z / 6) * 0.8 * (1 - t))) / hypot(1, slope);
}

// --- what's been built out there
const house = (x, z, i, kind) => ({ kind, x: floor(x), z: floor(z), i, wide: kind === "farm" ? 10 : 8 + floor(chance(i, 7, 94) * 2), deep: 7, floors: kind === "farm" ? 1 : 1 + floor(chance(i, 3, 94) * 2.2) });
const FIXED = (() => {
  const all = [{ kind: "mast", x: MAST[0], z: MAST[1], y: MAST_FLOOR, i: 0 }, { kind: "tower", x: TOWN[0] + 8, z: TOWN[1] - 1, y: TOWN_FLOOR, i: 0 }];
  // Streets run east and west, with a row of houses along each side.
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const i = r * 9 + c, x = TOWN[0] - 58 + c * 13 + floor(chance(i, 1, 94) * 2), z = TOWN[1] - 30 + r * 16 + (r > 1 ? 1 : 0); if (chance(i, 2, 94) < 0.1 || road(x + 4, z + 3) < 8 || (abs(x + 4 - all[1].x) < 11 && abs(z + 3 - all[1].z) < 10)) continue; all.push({ ...house(x, z, i, "house"), y: TOWN_FLOOR, turned: r % 2 === 1 }); }
  for (let i = 0; i < 40; i++) { const a = chance(i, 1, 96) * Math.PI * 2, r = 130 + chance(i, 2, 96) * 300; farm(all, 64 + Math.cos(a) * r, 64 + sin(a) * r, i); }
  return all;
})();
function farm(all, x, z, i) {
  const h = lie(x + 5, z + 3); if (h < LEVEL + 1.4 || h > 60 || hypot(x - TOWN[0], z - TOWN[1]) < 110 || hypot(x - MAST[0], z - MAST[1]) < 40 || (x > -22 && x < N + 12 && z > -22 && z < N + 12) || road(x + 5, z + 3) < 12 || all.some((b) => hypot(b.x - x, b.z - z) < 30)) return;
  all.push({ ...house(x, z, 200 + i, "farm"), y: floor(h) });
}
const further = new Map();
/** Farms a long way off, wherever nobody's drawn them in by hand. */
function farmsIn(X, Z) { const key = `${X},${Z}`; let out = further.get(key); if (!out) { out = []; const i = floor(chance(X, Z, 210) * 99999), x = X * 150 + 30 + chance(X, Z, 211) * 90, z = Z * 150 + 30 + chance(X, Z, 212) * 90; if (hypot(x - 64, z - 64) > 460 && chance(X, Z, 213) < 0.6) farm(out, x, z, i); if (further.size > 600) further.clear(); further.set(key, out); } return out; }
/** Everything that's been built between these, a little way over the edge included. */
export function built(x0, z0, x1, z1) {
  const out = FIXED.filter((b) => b.x + 14 > x0 && b.x - 10 < x1 && b.z + 14 > z0 && b.z - 10 < z1);
  for (let Z = floor((z0 - 14) / 150); Z <= floor((z1 + 10) / 150); Z++) for (let X = floor((x0 - 14) / 150); X <= floor((x1 + 10) / 150); X++) out.push(...farmsIn(X, Z).filter((b) => b.x + 14 > x0 && b.x - 10 < x1 && b.z + 14 > z0 && b.z - 10 < z1));
  return out;
}
const WALLS = ["walling", "brick", "whitewash", "walling"], LOOT = [{ bread: 2, coal: 6 }, { iron: 2, torch: 8 }, { apple: 4, arrow: 10 }, { thread: 3, feather: 6 }, { barley: 8, bulbs: 4 }, { powder: 2, iron: 1 }];
/** Puts one up. `set(x, y, z, c)` and `chest(x, y, z, have)`; `lived` is whether there's anything in it to use. */
function raise(b, set, chest, lived) {
  const { x: X, y: Y, z: Z, i } = b;
  if (b.kind === "mast") {
    for (let y = 1; y <= 72; y++) { const o = round(5 - (y / 9) * 0.6); for (const p of [-o, o]) for (const q of [-o, o]) set(X + p, Y + y, Z + q, cell(M.slate)); if (y % 9 === 0 && y < 72) for (let k = -o; k <= o; k++) for (const [p, q] of [[k, -o], [k, o], [-o, k], [o, k]]) set(X + p, Y + y, Z + q, cell(M.slate, HALF)); }
    for (let p = -2; p <= 2; p++) for (let q = -2; q <= 2; q++) { set(X + p, Y + 72, Z + q, M.boards); if (max(abs(p), abs(q)) === 2) set(X + p, Y + 73, Z + q, cell(M.hurdle, 0, abs(p) === 2 ? 1 : 0)); }
    for (let y = 1; y <= 85; y++) set(X, Y + y, Z, y > 74 ? cell(M.slate, POST) : M.slate); for (let y = 1; y <= 72; y++) set(X, Y + y, Z + 1, cell(M.ladder)); set(X, Y + 86, Z, M.lamp); set(X + 1, Y + 44, Z, M.lamp); set(X + 1, Y + 1, Z + 2, cell(M.lamp));
    if (lived) chest(X - 1, Y + 73, Z, { moon: 2, arrow: 16, pie: 1 }); return;
  }
  if (b.kind === "tower") {
    for (let y = 0; y <= 27; y++) for (let p = -3; p <= 3; p++) for (let q = -3; q <= 3; q++) { const side = max(abs(p), abs(q)) === 3, gap = y > 21 && y < 25 && (abs(p) < 2 || abs(q) < 2), slit = y % 7 === 4 && y < 20 && (p === 0 || q === 0) && q !== -3; set(X + p, Y + y, Z + q, side ? (gap ? 0 : slit ? M.glass : M.walling) : y === 0 || y === 21 || y === 26 ? M.boards : 0); }
    for (let k = 0; k < 4; k++) for (let p = -3 + k; p <= 3 - k; p++) for (let q = -3 + k; q <= 3 - k; q++) set(X + p, Y + 28 + k, Z + q, M.slate);
    for (let y = 1; y < 22; y++) set(X, Y + y, Z - 2, cell(M.ladder)); for (const y of [1, 2]) set(X, Y + y, Z + 3, cell(M.door, 0, 2)); set(X, Y + 25, Z, M.lamp); set(X + 2, Y + 3, Z + 2, M.lamp); if (lived) chest(X + 2, Y + 22, Z + 2, { moon: 1, iron: 3, bread: 2 }); return;
  }
  const { wide, deep, floors } = b, tall = floors * 4, wall = M[b.kind === "farm" ? WALLS[i % 2 ? 0 : 2] : WALLS[i % 4]], front = b.turned ? 0 : deep - 1, out = b.turned ? -1 : 1, door = floor(wide / 2);
  // A level yard first, down to the ground and clear above it.
  for (let p = -2; p < wide + 2; p++) for (let q = -2; q < deep + 2; q++) { const x = X + p, z = Z + q, inside = p >= 0 && q >= 0 && p < wide && q < deep; for (let y = floor(lie(x + 0.5, z + 0.5)) - 1; y < Y; y++) set(x, y, z, inside ? M.walling : M.earth); set(x, Y, z, inside ? M.boards : M.turf); for (let y = 1; y < tall + 9; y++) set(x, Y + y, z, 0); }
  for (let y = 1; y <= tall; y++) for (let p = 0; p < wide; p++) for (let q = 0; q < deep; q++) {
    const px = p === 0 || p === wide - 1, qx = q === 0 || q === deep - 1, k = (y - 1) % 4;
    if (!px && !qx) { if (k === 3 && y < tall && !(p === wide - 2 && q === 1)) set(X + p, Y + y, Z + q, M.boards); continue; }
    const glass = k > 0 && k < 3 && !(px && qx) && (px ? q === 2 || q === deep - 3 : p === 2 || p === wide - 3) && !(q === front && abs(p - door) < 1 && y < 4); set(X + p, Y + y, Z + q, px && qx ? cell(M.log) : glass ? M.glass : k === 3 && !px ? M.boards : wall);
  }
  for (const y of [1, 2]) set(X + door, Y + y, Z + front, cell(M.door, 0, b.turned ? 0 : 2));
  for (let y = 1; y < tall; y++) if (floors > 1) set(X + wide - 2, Y + y, Z + 1, cell(M.ladder)); // up to the next floor
  // The roof goes up to a ridge along the middle, with the ends walled in.
  for (let k = 0; k <= floor(deep / 2) + 1; k++) { const a = k - 1, c = deep - k; for (let p = -1; p <= wide; p++) { if (a === c) set(X + p, Y + tall + k, Z + a, cell(M.slate, HALF)); else if (a < c) { set(X + p, Y + tall + k, Z + a, cell(M.slate, SLOPE, 2)); set(X + p, Y + tall + k, Z + c, cell(M.slate, SLOPE, 0)); } if (p === 0 || p === wide - 1) for (let q = max(0, a + 1); q < min(deep, c); q++) set(X + p, Y + tall + k, Z + q, wall); } }
  for (let y = tall + 1; y < tall + 7; y++) set(X + 1, Y + y, Z + 2, M.brick); // and a chimney
  for (let f = 0; f < floors; f++) set(X + 1, Y + f * 4 + 3, Z + deep - 2, M.lamp); if (floors > 1 || b.kind === "farm") set(X + door + 1, Y + 1, Z + front + out, cell(M.walling, HALF));
  if (!lived) { set(X + 2, Y + 1, Z + 2, cell(M.boards, HALF, 0, 1)); set(X + 3, Y + 1, Z + 2, cell(M.boards, HALF, 0, 1)); return; }
  set(X + 1, Y + 1, Z + 1, cell(M.bed, 0, 0)); set(X + 3, Y + 1, Z + 1, cell(M.bench)); if (b.kind === "farm") { set(X + 4, Y + 1, Z + 1, cell(M.furnace, 0, 2)); } if (i % 3 !== 1) chest(X + wide - 2, Y + 1, Z + deep - 2, { ...LOOT[i % LOOT.length] });
}

// --- woods and hedges
const hedge = (x, z) => { const a = x + z * 0.18, b = z - x * 0.12; return min(((a % 46) + 46) % 46, ((b % 62) + 62) % 62) < 8; }, wooded = (x, z) => chance(floor(x / 60), floor(z / 60), 93) < 0.2;
/** Every tree between these, as { x, z, tall, pine, i }. The ones you see from the hill are the ones that are there. */
export function trees(x0, z0, x1, z1) {
  const out = []; for (let Z = floor(z0 / 9); Z <= floor(z1 / 9); Z++) for (let X = floor(x0 / 9); X <= floor(x1 / 9); X++) {
    const x = X * 9 + 1 + floor(chance(X, Z, 92) * 7), z = Z * 9 + 1 + floor(chance(Z, X, 95) * 7); if (x < x0 || z < z0 || x >= x1 || z >= z1 || (x > -4 && x < N + 3 && z > -4 && z < N + 3)) continue;
    const r = chance(X, Z, 97); if (!(wooded(x, z) ? r < 0.8 : hedge(x, z) ? r < 0.34 : r < 0.025)) continue; if (from0(x, z) < 262 && shore(x, z) < 3) continue; const y = lie(x + 0.5, z + 0.5); if (y < LEVEL + 1.2 || y > 88 || road(x, z) < 5 || hypot((x - TOWN[0]) * 0.62, z - TOWN[1]) < 46 || hypot(x - MAST[0], z - MAST[1]) < 14) continue;
    if (built(x, z, x + 1, z + 1).some((b) => b.kind === "farm" && x > b.x - 6 && x < b.x + b.wide + 6 && z > b.z - 6 && z < b.z + b.deep + 6)) continue;
    out.push({ x, z, y: floor(y), tall: 4 + floor(chance(X, Z, 98) * 4), pine: chance(floor(x / 60), floor(z / 60), 99) < 0.35 || y > 48, i: (X * 31 + Z * 17) & 65535 });
  } return out;
}

// --- under the ground, in Survival and Creative
const solid3 = (x, y, z, s) => { const X = floor(x), Y = floor(y), Z = floor(z), e = (v) => v * v * (3 - 2 * v), u = e(x - X), v = e(y - Y), w = e(z - Z); let n = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) n += chance(X + a + (Y + b) * 57, Z + c - (Y + b) * 131, s) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); return n; };
/** Cuts caves through one column and puts ore in what's left. `cut` is false where there's something on top that mustn't fall in. */
export function hollows(get, set, x, z, h, seed, cut) {
  const s = 500 + (seed % 997), mouth = cut && h > LEVEL + 2 && noise(x / 15, z / 15, s + 5) > 0.76, top = min(44, h - (mouth ? -1 : 4)); let open = false;
  for (let y = 1; y <= h; y++) {
    const c = get(y), m = c & 63; if (m === M.water || !c) continue;
    if (y > 1 && y <= top && cut && abs(solid3(x / 11, y / 7, z / 11, s) - 0.5) < 0.062 && abs(solid3(x / 12, y / 8, z / 12, s + 1) - 0.5) < 0.072) { set(y, 0); open = true; continue; }
    if (open && m === M.stone && c === M.stone) { if (y < 5 && noise(x / 4, z / 4, s + 3) > 0.76) set(y, M.ember); } open = false;
    if (get(y) !== M.stone) continue; const r = chance((x >> 1) + (y >> 1) * 311, (z >> 1) - (y >> 1) * 97, s + 4), bit = chance(x + y * 7, z - y * 13, s + 6) < 0.72; if (!bit) continue;
    if (r < 0.011) set(y, M.coalore); else if (r < 0.0175 && y < 36) set(y, M.ironore); else if (r < 0.0215 && y < 9) set(y, M.moonore);
  }
  for (let y = 2; y < min(top, 30); y++) if (!get(y) && get(y - 1) === M.stone) { const n = chance(x * 3 + y, z * 5 + (seed % 97), 425); if (n < 0.02) set(y, M.mushroom); else if (n > 0.991) set(y, M.web); }
  for (let y = 2; y < h + 4; y++) { const c = get(y), m = c & 63; if (([M.grass, M.daisies].includes(m) || (((c >> 12) & 1) && ((c >> 6) & 7) === HALF)) && !get(y - 1)) set(y, 0); }
}

/** One square of it, sixteen each way: { cells, high, chests }. `seed` is for what's underneath, and null is solid ground all the way down. */
export function country(cx, cz, seed) {
  const cells = new Uint16Array(256 * H), x0 = cx * 16, z0 = cz * 16, at = (x, y, z) => (y * 16 + z) * 16 + x, tops = new Uint8Array(256), chests = []; let high = 0;
  const near = built(x0, z0, x0 + 16, z0 + 16);
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const X = x0 + x, Z = z0 + z, rise = max(2, min(H - 22, lie(X + 0.5, Z + 0.5))), h = floor(rise), line = 25 + 32 * soft(18, 90, from0(X, Z)), bare = h > line && noise(X / 6, Z / 6, 30) > 0.52 - (h - line) * 0.03, crust = 2 + floor(noise(X / 7, Z / 7, 31) * 3), damp = h <= LEVEL + (chance(X, Z, 32) < 0.5 ? 1 : 0), way = !damp && road(X + 0.5, Z + 0.5) < 1.5 + chance(X, Z, 34) * 0.4, street = max(abs(X - TOWN[0]) / 62, abs(Z - TOWN[1]) / 36) < 1 && chance(X, Z, 35) < 0.8;
    tops[z * 16 + x] = h;
    for (let y = 0; y <= h; y++) cells[at(x, y, z)] = y < h - crust || bare ? M.stone : damp && y >= h - 1 ? (noise(X / 5, Z / 5, 33) > 0.62 ? M.clay : M.sand) : y === h ? (way || street ? M.gravel : M.turf) : M.earth;
    for (let y = h + 1; y <= LEVEL; y++) cells[at(x, y, z)] = M.water;
    const half = rise - h >= 0.5 && h >= LEVEL && !street ? 1 : 0; if (half) { const top = cells[at(x, h, z)]; cells[at(x, h + 1, z)] = cell(top, HALF, 0, 0, 1); if (top === M.turf) cells[at(x, h, z)] = M.earth; }
    if ((cells[at(x, h + half, z)] & 63) === M.turf) { const thick = noise(X / 9, Z / 9, 40), r = chance(X, Z, 41); if (r < (thick - 0.42) * 0.8) cells[at(x, h + 1 + half, z)] = cell(M.grass, 0, 0, 0, 1); else if (r > 0.988 || (thick < 0.3 && r > 0.93)) cells[at(x, h + 1 + half, z)] = cell(M.daisies, 0, 0, 0, 1); }
  }
  const stood = trees(x0 - 4, z0 - 4, x0 + 20, z0 + 20), set = (X, y, Z, c) => { const x = X - x0, z = Z - z0; if (x >= 0 && z >= 0 && x < 16 && z < 16 && y > 0 && y < H - 1) cells[at(x, y, z)] = c; };
  if (seed !== null) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const X = x0 + x, Z = z0 + z, cut = !stood.some((t) => hypot(t.x - X, t.z - Z) < 2) && !near.some((b) => hypot(b.x + 4 - X, b.z + 3 - Z) < 14) && road(X, Z) > 4 && lie(X, Z) > LEVEL + 1; hollows((y) => cells[at(x, y, z)], (y, c) => { cells[at(x, y, z)] = c; }, X, Z, tops[z * 16 + x], seed, cut); }
  for (const t of stood) for (const [X, Y, Z, c] of treeOf(t.x, t.y, t.z, t.i, t.pine, t.tall)) { const x = X - x0, z = Z - z0; if (x < 0 || z < 0 || x > 15 || z > 15 || Y >= H - 1) continue; const now = cells[at(x, Y, z)]; if ((c & 63) === M.log || !now || (now & 63) === M.grass) cells[at(x, Y, z)] = c; }
  for (const b of near) raise(b, set, (X, y, Z, have) => { if (X >= x0 && Z >= z0 && X < x0 + 16 && Z < z0 + 16) { set(X, y, Z, cell(M.chest)); chests.push([X, y, Z, have]); } }, seed !== null);
  for (let i = cells.length - 1; i >= 0; i--) if (cells[i]) { high = i >> 8; break; }
  return { cells, high, chests };
}
/** For the bit of ground that was outside the wall and is part of the same piece as the field. */
export const outer = (x, z) => x < EDGE || z < EDGE || x > LAST || z > LAST;
