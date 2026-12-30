// The falcon itself: sat on a glove, close enough to see its eye, and small, on the wing. No React.
import { Light } from "./night-drive-light.js";

const { abs, floor, ceil, max, min, round, hypot, sin, cos, sqrt, PI } = Math;
export const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };

/** A smooth closed outline through some points. */
export function smooth(points, steps = 8) {
  const out = [], n = points.length;
  for (let i = 0; i < n; i += 1) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((by) => points[(i + by + n) % n]);
    for (let k = 0; k < steps; k += 1) { const t = k / steps, at = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([at(0), at(1)]); }
  }
  return out;
}
/** Fills any outline, dents and all. */
export function fill(p, points, value) {
  const top = max(0, floor(min(...points.map(([, y]) => y)))), bottom = min(p.height - 1, ceil(max(...points.map(([, y]) => y))));
  for (let y = top; y <= bottom; y += 1) {
    const hits = [];
    for (let i = 0; i < points.length; i += 1) { const [ax, ay] = points[i], [bx, by] = points[(i + 1) % points.length]; if (ay <= y + 0.5 !== by <= y + 0.5) hits.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax)); }
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) for (let x = max(0, round(hits[i])); x < min(p.width, round(hits[i + 1])); x += 1) { const v = typeof value === "function" ? value(x, y) : value; if (v !== null) p.level[y * p.width + x] = v; }
  }
}

/**
 * The falcon on a fist, its feet at (x, y) and `k` pixels to one of its own units, about a hundred high and facing right. `wake` runs from 0, asleep in
 * the dark, to 1; `eye` is how far open that is; `puff` is its breath, and `light` how much of the sun is on it.
 */
