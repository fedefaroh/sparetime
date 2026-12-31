// One world out of two kinds of ground: the field, which is always here, and the country round it, which comes in squares of sixteen
// as you get near and goes again after. Everything asks for a cell the same way wherever it is. Light's worked out here too.
import { country, hollows, lie, outer } from "./plot-country.js";
import { H, M, MATS, N, SHUT, matOf } from "./plot-land.js";
const { abs, ceil, floor, hypot, max, min } = Math;

/** How far there is to go each way. It's more than half an hour's flying, and there's nothing there to say you've come to it. */
export const REALM = 32000;
const SPAN = 65536, MID = 32768, FIELD = N * N * H, WIDE = N / 16;
/** A number for a cell: what it's always been in the field, and past the end of those anywhere else. */
export const at = (x, y, z) => (x >= 0 && z >= 0 && x < N && z < N ? (y * N + z) * N + x : FIELD + (y * SPAN + (z + MID)) * SPAN + (x + MID));
/** Where a numbered cell is: [x, y, z]. */
export function placeOf(i) { if (i < FIELD) return [i % N, floor(i / (N * N)), floor(i / N) % N]; const j = i - FIELD; return [(j % SPAN) - MID, floor(j / (SPAN * SPAN)), (floor(j / SPAN) % SPAN) - MID]; }
export const keyOf = (cx, cz) => (cz + 2048) * 4096 + cx + 2048;
export const squareOf = (key) => [(key % 4096) - 2048, floor(key / 4096) - 2048];
const inField = (cx, cz) => cx >= 0 && cz >= 0 && cx < WIDE && cz < WIDE;

/** Sets a world up round the field's own cells. `kept` is what's been changed out in the country, by square. */
export function openUp(w, kept, under) {
  w.under = under; w.squares = new Map(); w.kept2 = new Map(kept ?? []); w.highs = new Uint8Array(WIDE * WIDE);
  for (let cz = 0; cz < WIDE; cz++) for (let cx = 0; cx < WIDE; cx++) w.highs[cz * WIDE + cx] = heightOf(w, cx, cz);
}
function heightOf(w, cx, cz) { for (let y = H - 1; y > 0; y--) for (let z = cz * 16; z < cz * 16 + 16; z++) { const i = (y * N + z) * N + cx * 16; for (let x = 0; x < 16; x++) if (w.cells[i + x]) return y; } return 0; }
/** The square of country at `cx`, `cz`, made if it isn't here yet. */
export function squareAt(w, cx, cz) {
  const key = keyOf(cx, cz); let s = w.squares.get(key); if (s) return s;
  const { cells, high, chests } = country(cx, cz, w.under); s = { cx, cz, cells, high, sky: new Uint8Array(256 * H).fill(15), lamp: new Uint8Array(256 * H), lit: false, first: null }; w.squares.set(key, s);
  const changed = w.kept2.get(key); if (changed) { w.kept2.delete(key); s.first = cells.slice(); for (const [i, c] of changed) { cells[i] = MATS[matOf(c)] ? c : 0; s.high = max(s.high, i >> 8); w.onLand?.(at(cx * 16 + (i & 15), i >> 8, cz * 16 + ((i >> 4) & 15))); } }
  for (const [x, y, z, have] of chests) { const i = at(x, y, z); if (matOf(read(w, i)) === M.chest && w.chests && !w.chests[i]) w.chests[i] = have; }
  return s;
}
export function get(w, x, y, z) {
  if (y < 0) return M.stone; if (y >= H) return 0; if (x >= 0 && z >= 0 && x < N && z < N) return w.cells[(y * N + z) * N + x];
  if (abs(x) > REALM || abs(z) > REALM) return M.stone; return squareAt(w, x >> 4, z >> 4).cells[(y * 16 + (z & 15)) * 16 + (x & 15)];
}
export const read = (w, i) => { if (i < FIELD) return w.cells[i]; const [x, y, z] = placeOf(i); return get(w, x, y, z); };
export function write(w, x, y, z, c) {
  if (x >= 0 && z >= 0 && x < N && z < N) { w.cells[(y * N + z) * N + x] = c; const k = (z >> 4) * WIDE + (x >> 4); if (c && y > w.highs[k]) w.highs[k] = y; return; }
  const s = squareAt(w, x >> 4, z >> 4); s.first ??= s.cells.slice(); s.cells[(y * 16 + (z & 15)) * 16 + (x & 15)] = c; if (c && y > s.high) s.high = y;
}
/** How high the highest thing is hereabouts. */
export const highAt = (w, x, z) => (x >= 0 && z >= 0 && x < N && z < N ? w.highs[(z >> 4) * WIDE + (x >> 4)] : abs(x) > REALM || abs(z) > REALM ? H - 1 : squareAt(w, x >> 4, z >> 4).high);
/** How much light there is in a cell, of the sky's or the lamps'. */
export function litAt(w, kind, x, y, z) {
  if (y >= H || y < 0) return kind === "sky" ? 15 : 0; if (x >= 0 && z >= 0 && x < N && z < N) return w.light[kind][(y * N + z) * N + x];
  const s = w.squares.get(keyOf(x >> 4, z >> 4)); return s ? s[kind][(y * 16 + (z & 15)) * 16 + (x & 15)] : kind === "sky" ? 15 : 0;
}
/** Notes that the picture of a cell, and of whatever's right beside it, needs doing again. */
export function mark(w, x, z) { const a = (x - 1) >> 4, b = (x + 1) >> 4, c = (z - 1) >> 4, d = (z + 1) >> 4; for (let cz = c; cz <= d; cz++) for (let cx = a; cx <= b; cx++) w.dirty.add(keyOf(cx, cz)); }
/** Whether there's one of these anywhere it's been put. */
export const anywhere = (w, c) => w.cells.includes(c) || [...w.squares.values()].some((s) => s.first && s.cells.includes(c)) || [...w.kept2.values()].some((list) => list.some(([, one]) => one === c));
/** What's been changed out in the country, by square: [key, [[cell, what], …]]. */
export function changes(w) { const out = [...w.kept2]; for (const [key, s] of w.squares) if (s.first) { const list = [], many = s.cells.length; for (let i = 0; i < many; i++) if (s.cells[i] !== s.first[i]) list.push([i, s.cells[i]]); if (list.length) out.push([key, list]); } return out; }

