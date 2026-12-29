// Hill Farms in the evening: the ground they cut for it, what's beyond the hay, who came to watch, and the slate the score's chalked on.
import { Light } from "./night-drive-light.js";
import { head, LOOKS } from "./sports-ground-athletes.js";
import { limb, speck } from "./sports-ground-people.js";
import { BASE, BASES, batting, FENCE, TALL } from "./sports-ground-baseball.js";
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
const near = (x, z, [ax, az], [bx, bz]) => { const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)); return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); };
/** Noise with no corners in it, for the edges of the dirt and the lie of the grass. */
const soft = (x, y, k) => { const [i, j] = [Math.floor(x), Math.floor(y)]; const [a, b] = [x - i, y - j]; const [u, v] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b)]; const at = (p, q) => speck(p + k * 911, q); return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v); };
const POOLS = [[-3.4, 5.6, 1.1], [9.4, 11.4, 1.3], [-10.6, 15.4, 1.2], [4.6, 27.6, 1.5], [-20, 24, 2], [15, 33, 2.2], [2.4, -2.6, 0.7]];
const LIGHTS = [[0, 2, 0.5, 160], [0, 16, 0.55, 420], [-19, 33, 0.4, 330], [19, 33, 0.4, 330], [0, 41, 0.22, 260]];

/** How bright the ground is at a place, in metres from home. */
export function earth(x, z, evening) {
  const r = Math.hypot(x, z);
  const grain = speck(Math.floor(x * 12), Math.floor(z * 12)) - 0.5;
  const rough = soft(x * 0.8, z * 0.8, 1);
  let v;
  if (r > FENCE + 0.6) v = 0.12 + soft(x * 1.6, z * 0.35, 5) * 0.09; // the rest of the hay, still standing
  else {
    // Mown up and down by the tractor, with what the baler missed lying in it.
    v = 0.185 + (Math.floor((x + z * 0.38 + 200 + Math.sin(z * 0.2) * 0.4) / 4.4) % 2) * 0.034 + (rough - 0.5) * 0.05;
    if (speck(Math.floor(x * 7) + 311, Math.floor(z * 4) + 97) > 0.985) v += 0.13;
    const path = Math.min(...[0, 1, 2, 3].map((i) => near(x, z, BASES[i], BASES[(i + 1) % 4])));
    const skin = Math.hypot(x, z - 12.7);
    const ragged = (soft(x * 1.7, z * 1.7, 2) - 0.5) * 0.7;
    const dirt = Math.max(1.45 - path, z > 9 ? Math.min(skin - 14.6, 17.8 - skin, (z + 1.1 - Math.abs(x)) * 0.7) : -9, 3.7 - r, 2.1 - Math.hypot(x, z - 12)) + ragged;
    if (dirt > 0) {
      v = 0.4 + (soft(x * 2.4, z * 2.4, 3) - 0.5) * 0.11 - (dirt < 0.16 ? 0.09 : 0);
      if (soft(x * 6, z * 6, 4) > 0.8) v -= 0.07; // boots
      if (path < 0.42 && r > 4) v += 0.045; // where everybody runs
      if (r < 1.9 && Math.abs(Math.abs(x) - 0.95) < 0.4) v -= 0.08 * soft(x * 7, z * 7, 6); // where they've dug their feet in
      v -= 0.08 * clamp(1.3 - Math.hypot(x / 0.55, (z - 11.2) / 0.75) + (soft(x * 6, z * 6, 8) - 0.5) * 0.6); // and where the pitcher comes down
    }
    const line = 0.05 + r * 0.0022;
    const chalk = speck(Math.floor(x * 14), Math.floor(z * 14)) > 0.1;
    if (z > 1 && Math.abs(Math.abs(x) - z) < line * 1.4 && chalk) v = 0.9 - rough * 0.12;
    const [bx, bz] = [Math.abs(Math.abs(x) - 1.05), Math.abs(z)];
    if ((Math.abs(bx - 0.6) < 0.045 && bz < 0.95) || (Math.abs(bz - 0.92) < 0.05 && bx < 0.62)) v = speck(Math.floor(x * 24), Math.floor(z * 24)) > 0.14 ? 0.86 : 0.5;
    if (Math.abs(x) < 0.24 && z > -0.42 && z < 0.1 && Math.abs(x) < 0.24 + Math.min(0, z + 0.2) * 1.1) v = Math.abs(x) > 0.215 || z > 0.07 ? 0.7 : 1;
    if (Math.abs(x) < 0.32 && Math.abs(z - 12) < 0.09) v = 0.95;
  }
  let light = 0.62;
  for (const [lx, lz, much, wide] of LIGHTS) light += much * Math.exp(-((x - lx) ** 2 + (z - lz) ** 2) / wide);
  v = (v + grain * 0.045) * light;
  if (evening === "rain") {
    v *= 0.82;
    for (const [px, pz, size] of POOLS) {
      const off = Math.hypot(x - px, (z - pz) * 1.5);
      if (off > size + 0.4) continue;
      const d = off + (soft(x * 2, z * 2, 7) - 0.5) * 0.7;
      if (d < size) v = d > size - 0.12 ? 0.12 : 0.13 + (soft(x * 0.9, z * 5, 8) > 0.66 ? 0.5 : 0.07);
    }
  }
  return v;
}
const [CELL, LEFT, NEAR, ACROSS, DEEP] = [12, 60, 12, 1440, 1000];
const fields = new Map();
export function ground(evening) {
  if (!fields.has(evening)) {
    const list = new Float32Array(ACROSS * DEEP);
    for (let j = 0; j < DEEP; j += 1) for (let i = 0; i < ACROSS; i += 1) list[j * ACROSS + i] = earth((i + 0.5) / CELL - LEFT, (j + 0.5) / CELL - NEAR, evening);
    fields.set(evening, list);
  }
  return fields.get(evening);
}
export const lying = (grass, x, z) => { const [i, j] = [Math.floor((x + LEFT) * CELL), Math.floor((z + NEAR) * CELL)]; return i >= 0 && j >= 0 && i < ACROSS && j < DEEP ? grass[j * ACROSS + i] : 0.1; };