export function perched(p, x, y, k, { eye = 1, puff = 0, light = 1, turn = 0 } = {}) {
  const at = ([a, b]) => [x + a * k, y - b * k], out = (points) => smooth(points).map(at), L = (v) => (px, py) => (typeof v === "function" ? v((px + 0.5 - x) / k, (y - py - 0.5) / k) : v) * light;
  const draw = (points, v) => { const line = out(points); fill(p, line, L(v)); };
  const edge = (points, v, by) => { const line = out(points), cx = line.reduce((s, q) => s + q[0], 0) / line.length, cy = line.reduce((s, q) => s + q[1], 0) / line.length; fill(p, line.map(([a, b]) => { const d = hypot(a - cx, b - cy) || 1; return [a + ((a - cx) / d) * by, b + ((b - cy) / d) * by]; }), v); };
  const rim = max(1, k * 0.9), b = puff * 0.8;
  // Tail, barred, and hanging below the fist.
  const tail = [[-15, 14], [-23, -8], [-31, -31], [-26, -35], [-19, -33], [-9, -10], [-4, 10]];
  edge(tail, 0.02, rim); draw(tail, (a, c) => (abs(((c - a * 0.35 + 60) / 6.5) % 1) < 0.34 ? 0.34 : 0.17) + (a < -24 - c * -0.02 && c < -29 ? 0.4 : 0));
  // Breast: pale, with a row of bars that follow it round.
  const body = [[1, 82], [13, 77], [21 + b, 62], [23 + b, 45], [17, 26], [9, 10], [-6, 6], [-14, 20], [-18, 45], [-13, 68]];
  edge(body, 0.02, rim);
  draw(body, (a, c) => {
    const round3 = 0.62 + 0.38 * sqrt(max(0, 1 - ((a - 8) / 19) ** 2)), low = max(0, min(1, (68 - c) / 24)), bar = ((c + ((a - 6) / 9) ** 2 * 1.6) / 4.6) % 1, dash = speck(floor((a + 40) / 3.4 + floor((c + ((a - 6) / 9) ** 2 * 1.6) / 4.6) * 0.5), floor(c / 4.6));
    return (0.97 - (bar < 0.34 && dash > 0.24 ? 0.62 * low : 0)) * round3 * (a > 17 + b ? 1.05 : 1);
  });
  // The near leg, feathered to the toes.
  const thigh = [[-1, 27], [9, 26], [13, 15], [9, 3], [3, 1], [-4, 8], [-5, 19]];
  edge(thigh, 0.1, rim * 0.7); draw(thigh, (a, c) => (((c + a * 0.2 + 20) / 3.6) % 1 < 0.32 ? 0.5 : 0.92) - (a < 0 ? 0.18 : 0));
  // The folded wing: small scales at the shoulder, then longer and longer feathers down to the point.
  const wing = [[-6, 74], [2, 66], [4, 52], [-1, 34], [-10, 14], [-21, -9], [-28, -22], [-29, -12], [-26, 14], [-23, 40], [-17, 64]];
  edge(wing, 0.02, rim);
  draw(wing, (a, c) => {
    const down = max(0, min(1, (72 - c) / 90)), lit = 0.2 + 0.1 * max(0, 1 - abs(a + 9 + down * 12) / 12) + (c > 52 ? 0.05 : 0);
    if (c > 30) { const row = floor(c / 5.2), col = (a + (row % 2) * 2.8) / 5.6, inX = abs(col - floor(col) - 0.5) * 2, inY = c / 5.2 - row; return inY < 0.18 + inX * inX * 0.26 ? 0.47 : lit; }
    const along = (a + c * -0.42 + 60) / 4.4, n = floor(along); return along - n < 0.2 ? 0.44 : lit * (0.74 + speck(n, 3) * 0.4);
  });
  // The head: a dark hood of its own, a white cheek, and the mark below the eye that every falcon has.
  const head = [[-3 + turn, 92], [6 + turn, 97], [15 + turn, 94], [20 + turn, 86], [18 + turn, 77], [11, 71], [1, 70], [-7, 76], [-7 + turn, 85]];
  edge(head, 0.02, rim);
  draw(head, (a, c) => { const u = a - turn, cheek = c < 82.5 && hypot((u - 8.5) / 9.5, (c - 75) / 8.5) < 1, mid = 12.4 - (83 - c) * 0.22, mark = c > 72 && abs(u - mid) < 2.9 - (83 - c) * 0.14, cap = 0.19 + 0.2 * max(0, 1 - hypot(u - 4, c - 95) / 9); return mark ? 0.12 : cheek ? 0.93 : cap; });
  const beak = [[17.5 + turn, 88.5], [22.5 + turn, 87.5], [26 + turn, 84], [26.2 + turn, 79.2], [23.6 + turn, 80.8], [21 + turn, 81.4], [17.8 + turn, 81.6]];
  edge(beak, 0.02, rim * 0.8); draw(beak, (a, c) => (a - turn < 20.4 ? 0.88 : 0.34 + max(0, c - 84) * 0.08));
  const [ex, ey] = at([12.2 + turn, 86]), r = 3.5 * k;
  for (let j = floor(-r - 1); j <= r + 1; j += 1) for (let i = floor(-r - 1); i <= r + 1; i += 1) {
    const d = hypot(i, j) / r; if (d > 1) continue;
    const shut = -j / r > eye * 2 - 1.02; // the lid comes down from the top
    p.set(ex + i, ey + j, (d > 0.74 ? 0.86 : shut ? (abs(j / r + eye * 2 - 1.02) < 0.3 ? 0.05 : 0.36) : 0.015) * light);
  }
  if (eye > 0.6) { const g = max(1, round(k * 1.15)); p.rect(floor(ex + r * 0.05), floor(ey - r * 0.55), g, g, light); }
  return { x: ex, y: ey };
}
/** Its toes, which go over whatever it's sat on. */
export function toes(p, x, y, k, light = 1) {
  for (const [a, b] of [[-1, 1], [4.5, 0], [10, 1.4]]) for (let i = 0; i <= 10; i += 1) { const t = i / 10, cx = x + (a + t * 5.5) * k, cy = y - (b + 2.4 * sin(t * PI) - t * 3.4) * k, r = (1.75 - t * 0.7) * k; p.disc(cx, cy, r + max(1, k * 0.45), 0.02); }
  for (const [a, b] of [[-1, 1], [4.5, 0], [10, 1.4]]) for (let i = 0; i <= 10; i += 1) { const t = i / 10, cx = x + (a + t * 5.5) * k, cy = y - (b + 2.4 * sin(t * PI) - t * 3.4) * k, r = (1.75 - t * 0.7) * k; p.disc(cx, cy, max(0.6, r), (t > 0.82 ? 0.05 : (floor(t * 8) % 2 ? 0.72 : 0.9)) * light); }
}

