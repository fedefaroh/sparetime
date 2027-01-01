// Night Drive's opening: where the road splits. The town and its lit letters one way, the coast and its board the other, and you
// waiting between them with NIGHT DRIVE painted on the tar in front of you. No React.
import { Light } from "./night-drive-light.js";
import { bodyOf, drawBody } from "./night-drive-body.js";
import { carOf } from "./night-drive.js";
import { plateFor } from "./night-drive-draw.js";
import { drawFar, lumpsAt } from "./night-drive-far.js";
import { drawHouse } from "./night-drive-house.js";
import { drawPlace } from "./night-drive-places.js";
import { drawSprite, drawStone, plant } from "./night-drive-scenery.js";
import { squares, wide } from "./night-drive-letters.js";
import { airOf } from "./night-drive-sky.js";
import { drawUnder, halfLong } from "./night-drive-workshop.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const speck = (x, y = 0) => { const h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263, 1274126177); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export const HALF = 5, SPLIT = 15, GATE = 30; // half the road, where it starts to split, and where the two signs stand
// What the ground is made of: how many specks to a metre across and along, from far off, nearer, and at your feet.
const [TAR, KERB, TURF] = [[30, 7, 45, 34, 150, 130], [12, 6, 40, 30, 130, 110], [12, 6, 40, 30, 130, 110]];
function grain(m, z, fine, finest, [a, b, c, d, e, f]) {
  const far = fine < 1 ? speck(Math.floor(m * a), Math.floor(z * b)) : 0;
  if (fine <= 0) return far;
  const near = finest < 1 ? speck(Math.floor(m * c), Math.floor(z * d)) : 0;
  return mix(far, finest > 0 ? mix(near, speck(Math.floor(m * e), Math.floor(z * f)), finest) : near, fine);
}
const PAINT = ["NIGHT", "DRIVE"].map((word) => { const long = wide(word), on = new Set(); squares(word, (u, v) => on.add(v * 40 + u)); return { wide: long, on }; });

/** Where you're looking from. The two signs always fit, however narrow it is, and `high` is how tall the car is, so that it never hides what's painted in front of it. */
export function look(w, h, high = 1.5) {
  const tall = h > w * 1.15, more = clamp(high - 1.5, 0, 1.2), up = (tall ? 6.6 : 5.1) + more * 1.2, carAt = (tall ? 9 : 9.3) - more, horizon = Math.round(h * 0.37);
  const reach = Math.min(tall ? Math.min(w * 1.02, h * 0.62) : Math.min(w * 0.56, h * 1.02), ((h - horizon - 8) * carAt) / up); // and all of the car is above the dashboard
  const room = w / 2 / (reach / GATE); // metres to the edge of the picture where the signs stand
  const spread = Math.min(12, room * 0.52), k = spread / (GATE - SPLIT) ** 1.35;
  return { w, h, tall, k, spread, one: Math.min(0.4, (Math.min(spread * 2 - 1, (room - 0.5) * 0.98) - 1.6) / 27), eye: { middle: w / 2, horizon, reach, up, g: reach / 200 }, carAt, paintAt: Math.max(tall ? 13.3 : 14.2, (carAt * up) / (up - Math.max(1.5, high)) + 1.6) };
}
/** How far out from the middle each road has gone by here, and how much it's leaning. */
export const bend = (v, z) => (z > SPLIT ? v.k * (z - SPLIT) ** 1.35 : 0);
export const lean = (v, z) => (z > SPLIT ? v.k * 1.35 * (z - SPLIT) ** 0.35 : 0);
/** Where the car is `far` along, going `way` (-1 left, 1 right). */
export function onTheWay(v, way, far) { const z = v.carAt + far; return { x: way * bend(v, z), z, yaw: Math.atan(way * lean(v, z)) }; }
/** Where each sign and its road are in the picture, to press. */
export function places(v) {
  const s = v.eye.reach / GATE, mid = v.w / 2, px = v.spread * s, half = (27 * v.one + 2) * s / 2, top = v.eye.horizon - (6.3 + 17 * v.one - v.eye.up) * s;
  return [-1, 1].map((way) => ({ way, x: mid + way * px - half, y: Math.max(2, top - 4), w: half * 2, sign: (17 * v.one + 1) * s, h: v.eye.horizon + 26 * v.eye.g - top }));
}