// What's beyond the hay, all the way round, as it looks from home.
export const [ROUND, OVER, SCALE] = [1500, 260, 640];
const skies = new Map();
function valley(evening, late) {
  const p = new Light(ROUND, OVER);
  const [wet, mist] = [evening === "rain", evening === "mist"];
  const floor = OVER;
  p.rect(0, 0, ROUND, OVER, (x, y) => (late ? 0.045 : 0.075) + (y / OVER) ** 2.4 * (late ? 0.1 : mist ? 0.24 : 0.34) + speck(x, y) * 0.012);
  if (!mist) for (let i = 0; i < (wet ? 40 : late ? 330 : 90); i += 1) p.set(speck(i, 1) * ROUND, speck(i, 2) * (OVER - 70), 0.3 + speck(i, 3) * 0.6);
  // The same moon in the same place all evening, so it doesn't come up twice as one sky turns into the other.
  if (evening === "clear") { p.glow(850, 142, 46, 0.2); for (let y = -12; y <= 12; y += 1) for (let x = -12; x <= 12; x += 1) if (Math.hypot(x, y) < 11.3 && Math.hypot(x - 5.5, y + 3) > 9.6) p.set(850 + x, 142 + y, 0.94); }
  if (!late) for (let i = 0; i < 9; i += 1) { const [x, y, long] = [speck(i, 21) * ROUND, 120 + speck(i, 22) * 70, 90 + speck(i, 23) * 150]; for (let k = 0; k < long; k += 1) for (let r = 0; r < Math.sin((k / long) * Math.PI) * 4; r += 1) p.add(x + k, y - r, 0.045); }
  const ridge = (x, low, tall, seed, long) => floor - low - (Math.sin(x / long + seed) * 0.6 + Math.sin((x / long) * 2.6 + seed * 2) * 0.3 + 0.5) * tall;
  for (const [low, tall, seed, long, tone] of [[34, 34, 1, 170, 0.15], [16, 22, 4, 120, 0.105]]) for (let x = 0; x < ROUND; x += 1) { const top = ridge(x, low, tall, seed, long) - speck(x, seed) * 1.5; p.rect(x, top, 1, floor - top, (c, r) => (late ? 0.65 : 1) * (tone + (r < top + 1 ? 0.03 : 0))); }
  // The mast, and the lit windows of people who didn't come.
  const mx = 560; const my = ridge(mx, 34, 34, 1, 170); for (const k of [-1, 1]) limb(p, mx + k * 5, my, mx, my - 62, 1, 0.3); for (let k = 1; k < 6; k += 1) p.rect(mx - 5 + k * 0.8, my - k * 10, 10 - k * 1.6, 1, 0.26);
  for (let i = 0; i < 16; i += 1) { const x = speck(i, 31) * ROUND; const y = ridge(x, 34, 34, 1, 170) + 6 + speck(i, 32) * 14; if (speck(i, 33) > (late ? 0.55 : 0.2)) { p.rect(x, y, 2, 2, 0.85); p.glow(x + 1, y + 1, 7, 0.16); } }
  // Trees along the lane.
  for (let i = 0; i < 74; i += 1) { const x = speck(i, 41) * ROUND; const h = 12 + speck(i, 42) * 24; const w = 6 + speck(i, 43) * 12; for (let k = 0; k < 9; k += 1) p.disc(x + (speck(i, 50 + k) - 0.5) * w * 1.6, floor - h * (0.45 + speck(i, 60 + k) * 0.55), w * (0.3 + speck(i, 70 + k) * 0.3), 0.07 + speck(i, 80 + k) * 0.03); p.rect(x - 1, floor - h * 0.5, 2, h * 0.5, 0.05); }
  return p.level;
}
export function sky(evening) {
  if (!skies.has(evening)) skies.set(evening, [valley(evening, false), valley(evening, true)]);
  return skies.get(evening);
}
export const createScene = (evening = "clear") => ({ evening, cheer: 0 });