/** A leather glove, held out from the left: the cuff, the back of the hand and a fist at (x, y). */
export function glove(p, x, y, k, light = 1) {
  const at = (points) => smooth(points).map(([a, b]) => [x + a * k, y - b * k]);
  const hide = (base) => (px, py) => { const a = (px - x) / k, b = (y - py) / k; return (base * (0.72 + 0.4 * max(0, min(1, (b + 26 + a * 0.18) / 26))) + (speck(px >> 1, py >> 1) - 0.5) * 0.05) * light; };
  const arm = [[-150, -86], [-96, -52], [-50, -27], [-42, -10], [-54, 2], [-104, -20], [-160, -48]], cuff = [[-74, -47], [-40, -28], [-29, -3], [-38, 8], [-52, 3], [-86, -16]], hand = [[-42, 3], [-24, 7], [-6, 3], [14, 2], [23, -4], [24, -14], [16, -22], [-4, -25], [-28, -24], [-40, -14]];
  for (const [shape, tone] of [[arm, 0.17], [cuff, 0.5], [hand, 0.42]]) { const line = at(shape), grow = max(1, k); for (const [dx, dy] of [[-grow, 0], [grow, 0], [0, -grow], [0, grow]]) fill(p, line.map(([a, b]) => [a + dx, b + dy]), 0.02); fill(p, line, hide(tone)); }
  const seam = (points, v) => { for (let i = 0; i < points.length - 1; i += 1) { const [a, b] = [points[i], points[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < long; d += 3.4) for (let e = 0; e < 1.9; e += 0.4) { const t = (d + e) / long; if (t < 1) p.set(x + (a[0] + (b[0] - a[0]) * t) * k, y - (a[1] + (b[1] - a[1]) * t) * k, v * light); } } };
  seam([[-69, -41], [-43, -26], [-34, -3]], 0.9); seam([[-80, -20], [-50, -1], [-39, 4]], 0.9);
  for (const [a, b] of [[15, -5], [15, -11], [12, -17]]) for (let t = 0; t < 1; t += 0.04) p.set(x + (a - 13 + t * 20) * k, y - (b - sin(t * PI) * 1.4) * k, 0.1 * light); // fingers
  for (let t = 0; t < 1; t += 0.01) { const a = -30 + t * 36, b = -4 - sin(t * PI) * 5; p.disc(x + a * k, y - b * k, max(0.6, k * 0.8), (floor(t * 24) % 2 ? 0.2 : 0.72) * light); } // the leash, back through the fingers
}

const CLEAR = -9;
/** The falcon on the wing, as a small see-through picture: { light, x, y } with its middle at (x, y). `beat` is -1, wings right down, to 1, right up; `tilt` is in radians. */
export function flying(k, beat, tilt) {
  const size = ceil(74 * k), p = new Light(size, size), o = size / 2, [c, s] = [cos(tilt), sin(tilt)];
  p.level.fill(CLEAR);
  const at = (points) => points.map(([a, b]) => [o + (a * c + b * s) * k, o + (a * s - b * c) * k]);
  const wing = (dark) => { const up = beat * 25, root = dark ? 3 : 0; return smooth([[8 + root, 3], [4 + root, 5 + up * 0.5], [-3 + root, 4 + up * 0.86], [-14 + root, 2 + up * 1.12], [-22 + root, up * 1.12 - 1], [-13 + root, up * 0.72 - 2], [-8 + root, up * 0.3 - 1], [-7 + root, -1]], 6); };
  const body = smooth([[19, 1.5], [15, 5], [8, 5.6], [-4, 4], [-15, 1.6], [-28, 1.5], [-29, -2], [-15, -2.6], [-2, -5], [9, -4.4], [16, -1.6]], 6);
  const parts = [[wing(true), 0.1], [body, (x, y) => { const [i, j] = [(x + 0.5 - o) / k, (y + 0.5 - o) / k], a = i * c + j * s, b = -(j * c - i * s); return a < -15 ? (floor((a + 40) / 3) % 2 ? 0.16 : 0.34) : b < 0.6 && a < 14 ? (floor((a + 40) / 2.6) % 2 ? 0.9 : 0.66) : a > 9 && b < 2 && a < 13 ? 0.9 : 0.15; }], [wing(false), (x, y) => (speck(x, y) > 0.8 ? 0.34 : 0.21)]];
  for (const [points] of parts) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) fill(p, at(points).map(([a, b]) => [a + dx, b + dy]), 0.93);
  for (const [points, v] of parts) fill(p, at(points), v);
  const [hx, hy] = at([[15, 2.6]])[0]; if (k > 0.5) p.set(hx, hy, 0.95);
  return { light: p, x: o, y: o };
}
