// What's under the ground in Survival and Creative: caves, ore, an old mine, and the hall at the bottom of it all. The top's the
// same valley as ever. The same number always gives the same ground, since only what's been changed is saved. No drawing, no React.
import { dugUnder } from "./plot-beyond.js";
import { BURIED, EDGE, GATE, HALF, HOUSE, LAST, M, N, POST, THIN, at, bankOf, cell, chance, matOf, newLand, noise, shore } from "./plot-land.js";
const { PI, abs, cos, floor, hypot, max, min, sin } = Math;
const GROUND = new Set([M.stone, M.earth, M.gravel, M.sand, M.clay, M.turf]);

/** Ground for a number: { cells, chests, hall }. `chests` are what's in the ones down there already, by cell. */
export function deepLand(seed) {
  const cells = newLand(), chests = {}, r = (i, k) => chance(i, k, 400 + (seed % 9973));
  const inside = (x, z, by = 1) => x >= EDGE + by && x <= LAST - by && z >= EDGE + by && z <= LAST - by, top = (x, z) => { for (let y = 40; y > 0; y--) if (GROUND.has(matOf(cells[at(x, y, z)]))) return y; return 1; };
  // Nothing opens under the house, the gate, the water or a tree.
  const tops = new Uint8Array(N * N), rooted = new Uint8Array(N * N);
  for (let z = EDGE; z <= LAST; z++) for (let x = EDGE; x <= LAST; x++) { tops[z * N + x] = top(x, z); if (matOf(cells[at(x, tops[z * N + x] + 1, z)]) === M.log) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) rooted[(z + b) * N + x + a] = 1; }
  const may = (x, y, z, open) => {
    if (y < 2 || !inside(x, z) || !GROUND.has(matOf(cells[at(x, y, z)])) || BURIED.has(at(x, y, z))) return false;
    if (shore(x + 0.5, z + 0.5) < 4 && y > 8) return false;
    if (hypot(x - HOUSE.x - 5, z - HOUSE.z - 3) < 9 && y > 13) return false;
    return y <= tops[z * N + x] - (open && !rooted[z * N + x] && (abs(x - GATE) > 9 || z < 60) ? -1 : 4);
  };
  const hollow = (x, y, z, wide, open) => {
    for (let a = floor(x - wide); a <= x + wide; a++) for (let b = floor(y - wide); b <= y + wide; b++) for (let c = floor(z - wide); c <= z + wide; c++) if (hypot(a + 0.5 - x, (b + 0.5 - y) * 1.25, c + 0.5 - z) < wide + (noise(a / 2, c / 2 + b, 420) - 0.5) * 0.9 && may(a, b, c, open)) cells[at(a, b, c)] = 0;
  };
  // Ore first, so the caves cut through it and it shows in their walls.
  const seam = (what, many, low, high, size, k) => { for (let i = 0; i < many; i++) { let [x, y, z] = [EDGE + 1 + r(i, k) * 78, low + r(i, k + 1) * (high - low), EDGE + 1 + r(i, k + 2) * 78]; for (let j = 0; j < size + r(i, k + 3) * size; j++) { const X = floor(x), Y = floor(y), Z = floor(z); if (Y > 0 && inside(X, Z, 0) && matOf(cells[at(X, Y, Z)]) === M.stone && !bankOf(cells[at(X, Y, Z)])) cells[at(X, Y, Z)] = what; const way = floor(r(i * 31 + j, k + 4) * 6); if (way < 2) x += way ? 1 : -1; else if (way < 4) z += way === 2 ? 1 : -1; else y += way === 4 ? 1 : -1; } } };
  seam(M.gravel, 26, 3, 18, 9, 1); seam(M.coalore, 150, 3, 27, 5, 10); seam(M.ironore, 105, 2, 17, 4, 20); seam(M.moonore, 26, 1, 6, 3, 30);
  // Caves: long bends, some of which come up into the daylight.
  const mouths = [];
  for (let i = 0; i < 19; i++) {
    const out = i < 6; let x = EDGE + 5 + r(i, 50) * 70, z = EDGE + 5 + r(i, 51) * 70, y = 4 + r(i, 52) * 11, way = r(i, 53) * PI * 2, dip = 0;
    if (out) for (let t = 0; t < 60; t++) { const X = EDGE + 6 + floor(r(i * 97 + t, 54) * 68), Z = EDGE + 6 + floor(r(i * 97 + t, 55) * 68); if (rooted[Z * N + X] || tops[Z * N + X] < 16 || shore(X, Z) < 7 || abs(X - GATE) < 7 || hypot(X - HOUSE.x - 5, Z - HOUSE.z - 3) < 14 || mouths.some(([a, b]) => hypot(a - X, b - Z) < 16)) continue; x = X + 0.5; z = Z + 0.5; y = tops[Z * N + X] + 1; dip = -0.55; mouths.push([X, Z]); break; }
    const long = 55 + floor(r(i, 56) * 50);
    for (let s = 0; s < long; s++) {
      hollow(x, y, z, (out && s < 9 ? 1.75 : 1.5) + noise(s / 7, i, 421) * 1.5, out && s < 14);
      if (s % 23 === 22) hollow(x, y, z, 3 + r(i * 7 + s, 57) * 1.6, false); // a room now and then
      way += (noise(s / 5, i * 3, 422) - 0.5) * 0.85; dip += (noise(s / 6, i * 5, 423) - 0.5) * 0.3 - (y < 4 ? -0.12 : y > 15 && !(out && s < 14) ? 0.1 : 0); dip = max(-0.6, min(0.5, dip));
      if (!inside(floor(x), floor(z), 5)) way = Math.atan2(64 - z, 64 - x);
      x += cos(way) * 0.95; z += sin(way) * 0.95; y = max(3, y + dip * 0.9);
    }
  }
  // The old mine: two long workings that cross, propped with logs, with whatever was left behind.
  const mine = { x: 40 + floor(r(1, 60) * 14), z: 36 + floor(r(1, 61) * 10), y: 8 }, dug = (x, y, z, c = 0) => { if (inside(x, z) && y > 1 && !BURIED.has(at(x, y, z)) && matOf(cells[at(x, y, z)]) !== M.water && y < tops[z * N + x] - 2) cells[at(x, y, z)] = c; };
  for (let k = -17; k <= 17; k++) for (const [along, X, Z] of [[true, mine.x + k, mine.z], [false, mine.x, mine.z + k]]) {
    for (let b = -1; b <= 1; b++) { const x = X + (along ? 0 : b), z = Z + (along ? b : 0); for (let y = 0; y < 3; y++) dug(x, mine.y + y, z); if (r(k * 9 + b, 62 + along) < 0.75) dug(x, mine.y - 1, z, M.boards); else if (!cells[at(x, mine.y - 1, z)]) dug(x, mine.y - 1, z, M.stone); if (r(k * 5 + b, 64 + along) > 0.94) dug(x, mine.y + 2, z, M.web); }
    if (k % 5 === 0 && k) { for (const b of [-1, 1]) for (let y = 0; y < 2; y++) dug(X + (along ? 0 : b), mine.y + y, Z + (along ? b : 0), cell(M.log, POST)); for (let b = -1; b <= 1; b++) dug(X + (along ? 0 : b), mine.y + 2, Z + (along ? b : 0), cell(M.boards, HALF, 0, 1)); }
  }
  { let [x, z, y] = [mine.x + 17, mine.z, mine.y]; if (!inside(x, z, 3)) x = LAST - 4; const high = tops[z * N + x]; for (y = mine.y; y <= high + 1; y++) if (!BURIED.has(at(x, y, z)) && inside(x, z)) { cells[at(x, y, z)] = cell(M.ladder, 0, 1); if (!cells[at(x - 1, y, z)] || y > high - 2) cells[at(x - 1, y, z)] = y > high ? cell(M.boards, POST) : M.boards; } mine.shaft = [x, high + 1, z]; }
  const chest = (x, y, z, have) => { if (!inside(x, z)) return; cells[at(x, y, z)] = cell(M.chest); if (!cells[at(x, y - 1, z)]) cells[at(x, y - 1, z)] = M.boards; chests[at(x, y, z)] = have; };
  chest(mine.x - 16, mine.y, mine.z + 1, { iron: 3, bread: 2, torch: 6, coal: 5 }); chest(mine.x + 1, mine.y, mine.z + 16, { "iron-pick": 1, thread: 4, apple: 3 }); chest(mine.x - 1, mine.y, max(EDGE + 2, mine.z - 11), { moon: 1, arrow: 12, powder: 3 });
  // The hall. Something's been down here a long time.
  const hall = { x: 78 + floor(r(2, 60) * 10), z: 34 + floor(r(2, 61) * 10), y: 2 };
  for (let a = -7; a <= 7; a++) for (let c = -7; c <= 7; c++) { const x = hall.x + a, z = hall.z + c, edge = max(abs(a), abs(c)); if (!inside(x, z, 0)) continue; for (let y = 0; y < 7; y++) { const i = at(x, hall.y + y, z); if (edge === 7 || y === 6) { if (matOf(cells[i]) !== M.water) cells[i] = M.walling; } else cells[i] = 0; } cells[at(x, 1, z)] = edge < 7 && (abs(a) === 5 || abs(c) === 5) && (a + c) % 3 === 0 ? M.ember : M.slate; if (abs(a) === 4 && abs(c) === 4) for (let y = 0; y < 6; y++) cells[at(x, hall.y + y, z)] = y === 3 ? M.moonore : M.walling; }
  for (let y = 0; y < 3; y++) for (const b of [-1, 0]) cells[at(hall.x - 7, hall.y + y, hall.z + b)] = cell(M.boards, THIN, 1);
  { let [x, z] = [hall.x - 8, hall.z]; for (let s = 0; s < 40; s++) { hollow(x + 0.5, 3.4, z + 0.5, 1.7, false); x -= 1; z += noise(s / 6, 5, 424) > 0.5 ? 1 : 0; if (!inside(x, z, 3)) break; } }
  chest(hall.x + 6, hall.y, hall.z, { moon: 4, iron: 6, pie: 2 });
  // Hot rock along the bottom, webs in the dark, and mushrooms where it's damp.
  for (let z = EDGE + 1; z < LAST; z++) for (let x = EDGE + 1; x < LAST; x++) for (let y = 2; y < 16; y++) {
    if (cells[at(x, y, z)] || y >= tops[z * N + x] - 2) continue; const below = cells[at(x, y - 1, z)], n = chance(x * 3 + y, z * 5 + seed % 97, 425);
    if (!below || matOf(below) !== M.stone) continue;
    if (y < 5 && noise(x / 4, z / 4, 426) > 0.76 && (abs(x - hall.x) > 9 || abs(z - hall.z) > 9)) cells[at(x, y - 1, z)] = M.ember; else if (n < 0.02) cells[at(x, y, z)] = M.mushroom; else if (n > 0.991) cells[at(x, y, z)] = M.web;
  }
  // Berry bushes about the field, and nothing left hanging where a cave came up.
  for (let i = 0; i < 26; i++) { const x = EDGE + 3 + floor(r(i, 70) * 74), z = EDGE + 3 + floor(r(i, 71) * 74), y = tops[z * N + x]; if (cells[at(x, y, z)] === M.turf && [0, M.grass, M.daisies].includes(matOf(cells[at(x, y + 1, z)])) && !bankOf(cells[at(x, y, z)])) cells[at(x, y + 1, z)] = cell(M.bush, 2); }
  for (let z = EDGE; z <= LAST; z++) for (let x = EDGE; x <= LAST; x++) for (let y = 2; y < 42; y++) { const c = cells[at(x, y, z)], m = matOf(c); if (([M.grass, M.daisies, M.bush].includes(m) || bankOf(c)) && !cells[at(x, y - 1, z)]) cells[at(x, y, z)] = 0; }
  dugUnder(cells, seed); // and under what used to be outside the wall
  return { cells, chests, hall, mine, mouths };
}
