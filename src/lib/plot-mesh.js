// Turns a square of the plot into triangles, with the light and the corners worked into them. No drawing.
import { dotAt } from "./plot-tiles.js";
import { copyOut } from "./plot-beyond.js";
import { BLOCK, H, HALF, M, MATS, SHUT, SLOPE, TILES, boxesOf, chance, drawnOf, matOf, shapeOf, turnOf } from "./plot-land.js";
const SHADE = [0.5, 0.68, 0.84, 1], SPRAY = 23, TUFT = 24, NEEDLES = 25;
const LOOSE = new Set(["turf", "earth", "sand", "gravel", "clay", "leaves"]); // nothing in these runs one way, so each is turned about
/** Which way each square is turned, and a field that's a little lighter here and darker there. */
const spun = (x, y, z) => Math.floor(chance(x * 3 + y, z * 5 - y, 61) * 4);
const meadow = (x, z) => { const s = 11, X = Math.floor(x / s), Z = Math.floor(z / s), u = x / s - X, v = z / s - Z, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), n = (chance(X, Z, 62) * (1 - a) + chance(X + 1, Z, 62) * a) * (1 - b) + (chance(X, Z + 1, 62) * (1 - a) + chance(X + 1, Z + 1, 62) * a) * b; return 0.78 + n * 0.42; };