/** Everything but the car. `lamps` is how bright its headlights are, and `aim` which way they point, -1 to 1. `bulbs` and `board` are how bright each sign is. */
export function drawFork(p, v, { lamps = 1, aim = 0, bulbs = 1, board = 1 } = {}) {
  const { eye } = v, { middle, horizon, reach, up, g } = eye, { width: w, height: h, level } = p;
  const to = (x, y, z) => [middle + (x * reach) / z, horizon + ((up - y) * reach) / z, reach / z];
  const air = airOf("night", "clear"), nose = v.carAt + 2, turn = aim * 0.42;
  const beam = (x, z) => {
    if (!lamps) return 0;
    const [dx, dz] = [x, z - nose], ahead = dx * Math.sin(turn) + dz * Math.cos(turn), side = dx * Math.cos(turn) - dz * Math.sin(turn);
    if (ahead <= 0) return 0;
    const wide = 1.7 + ahead * 0.34, d = Math.min(Math.abs(side - 0.6), Math.abs(side + 0.6));
    return lamps * 1.5 * Math.exp(-ahead / 26) * Math.min(1, ahead / 3) * Math.exp(-((d / wide) ** 2) * 1.6);
  };
  // the sky: night over the town, and the last of the light over the sea
  drawFar(p, eye, 2.5, { ticks: 0, road: "mast" }, true, { ...air, low: 0.27, dark: 0.2, moon: 0 }, 0);
  const sunX = middle + Math.min(w * 0.42, v.spread * (v.tall ? 0.9 : 1.3) * reach / GATE);
  for (let y = 0; y < horizon; y += 1) for (let x = p.left; x < p.right; x += 1) {
    const [dx, dy] = [(x - sunX) / (110 * g), (horizon - y) / (52 * g)];
    level[y * w + x] += 0.62 * Math.exp(-dx * dx - dy * dy) * (0.86 + 0.14 * Math.sin(y * 0.55 / g + Math.sin(x * 0.02 / g) * 3));
  }
  // the hill the town climbs, on the left
  const hill = (x) => 15 * Math.exp(-(((x + v.spread * 5.2) / 38) ** 2)) + 3 * Math.exp(-(((x + 14) / 20) ** 2));
  for (let x = p.left; x < p.right; x += 1) { const m = ((x - middle) * 118) / reach; if (m > 26) break; const top = to(0, hill(m) + speck(x >> 1, 4) * 0.5, 118)[1]; p.rect(x, top, 1, horizon - top + 2, (cx, cy) => 0.09 + speck((cx * 0.6) | 0, (cy * 0.6) | 0) * 0.07); }
  const behind = places(v);
  const home = (x, y, z, k, light = 1) => {
    const [hx, hy, s] = to(x, y, z), wide = 7 * s;
    if (behind.some((b) => hx + wide > b.x - 2 && hx < b.x + b.w + 2 && hy - 8 * s < b.y + b.sign + 2)) return; // nobody's window in the letters
    if (k % 3 === 0) drawSprite(p, plant("broadleaf", k), hx - 1.5 * s, hy + s, 8 * s, 0.4, 0.1, 0.1);
    p.rect(hx, hy - 4.2 * s, wide, 5 * s, (0.24 + speck(k, 43) * 0.14) * light); p.shape([[hx - 0.7 * s, hy - 4.2 * s], [hx + s, hy - 7.2 * s], [hx + wide - s, hy - 7.2 * s], [hx + wide + 0.7 * s, hy - 4.2 * s]], 0.13);
    p.rect(hx + wide * 0.7, hy - 8.4 * s, Math.max(1, 0.8 * s), 1.8 * s, 0.16);
    for (const at of [1, 4.2]) if (speck(k, at * 9) > 0.22) p.rect(hx + at * s, hy - 3 * s, Math.max(1, 1.5 * s), Math.max(1, 1.7 * s), 0.95);
  };
  const [cx, cy, cs] = to(-v.spread * 3.6, hill(-v.spread * 3.6) - 1, 116); // its church
  p.rect(cx, cy - 11 * cs, 4 * cs, 12 * cs, 0.3); p.shape([[cx - 0.6 * cs, cy - 11 * cs], [cx + 2 * cs, cy - 23 * cs], [cx + 4.6 * cs, cy - 11 * cs]], 0.17); p.rect(cx + 1.4 * cs, cy - 8.5 * cs, Math.max(1, 1.2 * cs), Math.max(2, 2.4 * cs), 0.95);
  Array.from({ length: 78 }, (_, k) => [-108 + speck(k, 41) * 104, 52 + speck(k, 42) * 62, k]).sort((a, b) => b[1] - a[1]).forEach(([x, z, k]) => { if (x < -4 && Math.abs(x + 3.5 + bend(v, z)) > HALF * Math.hypot(1, lean(v, z)) + 6) home(x, hill(x * 118 / z) * clamp((z - 58) / 54), z, k); });

  // the ground
  const quay = (z) => bend(v, z) - HALF * Math.hypot(1, lean(v, z)) - 2.2; // where the land stops, on the far side of the road to the coast
  const isSea = (m, z) => z > 33 && m > 1.2 + Math.sin(z * 0.3) * 0.8 - (z - 33) * 0.02 && (m < quay(z) || z > 112);
  const headland = v.tall ? v.spread * 5.4 : v.spread * 7.7;
  for (let y = Math.max(0, horizon); y < h; y += 1) {
    const z = (reach * up) / (y - horizon + 0.4), px = reach / z, c = bend(v, z), n = Math.hypot(1, lean(v, z));
    // As on the drives: over to a finer grain the nearer it is, so the road at your feet is never in blocks.
    const cell = (up * px * px) / reach / 7, fine = clamp((cell - Math.min(3, g * 1.5)) / 4), finest = clamp((cell - 14) / 16);
    for (let x = p.left; x < p.right; x += 1) {
      const m = (x + 0.5 - middle) / px;
      if (isSea(m, z)) { // the sea, with the light lying across it
        const line = Math.floor(Math.log(y - horizon + 3) * 19), place = x / g / (4 + (y - horizon) * 0.3) + speck(line, 91) * 9, crest = Math.abs((place % 1) * 2 - 1) < 0.8, swell = speck(Math.floor(place), line * 5);
        const path = Math.exp(-(((x - sunX) / g / (15 + (y - horizon) * 0.5)) ** 2)) * (swell > 0.3 && crest ? 0.62 : 0.16);
        level[y * w + x] = 0.2 + path + (crest ? (swell > 0.66 ? 0.08 : swell < 0.2 ? -0.03 : 0) : 0); continue;
      }
      let d = z < SPLIT + 6 ? Math.abs(m) - HALF : 99, own = 0, ang = 1;
      for (const way of [-1, 1]) { const e = Math.abs(m - way * c) / n - HALF; if (e < d) { d = e; own = way; ang = n; } }
      const lit = beam(m, z), lane = own ? (m - own * c) / ang : m;
      let town = 0; for (const lz of [23, 34, 47, 62]) { const lx = -bend(v, lz) - HALF * Math.hypot(1, lean(v, lz)) - 1.2; town += 0.55 * Math.exp(-(((m - lx) / 4.4) ** 2) - ((z - lz) / 4.6) ** 2); }
      const thin = 0.45 / px, fog = clamp((z - 30) / 130) * 0.75; let tone;
      if (d < 0) {
        const wet = 0.25 + grain(m, z, fine, finest, TAR) * 0.08;
        tone = wet * (0.62 + lit * 1.7 + town * 1.2);
        if (d > -0.42 && d < -0.42 + 0.2 + thin && z < 90) tone = 0.27 + lit * 0.7 + town * 0.4;
        else if (Math.abs(lane) < 0.1 + thin * 0.8 && (own ? z > SPLIT + 9 : z < 10.4) && (z * ang) % 6 < 3) tone = 0.2 + lit * 0.7 + town * 0.4;
        // the name, painted long so that it reads from a car
        const from = v.paintAt, deep = v.tall ? 5 : 4.6;
        PAINT.forEach(({ wide: long, on }, row) => {
          const top = from + deep * (2 - row) + (1 - row) * 1.3, a = 7.6 / 27, u = Math.floor((m + (long * a) / 2) / a), q = Math.floor(((top - z) / deep) * 7);
          if (z < top && z > top - deep && u >= 0 && u < long && on.has(q * 40 + u)) tone = (0.13 + lamps * 0.08 + Math.min(0.78, lit * 1.05)) * (1 - 0.2 * clamp((lumpsAt(m * 9 + 40, z * 7) - 0.56) * 7) - grain(m, z, fine, finest, TAR) * 0.09); // worn a little, in patches
        });
      } else if (d < 0.35) tone = (0.3 + grain(m, z, fine, finest, KERB) * 0.1) * (0.5 + lit * 1.2 + town);
      else tone = (0.085 + town * 0.13 + lit * 0.34) * (0.55 + grain(m, z, fine, finest, TURF) * 0.8 + speck(Math.floor(m * 1.6), Math.floor(z * 0.8)) * 0.14);
      level[y * w + x] = mix(tone, m < 0 ? 0.12 : 0.2, fog);
    }
  }
  // the headland, and the light on the end of it
  const cliff = [[headland - 13, -2], [headland - 11, 3], [headland - 7, 6], [headland, 8.4], [headland + 9, 9], [headland + 26, 11], [headland + 70, 12], [headland + 70, -3]].map(([x, y]) => to(x, y, 122).slice(0, 2));
  p.shape(cliff, (x, y) => 0.07 + speck((x * 0.6) | 0, (y * 0.5) | 0) * 0.1);
  drawPlace(p, "lighthouse", to(headland + 1, 11.5, 121), 0.62, to(0, 8, 121)[1]);

  // what stands about, furthest first
  const things = [], add = (z, draw) => things.push([z, draw]);
  const grow = (kind, x, z, size, k, dim = 1) => add(z, () => { const [sx, sy, s] = to(x, 0, z); drawSprite(p, plant(kind, k), sx, sy + 0.1 * s, size * s, (0.2 + beam(x * 0.86, z) * 0.62) * dim, 0.12, clamp((z - 30) / 140) * 0.7, Infinity, k % 2 === 1); });
  for (let k = 0; k < 20; k += 1) { const z = 26.6 + k * 0.75, gap = bend(v, z) - HALF * Math.hypot(1, lean(v, z)) - 1.2; if (gap < 0.3) continue; const x = -gap + speck(k, 51) * Math.min(gap * 2, gap + 1.5); grow(k === 9 || k === 14 ? "conifer" : k === 17 ? "broadleaf" : "bush", x, z, k === 9 || k === 14 ? 6 : k === 17 ? 5.4 : 1.3 + speck(k, 53) * 0.8, k, 0.8); }
  for (let k = 0; k < 5; k += 1) grow(k % 2 ? "flowers" : "bush", (speck(k, 61) * 2 - 1) * 0.7, 25.4 + k * 0.5, 1.2 + speck(k, 62) * 0.7, k + 2, 1.15);
  for (let k = 0; k < 15; k += 1) { const z = 12 + k * 1.9, x = -bend(v, z) - HALF * Math.hypot(1, lean(v, z)); grow(k % 3 ? "bush" : "broadleaf", x - 5.6 - speck(k, 71) * 4, z, k % 3 ? 2.3 : 5.2 + speck(k, 72), k + 5, 0.7); }
  for (let z = 11; z < 74; z += 2.6) for (const way of [-1, 1]) { // a stone wall to the town, a rail along the sea
    const on = z + 2.6, side = (q) => way * (bend(v, q) + HALF * Math.hypot(1, lean(v, q)) + 1.9), inner = (q) => quay(q) + 1.2;
    if (way > 0 && z > 30) add(z + 1, () => { const lit = 0.3 + beam(inner(z), z) * 0.7; for (const y of [0.5, 0.95]) { const [ax, ay, as] = to(inner(z), y, z), [bx, by, bs] = to(inner(on), y, on); p.shape([[ax, ay], [bx, by], [bx, by - Math.max(1, 0.15 * bs)], [ax, ay - Math.max(1, 0.15 * as)]], lit); } const [px, py, s] = to(inner(z), 0, z); p.rect(px - 0.1 * s, py - 1.12 * s, Math.max(1, 0.2 * s), 1.12 * s, lit * 0.85); });
    add(z + 1, () => {
      const [a, b] = [side(z), side(on)], lit = 0.17 + beam(a, z) * 0.8, fog = clamp((z - 26) / 120) * 0.8;
      if (way < 0) { drawStone(p, "wall", to(a, 0, z), to(b, 0, on), 1, 1, z, 2.6, [lit * 1.5, lit * 1.5], [0.12, fog], Infinity); return; }
      for (const y of [0.5, 0.95]) { const [ax, ay, as] = to(a, y, z), [bx, by, bs] = to(b, y, on); p.shape([[ax, ay], [bx, by], [bx, by - Math.max(1, 0.15 * bs)], [ax, ay - Math.max(1, 0.15 * as)]], mix(lit * 1.7, 0.2, fog)); }
      const [px, py, s] = to(a, 0, z); p.rect(px - 0.1 * s, py - 1.12 * s, Math.max(1, 0.2 * s), 1.12 * s, mix(lit * 1.5, 0.2, fog));
      const [qx, qy, qs] = to(a - 1, 0, z); if (Math.round(z / 2.6) % 2) { p.rect(qx - 0.12 * qs, qy - 1 * qs, Math.max(1, 0.24 * qs), 1 * qs, Math.min(0.97, 0.34 + beam(a, z) * 1.3)); p.rect(qx - 0.12 * qs, qy - 0.8 * qs, Math.max(1, 0.24 * qs), Math.max(1, 0.2 * qs), 0.04); }
    });
  }
  const lantern = (x, z) => add(z, () => {
    const [lx, ly, t] = to(x, 0, z), iron = 0.05; p.glow(lx, ly - 4.2 * t, Math.min(56 * g, 3.4 * t), 0.5);
    p.rect(lx - 0.18 * t, ly - 0.6 * t, 0.36 * t, 0.6 * t, iron); p.rect(lx - 0.06 * t, ly - 3.8 * t, Math.max(1, 0.12 * t), 3.8 * t, iron); p.rect(lx - 0.03 * t, ly - 3.8 * t, Math.max(0.5, 0.03 * t), 3.8 * t, 0.34);
    p.shape([[lx - 0.18 * t, ly - 3.8 * t], [lx - 0.32 * t, ly - 4.5 * t], [lx + 0.32 * t, ly - 4.5 * t], [lx + 0.18 * t, ly - 3.8 * t]], 1.1); p.shape([[lx - 0.4 * t, ly - 4.5 * t], [lx, ly - 4.9 * t], [lx + 0.4 * t, ly - 4.5 * t]], iron);
  });
  for (const z of [23, 34, 47, 62]) lantern(-bend(v, z) - HALF * Math.hypot(1, lean(v, z)) - 1.2, z);
  if (!v.tall) { // somebody's house, where the town begins
    for (let bay = 2; bay >= 0; bay -= 1) add(15 + bay * 4, () => { const [z, on, m] = [13 + bay * 4, 17 + bay * 4, -13.4]; drawHouse(p, { near: to(m, 0, z), far: to(m, 0, on), back: to(m - 6.4, 0, z), ridge: to(m - 3.2, 0, z), farRidge: to(m - 3.2, 0, on), bay, which: 5, light: 0.5 + beam(m, z) * 0.3, dim: 0.34, lights: [true, false, true], snow: 0, haze: 0.12, fog: 0.03 }, Infinity); });
    grow("conifer", 16.5, 15.5, 12, 1, 0.62); grow("bush", 13.6, 14.4, 2.6, 6, 0.8); grow("flowers", 12.4, 13.6, 1.5, 3); grow("broadleaf", 19, 21, 8, 2, 0.6);
  }
  add(GATE, () => signs(p, v, to, { beam, bulbs, board }));
  things.sort((a, b) => b[0] - a[0]).forEach(([, draw]) => draw());
}