/**
 * Copies a block of the world out so it can be worked on quickly: columns `x0`, `z0` and `wide` each way, up to a little over the
 * highest thing there. Ground that isn't here yet is guessed at. Cells go by (y * wide + z) * wide + x.
 */
const pads = new Map();
export function copyOut(w, x0, z0, wide, name) {
  let top = 2; const a = x0 >> 4, b = (x0 + wide - 1) >> 4, c = z0 >> 4, d = (z0 + wide - 1) >> 4;
  for (let cz = c; cz <= d; cz++) for (let cx = a; cx <= b; cx++) top = max(top, inField(cx, cz) ? w.highs[cz * WIDE + cx] : w.squares.get(keyOf(cx, cz))?.high ?? ceil(lie(cx * 16 + 8, cz * 16 + 8)));
  top = min(H - 1, top + 2); const size = wide * wide * (top + 1); let p = pads.get(name); if (!p || p.cells.length < size) { p = { cells: new Uint16Array(size), sky: new Uint8Array(size), lamp: new Uint8Array(size) }; pads.set(name, p); }
  for (let cz = c; cz <= d; cz++) for (let cx = a; cx <= b; cx++) {
    const own = inField(cx, cz), s = own ? null : w.squares.get(keyOf(cx, cz)), from = own ? w.cells : s?.cells, sky = own ? w.light.sky : s?.sky, lamp = own ? w.light.lamp : s?.lamp, X0 = max(x0, cx * 16), X1 = min(x0 + wide, cx * 16 + 16), Z0 = max(z0, cz * 16), Z1 = min(z0 + wide, cz * 16 + 16);
    if (!from) { for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) { const h = floor(lie(x + 0.5, z + 0.5)); for (let y = 0; y <= top; y++) { const j = (y * wide + z - z0) * wide + x - x0; p.cells[j] = y <= h ? M.stone : 0; p.sky[j] = y <= h ? 0 : 15; p.lamp[j] = 0; } } continue; }
    const side = own ? N : 16, ox = own ? 0 : cx * 16, oz = own ? 0 : cz * 16, many = X1 - X0;
    for (let y = 0; y <= top; y++) for (let z = Z0; z < Z1; z++) { let i = (y * side + z - oz) * side + X0 - ox, j = (y * wide + z - z0) * wide + X0 - x0; for (let n = 0; n < many; n++, i++, j++) { p.cells[j] = from[i]; p.sky[j] = sky[i]; p.lamp[j] = lamp[i]; } }
  }
  return { ...p, wide, top };
}

