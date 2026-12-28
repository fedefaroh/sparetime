// The golf course itself: each hole painted when you get there, a little darker than the last. No React.
import { Light } from "./night-drive-light.js";
import { limb, mix, speck } from "./sports-ground-people.js";
import { EDGE, ground, HOLES } from "./sports-ground-golf.js";
export const HIGH = 416;
export const [FAR, NEAR, SKY, RISE] = [5, 13, 104, 0.8]; // pixels to a yard along the hole and by the flag, the rows of sky, and how much of a height shows
const smooth = (x, y) => { const [a, b] = [Math.floor(x), Math.floor(y)]; const [u, v] = [x - a, y - b].map((t) => t * t * (3 - 2 * t)); return mix(mix(speck(a, b), speck(a + 1, b), u), mix(speck(a, b + 1), speck(a + 1, b + 1), u), v); };

// Things cut out, to be put down wherever they're wanted. Anything below nought isn't there.
const cut = (w, h) => { const p = new Light(Math.ceil(w), Math.ceil(h)); p.level.fill(-1); return p; };
export function lay(p, sprite, x, y, blow = 0) {
  const top = Math.round(y);
  for (let r = Math.max(0, -top); r < Math.min(sprite.height, p.height - top); r += 1) { const left = Math.round(x + blow * (1 - r / sprite.height) ** 1.5); for (let c = Math.max(0, -left); c < Math.min(sprite.width, p.width - left); c += 1) { const v = sprite.level[r * sprite.width + c]; if (v >= 0) p.level[(r + top) * p.width + c + left] = v; } }
}
export function pine(p, x, y, h, tone, seed = 0) {
  p.rect(x - h * 0.03, y - h * 0.16, Math.max(1, h * 0.06), h * 0.16, tone * 0.5);
  const tiers = 6;
  for (let r = 0; r < h * 0.9; r += 1) {
    const t = r / (h * 0.9);
    const step = (t * tiers) % 1;
    const half = h * (0.03 + t * 0.2 * (0.62 + step * 0.42)) + (speck(r, seed) - 0.5) * 1.6;
    p.rect(x - half, y - h + r, half * 2 + 1, 1, (c) => Math.max(0.02, tone * (0.72 + (1 - step) * 0.34 + (c < x ? 0.22 : -0.12)) + (speck(c + seed, r) - 0.5) * 0.05));
  }
}
/** One of the trees that's in the way: an oak, or a pine. What you see is what stops a ball. */
export function treeSprite(t, s, late, wet) {
  const [w, h] = [t.r * s * 2.3 + 6, t.h * s * RISE + 5];
  const p = cut(w, h);
  const [x, y] = [w / 2, h - 3];
  const n = Math.round(t.x * 3 + t.z);
  const dim = (1 - late * 0.3) * (wet ? 0.9 : 1);
  limb(p, x, y, x + s * 0.1, y - h * 0.5, Math.max(2, s * 0.75), 0.09); p.rect(x - s * 0.36, y - h * 0.3, Math.max(1, s * 0.2), h * 0.3, 0.17);
  for (const d of [-1, 1]) limb(p, x, y - s * 0.6, x + d * s * 0.75, y, Math.max(1, s * 0.35), 0.08);
  // Leaves: a dark mass first, then clumps with the light on their shoulders.
  const [cy, rx, ry] = [y - h * 0.57, t.r * s, h * 0.37];
  for (let k = 0; k < 26; k += 1) { const [a, d] = [speck(k, n) * 6.28, Math.sqrt(speck(k, n + 9)) * 0.72]; p.disc(x + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rx * (0.3 + speck(k, n + 5) * 0.12), 0.1 * dim); }
  const clumps = Array.from({ length: 30 }, (_, k) => { const [a, d] = [speck(k, n + 21) * 6.28, Math.sqrt(speck(k, n + 22)) * 0.78]; return [Math.cos(a) * d, Math.sin(a) * d, 0.17 + speck(k, n + 23) * 0.11]; }).sort((a, b) => b[1] - a[1]);
  for (const [dx, dy, k] of clumps) {
    const [px, py, r] = [x + dx * rx, cy + dy * ry, k * rx];
    for (let j = -Math.ceil(r); j <= r; j += 1) for (let i = -Math.ceil(r); i <= r; i += 1) if (i * i + j * j <= r * r) p.set(px + i, py + j, Math.max(0.05, (0.19 - dy * 0.06 - dx * 0.05 - ((i + j) / r) * 0.055 + (speck(Math.round(px + i), Math.round(py + j)) - 0.5) * 0.1) * dim));
  }
  return { p, x, y };
}
/** A lantern on a hook, and the light it puts on the grass. */
export function lantern(p, x, y, s, lit = 1) {
  const k = s / 5;
  p.rect(x, y - 15 * k, Math.max(1, k), 15 * k, 0.5); p.rect(x, y - 15 * k, 4 * k, Math.max(1, k), 0.5);
  p.rect(x + 2.2 * k, y - 13.5 * k, 3 * k, 4 * k, 0.98 * lit); p.rect(x + 1.7 * k, y - 14.4 * k, 4 * k, Math.max(1, k), 0.3); p.rect(x + 1.7 * k, y - 9.6 * k, 4 * k, Math.max(1, k), 0.3);
}
const lanternsOf = (h) => { const out = []; for (let i = 0, x = 22; x < h.pin[0] - 14; i += 1, x += 37) { const z = i % 2 ? 24.4 : -24.4; if (!h.trees.some((t) => Math.hypot(t.x - x, t.z - z) < 7) && ground(h, x, z) === "rough") out.push([x, z]); } return out; };
const tint = { green: 0.53, fair: 0.375, rough: 0.225, out: 0.09 };
function underfoot(h, s, c, r, x, z, late, wet) {
  const on = ground(h, x + (speck(c >> 1, r) - 0.5) * 0.3, z + (speck(c, (r >> 1) + 7) - 0.5) * 0.3);
  const grain = speck(c, r) - 0.5;
  const [px, pz] = h.pin;
  const soft = smooth(x / 9 + 40, z / 6 + 40) - 0.5;
  let v = tint[on] ?? 0;
  if (on === "fair") v += (Math.floor((x + z * 0.5 + 400) / 8) % 2 ? 0.026 : -0.02) + soft * 0.05 + grain * 0.035;
  else if (on === "rough") { v += soft * 0.09 + grain * 0.07; const [a, b] = s > 8 ? [c >> 1, r >> 3] : [c, r >> 1]; if (speck(a, b) > 0.9) v += 0.075; if (speck(a + 91, b) > 0.9965) v += 0.42; }
  else if (on === "green") { const d = Math.hypot(x - px, z - pz); v += ((Math.floor(x / 1.6 + 500) + Math.floor(z / 1.6 + 500)) % 2 ? 0.014 : -0.012) + grain * 0.02; if (d > h.green - 0.8) v -= 0.085; const lean = Math.hypot(...h.slope); if (lean > 0.1) v -= (((x - px) * h.slope[0] + (z - pz) * h.slope[1]) / (lean * h.green)) * 0.045; }
  else if (on === "sand") { const [sx, sz, rad] = h.sand.reduce((a, b) => (Math.hypot(x - a[0], z - a[1]) < Math.hypot(x - b[0], z - b[1]) ? a : b)); const d = Math.hypot(x - sx, z - sz) / rad; const up = (z - sz) / rad; v = 0.7 + Math.sin(Math.hypot(x - sx + rad * 1.4, z - sz) * 5.2) * 0.035 + grain * 0.05; if (d > 0.72 && up < 0) v -= (d - 0.72) * 1.15 * -up; if (d > 0.86 && up > 0) v += 0.12; }
  else if (on === "water") { const w = h.water.find(([wx, wz, a, b]) => ((x - wx) / a) ** 2 + ((z - wz) / b) ** 2 < 1.1) ?? h.water[0]; const q = ((x - w[0]) / w[2]) ** 2 + ((z - w[1]) / w[3]) ** 2; v = 0.05 + (1 - late) * 0.07 * (0.5 - (z - w[1]) / w[3] / 2) + (speck(c >> (s > 8 ? 4 : 3), r >> (s > 8 ? 1 : 0)) > 0.95 ? 0.09 : 0) + grain * 0.012; if (q > 0.9) v = z < w[1] ? 0.03 : 0.3; }
  else v += soft * 0.05 + grain * 0.05;
  if (on === "rough") { const e = Math.min(EDGE - Math.abs(z), x + 14, px + 26 - x) + soft * 5; if (e < 4) v *= 1 - 0.55 * (1 - Math.max(0, e) / 4); } // it gets darker as you near the woods
  if (h.bowl) { const d = Math.hypot(x - px, z - pz); if (d < h.bowl && d > h.green * 0.8 && on !== "green") v += ((z - pz) / d) * 0.075 - 0.01; if (Math.abs(d - h.bowl) < 0.5) v += z < pz ? 0.07 : -0.04; }
  if (wet && (on === "fair" || on === "green")) { const puddle = smooth(x / 5 + 90, z / 2.4 + 90); if (puddle > 0.8) v += (puddle - 0.8) * 0.5; }
  return v * (1 - late * 0.16) * (wet ? 0.94 : 1);
}
const downhill = (h, x, z) => { if (h.bowl) { const [dx, dz] = [h.pin[0] - x, h.pin[1] - z]; const l = Math.hypot(dx, dz); return l < h.bowl && l > 2.5 ? [dx / l, dz / l] : null; } const l = Math.hypot(...h.slope); return l > 0.1 && ground(h, x, z) === "green" ? [h.slope[0] / l, h.slope[1] / l] : null; };
/** The parts of the ground that don't move: chalk, light, shadows, reeds, a rake, and the woods all round. */
function furnish(m, h, late, wet) {
  const { s } = m;
  const at = (x, z) => [(x - m.x0) * s, (z - m.z0) * s];
  const near = s > 8;
  const times = (x, z, radius, k) => { const [c, r] = at(x, z); const big = radius * s; for (let j = Math.max(0, Math.floor(r - big * 0.8)); j < Math.min(m.height, r + big * 0.8); j += 1) for (let i = Math.max(0, Math.floor(c - big)); i < Math.min(m.width, c + big); i += 1) { const q = Math.hypot(i - c, (j - r) / 0.8) / big; if (q < 1) m.level[j * m.width + i] *= 1 + k * (1 - q) ** 2; } };
  for (const t of h.trees) for (const [dx, dz, k] of [[0.5, 0.5, 1.15], [0.2, 0, 0.6]]) times(t.x + dx * t.r, t.z + dz * t.r * 0.5, t.r * k * 1.3, -0.55);
  for (const [x, z] of lanternsOf(h)) times(x + 0.5, z, 12, 0.5 + late * 0.75);
  times(h.pin[0], h.pin[1], 17, 0.1 + late * 0.22);
  // Which way the ground leans, in chalk.
  const gap = near ? 2.6 : 5;
  for (let x = h.pin[0] - 18; x < h.pin[0] + 18; x += gap) for (let z = h.pin[1] - 18; z < h.pin[1] + 18; z += gap) {
    const to = downhill(h, x, z);
    if (!to || (!near && !h.bowl && Math.hypot(...h.slope) < 0.3)) continue;
    const [c, r] = at(x, z);
    for (let k = 0; k < (near ? 5 : 3); k += 1) for (const side of [-1, 1]) m.set(Math.round(c - to[0] * k - to[1] * k * side * 0.9), Math.round(r - to[1] * k + to[0] * k * side * 0.9), 0.84);
  }
  for (const [wx, wz, a, b] of h.water) {
    for (let i = 0; i < 70; i += 1) { const t = speck(i, 41) * 6.28; if (Math.sin(t) > 0.5 && speck(i, 42) > 0.4) continue; const [c, r] = at(wx + Math.cos(t) * a * 1.02, wz + Math.sin(t) * b * 1.02); const tall = (3 + speck(i, 43) * 6) * (s / 5); limb(m, c, r, c + (speck(i, 44) - 0.5) * 3, r - tall, 1, 0.2 + speck(i, 45) * 0.22); if (i % 6 === 0) m.rect(c - 1, r - tall - 2, 2, 3, 0.1); }
    for (let i = 0; i < 7; i += 1) { const [c, r] = at(wx + (speck(i, 51) - 0.5) * a, wz + (speck(i, 52) * 0.6 + 0.1) * b); for (let k = 0; k < 3; k += 1) m.rect(c + k * 4 * (s / 5), r + (k % 2) * 2, 3 * (s / 5), Math.max(1, s / 5), 0.26); }
    if (!wet) { const [c, r] = at(wx - a * 0.35, wz - b * 0.72); for (let k = 0; k < b * s * 0.9; k += 2) { const wide = (1 - k / (b * s)) * 5 * speck(k, 5) + 1; m.rect(c - wide, r + k, wide * 2, 1, 0.55 - k / (b * s) * 0.35); } }
  }
  h.sand.forEach(([sx, sz, rad]) => { const [c, r] = at(sx + rad * 0.9, sz + rad * 0.95); limb(m, c, r, c + 2.2 * s, r - 0.7 * s, Math.max(1, s / 6), 0.6); limb(m, c + 2.1 * s, r - 1.1 * s, c + 2.3 * s, r - 0.2 * s, Math.max(1, s / 6), 0.6); });
  // Where you start from.
  const [tc, tr] = at(0, h.start ?? h.path[0][1]);
  for (let j = -2.6 * s; j < 2.6 * s; j += 1) for (let i = -2.4 * s; i < 2.4 * s; i += 1) m.set(tc + i, tr + j, 0.43 * (1 - late * 0.16) + (speck(Math.round(i), Math.round(j)) - 0.5) * 0.03);
  for (const k of [-1, 1]) m.rect(tc + s, tr + k * 2.2 * s - 1, 3, 3, 0.95);
  // The woods. Deep at both ends, and only their tops along the bottom.
  const list = [];
  const end = h.pin[0] + 26;
  for (let z = -EDGE - 2; z < EDGE + 14; z += 2.6) for (let x = m.x0 - 2; x < m.x0 + m.width / s + 3; x += 3.6) {
    const [jx, jz] = [x + (speck(Math.round(x * 3), Math.round(z * 3)) - 0.5) * 3.4, z + (speck(Math.round(x * 5), Math.round(z * 5)) - 0.5) * 1.6];
    if (jx < -15.4 || jx > end + 1.6 || jz > EDGE + 3.4 + (speck(Math.round(x), 9) > 0.5 ? 1.6 : 0)) list.push([jx, jz]);
  }
  list.sort((a, b) => a[1] - b[1]);
  for (const [x, z] of list) { const n = Math.round(x * 7 + z * 13); const [c, r] = at(x, z); pine(m, c, r, (5.6 + speck(n, 3) * 3) * s * (z > EDGE ? 0.72 : 1), (0.13 + speck(n, 4) * 0.07) * (1 - late * 0.42), n); }
}
/** Sky, hills and stars, wider than the picture, going past more slowly than the grass. */
function skyline(late, evening, at) {
  const w = 1500;
  const p = new Light(w, SKY);
  const [wet, mist] = [evening === "rain", evening === "mist"];
  p.rect(0, 0, w, SKY, (x, y) => mix(0.085, 0.035, late) + (y / 90) ** 2 * mix(wet || mist ? 0.3 : 0.66, 0.08, late) + speck(x, y) * 0.012);
  if (!mist) for (let i = 0; i < (wet ? 14 : 50 + late * 200); i += 1) p.set(speck(i, 1) * w, speck(i, 2) * 74, 0.3 + speck(i, 3) * 0.65);
  if (evening === "clear") { const [mx, my] = [170 + at * 26, 66 - at * 9]; p.glow(mx, my, 34, 0.22); p.disc(mx, my, 8, 0.95); p.disc(mx + 4, my - 2, 7, 0.1); }
  if (!mist) for (let i = 0; i < 11; i += 1) { const [x, y, long] = [speck(i, 21) * w, 28 + speck(i, 22) * 36, 70 + speck(i, 23) * 150]; for (let k = 0; k < long; k += 1) for (let r = 0; r < Math.sin((k / long) * Math.PI) * 2.6; r += 1) p.add(x + k, y - r, wet ? -0.025 : 0.065 * (1 - late * 0.7)); }
  for (const [high, tone, seed] of [[62, mix(0.18, 0.07, late), 0], [74, mix(0.11, 0.045, late), 5]]) for (let x = 0; x < w; x += 1) { const top = high + Math.sin(x / 130 + seed) * 8 + Math.sin(x / 47 + seed * 2) * 3; p.rect(x, top, 1, SKY - top, mist ? 0.2 + tone * 0.5 : tone); }
  if (!mist) for (let i = 0; i < 22; i += 1) { const x = speck(i, 31) * w; p.set(x, 78 + speck(i, 32) * 8, 0.9); p.set(x + 1, 78 + speck(i, 32) * 8, 0.6); }
  p.rect(640, 34, 1, 32, 0.4); for (let k = 0; k < 5; k += 1) p.rect(639 - k * 0.5, 40 + k * 5, 3 + k, 1, 0.34); // the mast
  return p;
}
function clubhouse(p, x, y, late) {
  const w = 176;
  p.rect(x, y - 30, w, 30, (c, r) => 0.24 + (r % 4 ? 0 : -0.06) + speck(c, r) * 0.02);
  p.shape([[x - 6, y - 29], [x + 16, y - 54], [x + w - 16, y - 54], [x + w + 6, y - 29]], (c, r) => 0.17 + ((r + (Math.floor(c / 6) % 2) * 2) % 4 ? 0.02 : -0.04));
  p.rect(x + 34, y - 66, 9, 15, 0.27); p.rect(x + 32, y - 67, 13, 2, 0.4);
  p.rect(x + w / 2 - 25, y - 50, 50, 13, 0.06); p.text(x + w / 2 - 21, y - 46, "CLUBHOUSE", 0.95); 
  for (const k of [12, 40, 118, 146]) { p.rect(x + k, y - 25, 19, 15, 0.97); p.rect(x + k + 9, y - 25, 1, 15, 0.3); p.rect(x + k, y - 18, 19, 1, 0.3); p.glow(x + k + 9, y - 16, 22, 0.28 + late * 0.2); }
  p.disc(x + 128, y - 14, 2.4, 0.08); p.rect(x + 125, y - 12, 7, 3, 0.08); // somebody at the sink
  p.rect(x + 78, y - 26, 20, 26, 0.9); p.rect(x + 80, y - 24, 16, 24, 1);
  for (let k = 0; k <= w; k += 1) { const sag = Math.sin(((k % 44) / 44) * Math.PI) * 5; if (k % 11 === 5) { p.rect(x + k - 1, y - 30 + sag, 2, 2, 1); p.glow(x + k, y - 29 + sag, 6, 0.35); } else p.set(x + k, y - 31 + sag, 0.1); }
}
/** Who's come to watch at each flag. Everybody who can be is at the last. */
const WATCH = [["Nell"], ["Hal", "Peg"], ["Vera"], ["Amos", "Otto"], ["Bea"], ["Eli", "Wen", "Joan", "Peg", "Jack", "Sid", "Otto", "Nell", "Hal"]];
/** A hole, painted a bit at a time so that nothing stops while it's done. */
export function createCourse(hole, at = 0, evening = "clear") {
  const [px, pz] = hole.pin;
  const n = Math.max(0, HOLES.indexOf(hole));
  const late = Math.min(1, at / 5);
  const wet = evening === "rain";
  const map = (s, x0, z0, wide, deep) => Object.assign(new Light(Math.round(wide * s), Math.round(deep * s)), { s, x0, z0 });
  const c = { hole, evening, late, at, far: map(FAR, -46, -EDGE - 3, px + 106, EDGE * 2 + 13), near: map(NEAR, px - 62, pz - 34, 110, 62), trees: {}, people: null, lanterns: lanternsOf(hole) };
  const jobs = [];
  for (const m of [c.far, c.near]) {
    for (let r0 = 0; r0 < m.height; r0 += 24) jobs.push(() => { for (let r = r0; r < Math.min(m.height, r0 + 24); r += 1) for (let k = 0; k < m.width; k += 1) m.level[r * m.width + k] = underfoot(hole, m.s, k, r, m.x0 + (k + 0.5) / m.s, m.z0 + (r + 0.5) / m.s, late, wet); });
    jobs.push(() => furnish(m, hole, late, wet));
    jobs.push(() => { c.trees[m.s] = hole.trees.map((t) => treeSprite(t, m.s, late, wet)); });
    if (m === c.far) {
      jobs.push(() => { c.sky = skyline(late, evening, at); });
      jobs.push(() => {
        // The trees standing along the top of the hole, and at the last one, the clubhouse.
        const p = cut(m.width, 74);
        for (const [back, tone, gap] of [[0, 0.085, 11], [1, 0.14, 15]]) for (let x = -5, i = 0; x < m.width + 9; i += 1, x += gap * (0.6 + speck(i, 61 + back) * 0.8)) pine(p, x, 72 - (1 - back) * 5, 17 + smooth(x / 60, back * 9) * 24 + speck(i, 63 + back) * 13, tone * (1 - late * 0.4), i + back * 77);
        if (n === 5) clubhouse(p, (px - 6 - m.x0) * m.s, 73, late);
        c.edge = p;
      });
      jobs.push(() => { c.ready = true; });
    }
  }
  const crowd = WATCH[n];
  c.watch = crowd.map((name, i) => ({ name, x: px + 15.5 + (i % 3) * 3.1 + (i % 2), z: pz - 9 + (crowd.length > 3 ? Math.floor(i / 3) * 6.2 + speck(i, 3) * 3 : i * 5), i }));
  const best = hole.trees.filter((t) => t.x > px * 0.45).sort((a, b) => b.h - a.h)[0] ?? hole.trees[0];
  c.perch = best && { x: best.x, z: best.z, y: best.h * 0.98 };
  /** Does a few thousandths of a second's painting, or with no time given, all of it. */
  c.work = (ms = Infinity, until = () => jobs.length === 0) => { const t = performance.now(); while (jobs.length && !until() && performance.now() - t < ms) jobs.shift()(); return jobs.length === 0; };
  c.work(Infinity, () => c.ready);
  return c;
}
// Whoever else is about.
export function owl(p, x, y, k, turn, blink) {
  p.rect(x - 5 * k, y, 10 * k, Math.max(1, k), 0.1);
  p.shape([[x - 3 * k, y], [x - 3.4 * k, y - 6 * k], [x + 3.4 * k, y - 6 * k], [x + 3 * k, y]], (c, r) => 0.42 + ((c + r) % 3 ? 0 : 0.14));
  p.disc(x, y - 7.6 * k, 3.3 * k, 0.52); for (const d of [-1, 1]) p.rect(x + d * 2.4 * k - k / 2, y - 11.6 * k, k, 2 * k, 0.5);
  if (!blink) for (const d of [-1, 1]) { p.disc(x + (d * 1.4 + turn * 1.5) * k, y - 7.8 * k, 1.1 * k, 1); p.rect(x + (d * 1.4 + turn * 1.9) * k - k * 0.4, y - 8.2 * k, k, k, 0.03); }
  p.rect(x + turn * 1.5 * k - k * 0.4, y - 6.8 * k, k, k * 1.2, 0.1);
}
export function fox(p, x, y, k, d, run, ball) {
  const at = (a, b) => [x + a * d * k, y - b * k];
  const hop = run ? Math.abs(Math.sin(run)) * 1.5 : 0;
  for (const [a, w] of [[-4, 0], [-3, 2], [3, 1], [4, 3]]) limb(p, ...at(a, 4 + hop), ...at(a + (run ? Math.sin(run + w * 1.6) * 2.6 : 0), 0), Math.max(1, 1.2 * k), 0.07);
  limb(p, ...at(-5, 5.6 + hop), ...at(-11, 6 + hop + (run ? 0 : -3)), 3 * k, 0.5); p.disc(...at(-12, 6 + hop + (run ? 0 : -3.4)), 1.7 * k, 0.97);
  p.shape([at(-5, 4 + hop), at(-5, 7.4 + hop), at(5, 8 + hop), at(5, 4 + hop)], 0.52); p.rect(...(d > 0 ? at(2, 5 + hop) : at(5, 5 + hop)), 3 * k, 1.4 * k, 0.95);
  const low = run ? 0 : -2.5;
  p.disc(...at(7, 8.4 + hop + low), 2.3 * k, 0.55); limb(p, ...at(8, 7.8 + hop + low), ...at(11, 7 + hop + low), Math.max(1, 1.5 * k), 0.9); p.rect(...at(11, 7.6 + hop + low), k, k, 0.03);
  for (const a of [5.8, 7.6]) p.shape([at(a - 1, 10 + hop + low), at(a, 13.4 + hop + low), at(a + 1, 10 + hop + low)], 0.45);
  p.set(...at(8, 9 + hop + low), 0.02);
  if (ball) p.disc(...at(12, 6.4 + hop + low), Math.max(1, 1.2 * k), 1);
}
export function duck(p, x, y, k, d) { p.disc(x, y - k, 2.2 * k, 0.5); p.rect(x - 3 * k, y - 1.6 * k, 6 * k, 2 * k, 0.5); p.disc(x + d * 2.6 * k, y - 4 * k, 1.5 * k, 0.24); p.rect(x + d * 4 * k - (d < 0 ? k : 0), y - 4 * k, k * 1.6, k, 0.85); p.rect(x - 5 * k, y + k, 10 * k, 1, 0.2); }
/** Stones, one on another, running away up the hole. */
export function wall(p, w, spot, s) {
  const wide = Math.max(7, s * 1.1);
  const high = Math.max(5, w.h * s * RISE);
  const [c, r0] = spot(w.x, w.from);
  const [, r1] = spot(w.x, w.to);
  const left = Math.round(c - wide / 2);
  for (let r = r0 - high; r < r1; r += 1) {
    const course = Math.floor((r + 900) / (s > 8 ? 9 : 5));
    p.add(left + wide, r + 2, -0.08); p.add(left + wide + 1, r + 2, -0.06); p.add(left + wide + 2, r + 2, -0.03);
    p.rect(left, r, wide, 1, (x, y) => { const joint = (y + 900) % (s > 8 ? 9 : 5) === 0 || (x - left + course * 3) % (s > 8 ? 8 : 5) === 0; const face = r > r1 - high; const moss = speck(course, x >> 2) > 0.82; return joint ? 0.13 : (face ? 0.3 : 0.5) + (speck(course, (x + course * 3) >> 2) - 0.5) * 0.16 - (moss ? 0.16 : 0) - (x - left) / wide * 0.09; });
  }
}
/** Rain or mist, over everything. */
export function weather(p, evening, shift, time) {
  if (evening === "rain") for (let i = 0; i < p.width / 5; i += 1) { const x = (((speck(i, 71) * p.width - shift * 0.6 - time * 1.4) % p.width) + p.width) % p.width; const y = (speck(i, 72) * p.height + time * (9 + speck(i, 73) * 4)) % p.height; for (let k = 0; k < 7; k += 1) p.add(x - k * 0.25, y + k, 0.17); }
  if (evening === "mist") for (let r = 10; r < p.height; r += 1) { const deep = Math.min(1, (r - 10) / 70) * (0.1 + 0.28 * Math.max(0, Math.min(1, 1 - (r - 70) / 260))); for (let c = 0; c < p.width; c += 1) { const k = r * p.width + c; const f = deep * (0.75 + 0.5 * Math.sin((c + shift) / 97 + r / 31 + time / 260)); p.level[k] = p.level[k] * (1 - f) + 0.4 * f; } }
}
/** The middle of whoever's in the picture, clear of what's written beside them. */
export const photoMiddle = (w) => (w < 600 ? w / 2 : 212);
/** Where the team pictures are taken: by the board at the first tee, and outside the clubhouse. */
export function backdrop(kind, w, evening) {
  const p = new Light(w, HIGH);
  const late = kind === "after" ? 1 : 0;
  const wet = evening === "rain";
  const sky = skyline(late, evening, late * 5);
  for (let r = 0; r < 250; r += 1) for (let c = 0; c < w; c += 1) p.level[r * w + c] = sky.level[Math.min(SKY - 1, Math.floor(r * 0.42)) * sky.width + (c >> 1) + (late ? 60 : 100)] * (late ? 1 : 1.12);
  for (const [y, tall, tone, gap] of [[238, 96, 0.085, 26], [262, 128, 0.14, 44]]) for (let x = -10, i = 0; x < w + 30; i += 1, x += gap * (0.6 + speck(i, 5) * 0.8)) pine(p, x, y, tall * (0.7 + speck(i, 6) * 0.5), tone * (1 - late * 0.35), i * 3 + tall);
  p.rect(0, 256, w, HIGH - 256, (x, y) => (0.2 + (y - 256) / 900 + (Math.floor((x - (y - 256) * 0.7 + 900) / 46) % 2 ? 0.03 : 0) + (smooth(x / 40, y / 14) - 0.5) * 0.06 + (speck(x, y >> 1) > 0.95 ? 0.07 : 0) + speck(x, y) * 0.03) * (wet ? 0.9 : 1));
  const mid = photoMiddle(w);
  if (!late) {
    p.rect(mid - 92, 130, 6, 132, 0.2); p.rect(mid + 86, 130, 6, 132, 0.2); p.rect(mid - 104, 78, 208, 84, (x, y) => 0.36 + (y % 12 ? 0 : -0.1) + (speck(x >> 4, y) - 0.5) * 0.05); p.rect(mid - 98, 84, 196, 72, 0.07); p.rect(mid - 110, 72, 220, 7, 0.27);
    p.text(mid - 53, 90, "SIX HOLES", 0.95, 3); p.text(mid - 47, 142, "MIND THE FOX", 0.8, 2);
    HOLES.forEach((h, i) => { const y = 112 + (i % 3) * 9; const x = mid - 90 + Math.floor(i / 3) * 92; p.disc(x + 2, y + 2, 2, 0.8); h.path.slice(1).forEach(([bx, bz], k) => { const [ax, az] = h.path[k]; p.line(x + 6 + ax * 0.27, y + 2 + az * 0.14, x + 6 + bx * 0.27, y + 2 + bz * 0.14, 0.55); }); p.rect(x + 6 + h.pin[0] * 0.27, y - 4, 1, 7, 0.95); p.rect(x + 7 + h.pin[0] * 0.27, y - 4, 3, 2, 0.95); });
  } else {
    p.rect(0, 118, w, 144, (x, y) => 0.24 + (y % 14 ? 0 : -0.08) + speck(x >> 2, y) * 0.025); p.rect(0, 84, w, 36, (x, y) => 0.16 + ((y + (Math.floor(x / 14) % 2) * 5) % 10 ? 0.02 : -0.05)); p.rect(0, 118, w, 4, 0.1);
    for (let x = mid - 222; x < w; x += 148) { p.rect(x - 4, 146, 84, 72, 0.12); p.rect(x, 150, 76, 64, (c, r) => 0.93 - Math.hypot(c - x - 38, r - 170) / 300); p.rect(x + 37, 150, 3, 64, 0.2); p.rect(x, 180, 76, 3, 0.2); p.rect(x + 8, 198, 10, 16, 0.3); p.disc(x + 13, 194, 6, 0.42); p.glow(x + 38, 230, 90, 0.2); }
    for (let k = 0; k < w; k += 1) { const sag = Math.sin(((k % 96) / 96) * Math.PI) * 14; if (k % 16 === 8) { p.rect(k - 2, 122 + sag, 4, 5, 1); p.glow(k, 126 + sag, 16, 0.4); } else p.set(k, 121 + sag, 0.08); }
  }
  for (const x of [mid - 200, mid + 210]) if (x > 10 && x < w - 20) { p.glow(x + 18, 214, 90, late ? 0.5 : 0.3); lantern(p, x, 262, 20); }
  return p;
}