function signs(p, v, to, { beam, bulbs, board }) {
  const z = GATE, one = v.one, base = 6.1, top = base + 16.6 * one;
  const box = (x, y, wide, down, tone) => { const [ax, ay] = to(x, y, z), [bx, by] = to(x + wide, y - down, z); p.rect(Math.round(ax), Math.round(ay), Math.max(1, Math.round(bx) - Math.round(ax)), Math.max(1, Math.round(by) - Math.round(ay)), tone); };
  const [, , s] = to(0, 0, z), dot = Math.max(2, Math.round(one * s)), half = (13.5 * dot) / s + (v.tall ? 0.55 : 0.95), deep = (15 * dot) / s; // a letter's square is a whole number of pixels, so every stroke is as thick as the next
  const words = (list, x, put) => list.forEach((word, row) => { const [ax, ay] = to(x, top - 0.1, z), left = Math.round(ax - (wide(word) * dot) / 2), head = Math.round(ay) + row * dot * 8; squares(word, (u, q) => put(left + u * dot, head + q * dot)); });
  { // lit letters on an iron frame, over the road to town
    const x = -v.spread, iron = 0.05;
    for (const a of [x - half, x + half]) { box(a - 0.17, top + 0.3, 0.34, top + 0.3, iron); box(a - 0.17, top + 0.3, 0.09, top + 0.3, 0.24); box(a - 0.45, 0.8, 0.9, 0.8, 0.12); }
    for (const y of [top + 0.16, base + 7.9 * one, base + 0.1]) { box(x - half, y, half * 2, 0.16, iron); box(x - half, y, half * 2, 0.05, 0.2); }
    for (let k = 1; k < 10; k += 1) box(x - half + (k * half) / 5, top, 0.07, 16 * one, 0.08);
    const [cx, cy] = to(x, base + 8 * one, z); p.glow(cx, cy, half * 1.5 * s, 0.26 * bulbs);
    words(["NIGHT", "SHIFT"], x, (a, b) => p.rect(a - 1, b - 1, dot + 2, dot + 2, 0.03));
    words(["NIGHT", "SHIFT"], x, (a, b) => p.rect(a, b, dot, dot, 0.16 + 0.7 * bulbs));
    if (dot > 5 && bulbs > 0.4) words(["NIGHT", "SHIFT"], x, (a, b) => p.disc(a + (dot - 1) / 2, b + (dot - 1) / 2, dot * 0.24, 1.2));
    else if (dot > 2 && bulbs > 0.4) words(["NIGHT", "SHIFT"], x, (a, b) => p.set(a + (dot >> 1), b + (dot >> 1), 1.2));
  }
  { // a painted board on two posts, over the road to the sea, that only shows when there's light on it
    const x = v.spread, lit = Math.min(1, 0.5 + beam(x, z) * 0.95) * board;
    for (const a of [x - half + 0.5, x + half - 0.8]) { box(a, base + 0.4, 0.36, base + 0.4, 0.2); box(a, base + 0.4, 0.1, base + 0.4, 0.42); box(a - 0.15, 0.7, 0.66, 0.7, 0.3); }
    box(x - half - 0.1, top + 0.65, half * 2 + 0.2, deep + 1.5, 0.03); box(x - half, top + 0.55, half * 2, deep + 1.3, 0.95 * lit); box(x - half + 0.22, top + 0.33, half * 2 - 0.44, deep + 0.86, 0.1);
    words(["JUST", "DRIVE"], x, (a, b) => p.rect(a, b, dot, dot, lit));
  }
}