const planks = (bx, m) => (c, r) => { const k = Math.floor((c - bx) / Math.max(2, m * 0.62)); return 0.21 + speck(k, 7) * 0.06 + speck(c, r >> 2) * 0.025 - ((c - bx) % Math.max(2, m * 0.62) < 1 && m > 5 ? 0.07 : 0); };
/** The barn, the mill beside it and the tractor with its lamps left on. */
export function yard(p, at, time) {
  const [bx, by, m, deep] = at(-20, 0, 70);
  if (deep > 1) {
    const box = (x, y, w, h, t) => p.rect(bx + x * m, by - (y + h) * m, w * m, h * m, t);
    p.glow(bx, by - 3 * m, 17 * m, 0.12);
    box(-8, 0, 16, 6.5, planks(bx - 8 * m, m));
    const roof = [[bx - 9 * m, by - 6.3 * m], [bx + 9 * m, by - 6.3 * m], [bx + 5.4 * m, by - 10.6 * m], [bx, by - 12.2 * m], [bx - 5.4 * m, by - 10.6 * m]];
    p.shape(roof, (c, r) => (r % 3 === 0 ? 0.1 : 0.14 + speck(c >> 2, r) * 0.02)); for (let i = 1; i < 4; i += 1) p.line(...roof[(i % 5)], ...roof[(i + 1) % 5], 0.34);
    p.line(...roof[1], ...roof[2], 0.34);
    // The doors are open, the lamps are on, and one of the cows would rather be indoors.
    box(-2.7, 0, 5.4, 5, 0.1); box(-2.4, 0, 4.8, 4.7, (c, r) => 0.94 - Math.abs(c - bx) / m * 0.05 - (r > by - 1.1 * m ? 0.12 : 0));
    box(-6.4, 0, 3.7, 5, (c, r) => 0.27 + (Math.abs((c - bx) / m + 4.55 + ((r - by) / m + 2.5) * 0.7) < 0.24 ? 0.13 : 0)); box(2.7, 0, 3.7, 5, (c, r) => 0.27 + (Math.abs((c - bx) / m - 4.55 - ((r - by) / m + 2.5) * 0.7) < 0.24 ? 0.13 : 0));
    box(0.5, 0, 1.7, 1.5, 0.12); box(1.6, 1.1, 1, 0.9, 0.12); box(1, 0.5, 0.6, 0.6, 0.85); box(-2.2, 0, 1.4, 1, 0.55);
    // The hayloft, with somebody's legs hanging out of it.
    box(-1.3, 7.7, 2.6, 2, 0.86); box(-1.1, 7.7, 1.2, 0.7, 0.5); box(0.2, 7.9, 0.6, 0.9, 0.12); p.disc(bx + 0.5 * m, by - 9.1 * m, Math.max(1, 0.28 * m), 0.3); const kick = time ? Math.sin(time / 26) * 0.25 : 0; box(0.2 + kick, 7, 0.22, 0.9, 0.12); box(0.6 - kick, 7, 0.22, 0.9, 0.12);
    limb(p, bx, by - 12.2 * m, bx, by - 14 * m, 1, 0.4); box(-0.9, 13.6, 1.8, 0.22, 0.4); box(0.2, 13.8, 0.7, 0.6, 0.4);
  }
  const [tx, ty, t, td] = at(-6.5, 0, 66);
  if (td > 1) { // the tractor
    const box = (x, y, w, h, v) => p.rect(tx + x * t, ty - (y + h) * t, w * t, h * t, v);
    box(-1.6, 0.9, 3, 1.1, 0.3); box(-1.7, 1.8, 1.4, 1.5, 0.12); box(-1.8, 3.2, 1.7, 0.2, 0.42); box(0.7, 2, 0.2, 1, 0.4); p.disc(tx - 1 * t, ty - 1 * t, 1 * t, 0.07); p.disc(tx - 1 * t, ty - 1 * t, 0.45 * t, 0.36); p.disc(tx + 1.2 * t, ty - 0.6 * t, 0.6 * t, 0.07);
    p.disc(tx + 1.6 * t, ty - 1.6 * t, Math.max(1.5, 0.24 * t), 1); p.glow(tx + 1.6 * t, ty - 1.6 * t, 4 * t, 0.36);
  }
  const [wx, wy, w, wd] = at(27, 0, 104);
  if (wd > 1) { // Amos's mill. The sails go round whether anybody's in or not.
    p.shape([[wx - 3 * w, wy], [wx + 3 * w, wy], [wx + 1.9 * w, wy - 12 * w], [wx - 1.9 * w, wy - 12 * w]], (c) => (c > wx + 0.6 * w ? 0.2 : 0.3)); p.shape([[wx - 2.2 * w, wy - 12 * w], [wx + 2.2 * w, wy - 12 * w], [wx, wy - 14.6 * w]], 0.13);
    p.rect(wx - 0.5 * w, wy - 7 * w, 1.1 * w, 1.5 * w, 0.9); p.rect(wx - 0.6 * w, wy - 2.4 * w, 1.3 * w, 2.4 * w, 0.08);
    for (let k = 0; k < 4; k += 1) { const a = time / 260 + 0.4 + (k * Math.PI) / 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const [hx, hy] = [wx, wy - 12 * w]; limb(p, hx, hy, hx + c * 8 * w, hy + s * 8 * w, 1, 0.55); for (let q = 2; q < 8; q += 0.8) p.line(hx + c * q * w, hy + s * q * w, hx + c * q * w - s * 1.4 * w, hy + s * q * w + c * 1.4 * w, 0.42); }
  }
}
const BALES = Array.from({ length: 47 }, (_, i) => { const a = ((i - 23) / 23) * 0.86; return [Math.sin(a) * (FENCE + 1), Math.cos(a) * (FENCE + 1), i]; });
const COWS = new Set([3, 4, 9, 16, 17, 22, 28, 34, 35, 36, 42]);
function cow(p, c, r, s, i, turn, time, up) {
  const w = Math.max(1, s * 0.12);
  const y = r - up * 2;
  const dark = i % 3 !== 1;
  p.rect(c - 7 * w, y - 2 * w, 14 * w, 8 * w, dark ? 0.09 : 0.72); p.rect(c + 1 * w, y - 2 * w, 4 * w, 5 * w, dark ? 0.8 : 0.12);
  const hx = c - 3 * w + turn * w;
  p.rect(hx - 4.4 * w, y - 5.6 * w, 9 * w, 1.6 * w, 0.14); p.rect(hx - 2.4 * w, y - 6.6 * w, 5 * w, 6.6 * w, dark ? 0.1 : 0.7); p.rect(hx - 0.8 * w, y - 6.6 * w, 1.7 * w, 4.6 * w, 0.88);
  p.rect(hx - 2 * w + (time ? Math.round(Math.sin(time / 11 + i) * 0.7) : 0), y - 1.6 * w, 4.2 * w, 1.8 * w, 0.5);
}
export function fence(p, at, g, scene, time) {
  const quiet = g.state === "pitch";
  const bx = g.ball?.x ?? 0;
  for (const [x, z, i] of BALES) if (COWS.has(i)) { const [c, r, s, d] = at(x * 1.05, TALL + 0.1, z * 1.05); if (d > 1 && c > -30 && c < p.width + 30) cow(p, c, r, s, i, Math.sign(Math.round((bx - x) / 14)), quiet ? 0 : time, scene.cheer > 0.5 ? 1 : 0); }
  for (const [x, z, i] of BALES) {
    const [c, r, s, d] = at(x, 0, z);
    if (d < 1 || c < -40 || c > p.width + 40) continue;
    const [w, h] = [3.5 * s, TALL * s];
    const top = r - h;
    p.rect(c - w / 2, top, w, h, (px, py) => {
      const across = (px - c) / w;
      if (py < top + 1.5) return 0.78;
      return 0.44 + (i % 3) * 0.022 + (speck(px, py >> 1) - 0.5) * 0.15 - (Math.abs(across) > 0.47 ? 0.26 : 0) - (Math.abs(Math.abs(across) - 0.22) < 0.6 / w ? 0.2 : 0) - ((py - top) / h) * 0.12 + (speck(px >> 1, i) > 0.86 ? 0.08 : 0);
    });
    if (!COWS.has(i) && speck(i, 91) > 0.35) for (const k of speck(i, 92) > 0.5 ? [-0.28, 0.2] : [0]) watching(p, c + k * w, top + 1, s, i * 3 + Math.round(k * 10), bx - x, scene, quiet, time);
  }
}
const HAIR = ["short", "bun", "cap", "curls", "scarf", "tail"];
/** Somebody sitting on a bale. They sit forward and stay still while the ball's on its way in. */
function watching(p, c, y0, s, i, way, scene, quiet, time, name) {
  const u = Math.max(0.62, (s * 1.7) / 26);
  const up = Math.max(0, Math.sin(time / (5 + speck(i, 63) * 3) + i)) * scene.cheer * (speck(i, 64) > 0.3 ? 3.4 * u : 0);
  const y = y0 - up;
  const coat = 0.07 + speck(i, 66) * 0.5;
  const px = (v) => Math.max(1, Math.round(v * u));
  const swing = quiet || !time ? 0 : Math.sin(time / 34 + i * 2) * u;
  for (const k of [-2.2, 1]) { p.rect(c + k * u, y, px(1.8), px(5), coat * 0.6); p.rect(c + k * u + (k > 0 ? swing : 0), y + 4.6 * u, px(2.2), px(1.4), 0.04); }
  p.rect(c - 3.4 * u, y - 7.4 * u, px(6.8), px(8), coat); p.rect(c + 1.6 * u, y - 7 * u, px(1.8), px(7.4), coat * 0.72);
  const look = name ? LOOKS[name] : { skin: 0.32 + speck(i, 67) * 0.44, hair: speck(i, 68) * 0.8, style: HAIR[Math.floor(speck(i, 73) * 6)], hat: speck(i, 74) > 0.5 ? 0.7 : 0.1 };
  const turn = clamp(way / 9, -1, 1);
  head(p, c + turn * 0.6 * u, y - 10.4 * u + (quiet ? u : 0), u, look, Math.abs(turn) > 0.6 ? "side" : "front", Math.sign(turn) || 1);
  if (scene.cheer > 0.4 && speck(i, 71) > 0.35) for (const k of [-1, 1]) { limb(p, c + k * 3.4 * u, y - 6 * u, c + k * 5 * u, y - 10.5 * u, px(1.7), coat); limb(p, c + k * 5 * u, y - 10.5 * u, c + k * 4.6 * u, y - 14.5 * u, px(1.3), look.skin); }
  else if (speck(i, 72) > 0.6) p.rect(c + 0.6 * u, y - 4.6 * u, px(2.6), px(2.6), 0.92);
}
// Along both sides, on whatever bales were left over. People from the other sports, and the baby, whose parents are both playing.
const KEEN = ["Otto", "Vera", "Sid", "Rowan", "Edie", "Tam", "Bea", "Lou", "Maud", "Dot", "Clement", "Ivo", "Birdie", "Otis"];
const SIDES = Array.from({ length: 18 }, (_, i) => { const side = i % 2 ? 1 : -1; const z = 1 + (i >> 1) * 3.6; return { x: side * (z + 11.5), z, i }; });
export function sidelines(list, p, at, g, scene, time) {
  const quiet = g.state === "pitch";
  for (const { x, z, i } of SIDES) list.push([z, () => {
    const [c, r, s, d] = at(x, 0, z);
    if (d < 9 || c < -60 || c > p.width + 60) return;
    const [w, h] = [2.6 * s, 0.85 * s];
    p.rect(c - w / 2 - 2, r - 1, w + 4, Math.max(2, 0.2 * s), 0.08);
    p.rect(c - w / 2, r - h, w, h, (px, py) => (py < r - h * 0.72 ? 0.66 : 0.42) + (speck(px, py) - 0.5) * 0.12 - (Math.abs(Math.abs(px - c) - w * 0.24) < 0.6 ? 0.18 : 0));
    if (i === 5) { // the tea
      p.rect(c - 0.5 * s, r - h - 1 * s, 0.8 * s, 1 * s, 0.6); p.rect(c - 0.5 * s, r - h - 1.05 * s, 0.8 * s, 0.12 * s, 0.9); p.rect(c + 0.3 * s, r - h - 0.35 * s, 0.2 * s, 0.1 * s, 0.9); for (let k = 0; k < 3; k += 1) p.rect(c + (0.55 + k * 0.22) * s, r - h - 0.18 * s, 0.14 * s, 0.18 * s, 0.95);
      if (time) for (let k = 0; k < 3; k += 1) { const t = (time / 100 + k / 3) % 1; p.glow(c - 0.1 * s + Math.sin(t * 6 + k) * 2, r - h - 1.2 * s - t * 14, 3 + t * 5, 0.24 * (1 - t)); }
      return;
    }
    if (i === 8) { // the pram, rocked by whoever's nearest, except while somebody's pitching
      const tip = quiet || !time ? 0 : Math.sin(time / 22) * 1.2; const y = r - 0.1 * s; for (const k of [-0.45, 0.45]) { p.disc(c + k * s, y, 0.24 * s, 0.04); p.disc(c + k * s, y, 0.13 * s, 0.5); }
      p.shape([[c - 0.8 * s, y - 0.95 * s + tip], [c + 0.75 * s, y - 0.95 * s - tip], [c + 0.45 * s, y - 0.25 * s], [c - 0.55 * s, y - 0.25 * s]], 0.2); p.shape([[c - 0.8 * s, y - 0.95 * s + tip], [c - 0.6 * s, y - 1.5 * s + tip], [c - 0.1 * s, y - 1.55 * s], [c + 0.1 * s, y - 0.95 * s]], 0.34); p.disc(c + 0.2 * s, y - 1 * s, 0.16 * s, 0.76);
      return;
    }
    const way = (g.ball?.x ?? 0) - x;
    for (const [k, o] of [[-0.62, 0], [0.62, 1]]) if (speck(i, 95 + o) > 0.16) watching(p, c + k * s, r - h + 1, s, i * 5 + o, way, scene, quiet, time, o ? undefined : KEEN[i % KEEN.length]);
  }]);
}
const LAMPS = [[-27, 48], [27, 48], [-23, 9], [23, 9]];
/** An old telegraph pole with a yard lamp on it, and what comes to a lamp in a hayfield. */
export function lamps(p, at, back, scene, time) {
  for (const [x, z] of back ? LAMPS.slice(0, 2) : LAMPS.slice(2)) {
    const [c, r, s, d] = at(x, 0, z);
    if (d < 1 || c < -80 || c > p.width + 80) continue;
    const t = 9 * s; const wide = Math.max(2, 0.24 * s);
    limb(p, c, r, c, r - t, wide, 0.2); p.rect(c - wide / 2, r - t, 1, t, 0.38);
    p.rect(c - 1.5 * s, r - t + 0.3 * s, 3 * s, Math.max(1, 0.18 * s), 0.3);
    for (const k of [-1, 1]) { p.shape([[c + (k * 0.9 - 0.35) * s, r - t - 0.3 * s], [c + (k * 0.9 + 0.35) * s, r - t - 0.3 * s], [c + (k * 0.9 + 0.75) * s, r - t + 0.45 * s], [c + (k * 0.9 - 0.75) * s, r - t + 0.45 * s]], 0.14); p.rect(c + (k * 0.9 - 0.65) * s, r - t + 0.4 * s, 1.3 * s, Math.max(2, 0.3 * s), 1); }
    p.glow(c, r - t + 0.4 * s, Math.max(22, 4.4 * s), scene.evening === "clear" ? 0.4 : 0.52);
    if (time && scene.evening !== "rain") for (let i = 0; i < 5; i += 1) { const a = time / (22 + i * 5) + i * 2.1 + x; p.set(c + Math.cos(a) * (7 + i * 3) + Math.sin(a * 2.7) * 4, r - t + 5 + Math.sin(a * 1.6) * (5 + i), 1); }
  }
}
/** Mist lies in the field, and people come out of it. */
export function mist(p, horizon, time) {
  for (let y = Math.max(0, Math.floor(horizon) - 40); y < p.height; y += 2) {
    const deep = y < horizon ? 0.8 * clamp((y - horizon + 40) / 36) : horizon < 0 ? 0.62 * Math.exp(-y / 230) : 0.8 * Math.exp(-(y - horizon) / 62);
    if (deep > 0.03) for (let x = 0; x < p.width; x += 4) {
      // Banks of it, long and low, going by at two speeds.
      const bank = soft(x / 130 + time / 420, y / 26, 11) * 0.65 + soft(x / 52 - time / 300, y / 11, 12) * 0.35;
      const m = deep * clamp((bank - 0.3) * 2.2);
      if (m > 0.02) for (let r = y; r < Math.min(p.height, y + 2); r += 1) for (let c = x; c < Math.min(p.width, x + 4); c += 1) { const i = r * p.width + c; p.level[i] += (0.74 - p.level[i]) * m; }
    }
  }
}