// --- light. Two kinds: what comes from the sky, and what comes from lamps. Both fade a step at a time.
const DIMS = new Uint8Array(64), GLOW = new Uint8Array(64); MATS.forEach((m, i) => { DIMS[i] = m?.dims ?? 0; GLOW[i] = m?.glow ?? 0; });
let queue = new Int32Array(1 << 18), sun = new Uint8Array(1024);
/** Works the light out again in a block, from what's in it and what comes in at its sides. Only what's inside `keep` is put back. Gives the squares that look different. */
function flow(w, x0, z0, x1, z1, keep) {
  const wide = x1 - x0 + 3, { cells, sky, lamp, top } = copyOut(w, x0 - 1, z0 - 1, wide, "light"), layer = wide * wide, changed = new Set(), size = layer * (top + 1); if (queue.length < size * 2) queue = new Int32Array(size * 2); if (sun.length < layer) sun = new Uint8Array(layer);
  const inside = (x, z) => x > 0 && z > 0 && x < wide - 1 && z < wide - 1, most = queue.length; let tail = 0;
  const run = (a) => { let head = 0; while (head < tail) {
    const i = queue[head++], v = a[i]; if (v < 2) continue; const x = i % wide, y = floor(i / layer), z = floor(i / wide) - y * wide;
    for (let k = 0; k < 6; k++) { const X = k === 0 ? x - 1 : k === 1 ? x + 1 : x, Z = k === 2 ? z - 1 : k === 3 ? z + 1 : z; if (!inside(X, Z) || (k === 4 && !y) || (k === 5 && y === top)) continue; const j = i + (k === 0 ? -1 : k === 1 ? 1 : k === 2 ? -wide : k === 3 ? wide : k === 4 ? -layer : layer), c = cells[j]; if (SHUT[c]) continue; const n = v - 1 - DIMS[c & 63]; if (n > a[j]) { a[j] = n; if (tail < most) queue[tail++] = j; } }
  } };
  const put = (kind, a) => {
    const [kx0, kz0, kx1, kz1] = keep ?? [x0, z0, x1, z1];
    for (let cz = kz0 >> 4; cz <= kz1 >> 4; cz++) for (let cx = kx0 >> 4; cx <= kx1 >> 4; cx++) {
      const own = inField(cx, cz), s = own ? null : w.squares.get(keyOf(cx, cz)); if (!own && !s) continue; const to = own ? w.light[kind] : s[kind], side = own ? N : 16, ox = own ? 0 : cx * 16, oz = own ? 0 : cz * 16;
      for (let z = max(kz0, cz * 16); z <= min(kz1, cz * 16 + 15); z++) for (let x = max(kx0, cx * 16); x <= min(kx1, cx * 16 + 15); x++) { let differs = false; for (let y = 0; y <= top; y++) { const v = a[(y * wide + z - z0 + 1) * wide + x - x0 + 1], i = (y * side + z - oz) * side + x - ox; if (to[i] !== v) { to[i] = v; differs = true; } } if (differs) for (let b = (z - 1) >> 4; b <= (z + 1) >> 4; b++) for (let q = (x - 1) >> 4; q <= (x + 1) >> 4; q++) changed.add(keyOf(q, b)); }
    }
  };
  // The sky's comes straight down as far as it can, and then finds its way in sideways.
  for (let z = 0; z < wide; z++) for (let x = 0; x < wide; x++) { const own = inside(x, z), k = z * wide + x; let y = top; while (y >= 0) { const i = y * layer + k; if (own ? SHUT[cells[i]] || DIMS[cells[i] & 63] : sky[i] !== 15) break; if (own) sky[i] = 15; y--; } sun[k] = y + 1; if (own) for (; y >= 0; y--) sky[y * layer + k] = 0; }
  for (let z = 0; z < wide; z++) for (let x = 0; x < wide; x++) {
    const k = z * wide + x; if (!inside(x, z)) { const by = x === 0 ? 1 : x === wide - 1 ? -1 : z === 0 ? wide : -wide, to = sun[k + by] ?? 0; for (let y = 0; y <= min(top, to); y++) if (sky[y * layer + k] > 1) queue[tail++] = y * layer + k; continue; }
    const to = max(sun[k], sun[k - 1], sun[k + 1], sun[k - wide], sun[k + wide]); for (let y = sun[k]; y <= min(top, to); y++) queue[tail++] = y * layer + k;
  }
  run(sky); put("sky", sky);
  let any = false; for (let i = 0; i < size && !any; i++) any = lamp[i] > 0 || GLOW[cells[i] & 63] > 0; if (!any) return changed;
  tail = 0; for (let i = 0; i < size; i++) { const k = i % layer, x = k % wide, z = floor(k / wide); if (inside(x, z)) lamp[i] = GLOW[cells[i] & 63]; if (lamp[i] > 1) queue[tail++] = i; }
  run(lamp); put("lamp", lamp); return changed;
}
/** The light again within `r` of a column. */
export const spread = (w, cx, cz, r) => flow(w, cx - r, cz - r, cx + r, cz + r);
export const spreadField = (w) => flow(w, 0, 0, N - 1, N - 1);
/** The light in one new square, once everything round it's there to come through. */
function light(w, s) { const x = s.cx * 16, z = s.cz * 16; flow(w, x - 14, z - 14, x + 29, z + 29, [x, z, x + 15, z + 15]); s.lit = true; }

const ROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
/** The squares near enough to draw, nearest first. */
export function nearBy(w, far) { const out = [], cx = floor(w.x) >> 4, cz = floor(w.z) >> 4; for (let b = -far; b <= far; b++) for (let a = -far; a <= far; a++) if (hypot(a, b) <= far + 0.3) out.push([cx + a, cz + b, hypot(a, b)]); return out.sort((p, q) => p[2] - q[2]); }
/** Gets one square ready to be drawn, a piece at a time while there's time: true once it is. */
export function ready(w, cx, cz, spare) {
  for (const [a, b] of [[0, 0], ...ROUND]) if (!inField(cx + a, cz + b)) {
    const s = squareAt(w, cx + a, cz + b); if (s.lit) continue; if (!spare()) return false;
    for (const [p, q] of ROUND) if (!inField(s.cx + p, s.cz + q) && !w.squares.has(keyOf(s.cx + p, s.cz + q))) { squareAt(w, s.cx + p, s.cz + q); if (!spare()) return false; }
    light(w, s); if (!spare()) return false;
  }
  return true;
}
/** Lets go of country that's a long way behind and was never touched. */
export function letGo(w, far) { const cx = floor(w.x) >> 4, cz = floor(w.z) >> 4; for (const [key, s] of w.squares) if (!s.first && hypot(s.cx - cx, s.cz - cz) > far) w.squares.delete(key); }

/** Caves and ore under the bit of the field's own piece that was outside the wall. */
export function dugUnder(cells, seed) {
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (outer(x, z)) { let h = 47; while (h > 1 && ![M.stone, M.earth, M.gravel, M.sand, M.clay, M.turf].includes(cells[(h * N + z) * N + x] & 63)) h--; const clear = x < 22 || z < 22 || x > 105 || z > 105; let rooted = false; for (let a = -1; a <= 1 && clear; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Z = z + b; if (X >= 0 && Z >= 0 && X < N && Z < N) for (let y = h - 1; y < h + 4; y++) rooted ||= (cells[(y * N + Z) * N + X] & 63) === M.log || (cells[(y * N + Z) * N + X] & 63) === M.water; } hollows((y) => cells[(y * N + z) * N + x], (y, c) => { cells[(y * N + z) * N + x] = c; }, x, z, h, seed, clear && !rooted && abs(x - 58) > 5); }
}