/** The car over the top of it. `blink` is -1 or 1 while that side's light is showing. */
export function drawCar(p, v, car, { x = 0, z = v.carAt, yaw = 0, blink = 0, lamps = 1, still = false, tick = 0, braking = true }) {
  const { eye } = v, s = eye.reach / z, ground = eye.horizon + eye.up * s;
  const body = bodyOf(car);
  drawUnder(p, eye, { half: body.half - 0.12, long: halfLong({ body }) - 0.12, turn: yaw, much: 0.8, x, z });
  drawBody(p, car, eye, { soft: true, x, z, ground: 0, yaw, roll: 0, pitch: 0, steer: 0, light: 0.5, braking, reversing: false, lamps: [lamps > 0, lamps > 0], tick, fine: eye.g > 2, words: eye.g > 2 ? plateFor(carOf(car).name) : "" });
  const [mx, my] = [eye.middle + x * s, ground];
  if (blink) { const bx = mx + blink * (car.body?.half ?? 0.85) * 0.86 * s * Math.cos(yaw), by = my - 0.86 * s; p.rect(bx - 0.13 * s, by - 0.1 * s, Math.max(2, 0.26 * s), Math.max(2, 0.2 * s), 1.3); p.glow(bx, by, 1.3 * s, 0.6); }
  if (!still) for (let k = 0; k < 7; k += 1) { const t = ((tick * 0.012 + k / 7) % 1); p.glow(mx - 0.55 * s - Math.sin(t * 5 + k) * 0.12 * s, my - (0.35 + t * 1.1) * s, (0.12 + t * 0.4) * s, 0.16 * (1 - t)); }
}