/** `one` is a lone cell to draw by itself, for your hand, or { tile } for something flat. Gives { solid, water } each { at, uv, n, lit } where lit is sky, lamp, corner. */
export function meshOf(w, cx, cz, one) {
  const X0 = cx * 16 - 3, Z0 = cz * 16 - 3, pad = one === undefined ? copyOut(w, X0, Z0, 22, "mesh") : null, { cells, top } = pad ?? {}, i22 = (x, y, z) => (y * 22 + z - Z0) * 22 + x - X0;
  const make = () => ({ at: [], uv: [], n: [], lit: [], ix: [] }), solid = make(), water = make();
  const get = one !== undefined ? (x, y, z) => (x || y || z ? 0 : one.tile ? 1 : one) : (x, y, z) => (y > top ? 0 : y < 0 ? M.stone : cells[i22(x, y, z)]);
  const lit = (kind, x, y, z) => (one !== undefined ? (kind === "sky" ? 15 : 0) : y > top || y < 0 ? (kind === "sky" ? 15 : 0) : pad[kind][i22(x, y, z)]);
  /** One flat piece: four corners (or three) going round, each with [sky, lamp, corner]. */
  const face = (to, pts, n, tile, uvs, lights) => {
    const base = to.at.length / 3, [tx, ty] = [tile % TILES, Math.floor(tile / TILES)], e = 0.002;
    pts.forEach((p, i) => { to.at.push(...p); to.n.push(...n); const u = Math.max(e, Math.min(1 - e, uvs[i][0])), v = Math.max(e, Math.min(1 - e, uvs[i][1])); to.uv.push((tx + u) / TILES, (ty + 1 - v) / TILES); to.lit.push(...lights[i]); });
    if (pts.length === 3) to.ix.push(base, base + 1, base + 2);
    else if (lights[0][2] + lights[2][2] + (lights[0][0] + lights[2][0]) * 0.5 >= lights[1][2] + lights[3][2] + (lights[1][0] + lights[3][0]) * 0.5) to.ix.push(base, base + 1, base + 2, base, base + 2, base + 3); else to.ix.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
  };
  const flat = (sky, lamp, c = 1) => [sky / 15, lamp / 15, c];
  const x0 = one !== undefined ? 0 : cx * 16, z0 = one !== undefined ? 0 : cz * 16, wide = one !== undefined ? 1 : 16, high = one !== undefined ? 1 : Math.min(H, top + 1);
  for (let y = 0; y < high; y++) for (let z = z0; z < z0 + wide; z++) for (let x = x0; x < x0 + wide; x++) {
    const c = get(x, y, z); if (!c) continue;
    const m = one?.tile ? { thing: true, tiles: [one.tile] } : MATS[matOf(c)], shape = shapeOf(c), here = one !== undefined ? flat(15, 0) : flat(lit("sky", x, y, z), m.glow ? 15 : lit("lamp", x, y, z));
    if (m.thing || (m.stages && one !== undefined)) { // an old thing, as thick as a slice of bread: its picture on both sides, and an edge to every dot
      const tile = m.tiles[0], below = one !== undefined ? 1 : boxesOf(get(x, y - 1, z)).reduce((n, b) => Math.max(n, b[4]), 0), k = one !== undefined ? 1 : 0.56, base = y - (1 - below), t = turnOf(c), L = [here, here, here, here], half = 0.08 * k;
      const spin = ([a, b, d]) => { let [p, q] = [a * k, d * k]; for (let i = 0; i < t; i++) [p, q] = [q, -p]; return [x + 0.5 + p, base + b * k, z + 0.5 + q]; }, way = ([a, b, d]) => { let [p, q] = [a, d]; for (let i = 0; i < t; i++) [p, q] = [q, -p]; return [p, b, q]; }, h = half / k;
      face(solid, [[-0.5, 0, h], [0.5, 0, h], [0.5, 1, h], [-0.5, 1, h]].map(spin), way([0, 0, 1]), tile, [[0, 0], [1, 0], [1, 1], [0, 1]], L); face(solid, [[0.5, 0, -h], [-0.5, 0, -h], [-0.5, 1, -h], [0.5, 1, -h]].map(spin), way([0, 0, -1]), tile, [[1, 0], [0, 0], [0, 1], [1, 1]], L);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { if (!dotAt(tile, i, j)) continue; const X = i / 16 - 0.5, Y = 1 - (j + 1) / 16, e = 1 / 16, uv = Array(4).fill([(i + 0.5) / 16, 1 - (j + 0.5) / 16]);
        if (!dotAt(tile, i + 1, j)) face(solid, [[X + e, Y, h], [X + e, Y, -h], [X + e, Y + e, -h], [X + e, Y + e, h]].map(spin), way([1, 0, 0]), tile, uv, L); if (!dotAt(tile, i - 1, j)) face(solid, [[X, Y, -h], [X, Y, h], [X, Y + e, h], [X, Y + e, -h]].map(spin), way([-1, 0, 0]), tile, uv, L);
        if (!dotAt(tile, i, j - 1)) face(solid, [[X, Y + e, h], [X + e, Y + e, h], [X + e, Y + e, -h], [X, Y + e, -h]].map(spin), [0, 1, 0], tile, uv, L); if (!dotAt(tile, i, j + 1) && j < 15) face(solid, [[X, Y, -h], [X + e, Y, -h], [X + e, Y, h], [X, Y, h]].map(spin), [0, -1, 0], tile, uv, L); }
      continue;
    }
    if (m.plant) { // two crossed leaves of it, a little out of line so a field doesn't look planted
      const j = ((x * 7 + z * 13) % 5) * 0.05 - 0.1, k = ((x * 3 + z * 5) % 5) * 0.05 - 0.1, down = grownHalf(get(x, y - 1, z)) ? 0.5 : 0, L = [here, here, here, here]; L[0] = L[1] = [here[0], here[1], 0.7];
      for (const [a, b] of [[[0.12, 0.12], [0.88, 0.88]], [[0.88, 0.12], [0.12, 0.88]]]) for (const [p, q] of [[a, b], [b, a]]) face(solid, [[x + p[0] + j, y - down, z + p[1] + k], [x + q[0] + j, y - down, z + q[1] + k], [x + q[0] + j, y + 1 - down, z + q[1] + k], [x + p[0] + j, y + 1 - down, z + p[1] + k]], [0, 1, 0], m.stages ? m.stages[shape] : m.tiles[0], [[0, 0], [1, 0], [1, 1], [0, 1]], L);
      continue;
    }
    if (m.wet) {
      if (matOf(get(x, y + 1, z)) !== M.water) face(water, [[x, y + 0.86, z + 1], [x + 1, y + 0.86, z + 1], [x + 1, y + 0.86, z], [x, y + 0.86, z]], [0, 1, 0], m.tiles[0], [[0, 0], [1, 0], [1, 1], [0, 1]], Array(4).fill(flat(lit("sky", x, y + 1, z), lit("lamp", x, y + 1, z))));
      continue;
    }
    const whole = shape === BLOCK && !m.part && !["door", "ladder"].includes(m.id), tileOf = (axis, s) => (axis !== 1 ? m.tiles[1] : s > 0 ? m.tiles[0] : m.tiles[2]);
    const side = (b, axis, s, tile) => { // one side of a box
      const edge = s > 0 ? b[axis + 3] : b[axis], flush = edge === (s > 0 ? 1 : 0), d = [0, 0, 0]; d[axis] = s; const next = get(x + d[0], y + d[1], z + d[2]);
      if (flush && (SHUT[next] || (whole && m.see && matOf(next) === matOf(c) && shapeOf(next) === BLOCK && ["glass", "leaves"].includes(m.id)))) return;
      const u = (axis + 1) % 3, v = (axis + 2) % 3, order = s > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 1], [1, 1], [1, 0], [0, 0]], pts = [], uvs = [], lights = [];
      for (const [i, j] of order) {
        const p = [0, 0, 0]; p[axis] = edge; p[u] = b[u + (i ? 3 : 0)]; p[v] = b[v + (j ? 3 : 0)]; pts.push([x + p[0], y + p[1], z + p[2]]);
        const lift = (m.id === "turf" || m.id === "sand") && shape === HALF && axis !== 1 ? 0.5 : m.light && axis !== 1 && (c >> 11) & 1 ? -0.2 : 0; let uv = axis === 0 ? [s > 0 ? 1 - p[2] : p[2], p[1] + lift] : axis === 1 ? [p[0], 1 - p[2]] : [s > 0 ? p[0] : 1 - p[0], p[1] + lift];
        if (one === undefined && LOOSE.has(m.id)) { const k = spun(x, y, z); if (axis === 1 || m.id !== "turf") for (let q = 0; q < (shape === BLOCK || axis === 1 ? k : 0); q++) uv = [uv[1], 1 - uv[0]]; else if (k & 1) uv = [1 - uv[0], uv[1]]; }
        uvs.push(uv);
        if (!whole || m.glow || one !== undefined) { const out = flush && whole ? flat(lit("sky", x + d[0], y + d[1], z + d[2]), 15) : here, on = flush && !whole && one === undefined ? flat(Math.max(here[0] * 15, lit("sky", x + d[0], y + d[1], z + d[2])), Math.max(here[1] * 15, lit("lamp", x + d[0], y + d[1], z + d[2]))) : out; lights.push([on[0], m.glow ? 1.6 : on[1], m.glow ? 1 : axis === 1 && s < 0 ? 0.75 : p[1] < 0.02 && SHUT[get(x, y - 1, z)] ? 0.8 : 1]); continue; }
        // The four cells that meet at this corner, just outside the face.
        const du = [0, 0, 0], dv = [0, 0, 0]; du[u] = i ? 1 : -1; dv[v] = j ? 1 : -1; const P = [x + d[0], y + d[1], z + d[2]], A = [P[0] + du[0], P[1] + du[1], P[2] + du[2]], B = [P[0] + dv[0], P[1] + dv[1], P[2] + dv[2]], C = [A[0] + dv[0], A[1] + dv[1], A[2] + dv[2]], a = SHUT[get(...A)], e = SHUT[get(...B)], q = a && e ? 1 : SHUT[get(...C)];
        let sky = lit("sky", ...P), lamp = lit("lamp", ...P), n = 1; if (!a) { sky += lit("sky", ...A); lamp += lit("lamp", ...A); n++; } if (!e) { sky += lit("sky", ...B); lamp += lit("lamp", ...B); n++; } if (!q && !(a && e)) { sky += lit("sky", ...C); lamp += lit("lamp", ...C); n++; }
        lights.push([sky / n / 15, lamp / n / 15, SHADE[3 - a - e - q]]);
      }
      if (m.id === "turf" && axis === 1 && one === undefined) lights.forEach((l, i) => { l[2] *= meadow(pts[i][0], pts[i][2]); });
      face(solid, pts, d, tile ?? tileOf(axis, s), uvs, lights);
    };
    if (m.id === "leaves" && one === undefined) { // the outside of a tree isn't made of boxes: sprays stick out of it every way
      let open = 0; for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (matOf(get(x + a, y + b, z + d)) !== M.leaves && !SHUT[get(x + a, y + b, z + d)]) open++;
      if (open) { const a = chance(x, z + y * 7, 63) * Math.PI, pine = pineAt(get, x, y, z), r = pine ? 0.86 : 0.8, cx = x + 0.5 + (chance(x, z, 64 + y) - 0.5) * 0.3, cz = z + 0.5 + (chance(z, x, 65 + y) - 0.5) * 0.3, y0 = y + 0.5 - r, top = [here[0], here[1], 1.05], low = [here[0], here[1], 0.62];
        for (const w of [0, Math.PI / 2]) { const dx = Math.cos(a + w) * r, dz = Math.sin(a + w) * r, A = [cx - dx, y0, cz - dz], B = [cx + dx, y0, cz + dz], C = [B[0], y0 + r * 2, B[2]], D = [A[0], y0 + r * 2, A[2]], L = [low, low, top, top], t = pine ? NEEDLES : SPRAY; face(solid, [A, B, C, D], [0, 1, 0], t, [[0, 0], [1, 0], [1, 1], [0, 1]], L); face(solid, [B, A, D, C], [0, 1, 0], t, [[0, 0], [1, 0], [1, 1], [0, 1]], L); } }
    }
    if (m.id === "turf" && one === undefined) { // where the ground steps down, the grass grows over the edge of it
      const half = shape === HALF, up = get(x, y + 1, z), T = y + (half ? 0.5 : 1); if (!SHUT[up] && !boxesOf(up).length) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b], i) => {
        const next = get(x + a, y, z + b); if (!(half ? !boxesOf(next).length : !SHUT[next]) || matOf(next) === M.leaves || chance(x * 5 + i, z * 3 + y, 66) < 0.18) return;
        const X = x + 0.5 + a * 0.485, Z = z + 0.5 + b * 0.485, A = [X - b * 0.5, T - 0.03, Z - a * 0.5], B = [X + b * 0.5, T - 0.03, Z + a * 0.5], tall = 0.24 + chance(x, z, 67 + i) * 0.22, g = meadow(x + 0.5, z + 0.5), sun = flat(lit("sky", x, y + 1, z), lit("lamp", x, y + 1, z), g), deep = [sun[0], sun[1], g * 0.9], C = [B[0] + a * 0.07, T + tall, B[2] + b * 0.07], D = [A[0] + a * 0.07, T + tall, A[2] + b * 0.07], uv = [[0, 0], [1, 0], [1, 0.72], [0, 0.72]], L = [deep, deep, sun, sun];
        face(solid, [A, B, C, D], [0, 1, 0], TUFT, uv, L); face(solid, [B, A, D, C], [0, 1, 0], TUFT, uv, L); }); }
    if (shape === SLOPE && whole === false && m.shapes) {
      const t = turnOf(c), spin = (p) => { let [a, b, d] = p; for (let i = 0; i < t; i++) [a, d] = [d, 1 - a]; return [x + a, y + b, z + d]; }, way = (n) => { let [a, b, d] = n; for (let i = 0; i < t; i++) [a, d] = [d, -a]; return [a, b, d]; }, L = Array(4).fill(here), tile = m.tiles[0], r = Math.SQRT1_2;
      const back = way([0, 0, -1]), left = way([-1, 0, 0]), right = way([1, 0, 0]), hid = (d) => one === undefined && SHUT[get(x + d[0], y + d[1], z + d[2])];
      face(solid, [[0, 0, 1], [1, 0, 1], [1, 1, 0], [0, 1, 0]].map(spin), way([0, r, r]), tile, [[0, 0], [1, 0], [1, 1], [0, 1]], L);
      if (!hid(right)) face(solid, [[1, 0, 1], [1, 0, 0], [1, 1, 0]].map(spin), right, m.tiles[1], [[0, 0], [1, 0], [1, 1]], L);
      if (!hid(left)) face(solid, [[0, 0, 0], [0, 0, 1], [0, 1, 0]].map(spin), left, m.tiles[1], [[0, 0], [1, 0], [0, 1]], L);
      if (!hid(back)) face(solid, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]].map(spin), back, m.tiles[1], [[0, 0], [1, 0], [1, 1], [0, 1]], L);
      if (!hid([0, -1, 0])) face(solid, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]].map(spin), [0, -1, 0], tile, [[0, 0], [1, 0], [1, 1], [0, 1]], L);
      continue;
    }
    if (m.id === "bed") { drawnOf(c).forEach((b, i) => { for (let axis = 0; axis < 3; axis++) for (const s of [1, -1]) side(b, axis, s, i ? 70 : undefined); }); continue; }
    for (const b of drawnOf(c)) for (let axis = 0; axis < 3; axis++) { side(b, axis, 1); side(b, axis, -1); }
  }
  return { solid, water };
}
/** Leaves on a tree that goes to a point: the trunk goes on up a long way inside them. */
const pineAt = (get, x, y, z) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (matOf(get(x + a, y, z + b)) === M.log && matOf(get(x + a, y - 1, z + b)) === M.log) { let up = 0, down = 0; while (up < 9 && matOf(get(x + a, y + up, z + b)) === M.log) up++; while (down < 9 && matOf(get(x + a, y - down, z + b)) === M.log) down++; const ring = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let low = 0; for (let k = 0; k < down; k++) if (ring.some(([p, q]) => matOf(get(x + a + p, y - k, z + b + q)) === M.leaves)) low++; return low + up >= 5; } return false; };
const grownHalf = (c) => ((c >> 12) & 1) && shapeOf(c) === HALF;