// The slate. Everything there is to say is chalked on it.
const plain = (words) => words.normalize("NFD").toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/ +/g, " ").trim();
const long = (text, size) => (text.length * 4 - 1) * size;
export function chalk(p, x, y, text, size, tone = 0.95) {
  const before = new Map();
  const [w, h] = [long(text, size), 5 * size];
  for (let r = 0; r < h; r += 1) for (let c = 0; c < w; c += 1) { const at = (y + r) * p.width + x + c; before.set(at, p.level[at]); }
  p.text(x, y, text, 2, size);
  for (const [at, was] of before) if (p.level[at] === 2) { const gone = speck(at % p.width, (at / p.width) | 0); p.level[at] = gone > 0.9 ? was + 0.28 : tone - gone * 0.13; }
}
function board(p, x, y, w, h, seed) {
  p.rect(x + 3, y + 3, w, h, (c, r) => p.level[r * p.width + c] * 0.45);
  p.rect(x, y, w, h, (c, r) => { const [i, j] = [Math.min(c - x, x + w - 1 - c), Math.min(r - y, y + h - 1 - r)]; const side = Math.min(i, j); if (side < 5) return side === 0 ? 0.12 : side === 4 ? 0.1 : 0.42 + (speck((i < j ? r : c) >> 3, side + seed) - 0.5) * 0.12 + (j < i && r < y + 5 ? 0.06 : 0); return 0.085 + soft(c / 22, r / 9, seed) * 0.075 + speck(c, r) * 0.014; });
  for (const [c, r] of [[x + 2, y + 2], [x + w - 4, y + 2], [x + 2, y + h - 4], [x + w - 4, y + h - 4]]) p.rect(c, r, 2, 2, 0.1);
}
const rope = (p, x, a, b) => { for (let y = a; y < b; y += 1) { p.set(x, y, y % 4 < 2 ? 0.7 : 0.42); p.set(x + 1, y, 0.2); } };
/** The score, inning by inning, who's on and the count, on a slate that hangs from the top of the picture. */
export function slate(p, g) {
  const [x, y, w, h] = [9, 7, 192, 68];
  if (!g.drill) {
    // One each side, so there's nothing in front of the outfield.
    const [x2, w2] = [p.width - 9 - 146, 146];
    for (const [a, b, seed] of [[x, w, 1], [x2, w2, 9]]) { rope(p, a + 22, 0, y + 1); rope(p, a + b - 24, 0, y + 1); board(p, a, y, b, h, seed); }
    const bat = batting(g);
    const from = Math.max(1, g.inning - 2);
    const cols = [0, 1, 2].map((k) => from + k);
    for (const [k, n] of cols.entries()) chalk(p, x + 87 + k * 18, y + 9, String(n), 2, 0.5);
    chalk(p, x + 146, y + 9, "RUNS", 2, 0.5);
    p.rect(x + 12, y + 22, 168, 1, 0.3); p.rect(x + 79, y + 9, 1, 50, 0.3); p.rect(x + 140, y + 9, 1, 50, 0.3);
    for (const [team, name] of [[1, "FARMS"], [0, "HARBOUR"]]) {
      const r = y + (team ? 28 : 46);
      chalk(p, x + 20, r, name, 2);
      if (bat === team) p.shape([[x + 10, r - 1], [x + 16, r + 5], [x + 10, r + 11]], 0.95);
      for (const [k, n] of cols.entries()) { const got = g.lines[team][n - 1]; if (got !== undefined) chalk(p, x + 87 + k * 18, r, String(got), 2, n === g.inning ? 0.95 : 0.66); }
      const all = String(g.score[team]); chalk(p, x + 161 - (all.length * 4 - 1), r, all, 2, 1);
    }
    // The bases, rubbed out and filled in as people come and go.
    const [cx, cy] = [x2 + 29, y + 39];
    for (const [a, b] of [[[0, 14], [15, -1]], [[15, -1], [0, -16]], [[0, -16], [-15, -1]], [[-15, -1], [0, 14]]]) p.line(cx + a[0], cy + a[1], cx + b[0], cy + b[1], 0.34);
    for (const [i, dx, dy] of [[1, 15, -1], [2, 0, -16], [3, -15, -1]]) {
      const on = g.runners.some((r) => !r.out && !r.home && Math.abs(r.s - i * BASE) < BASE / 2);
      const kite = (k, t) => p.shape([[cx + dx, cy + dy - k], [cx + dx + k, cy + dy], [cx + dx, cy + dy + k], [cx + dx - k, cy + dy]], t);
      kite(7, on ? 1 : 0.5); if (!on) kite(5, 0.1);
    }
    for (const [r, word, n, of] of [[10, "BALL", g.balls, 3], [28, "STRIKE", g.strikes, 2], [46, "OUT", Math.min(g.outs, 2), 2]]) {
      chalk(p, x2 + 59, y + r, word, 2, 0.66);
      for (let i = 0; i < of; i += 1) { const at = [x2 + 112 + i * 10, y + r + 5]; p.disc(...at, 3.6, i < n ? 1 : 0.45); if (i >= n) p.disc(...at, 2.4, 0.1); }
    }
  }
  const [note, under] = g.told ?? [];
  if (!note) return;
  // What just happened, on the board underneath.
  const [a, b] = [plain(note), under ? plain(under) : ""];
  const size = long(a, 3) > p.width - 60 ? 2 : 3;
  const wide = Math.max(long(a, size), b ? long(b, 2) : 0) + 34;
  const [nx, top, tall] = [Math.round((p.width - wide) / 2), g.drill ? 8 : 84, 21 + size * 5 + (b ? 15 : 0)];
  for (const k of [nx + 14, nx + wide - 16]) rope(p, k, g.drill || k > x + w - 6 || k < x ? 0 : y + h, top + 1);
  board(p, nx, top, wide, tall, 5);
  chalk(p, Math.round((p.width - long(a, size)) / 2), top + 11, a, size, 1);
  if (b) chalk(p, Math.round((p.width - long(b, 2)) / 2), top + 15 + size * 5, b, 2, 0.8);
}