/** When things happen as you arrive, in sixtieths of a second: your headlights come on, then the town's letters, then there's light on the board. */
export const INTRO = Object.freeze({ lamps: 34, letters: 70, board: 98, done: 126 });
const flicker = (t) => (t < 0 ? 0 : t < 5 ? 0.7 : t < 10 ? 0.1 : t < 14 ? 0.85 : t < 20 ? 0.35 : 1);
/** Puts the picture together `since` you got here. `shot(id)` gives the light in each of the pictures it's made from, only as wide as what `p` is drawing, and `side` is how far your headlights have swung to a way, -1 to 1. */
export function drawArriving(p, shot, since, side = 0) {
  const { lamps, letters, board, done } = INTRO;
  const [from, to, much] = since < letters - 2 ? ["dark", "road", flicker(since - lamps)]
    : since < board - 2 ? ["road", "town", flicker(since - letters)]
      : since < done - 2 ? ["town", "both", clamp((since - board) / 22)]
        : ["both", side < 0 ? "left" : "right", Math.abs(side)];
  const [one, two] = [shot(much >= 1 ? to : from), much > 0 && much < 1 ? shot(to) : null];
  const wide = p.right - p.left;
  for (let y = 0; y < p.height; y += 1) {
    const [row, at] = [y * wide, y * p.width + p.left];
    if (two) for (let x = 0; x < wide; x += 1) p.level[at + x] = one[row + x] + (two[row + x] - one[row + x]) * much;
    else p.level.set(one.subarray(row, row + wide), at);
  }
}

