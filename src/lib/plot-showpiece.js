// What goes up in Creative before you go in: a great house over the pond, a bridge to it, a balloon, and a very large sheep.
// Gives { x, y, z, c, when } for every block, in the order they're laid. No drawing, no React.
import { HALF, M, POST, SLOPE, THIN, cell, chance } from "./plot-land.js";

const { abs, floor, hypot, max, min } = Math;
const X = 61, Z = 43, WIDE = 37, DEEP = 23, FLOOR = 21; // its near left corner's at X, Z + DEEP

/** `ground(x, z)` is the top of the land there, and `mat(x, y, z)` what's in a cell. */
export function showpiece(ground, mat) {
  const all = new Map();
  let from = 0, pace = 0.42; // seconds at which this part starts, and to each course of blocks
  const put = (x, y, z, c, late = 0) => all.set(`${x},${y},${z}`, { x, y, z, c, when: from + max(0, y - base) * pace + late + chance(x, z, y) * 0.35 });
  let base = FLOOR - 3;
  const box = (x0, x1, y0, y1, z0, z1, what, late) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const c = typeof what === "function" ? what(x, y, z) : what; if (c !== null) put(x, y, z, c, late); } };
  const stone = (x, y, z) => cell(chance(x, z, y + 90) < 0.16 ? M.stone : M.walling);

  // The ground it stands on, with the trees out of the way.
  for (let x = X - 1; x <= X + WIDE; x++) for (let z = Z - 1; z <= Z + DEEP; z++) {
    for (let y = FLOOR; y < 46; y++) if (mat(x, y, z)) put(x, y, z, 0, -99);
    const low = min(ground(x, z), FLOOR), edge = x < X || z < Z || x === X + WIDE || z === Z + DEEP;
    for (let y = floor(low) - 1; y < FLOOR; y++) put(x, y, z, edge ? stone(x, y, z) : cell(y === FLOOR - 1 ? M.gravel : M.stone));
  }
  // The walls round it, with a walk along the top.
  const wall = (x0, x1, z0, z1, along) => { box(x0, x1, FLOOR, FLOOR + 6, z0, z1, (x, y, z) => ((along ? x : z) % 6 === 3 && y === FLOOR + 3 ? cell(M.glass) : stone(x, y, z)), 0.6); box(x0, x1, FLOOR + 7, FLOOR + 7, z0, z1, (x, y, z) => ((along ? x : z) % 2 ? cell(M.walling) : null), 0.6); };
  wall(X + 5, X + WIDE - 6, Z + DEEP - 2, Z + DEEP - 1, true); wall(X + 5, X + WIDE - 6, Z, Z + 1, true); wall(X, X + 1, Z + 5, Z + DEEP - 6, false); wall(X + WIDE - 2, X + WIDE - 1, Z + 5, Z + DEEP - 6, false);
  // Four round towers with pointed roofs.
  const round = (cx, cz, r, y0, tall, roof, late) => {
    for (let y = y0; y < y0 + tall; y++) for (let x = floor(cx - r); x <= cx + r; x++) for (let z = floor(cz - r); z <= cz + r; z++) { const d = hypot(x - cx, z - cz); if (d > r) continue; const slit = (x === cx || z === cz) && (y - y0) % 5 === 3 && d > r - 1.2; put(x, y, z, d > r - 1.3 ? (slit ? cell(M.lamp) : y === y0 + tall - 2 ? cell(M.brick) : stone(x, y, z)) : 0, late); }
    for (let k = 0; k < roof; k++) { const w = (r + 1) * (1 - k / roof); for (let x = floor(cx - w); x <= cx + w; x++) for (let z = floor(cz - w); z <= cz + w; z++) if (hypot(x - cx, z - cz) <= w) put(x, y0 + tall + k, z, cell(M.slate), late + 0.5); }
    put(cx, y0 + tall + roof, cz, cell(M.log, POST), late + 1); put(cx, y0 + tall + roof + 1, cz, cell(M.log, POST), late + 1); put(cx + 1, y0 + tall + roof + 1, cz, cell(M.wool, THIN), late + 1.2); put(cx + 2, y0 + tall + roof + 1, cz, cell(M.wool, THIN), late + 1.2);
  };
  for (const [a, b, n] of [[3, DEEP - 4, 0], [WIDE - 4, DEEP - 4, 1], [3, 3, 2], [WIDE - 4, 3, 3]]) round(X + a, Z + b, 3.6, FLOOR, 14, 8, 0.8 + n * 0.5);
  // The gate, with a tower each side of it.
  const G = X + 18, F = Z + DEEP - 1; base = FLOOR - 1;
  box(G - 5, G + 5, FLOOR, FLOOR + 11, F - 3, F + 1, (x, y, z) => { const a = abs(x - G), y1 = y - FLOOR; if (a < 2 && y1 < (a ? 4 : 5)) return z === F - 3 ? cell(M.lamp) : 0; if (a < 3 && y1 > 7) return null; if (a > 2 && a < 5 && z > F - 3 && z < F + 1) return 0; return a === 4 && z === F + 1 && y1 % 4 === 2 ? cell(M.lamp) : y1 === 7 ? cell(M.brick) : stone(x, y, z); }, 1.2);
  box(G - 5, G + 5, FLOOR + 12, FLOOR + 12, F - 3, F + 1, (x, y, z) => (abs(x - G) > 2 && (x + z) % 2 ? cell(M.walling) : null), 1.4);
  // The hall: timber and whitewash, tall windows, and a long slate roof.
  const h0 = X + 6, h1 = X + 30, k0 = Z + 4, k1 = Z + 14, EAVES = FLOOR + 13;
  box(h0, h1, FLOOR, EAVES, k0, k1, (x, y, z) => {
    const y1 = y - FLOOR, side = z === k0 || z === k1, end = x === h0 || x === h1; if (!side && !end) return y1 ? 0 : cell(M.boards);
    const n = side ? x - h0 : z - k0; if ((side && end) || n % 4 === 0 || y1 === 0 || y1 === 6 || y1 === 13) return cell(M.log);
    return (y1 < 6 ? y1 > 1 : y1 > 7) && n % 4 !== 0 && (n % 4 === 2 || y1 > 7) ? cell(M.glass) : cell(M.whitewash);
  }, 1.4);
  for (let x = h0 + 3; x < h1; x += 5) for (const y of [2, 9]) for (const z of [k0 + 2, k1 - 1]) put(x, FLOOR + y, z, cell(M.lamp), 2);
  for (let k = 0; k <= 6; k++) for (let x = h0 - 1; x <= h1 + 1; x++) {
    const a = k0 - 1 + k, b = k1 + 1 - k; if (a > b) break; const gable = x === h0 || x === h1;
    if (a === b) put(x, EAVES + 1 + k, a, cell(M.slate, HALF), 2); else { put(x, EAVES + 1 + k, a, cell(M.slate, SLOPE, 2), 2); put(x, EAVES + 1 + k, b, cell(M.slate, SLOPE, 0), 2); if (gable) for (let z = a + 1; z < b; z++) put(x, EAVES + 1 + k, z, cell(z === (a + b) / 2 && k > 0 && k < 4 ? M.glass : M.whitewash), 2); }
  }
  for (const x of [h0 + 5, h1 - 5]) box(x, x + 1, EAVES + 4, EAVES + 9, k0 + 2, k0 + 3, cell(M.brick), 2.2);
  // And the tall tower behind everything.
  round(X + 27, Z + 7, 4.4, FLOOR, 17, 7, 0.4);
  // The way down to the water, and the bridge.
  base = 0; from = 9.4; pace = 0;
  for (let z = F + 2, n = 0; z <= 92; z++, n++) {
    const rise = 17 + Math.round(2.4 * (1 - ((z - 81) / 9) ** 2)), y = z < 71 ? max(rise, FLOOR - 1 - floor(n * 0.75)) : max(16, rise), late = n * 0.085, land = ground(G, z);
    for (let x = G - 2; x <= G + 2; x++) { const rail = abs(x - G) === 2; put(x, y, z, cell(rail ? M.walling : M.boards), late); if (rail) put(x, y + 1, z, z % 5 === 0 ? cell(M.walling) : cell(M.log, HALF), late + 0.2); if (rail && z % 5 === 0) put(x, y + 2, z, cell(M.lamp), late + 0.35); if (land >= y - 1 && land <= y + 4) for (let a = y + 1; a <= y + 4; a++) if (!(rail && a <= y + 2) && mat(x, a, z)) put(x, a, z, 0, late); if (z < 71 || z % 5 === 0) for (let d = floor(min(land, y)) - 1; d < y; d++) put(x, d, z, stone(x, d, z), late); }
  }
  // Up, up.
  from = 11.6; const [bx, by, bz] = [57, 37, 71]; base = by - 9; pace = 0.14;
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) for (let c = -6; c <= 6; c++) { const pinch = b < 0 ? 1 - (-b / 6) * 0.38 : 1, d = hypot(a / pinch, b, c / pinch); if (d > 5.9 || d < 4.7) continue; const slice = floor(((Math.atan2(c, a) + Math.PI) / Math.PI) * 5); put(bx + a, by + b, bz + c, cell(abs(b) < 1 ? M.brick : slice % 2 ? M.slate : M.wool)); }
  for (const a of [-1, 1]) for (const c of [-1, 1]) for (let b = -7; b > -9; b--) put(bx + a, by + b, bz + c, cell(M.log, POST));
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { put(bx + a, by - 10, bz + c, cell(M.boards)); if (a || c) put(bx + a, by - 9, bz + c, cell(M.boards, HALF)); } put(bx, by - 7, bz, cell(M.lamp));
  // Nobody knows why it's a sheep.
  from = 13.6; const [sx, sz] = [103, 74], sy = floor(ground(sx, sz)); base = sy - 1; pace = 0.16;
  for (const [a, c] of [[-3, -2], [-3, 2], [3, -2], [3, 2]]) box(sx + a, sx + a + 1, sy - 2, sy + 3, sz + c, sz + c, cell(M.slate));
  for (let a = -6; a <= 6; a++) for (let b = 0; b <= 8; b++) for (let c = -4; c <= 4; c++) if (hypot(a / 5.9, (b - 4) / 4.4, c / 4.1) < 1 + (chance(a, c, b) - 0.5) * 0.12) put(sx + a, sy + 4 + b, sz + c, cell(M.wool));
  box(sx - 9, sx - 5, sy + 8, sy + 12, sz - 2, sz + 2, cell(M.slate), 0.4); box(sx - 8, sx - 5, sy + 13, sy + 13, sz - 2, sz + 2, cell(M.wool), 0.4);
  for (const c of [-3, 3]) box(sx - 7, sx - 6, sy + 11, sy + 11, sz + c, sz + c, cell(M.slate), 0.6);
  for (const c of [-1, 1]) put(sx - 9, sy + 11, sz + c, cell(M.lamp), 0.8); put(sx - 8, sy + 11, sz + 2, cell(M.lamp), 0.8);
  return [...all.values()].sort((a, b) => a.when - b.when);
}