// The sort of evening each picture is of: what's lit, and which way the headlights point.
const LIT = { dark: { lamps: 0, bulbs: 0, board: 0.25 }, road: { lamps: 1, bulbs: 0, board: 0.25 }, town: { lamps: 1, bulbs: 1, board: 0.25 }, both: {}, left: { aim: -1, board: 0.75 }, right: { aim: 1, bulbs: 0.72, board: 1 } };
/** Draws the opening again and again. Each kind of light is drawn once and kept, and what you see is one fading into another, with the car over the top. */
export function createOpening() {
  let [known, view, kept, last] = ["", null, {}, null];
  const shot = (id) => {
    if (!kept[id]) {
      const { width, height, left, right } = last;
      const p = new Light(width, height).strip(left, right);
      drawFork(p, view, LIT[id]);
      const wide = right - left;
      if (wide === width) kept[id] = p.level;
      else {
        kept[id] = new Float32Array(wide * height);
        for (let y = 0; y < height; y += 1) kept[id].set(p.level.subarray(y * width + left, y * width + right), y * wide);
      }
    }
    return kept[id];
  };
  return {
    /** `scene` is { car, since, side, pose }: `side` how far the headlights have swung, and `pose` for drawCar. */
    draw(p, { car, since, side, pose }) {
      const high = carOf(car).tall;
      const now = [p.width, p.height, p.left, p.right, high].join();
      if (now !== known) [known, view, kept] = [now, look(p.width, p.height, high), {}];
      last = { width: p.width, height: p.height, left: p.left, right: p.right };
      drawArriving(p, shot, since, side);
      drawCar(p, view, car, { z: view.carAt, ...pose });
    },
    /** Draws the next kind of light nobody's needed yet. True while there are more. */
    ahead() {
      const missing = Object.keys(LIT).filter((id) => !kept[id]);
      if (last && missing.length) shot(missing[0]);
      return missing.length > 1;
    },
  };
}
