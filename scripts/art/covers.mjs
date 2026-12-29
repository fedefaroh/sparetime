// Every app's App Store cover: a scene somewhere in the valley outside Sparetime's
// window, 160 by 120. The Alder Street mast is somewhere in each one.
import { Light } from "../../src/lib/night-drive-light.js";
import { athlete, lookOf } from "../../src/lib/sports-ground-athletes.js";
import { KITS } from "../../src/lib/sports-ground-people.js";
import { GOODS } from "../../src/lib/high-street-draw.js";
import { wideOf, write } from "../../src/lib/high-street-letters.js";
import { cat } from "../../src/lib/sports-ground-oval.js";
import { pip } from "./deck.mjs";
import { drawPlant, drawPot } from "../../src/lib/windowsill-draw.js";
import { toneOf } from "../../src/lib/pixel-buffer.js";
import { PixelBuffer, limb, mast, poly, ring, seeded, text } from "./kit.mjs";
const W = 160, H = 120;
const land = (p, f, light, haze = 0.2) => { for (let x = 0; x < W; x++) { const t = f(x); for (let y = Math.round(t); y < H; y++) p.shade(x, y, light + ((y - t) / H) * haze); } };
const tree = (p, x, foot, tall, g) => { for (let j = 0; j < tall; j++) { const h = Math.round(j * 0.3 * (1 - (j % 4) * 0.09)); p.rect(x - h, foot - tall + j, h * 2 + 1, 1, g); } p.rect(x, foot, 1, 2, g); };
const house = (p, x, foot, w, h, wall, roof, lit, dim) => { p.rect(x, foot - h, w, h, wall); for (let q = 0; q <= w / 2 + 1; q++) p.rect(x - 1 + q, foot - h - q, w + 2 - q * 2, 1, roof); p.rect(x + 2, foot - h + 3, 3, 3, lit); if (w > 11) p.rect(x + w - 5, foot - h + 3, 3, 3, dim ?? lit); p.rect(x + (w >> 1) - 1, foot - 4, 2, 4, roof); p.rect(x + w - 3, foot - h - (w >> 1) - 1, 2, 5, roof); };

export const COVERS = {
  falcon(p) {
    const sx = 104, sy = 58;
    p.wash(0, 0, W, H, (x, y) => 0.3 + (y / 95) * 0.42 + Math.max(0, 0.42 - Math.hypot(x - sx, y - sy) / 150));
    p.disc(sx, sy, 27, 247);
    for (const [y, a, b] of [[47, 78, 140], [52, 96, 150], [67, 70, 118], [72, 88, 139]]) for (let x = a; x < b; x++) if (Math.sin(x * 0.3 + y) > -0.7) p.shade(x, y, 0.72);
    land(p, (x) => 88 + Math.sin(x * 0.045 + 1) * 6, 0.52);
    mast(p, 122, 90, 21, 84);
    land(p, (x) => 98 + Math.sin(x * 0.06 + 3) * 5, 0.32);
    const r = seeded(5); for (let i = 0; i < 26; i++) { const x = r() * W; tree(p, x | 0, (101 + Math.sin(x * 0.06 + 3) * 5) | 0, 4 + r() * 6, 30); }
    land(p, (x) => 111 + Math.sin(x * 0.08) * 3, 0.06, 0);
    // two crags with a gap to thread
    const crag = (s, x0) => { let w = 20; const q = seeded(x0 + 3); for (let y = 0; y < H; y++) { if (y % 7 === 0) w = 13 + (y / H) * 13 + q() * 7; for (let i = 0; i < w; i++) { const x = s > 0 ? i : W - 1 - i; const edge = w - i; p.shade(x, y, edge < 2 ? 0.02 : edge < 6 && s < 0 ? 0.34 : 0.1 + (((y + (i >> 1)) % 11) < 2 ? 0.12 : 0) + q() * 0.06); } } };
    crag(1, 4); crag(-1, 9);
    // the falcon
    const half = [[0, -13], [3, -11], [5, -6], [14, -13], [25, -17], [37, -14], [52, -3], [72, 17], [54, 8], [50, 9], [44, 3], [34, 1], [24, 3], [14, 8], [7, 11], [5, 18], [7, 34], [3, 32], [0, 34]];
    const turn = -0.34, cx = 78, cy = 48, at = ([x, y]) => [cx + (x * Math.cos(turn) - y * Math.sin(turn)) * 0.82, cy + (x * Math.sin(turn) + y * Math.cos(turn)) * 0.82];
    const all = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(at);
    poly(p, all.map(([x, y]) => [x + 1, y + 1]), 247); poly(p, all, 13);
    for (const s of [-1, 1]) for (let i = 10; i < 50; i += 4) { const [a, b] = at([s * i, -6 + Math.max(0, i - 26) * 0.4]); p.rect(a, b, 2, 1, 122); if (i < 40) { const [c, d] = at([s * (i + 1), -2 + Math.max(0, i - 26) * 0.4]); p.set(c, d, 163); } }
    for (let y = -2; y < 15; y += 3) for (let x = -3; x <= 3; x += 3) { const [a, b] = at([x + (y % 2), y]); p.set(a, b, 204); }
    for (const y of [20, 25, 30]) { const [a, b] = at([-4, y]), [c, d] = at([4, y]); p.line(a, b, c, d, 122); }
    const [hx, hy] = at([0, -12]); p.disc(hx, hy, 3, 13); p.set(hx - 1, hy - 1, 247); p.rect(hx - 3, hy - 4, 2, 2, 204);
  },
  notes(p) {
    p.wash(0, 0, W, H, (x, y) => 0.1 + Math.max(0, 0.16 - Math.hypot(x - 122, y - 40) / 420));
    // the window, and the valley at night
    p.rect(10, 6, 64, 58, 84); p.wash(13, 9, 58, 52, (x, y) => 0.04 + y / 300);
    const r = seeded(12); for (let i = 0; i < 26; i++) p.set(14 + r() * 56, 10 + r() * 28, r() > 0.5 ? 247 : 122);
    for (let x = 13; x < 71; x++) { const t = 45 + Math.sin(x * 0.12) * 4; for (let y = t | 0; y < 61; y++) p.shade(x, y, 0.2); }
    mast(p, 58, 47, 24, 163);
    for (let i = 0; i < 9; i++) p.rect(16 + r() * 34, 52 + r() * 7, 2, 1, 247);
    ring(p, 26, 19, 5, 247, 6); p.disc(28, 17, 4, 13); p.set(30, 17, 122);
    p.rect(40, 6, 3, 58, 84); p.rect(10, 33, 64, 3, 84); p.rect(7, 64, 70, 3, 122); p.rect(7, 67, 70, 1, 13);
    // the desk
    p.wash(0, 76, W, 44, (x, y) => 0.3 + Math.max(0, 0.34 - Math.hypot((x - 94) * 0.6, y - 16) / 100) + (((x * 0.13 + Math.sin(y * 0.9) * 3 + y * 5) % 9) < 0.7 ? -0.1 : 0));
    p.rect(0, 75, W, 1, 163);
    // lamp light, then the lamp
    for (let y = 34; y < 78; y++) { const s = (y - 34) * 0.95 + 13; for (let x = -s; x < s; x++) if (x + 121 < W) p.shade(121 + x - (y - 34) * 0.3, y, 0.36 + (1 - Math.abs(x) / s) * 0.3); }
    p.line(146, 77, 150, 42, 13); p.line(147, 77, 151, 42, 13); p.line(150, 42, 124, 19, 13); p.line(151, 41, 125, 18, 13); p.disc(150, 42, 2, 204); p.rect(136, 77, 22, 4, 13); p.rect(137, 77, 20, 1, 122);
    poly(p, [[115, 17], [127, 15], [138, 33], [103, 37]], 13); poly(p, [[117, 19], [120, 18], [116, 33], [107, 34]], 122); p.rect(105, 36, 32, 2, 247);
    // the open notebook
    poly(p, [[37, 113], [50, 73], [87, 77], [91, 77], [128, 73], [142, 113], [92, 118], [87, 118]], 13); p.rect(87, 78, 4, 38, 163); p.rect(89, 78, 1, 38, 84);
    poly(p, [[40, 110], [52, 74], [87, 78], [87, 115]], (x) => (x > 81 ? 0.7 : 0.96)); poly(p, [[91, 115], [91, 78], [126, 74], [139, 110]], (x) => (x < 96 ? 0.76 : 0.99));
    for (let i = 0; i < 7; i++) { const y = 82 + i * 4.3, l = 53 - i * 1.6; const w = [30, 26, 29, 18, 29, 24, 12][i]; for (let x = 0; x < w; x++) if ((x * 7 + i * 3) % 11 > 1) p.set(l + x, y + x * 0.06 + ((x * 5 + i) % 3 === 0 ? -1 : 0), 30); }
    // a small drawing of the hill on the right page
    for (let x = 0; x < 30; x++) p.set(98 + x, 97 - Math.sin(x * 0.11) * 7 , 13); for (let x = 0; x < 30; x += 3) p.set(98 + x, 100 - Math.sin(x * 0.11) * 5, 122);
    ring(p, 122, 83, 3, 13); for (let i = 0; i < 3; i++) for (let x = 0; x < [26, 28, 15][i]; x++) if ((x * 5 + i) % 9 > 1) p.set(99 + x, 104 + i * 3 - x * 0.04, 84);
    // pencil and mug
    for (let t = 0; t < 34; t++) { const x = 108 + t, y = 108 - t * 0.62; p.rect(x, y, 1, 4, t < 4 ? 232 : t > 29 ? 122 : 30); if (t >= 4 && t < 29) p.set(x, y + 1, 204); } p.rect(106, 109, 2, 2, 13);
    p.rect(12, 83, 19, 20, 13); p.rect(13, 84, 17, 18, 204); p.rect(13, 84, 4, 18, 247); p.rect(26, 84, 4, 18, 122); p.rect(13, 83, 17, 2, 30); ring(p, 32, 92, 5, 13, 2); for (let i = 0; i < 14; i++) if (i % 5) p.set(21 + Math.sin(i * 0.7) * 2, 80 - i, 163);
  },
  clock(p) {
    p.wash(0, 0, W, H, (x, y) => 0.64 + (y / H) * 0.3);
    const r = seeded(31); for (let i = 0; i < 5; i++) { const cx = r() * 70, cy = 12 + r() * 45, w = 12 + r() * 20; for (let y = 0; y < 5; y++) for (let x = -w; x < w; x++) if (Math.abs(x) / w + Math.abs(y - 2) * 0.2 < 0.85) p.shade(cx + x, cy + y, 0.99); }
    land(p, (x) => 82 + Math.sin(x * 0.05) * 7, 0.6); mast(p, 21, 84, 38, 52);
    land(p, (x) => 95 + Math.sin(x * 0.07 + 2) * 4, 0.44);
    for (const [x, f, w, h] of [[-3, 116, 17, 14], [17, 113, 14, 18], [34, 118, 19, 13]]) house(p, x, f, w, h, 204, 30, 30, 84);
    // the tower
    p.wash(66, 0, 88, H, (x, y) => (x < 5 ? 0.66 : x > 78 ? 0.24 : 0.46) + (y % 8 === 0 || ((x + ((y >> 3) % 2) * 7) % 14 === 0) ? -0.15 : 0)); p.rect(65, 0, 1, H, 13); p.rect(154, 0, 1, H, 13);
    p.rect(60, 0, 100, 5, 30); p.rect(60, 5, 100, 1, 204); p.rect(62, 104, 96, 5, 30); p.rect(62, 103, 96, 1, 204); for (let x = 64; x < 156; x += 6) p.rect(x, 109, 3, 3, 30);
    const cx = 110, cy = 54; p.disc(cx, cy, 44, 13); p.disc(cx, cy, 42, 122); p.disc(cx, cy, 39, 13); p.disc(cx, cy, 37, 247);
    for (let y = -37; y < 38; y++) for (let x = -37; x < 38; x++) { const d = Math.hypot(x, y); if (d < 37 && d > 32 && x + y > 16) p.shade(cx + x, cy + y, 0.84); }
    for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.2832, [s, c] = [Math.sin(a), -Math.cos(a)]; p.line(cx + s * (i % 5 ? 34 : 31), cy + c * (i % 5 ? 34 : 31), cx + s * 35, cy + c * 35, i % 5 ? 122 : 13); if (i % 15 === 0) p.disc(cx + s * 28, cy + c * 28, 2, 13); else if (i % 5 === 0) p.disc(cx + s * 28, cy + c * 28, 1, 13); }
    ring(p, cx, cy, 22, 204); for (let i = 0; i < 12; i++) { const a = i * 0.5236; p.line(cx + Math.sin(a) * 8, cy - Math.cos(a) * 8, cx + Math.sin(a) * 15, cy - Math.cos(a) * 15, 204); }
    const hand = (a, l, w) => { const s = Math.sin(a), c = -Math.cos(a); poly(p, [[cx - s * 7 - c * w, cy - c * 7 + s * w], [cx + s * l * 0.7 - c * (w + 1), cy + c * l * 0.7 + s * (w + 1)], [cx + s * l, cy + c * l], [cx + s * l * 0.7 + c * (w + 1), cy + c * l * 0.7 - s * (w + 1)], [cx - s * 7 + c * w, cy - c * 7 - s * w]], 13); };
    hand(5.24, 20, 2); hand(1.05, 31, 1.2); p.disc(cx, cy, 4, 13); p.disc(cx, cy, 1, 247);
    // pigeons on the ledge, one leaving
    const bird = (x, y, f) => { p.disc(x, y, 3, 13); p.rect(f > 0 ? x - 7 : x + 3, y, 5, 2, 13); p.disc(x + f * 3, y - 4, 1, 13); p.set(x + f * 5, y - 4, 122); p.line(x, y + 3, x, y + 4, 13); };
    bird(76, 98, 1); bird(86, 98, -1); bird(143, 98, -1);
    p.line(44, 40, 50, 45, 13); p.line(44, 41, 50, 46, 13); p.line(50, 45, 58, 38, 13); p.line(50, 46, 58, 39, 13); p.rect(48, 45, 6, 2, 13);
  },
  internet(p) {
    p.wash(0, 0, W, H, (x, y) => 0.03 + (y / H) * 0.2);
    const r = seeded(8); for (let i = 0; i < 70; i++) p.set(r() * W, r() * 58, r() > 0.6 ? 247 : 122);
    land(p, (x) => 62 - 16 * Math.exp(-(((x - 80) / 34) ** 2)) + Math.sin(x * 0.07) * 2, 0.2, 0.05);
    for (let k = 1; k < 5; k++) for (let a = -2.75; a < -0.38; a += 0.05 / k) if (((a * 40) | 0) % 3) p.set(80 + Math.cos(a) * k * 11, 14 + Math.sin(a) * k * 8 + 2, [247, 204, 163, 122][k - 1]);
    mast(p, 80, 48, 30, 204, 6);
    land(p, (x) => 74 + Math.sin(x * 0.05 + 2) * 4, 0.12, 0.05); land(p, (x) => 95 + Math.sin(x * 0.06 + 5) * 4, 0.06, 0);
    const homes = [[8, 83, 13, 10], [37, 78, 11, 8], [66, 85, 14, 10], [103, 79, 11, 8], [134, 84, 14, 11], [22, 109, 17, 13], [73, 113, 19, 14], [120, 110, 18, 14]];
    const tops = homes.map(([x, f, w, h]) => [x + (w >> 1), f - h - (w >> 1) - 2]);
    const wire = (a, b, sag) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= 1; t += 0.7 / n) { const y = a[1] + (b[1] - a[1]) * t + Math.sin(t * 3.14) * sag; p.set(a[0] + (b[0] - a[0]) * t, y, 163); } for (let t = 0.2; t < 1; t += 0.3) p.disc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * 3.14) * sag, 1, 247); };
    for (const i of [0, 1, 2, 3, 4]) wire([80, 46], tops[i], 4);
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [2, 6], [4, 7], [5, 6], [6, 7]]) wire(tops[a], tops[b], 4);
    homes.forEach(([x, f, w, h], i) => { p.wash(x - 3, f, w + 6, 2, 0.2); house(p, x, f, w, h, i > 4 ? 122 : 84, 13, 247); for (let q = 0; q <= w / 2 + 1; q++) { p.set(x - 1 + q, f - h - q, 163); p.set(x + w - q, f - h - q, 163); } });
    for (let i = 0; i < 9; i++) tree(p, [3, 30, 56, 60, 97, 119, 152, 104, 47][i], [86, 82, 90, 111, 87, 86, 112, 114, 113][i], 10, 13);
  },
  "tic-tac-toe"(p) {
    // a draw, traced with a finger on a fogged window; the evening shows through the lines
    const r = seeded(44), out = new PixelBuffer(W, H);
    out.wash(0, 0, W, H, (x, y) => 0.03 + (y / H) * 0.2); for (let i = 0; i < 60; i++) out.set(r() * W, r() * 60, 204);
    land(out, (x) => 72 + Math.sin(x * 0.05 + 1) * 5, 0.16, 0); mast(out, 139, 74, 46, 204, 7); land(out, (x) => 86 + Math.sin(x * 0.06 + 3) * 4, 0.08, 0);
    for (const [x, f] of [[6, 90], [30, 93], [52, 92], [84, 93], [106, 91], [140, 93]]) house(out, x, f, 14, 9, 52, 13, 247);
    const fog = new Float32Array(W * H).fill(1);
    const rub = (x, y, q, k = 0) => { for (let b = -q - 2; b <= q + 2; b++) for (let a = -q - 2; a <= q + 2; a++) { const u = (x + a) | 0, v = (y + b) | 0; if (u < 0 || v < 0 || u >= W || v >= H) continue; const d = Math.hypot(a, b); if (d <= q) fog[v * W + u] = Math.min(fog[v * W + u], k); } };
    const stroke = (x0, y0, x1, y1, q = 2.2, bow = 0) => { const n = Math.hypot(x1 - x0, y1 - y0) * 1.5; for (let i = 0; i <= n; i++) { const t = i / n; rub(x0 + (x1 - x0) * t + Math.sin(t * 3.14) * bow, y0 + (y1 - y0) * t + Math.sin(t * 3.14) * bow, q); } };
    stroke(46, 11, 44, 98, 2.2, 1); stroke(77, 9, 78, 99, 2.2, -1); stroke(16, 39, 108, 37, 2.2, 1); stroke(15, 69, 109, 68, 2.2, -1);
    const X = (x, y) => { stroke(x - 8, y - 8, x + 8, y + 9, 2.2, 1); stroke(x + 8, y - 9, x - 8, y + 8, 2.2, -1); }, O = (x, y) => { for (let g = -1.4; g < 5.2; g += 0.05) rub(x + Math.cos(g) * 9, y + Math.sin(g) * 9.5, 2.2); };
    X(29, 23); O(61, 23); X(94, 22); X(28, 54); O(61, 53); O(94, 53); O(28, 85); X(61, 85); X(94, 85);
    // somebody wiped a round place to look out
    for (let y = -34; y < 35; y++) for (let x = -20; x < 21; x++) if (Math.hypot(x / 19, y / 33) + Math.sin(Math.atan2(y, x) * 4) * 0.05 < 1 && 136 + x < 154) fog[(45 + y) * W + 136 + x] = 0;
    // and the lines have started to run
    for (const [x, y, l] of [[44, 98, 9], [78, 99, 6], [23, 94, 11], [101, 94, 8], [61, 62, 10], [36, 62, 5], [92, 62, 13], [126, 76, 18], [143, 77, 12], [108, 69, 16], [16, 70, 8]]) { for (let i = 0; i < l; i++) { fog[Math.min(H - 1, y + i) * W + x] = 0; } if (y + l < H) { fog[(y + l) * W + x] = 0; fog[(y + l) * W + x + 1] = 0; } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (fog[i] === 0) { const lit = x > 0 && y > 0 && (fog[i - 1] > 0 || fog[i - W] > 0); p.set(x, y, lit ? 13 : out.pixels[i]); } else { const under = x + 1 < W && y > 0 && (fog[i - W] === 0 || fog[i - 1] === 0); p.shade(x, y, under ? 0.99 : 0.72 - Math.abs(y - 50) / 420 + Math.sin(x * 0.07 + y * 0.05) * 0.04); } }
    // the frame, the sill, and a mug
    for (const [x, y, w, h] of [[0, 0, W, 5], [0, 0, 6, H], [154, 0, 6, H], [115, 0, 5, 108]]) { p.rect(x, y, w, h, 30); } p.rect(6, 5, 109, 1, 13); p.rect(120, 5, 34, 1, 13); p.rect(6, 5, 1, 103, 13); p.rect(119, 5, 1, 103, 84); p.rect(153, 5, 1, 103, 84);
    p.rect(0, 107, W, 13, 52); p.rect(0, 107, W, 2, 204); p.rect(0, 109, W, 1, 13);
    for (const [x, g, d] of [[130, 247, 1]]) { p.rect(x, 97, 12, 13, 13); p.rect(x + 1, 98, 10, 11, g); p.rect(x + 1, 98, 10, 2, 13); p.rect(d > 0 ? x + 8 : x + 1, 100, 3, 9, g === 247 ? 163 : 52); const h = d > 0 ? x + 12 : x - 4; p.rect(h, 100, 4, 6, 13); p.rect(h + (d > 0 ? 0 : 1), 101, 3, 4, g); p.rect(h + 1, 102, d > 0 ? 1 : 2, 2, 13); for (let i = 0; i < 9; i++) if (i % 4) p.set(x + 6 + Math.sin(i * 0.8 + x) * 1.6, 95 - i, 247); }
  },
  chess(p) {
    p.wash(0, 0, W, H, (x, y) => 0.95 - Math.max(0, 0.42 - y / 130) + 0);
    p.disc(110, 34, 17, 247); ring(p, 110, 34, 18, 204);
    for (const [y, a, b] of [[27, 100, 146], [31, 118, 158], [40, 84, 124]]) for (let x = a; x < b; x++) if ((x + y) % 7) p.shade(x, y, 0.8);
    land(p, (x) => 53 + Math.sin(x * 0.05 + 1.2) * 6, 0.62, 0.1); mast(p, 138, 52, 24, 52);
    land(p, (x) => 60 + Math.sin(x * 0.06 + 3) * 2, 0.44, 0); const r = seeded(3); for (let i = 0; i < 20; i++) tree(p, (60 + r() * 100) | 0, 64, 4 + r() * 5, 30);
    // the valley floor is the board
    const hz = 64; for (let y = hz; y < H; y++) { const z = 260 / (y - hz + 5); for (let x = 0; x < W; x++) { const u = Math.floor(((x - 100) * z) / 118 + 40), v = Math.floor(z * 1.35); p.shade(x, y, (u + v) % 2 ? 0.97 : 0.3 - (y - hz) / 500); } } p.rect(0, hz, W, 1, 13);
    // far pieces, waiting
    const pawn = (x, y, s, g, hi) => { p.wash(x - 5 * s, y, 13 * s, 2 * s, 0.12); poly(p, [[x - 4 * s, y], [x - 4 * s, y - 2 * s], [x - 1.5 * s, y - 4 * s], [x - 1.3 * s, y - 8 * s], [x + 1.6 * s, y - 8 * s], [x + 2 * s, y - 4 * s], [x + 4.4 * s, y - 2 * s], [x + 4.4 * s, y]], g); p.rect(x - 2.5 * s, y - 9 * s, 5.4 * s, s, g); p.disc(x, y - 11 * s, Math.round(2.3 * s), g); p.rect(x - s, y - 12 * s, 1, s, hi); };
    const king = (x, y, s) => { p.wash(x - 7 * s, y, 20 * s, 2 * s, 0.12); poly(p, [[x - 6 * s, y], [x - 6 * s, y - 3 * s], [x - 3 * s, y - 6 * s], [x - 2 * s, y - 16 * s], [x - 5 * s, y - 23 * s], [x, y - 25 * s], [x + 5 * s, y - 23 * s], [x + 2 * s, y - 16 * s], [x + 3 * s, y - 6 * s], [x + 6 * s, y - 3 * s], [x + 6 * s, y]], 30); p.rect(x - 4 * s, y - 17 * s, 8 * s, s, 204); p.rect(x - 5 * s, y - 4 * s, 10 * s, 1, 204); p.rect(x - 0.6 * s, y - 31 * s, 1.6 * s, 7 * s, 30); p.rect(x - 2.6 * s, y - 29 * s, 5.4 * s, 1.5 * s, 30); };
    pawn(84, 76, 0.9, 30, 204); pawn(103, 76, 0.9, 30, 204); king(121, 80, 1.05);  pawn(140, 104, 1.8, 13, 163);
    // the knight
    const k = 1.62, ox = 4, oy = 12, at = ([x, y]) => [ox + x * k, oy + y * k];
    // faces right, toward them
    const pts = [[4, 64], [4, 58], [9, 54], [10, 44], [6, 30], [8, 17], [15, 8], [20, 5], [22, -1], [26, 5], [33, 12], [39, 22], [41, 29], [37, 33], [32, 31], [27, 28], [23, 28], [28, 36], [33, 45], [34, 54], [39, 58], [39, 64]].map(at);
    poly(p, pts.map(([x, y]) => [x + 2, y - 1]), 247); poly(p, pts, (x, y) => { const u = (x - ox) / k; return 0.05 + Math.max(0, (u - 17) / 60) + (y > oy + 54 * k ? 0.03 : 0); });
    for (let i = 0; i < 8; i++) { const [a, b] = at([13 - Math.sin(i * 0.4) * 5 + (i < 2 ? 4 - i * 2 : 0), 11 + i * 4.6]), [c, d] = at([21 - Math.sin(i * 0.4) * 3, 13 + i * 4.6]); p.line(a, b, c, d, 122); p.line(a, b + 1, c, d + 1, 52); }
    const [ex, ey] = at([26, 14]); p.disc(ex, ey, 2, 247); p.rect(ex, ey - 1, 2, 2, 13); p.line(ex - 4, ey - 4, ex + 3, ey - 4, 163); const [nx, ny] = at([37, 26]); p.rect(nx, ny, 2, 2, 204); const [m0, m1] = at([31, 29]); p.line(m0, m1, m0 + 9, m1 - 1, 163);
    for (const y of [54, 58]) { const [a, b] = at([y === 54 ? 9 : 4, y]), [c] = at([y === 54 ? 34 : 39, y]); p.line(a, b, c, b, 204); }
  },
  dice(p) {
    // two dice the size of houses, come to rest on the hill
    p.wash(0, 0, W, H, (x, y) => 0.16 + (y / 80) * 0.7); const r = seeded(6);
    for (let i = 0; i < 18; i++) p.set(r() * W, r() * 24, 204);
    for (const [y, a, b] of [[22, 6, 44], [26, 20, 66], [18, 118, 156], [40, 120, 150]]) for (let x = a; x < b; x++) if (Math.sin(x * 0.4 + y) > -0.6) p.rect(x, y, 1, 2, 204);
    land(p, (x) => 72 + Math.sin(x * 0.05 + 2) * 6, 0.5, 0.1); mast(p, 14, 74, 32, 30);
    land(p, (x) => 84 + Math.sin(x * 0.045 + 5) * 4, 0.3, 0); for (let i = 0; i < 24; i++) { const x = (r() * W) | 0; tree(p, x, (86 + Math.sin(x * 0.045 + 5) * 4) | 0, 4 + r() * 6, 13); }
    const cube = (o, u, v, w, pips, hue) => { const q = (a, b, c) => [o[0] + u[0] * a + v[0] * b + w[0] * c, o[1] + u[1] * a + v[1] * b + w[1] * c]; const face = (f, light, marks) => { poly(p, [f(0, 0), f(1, 0), f(1, 1), f(0, 1)], (x, y) => light + ((x + y) % 23 === 0 ? -0.04 : 0)); for (const [a, b] of marks) { const c = f(a, b); const e = (t) => [c[0] + (f(1, 0)[0] - f(0, 0)[0]) * 0.095 * Math.cos(t) + (f(0, 1)[0] - f(0, 0)[0]) * 0.095 * Math.sin(t), c[1] + (f(1, 0)[1] - f(0, 0)[1]) * 0.095 * Math.cos(t) + (f(0, 1)[1] - f(0, 0)[1]) * 0.095 * Math.sin(t)]; poly(p, Array.from({ length: 14 }, (_, i) => e((i / 14) * 6.283)), light > 0.4 ? 13 : 0 || 13); } for (const [s, e] of [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0, 1]], [[0, 1], [0, 0]]]) p.line(...f(...s), ...f(...e), 13); };
      const A = 0.24, B = 0.5, C = 0.76, set = { 1: [[B, B]], 2: [[A, A], [C, C]], 3: [[A, A], [B, B], [C, C]], 4: [[A, A], [C, A], [A, C], [C, C]], 5: [[A, A], [C, A], [B, B], [A, C], [C, C]], 6: [[A, A], [C, A], [A, B], [C, B], [A, C], [C, C]] };
      face((a, b) => q(a, 0, b), 0.96 * hue, set[pips[0]]); face((a, b) => q(a, b, 0), 0.72 * hue, set[pips[1]]); face((a, b) => q(1, b, a), 0.4 * hue, set[pips[2]]); };
    // shadows on the grass
    poly(p, [[18, 100], [66, 116], [132, 108], [158, 98], [120, 92]], 13);
    cube([102, 55], [30, 7], [-3, 30], [15, -11], [3, 1, 5], 0.96);
    cube([24, 57], [42, 9], [3, 43], [21, -17], [5, 6, 4], 1);
    land(p, (x) => 113 + Math.sin(x * 0.09) * 2, 0.06, 0); for (let x = 0; x < W; x += 2) p.line(x, 114 + Math.sin(x * 0.09) * 2, x + (r() - 0.5) * 3, 109 + r() * 4, 13);
  },
  cards(p) {
    // a house of cards, as tall as a house, standing on the hill on a still evening
    p.wash(0, 0, W, H, (x, y) => 0.08 + (y / 84) * 0.62); const r = seeded(14);
    for (let i = 0; i < 46; i++) p.set(r() * W, r() * 46, r() > 0.4 ? 247 : 163); p.disc(24, 22, 9, 247); p.disc(21, 20, 2, 204); p.disc(27, 26, 1, 204);
    land(p, (x) => 74 + Math.sin(x * 0.045 + 2) * 6, 0.4, 0.1); mast(p, 146, 74, 36, 30);
    for (const [x, w, h] of [[6, 9, 6], [17, 12, 8], [128, 10, 7]]) house(p, x, 82, w, h, 84, 13, 247);
    land(p, (x) => 88 + Math.sin(x * 0.05 + 4) * 3, 0.2, 0); for (let i = 0; i < 26; i++) { const x = r() * W; if (x < 30 || x > 122) tree(p, x | 0, (90 + Math.sin(x * 0.05 + 4) * 3) | 0, 5 + r() * 7, 13); }
    // a card laid onto any four corners: top left, top right, bottom left
    const lay = (card, a, b, c) => { const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - a[0], c[1] - a[1]], det = u[0] * v[1] - u[1] * v[0], xs = [a[0], b[0], c[0], b[0] + v[0]], ys = [a[1], b[1], c[1], b[1] + v[1]]; for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) { const dx = x + 0.5 - a[0], dy = y + 0.5 - a[1], s = (dx * v[1] - dy * v[0]) / det, t = (dy * u[0] - dx * u[1]) / det; if (s >= 0 && s < 1 && t >= 0 && t < 1) { const g = card.pixels[((t * card.height) | 0) * card.width + ((s * card.width) | 0)]; p.set(x, y, g); } } };
    poly(p, [[34, 106], [130, 106], [152, 114], [54, 116]], 13);
    const DX = 13, DY = -5, TALL = 25, HALF = 14, plain = (fill, edge) => { const q = new PixelBuffer(13, 25); q.rect(0, 0, 13, 25, edge); q.rect(1, 1, 11, 23, fill); return q; }, face = plain(247, 204), back = (() => { const q = plain(84, 204); for (let y = 3; y < 22; y++) for (let x = 3; x < 10; x++) if ((x + y) % 6 === 0 || (x - y + 30) % 6 === 0) q.set(x, y, 163); return q; })(), floors = [[104, 3, 40], [104 - TALL - 2, 2, 54], [104 - (TALL + 2) * 2, 1, 68]], faces = [0, 1, 2, 3, 0, 1]; let n = 0;
    for (const [foot, count, x0] of floors) {
      for (let i = 0; i < count; i++) { const x = x0 + i * HALF * 2, top = [x + HALF, foot - TALL]; // two leaning together
        lay(back, [top[0], top[1]], [top[0] + DX, top[1] + DY], [x + HALF * 2, foot]); poly(p, [[x + 1, foot], [x + HALF, foot - TALL], [x + HALF * 2, foot]], 13);
        lay(face, [top[0], top[1]], [top[0] + DX, top[1] + DY], [x, foot]); pip(p, faces[n++], Math.round((x + top[0] + DX) / 2) - 3, Math.round((foot + top[1] + DY) / 2) - 3); p.line(x, foot, top[0], top[1], 247); p.line(x + HALF * 2, foot, top[0], top[1], 204); }
      if (count > 1) { const a = x0 + HALF - 3, b = x0 + (count * 2 - 1) * HALF + 3, y = foot - TALL - 1; poly(p, [[a, y], [b, y], [b + DX, y + DY], [a + DX, y + DY]], 204); p.rect(a, y, b - a, 1, 247); p.rect(a, y + 1, b - a, 1, 13); }
    }
    // the ones still to go up
    lay(face, [16, 95], [30, 99], [5, 112]); pip(p, 3, 15, 102); lay(back, [133, 95], [147, 99], [122, 112]);
    land(p, (x) => 116 + Math.sin(x * 0.09) * 1.5, 0.05, 0); for (let x = 0; x < W; x += 2) p.line(x, 117, x + (r() - 0.5) * 3, 111 + r() * 4, 13);
  },
  "night-drive"(p) {
    // the hill road from across the valley: one car, on its way to the hairpin, and everything its lamps can find
    const r = seeded(41), ridge = (x) => 27 + Math.abs(x - 101) * 0.17 + Math.sin(x * 0.09) * 2.2;
    const way = [[-8, 114, 7], [52, 109, 6.4], [120, 99, 5.6], [139, 92, 5], [128, 86, 4.6], [84, 81, 4.2], [40, 73, 3.6], [29, 66, 3.1], [42, 60, 2.7], [92, 56, 2.3], [113, 50, 2], [106, 45, 1.7], [82, 42, 1.5], [74, 37, 1.3], [84, 32, 1.1], [99, 26, 1]];
    const [carX, carY] = [82, 79], near = (x, y) => { let best = [99, 1]; for (let i = 1; i < way.length; i++) { const [ax, ay, aw] = way[i - 1], [bx, by, bw] = way[i], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay) * 4) / ((bx - ax) ** 2 + (by - ay) ** 2 * 4))), w = aw + (bw - aw) * t, d = Math.hypot((x - ax - (bx - ax) * t) * 0.6, y - ay - (by - ay) * t) / (w / 2); if (d < best[0]) best = [d, w]; } return best; };
    const beam = (x, y) => { const d = carX - 8 - x; if (d < 0) return 0; const m = y - (carY - 1 - d * 0.19); return Math.exp(-((m / (2.2 + d * 0.2)) ** 2)) * Math.exp(-d / 52); };
    p.wash(0, 0, W, H, (x, y) => 0.2 + y / 210 + Math.max(0, 0.16 - Math.hypot(x - 101, y - 6) / 150));
    for (const [x, y, s] of [[20, 9, 7], [32, 7, 9], [45, 10, 7], [130, 14, 6], [140, 12, 8], [151, 15, 6]]) p.disc(x, y, s, 52);
    mast(p, 101, 29, 24, 13);
    for (let x = 0; x < W; x++) for (let y = Math.round(ridge(x)); y < H; y++) { const [d, w] = near(x, y), lamp = beam(x, y); let v = 0.07 + r() * 0.07 + ((y * 0.5 + x * 0.12) % 9 < 1 ? 0.03 : 0) + lamp * 0.45; if (d < 1) v = (d > 0.78 && w > 1.8 ? 0.62 : 0.36) + lamp * 0.7; else if (d < 1.35) v = 0.03 + lamp * 0.2; p.shade(x, y, v); }
    // posts on the outside of the bends, and arrow boards where the lamps are pointing
    for (const [x, y] of [[60, 71], [70, 74], [100, 78], [112, 81], [124, 83], [60, 53], [76, 52], [134, 104], [112, 107], [90, 110]]) { p.rect(x, y - 3, 1, 4, 204); p.set(x, y - 4, 247); }
    for (const [x, y] of [[21, 72], [18, 65]]) { p.rect(x - 1, y - 7, 9, 6, 13); p.rect(x, y - 6, 7, 4, 247); for (let i = 0; i < 4; i++) p.rect(x + 2 + (i < 2 ? i : 3 - i), y - 6 + i, 2, 1, 13); p.rect(x + 3, y - 1, 1, 3, 163); }
    for (const [x, y, h] of [[8, 80, 17], [15, 86, 14], [3, 91, 15], [50, 97, 13], [64, 99, 11], [150, 84, 15], [156, 90, 14], [146, 76, 11], [120, 72, 9], [128, 74, 11], [136, 70, 10], [66, 49, 6], [58, 48, 7], [48, 50, 7], [126, 41, 5], [132, 43, 6], [88, 71, 8], [98, 72, 7]]) tree(p, x, y, h, x < 40 ? toneOf(0.14 + beam(x, y - h / 2) * 1.2) : 13);
    // the car
    p.rect(carX - 9, carY + 2, 21, 2, 13); poly(p, [[carX - 5, carY - 4], [carX - 2, carY - 8], [carX + 6, carY - 8], [carX + 9, carY - 4]], 13); poly(p, [[carX - 3, carY - 4], [carX - 1, carY - 7], [carX + 1, carY - 7], [carX + 1, carY - 4]], 122); poly(p, [[carX + 3, carY - 4], [carX + 3, carY - 7], [carX + 5, carY - 7], [carX + 7, carY - 4]], 122);
    p.rect(carX - 9, carY - 4, 20, 6, 13); p.rect(carX - 8, carY - 3, 18, 3, 204); p.rect(carX - 8, carY - 3, 18, 1, 247); p.rect(carX - 10, carY - 3, 2, 2, 247); p.rect(carX + 10, carY - 3, 2, 2, 247); for (const x of [carX - 5, carX + 6]) { p.disc(x, carY + 1, 2, 13); p.set(x, carY + 1, 163); }
    // the last houses, and the rain over everything
    house(p, 6, 118, 15, 9, 30, 13, 247, 204); house(p, 27, 119, 12, 7, 30, 13, 232); house(p, 143, 118, 14, 9, 30, 13, 247, 13);
    for (let i = 0; i < 95; i++) { const x = r() * W, y = r() * H, l = 2 + r() * 3; for (let k = 0; k < l; k++) p.set(Math.round(x - k * 0.4), Math.round(y + k), beam(x, y) > 0.2 ? 247 : 84); }
  },
  "high-street"(p) {
    // closing time: one shop with everything on, one still to let, and two dice left on the kerb between them
    const r = seeded(71), light = new Light(W, H), G = 96;
    light.rect(0, 0, W, 40, (x, y) => 0.1 + (y / 40) * 0.2); for (let i = 0; i < 46; i++) light.set(r() * W, r() * 22, 0.4 + r() * 0.5);
    light.glow(136, 10, 22, 0.3); light.disc(136, 10, 6, 0.98); light.disc(138, 9, 1.4, 0.8);
    const brick = (x, y, w, h, tone, at) => light.rect(x, y, w, h, (c, q) => { const row = q >> 2; return tone * (q % 4 === 3 || (c + (row % 2) * 4) % 8 === 0 ? 0.72 : 1) * at(c, q); });
    const lamp = (cx, cy, wide) => (c, q) => 0.55 + 1.1 * Math.exp(-(((c - cx) / wide) ** 2) - ((q - cy) / 26) ** 2);
    // the shop to let, in the shade
    brick(98, 22, 62, G - 22, 0.26, lamp(98, 60, 22)); light.shape([[94, 23], [162, 23], [162, 18], [98, 18]], 0.09); for (const x of [108, 136]) { light.rect(x, 29, 14, 15, 0.42); light.rect(x + 1, 30, 12, 13, 0.06); light.rect(x + 6, 30, 1, 13, 0.3); light.rect(x + 1, 36, 12, 1, 0.3); }
    light.rect(98, 48, 62, 10, 0.12); light.rect(98, 48, 62, 1, 0.3); light.rect(104, 62, 36, 28, 0.1); for (let y = 63; y < 90; y += 3) light.rect(105, y, 34, 2, 0.24); light.rect(108, 71, 28, 11, 0.94); light.text(111, 74, "TO LET", 0.05); light.rect(145, 60, 13, G - 60, 0.1); light.rect(147, 63, 9, 14, 0.2); light.set(147, 80, 0.8);
    // the one that's open: a bakery, in stripes
    brick(0, 14, 96, G - 14, 0.44, lamp(40, 66, 50)); light.rect(-1, 10, 99, 5, 0.12); light.rect(-1, 10, 99, 1, 0.45);
    for (const x of [12, 58]) { light.rect(x - 2, 19, 24, 20, 0.75); light.rect(x, 20, 20, 18, 0.95); light.rect(x + 9, 20, 2, 18, 0.35); light.rect(x, 28, 20, 1, 0.35); light.rect(x, 20, 4, 18, 0.62); light.rect(x + 16, 20, 4, 18, 0.62); light.rect(x - 3, 38, 26, 2, 0.8); for (let i = 0; i < 9; i++) light.disc(x - 1 + i * 2.8, 37 - (i % 2), 1.4, 0.5 + r() * 0.45); }
    light.rect(4, 43, 88, 12, 0.04); light.rect(5, 44, 86, 10, 0.96); write(light, 48 - wideOf("BAKERY", 1, 4) / 2, 46, "BAKERY", 0.03, 1, 4);
    light.rect(8, 64, 56, 28, 0.08); light.rect(10, 65, 52, 26, (x, y) => 0.62 + 0.3 * Math.exp(-(((x - 36) / 24) ** 2) - ((y - 70) / 14) ** 2)); light.rect(10, 80, 52, 1, 0.3); light.rect(8, 91, 56, 2, 0.75);
    GOODS.bakery(light, 11, 91, 1); GOODS.bakery(light, 35, 91, 1); for (let i = 0; i < 6; i++) { light.rect(13 + i * 8, 76, 6, 4, 0.5); light.rect(14 + i * 8, 75, 4, 1, 0.85); }
    light.rect(70, 60, 20, G - 60, 0.06); light.rect(72, 62, 16, G - 62, 0.78); athlete(light, 80, G, 34, { shirt: 0.97, trim: 0.4, shorts: 0.13, socks: 0.13, long: true }, lookOf("Otto"), { view: "front", arms: "hips" });
    for (let y = 56; y < 66; y++) { const out = (y - 56) * 0.35; light.rect(4 - out, y, 63 + out * 2, 1, (x) => (Math.floor((x - 4 + out) / 7) & 1 ? 0.07 : 0.98) * (1 - (y - 56) * 0.018)); } for (let i = 0; i < 10; i++) light.disc(3.5 + i * 7, 66, 3, i & 1 ? 0.07 : 0.82);
    // lamps strung from one to the other, for whenever it's taken
    for (let i = 0; i <= 11; i++) { const x = 90 + i * 6.2, y = 17 + Math.sin((i / 11) * Math.PI) * 8; light.rect(x - 3, y - 1 , 7, 1, 0.1); light.rect(x, y, 2, 2, 1); light.glow(x + 1, y + 1, 7, 0.24); }
    // the pavement, the kerb and the road, all still wet
    light.rect(0, G, W, 13, (x, y) => (y % 6 === 3 || (x + (y > G + 6 ? 9 : 0)) % 18 === 0 ? 0.24 : 0.36) * (0.6 + 1.25 * Math.exp(-(((x - 40) / 46) ** 2)))); light.rect(0, G + 12, W, 2, 0.66); light.rect(0, G + 14, W, 12, (x, y) => 0.1 + 0.34 * Math.exp(-(((x - 40) / (20 + (y - G) * 0.7)) ** 2)) * (y & 1 ? 1 : 0.5));
    cat(light, 58, G + 3, 1.1, {});
    // the dice
    const die = (x, y, s, pips) => { light.shape([[x + 2, y + s + 2], [x + s + 7, y + s + 2], [x + s + 3, y + s - 3], [x, y + s - 3]], 0.05); light.rect(x, y, s, s, 0.03); light.rect(x + 1, y + 1, s - 2, s - 2, 0.98); light.shape([[x, y], [x + 4, y - 4], [x + s + 4, y - 4], [x + s, y]], 0.8); light.shape([[x + s, y], [x + s + 4, y - 4], [x + s + 4, y + s - 4], [x + s, y + s]], 0.42); for (const [i, j] of pips) light.rect(x + 3 + i * 4, y + 3 + j * 4, 3, 3, 0.03); };
    die(98, 92, 17, [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]); die(124, 97, 17, [[0, 0], [1, 1], [2, 2]]);
    p.wash(0, 0, W, H, (x, y) => light.level[y * W + x]);
  },
  blackout(p) {
    // the whole street dark, one torch going up it, and somebody at the far end who has just seen it
    const r = seeded(83), light = new Light(W, H), VX = 92, VY = 58;
    light.rect(0, 0, W, H, (x, y) => 0.07 + (y / 70) * 0.13); for (let i = 0; i < 70; i++) light.set(r() * W, r() * 46, 0.3 + r() * 0.6);
    light.shape([[40, 60], [66, 47], [96, 34], [116, 30], [138, 41], [160, 52], [160, 64], [40, 64]], 0.1);
    // two rows of shops running away from you, every window out
    const row = (s, wide) => { for (let i = 5; i >= 0; i--) { const at = (k) => 0.14 + 0.86 * 0.62 ** k, [a, b] = [at(i), at(i + 1)], X = (k) => VX + s * wide * k, Y = (h, k) => VY + h * k, tall = 58 + ((i * 7) % 4) * 7, tone = 0.17 + (i % 2) * 0.05 + (s > 0 ? 0.05 : 0);
      light.shape([[X(a), Y(-tall, a)], [X(b), Y(-tall, b)], [X(b), Y(38, b)], [X(a), Y(38, a)]], (x, y) => tone * ((y + ((x * s) >> 2)) % 5 === 0 ? 0.76 : 1)); light.line(X(a), Y(-tall, a), X(b), Y(-tall, b), 0.42);
      const w = (t) => a + (b - a) * t, pane = (t0, t1, h0, h1, v) => light.shape([[X(w(t0)), Y(h0, w(t0))], [X(w(t1)), Y(h0, w(t1))], [X(w(t1)), Y(h1, w(t1))], [X(w(t0)), Y(h1, w(t0))]], v);
      pane(0.14, 0.42, -44, -24, 0.035); pane(0.58, 0.86, -44, -24, 0.035); pane(0.05, 0.95, -13, -5, 0.33); pane(0.1, 0.6, 0, 27, 0.03); pane(0.7, 0.92, 0, 38, 0.045); } };
    row(-1, 96); row(1, 84);
    // the road, and how far the torch gets along it
    light.shape([[VX - 14, VY + 5], [VX + 12, VY + 5], [W + 40, H], [-40, H]], (x, y) => { const d = (y - VY) / 62, k = Math.exp(-(((x - (VX + 6 - d * 34)) / (7 + d * 26)) ** 2)) * Math.max(0, 1.05 - Math.abs(d - 0.36) * 1.25), row = Math.floor(40 / Math.max(0.08, d)); return 0.09 + d * 0.05 + k * ((row + Math.floor((x - VX) / (d * 9 + 1))) % 2 ? 0.86 : 0.62); });
    // their lamp, strung over the road, and the two under it
    light.line(VX - 26, VY - 17, VX + 25, VY - 19, 0.05); light.glow(VX + 6, VY - 13, 30, 0.5); light.glow(VX + 6, VY + 8, 17, 0.45); light.rect(VX + 4, VY - 16, 5, 4, 1);
    const man = (x, foot, tall, g) => { const u = tall / 20; light.disc(x, foot - tall + 2 * u, 2 * u, g); light.rect(x - 2.6 * u, foot - tall + 4.4 * u, 5.4 * u, 8 * u, g); light.rect(x - 2.4 * u, foot - 8 * u, 2 * u, 8 * u, g); light.rect(x + 0.6 * u, foot - 8 * u, 2 * u, 8 * u, g); light.rect(x - 7 * u, foot - tall + 6 * u, 6 * u, 1.3 * u, g); };
    man(VX + 1, VY + 15, 19, 0.02); man(VX + 15, VY + 13, 16, 0.02);
    p.wash(0, 0, W, H, (x, y) => light.level[y * W + x]); mast(p, 116, 31, 20, 122, 3, 30);
    // and you, from behind: a wool hat, a long scarf and a big coat
    limb(p, 47, 112, 46, 124, 5, 5, 13); limb(p, 59, 112, 61, 124, 5, 5, 13); poly(p, [[38, 79], [44, 73], [62, 73], [68, 79], [69, 114], [37, 114]], 13); poly(p, [[40, 80], [45, 75], [61, 75], [66, 80], [67, 112], [39, 112]], (x) => 0.42 + (x > 58 ? 0.12 : 0) - (x < 43 ? 0.12 : 0)); p.rect(39, 98, 28, 3, 52); p.rect(52, 101, 1, 11, 52);
    limb(p, 40, 81, 38, 97, 4, 3, 13); limb(p, 40, 81, 38, 96, 3, 2, 84); limb(p, 66, 81, 74, 88, 4, 3, 13); limb(p, 66, 81, 73, 87, 3, 2, 140); limb(p, 73, 88, 80, 82, 2, 2, 13); p.rect(80, 78, 4, 5, 247);
    p.disc(53, 66, 7, 13); p.disc(53, 66, 6, 122); p.rect(46, 58, 15, 7, 13); poly(p, [[47, 63], [48, 59], [51, 57], [56, 57], [59, 59], [60, 63]], 52); p.rect(47, 62, 13, 2, 163); p.disc(53, 56, 2, 163);
    p.rect(45, 71, 17, 5, 13); p.rect(46, 72, 15, 3, 232); p.rect(47, 75, 5, 17, 13); p.rect(48, 75, 3, 15, 232); for (const y of [79, 85]) p.rect(48, y, 3, 1, 84); p.rect(48, 91, 1, 2, 204); p.rect(50, 91, 1, 2, 204);
  },
  plot(p) {
    // one corner of the field at the end of the day, with its side cut away so you can see what's still in the ground
    const r = seeded(29), light = new Light(W, H), N = 12, HW = 6, HH = 3, UP = 6, OX = 80, OY = 41;
    light.rect(0, 0, W, H, (x, y) => 0.16 + (y / 70) * 0.42); for (let i = 0; i < 26; i++) light.set(r() * W, r() * 22, 0.55 + r() * 0.4);
    for (const [y, a, b] of [[17, 6, 52], [20, 20, 70], [27, 104, 158], [30, 92, 134]]) light.rect(a, y, b - a, 2, 0.5);
    for (let x = 0; x < W; x++) { light.rect(x, 47 - Math.sin(x * 0.03 + 0.4) * 8 - Math.sin(x * 0.11) * 1.5, 1, 90, 0.3); light.rect(x, 57 - Math.sin(x * 0.05 + 2) * 4, 1, 90, 0.2); }
    const at = (x, y, z) => [OX + (x - z) * HW, OY + (x + z) * HH - y * UP];
    const cube = (x, y, z, top, left, right, h = 1) => {
      const [cx, cy] = at(x, y + h, z), d = h * UP; light.shape([[cx, cy], [cx + HW, cy + HH], [cx, cy + HH * 2], [cx - HW, cy + HH]], top);
      light.shape([[cx - HW, cy + HH], [cx, cy + HH * 2], [cx, cy + HH * 2 + d], [cx - HW, cy + HH + d]], left); light.shape([[cx + HW, cy + HH], [cx, cy + HH * 2], [cx, cy + HH * 2 + d], [cx + HW, cy + HH + d]], right);
    };
    const hill = (x, z) => (x + z < 5 ? 2 : x + z < 8 ? 1 : 0), pond = (x, z) => Math.hypot(x - 2.4, z - 8.2) < 2, wall = (x, z) => x > 5 && x < 11 && z > 2 && z < 8 && (x === 6 || x === 10 || z === 3 || z === 7);
    for (let s = 0; s < N * 2 - 1; s++) for (let x = Math.max(0, s - N + 1); x <= Math.min(N - 1, s); x++) {
      const z = s - x, g = wall(x, z) ? 0 : hill(x, z), t = 0.5 + r() * 0.13;
      if (pond(x, z)) { cube(x, -1.5, z, 0.2, 0.1, 0.08); const [cx, cy] = at(x, -0.5, z); light.line(cx - 3, cy + 3, cx + 1 + r() * 4, cy + 3, 0.72); } else for (let y = 0; y <= g; y++) cube(x, y - 1, z, y === g ? t : 0.4, 0.34, 0.2);
      if (wall(x, z)) { const tall = x === 10 && z === 5 ? 0 : z === 3 ? 4 : x === 6 ? 4 : z === 7 && x === 10 ? 4 : z === 7 ? 3 : 3; for (let y = 0; y < tall; y++) { const pane = z === 7 && x === 8 && y === 1; cube(x, y, z, 0.86, pane ? 1 : 0.7 - (y % 2) * 0.07, pane ? 1 : 0.4 - (y % 2) * 0.05); } }
      if (x === 9 && z === 9) { cube(x, 0, z, 1, 1, 1, 0.6); const [cx, cy] = at(x, 0.6, z); light.glow(cx, cy, 24, 0.4); }
      if (s === 7 && z === 0) for (const [tx, tz, tall] of [[4, 0, 3], [0, 4, 3], [2, 2, 4]]) { // the wood, behind the cottage
        const up = hill(tx, tz); for (let y = 0; y < 3; y++) cube(tx, up + y, tz, 0.3, 0.24, 0.12);
        for (let y = 0; y < tall; y++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(a) + Math.abs(b) < (y === tall - 1 ? 1 : 2)) cube(tx + a, up + 3 + y, tz + b, 0.5 + r() * 0.1, 0.3, 0.13);
      }
    }
    // the two sides of the ground: turf, earth, then stone
    const side = (x, y) => { const d = Math.abs(x - OX), edge = OY + N * HH * 2 - (d * HH) / HW; return y - edge; };
    for (let x = OX - N * HW; x < OX + N * HW; x++) for (let y = 60; y < H; y++) { const d = side(x + 0.5, y); if (d < 0) continue; const left = x < OX, row = Math.floor(d / UP), col = Math.floor(Math.abs(x - OX) / HW), n = ((col * 7 + row * 13 + (left ? 0 : 5)) % 5) * 0.018, seam = d % UP < 1 || Math.abs(x - OX) % HW < 1; light.set(x, y, ((row < 1 ? 0.42 : row < 4 ? 0.29 : 0.21) + n) * (left ? 1 : 0.62) * (seam ? 0.74 : 1)); }
    for (let y = 0; y < H; y++) for (const x of [OX - N * HW - 1, OX + N * HW]) if (y > OY + N * HH) light.set(x, y, 0.06);
    p.wash(0, 0, W, H, (x, y) => light.level[y * W + x]); mast(p, 141, 42, 26, 13);
    const put = (x, y, rows, g = 232) => rows.forEach((row, j) => [...row].forEach((c, i) => c === "#" && p.set(x + i, y + j, g)));
    put(33, 97, [".###......", "#...#.....", "#...######", "#...#..#.#", ".###...#.#"]); put(58, 105, ["..##..", ".####.", ".####.", ".####.", "######", "..##.."], 204); put(103, 101, ["..#..", ".###.", "#...#", "#.#.#", "#.###", "#...#", ".###."]); put(126, 92, [".####...", "#.##.##.", "########", ".#....#."], 163);
    // the robin, who knows where all of it is
    const x = 73, y = 88; poly(p, [[x - 9, y + 9], [x - 1, y + 1], [x + 1, y - 3], [x + 7, y - 4], [x + 11, y], [x + 13, y + 3], [x + 10, y + 11], [x + 7, y + 15], [x, y + 15], [x - 4, y + 12]], 163); p.rect(x + 2, y + 9, 1, 4, 13); p.rect(x + 5, y + 9, 1, 4, 13); poly(p, [[x, y + 4], [x + 2, y], [x + 6, y - 1], [x + 9, y + 2], [x + 9, y + 7], [x + 6, y + 10], [x + 2, y + 10]], 13); poly(p, [[x - 6, y + 9], [x + 1, y + 4], [x + 4, y + 9], [x - 4, y + 11]], 52); p.disc(x + 6, y + 5, 3, 247); p.rect(x + 6, y + 1, 1, 1, 247); p.rect(x + 9, y + 2, 2, 1, 163); p.rect(x + 1, y + 13, 7, 1, 52);
  },
  "sports-ground"(p) {
    // from behind the one who's about to hit it: the wall of light, the whole valley along the rail, and a keeper who already knows
    const r = seeded(53), light = new Light(W, H), T = 62;
    light.rect(0, 0, W, T, (x, y) => 0.1 + (y / T) ** 2 * 0.24);
    for (let i = 0; i < 60; i++) light.set(r() * W, r() * 34, 0.35 + r() * 0.6);
    for (let x = 0; x < W; x++) { const y = 40 - Math.sin(x * 0.034 + 0.6) * 7 - Math.sin(x * 0.09) * 2; light.rect(x, y, 1, T - y, 0.09); }
    // the clubhouse, with the kettle on
    light.rect(55, 38, 52, 20, 0.22); light.shape([[51, 38], [111, 38], [103, 29], [59, 29]], 0.07); light.rect(75, 22, 12, 9, 0.24); light.disc(81, 26, 3, 0.98); for (const x of [59, 68, 88, 97]) light.rect(x, 42, 6, 7, 0.95); light.rect(78, 42, 6, 14, 0.85);
    for (let x = 2; x < W; x += 5) for (const back of [1, 0]) if (r() > 0.18) { const y = 53 - back * 4 + r() * 2, up = r() > 0.8; light.rect(x - 1, y + 2, 5, 9, 0.06 + r() * 0.3); light.disc(x + 1, y, 1.4, 0.4 + r() * 0.4); if (up) light.rect(x - 2, y - 3, 7, 1, 0.92); }
    light.rect(0, 60, W, 5, 0.5); light.rect(0, 60, W, 1, 0.8);
    // the grass, with a stripe for each time across with the mower
    light.rect(0, 65, W, H, (x, y) => { const d = (y - 58) / 62, band = Math.floor((x - 80) / (14 + d * 34) + 40) % 2; return (0.3 + band * 0.07 + (r() - 0.5) * 0.05) * (0.7 + 0.75 * Math.exp(-(((x - 80) / 62) ** 2) - ((y - 82) / 26) ** 2)); });
    light.line(0, 67, W, 67, 0.75); light.line(22, 67, 6, 84, 0.72); light.line(138, 67, 154, 84, 0.72); light.line(6, 84, 154, 84, 0.72);
    // the goal and its net
    for (let x = 41; x < 121; x += 4) light.line(x, 41, x + (x - 80) * -0.08, 66, 0.4); for (let y = 43; y < 67; y += 4) light.line(42, y, 118, y, 0.4);
    light.rect(39, 38, 83, 2, 1); light.rect(39, 38, 2, 30, 1); light.rect(120, 38, 2, 30, 1);
    athlete(light, 92, 68, 25, KITS.keeper, lookOf("Hal"), { view: "front", dive: 1 });
    athlete(light, 28, 82, 33, KITS.farms, lookOf("Jack"), { view: "side", side: 1, run: 1, speed: 1 });
    // two banks of lamps, high enough to be the only thing you can see
    for (const x of [17, 143]) { light.rect(x - 1, 12, 2, 50, 0.16); light.rect(x - 13, 2, 27, 13, 0.14); for (let i = 0; i < 4; i++) for (const y of [5, 11]) light.disc(x - 9 + i * 6, y, 2, 1); light.glow(x, 8, 40, 0.5, 60); }
    // her four shadows, and the ball on its way
    for (const [dx, dy] of [[-30, 4], [30, 4], [-24, -9], [24, -9]]) for (let i = 0; i < 40; i++) { const t = i / 40, w = 3 - t; light.rect(66 + dx * t - w, 114 + dy * t, w * 2, 1, 0.13); }
    athlete(light, 66, 116, 62, KITS.harbour, lookOf("Joan"), { view: "back", number: 4, run: 0.7, speed: 0.75 });
    for (let i = 0; i < 6; i++) light.disc(83 + i * 4.6, 98 - i * 7.6, 0.8 + i * 0.1, 0.62 + i * 0.05); light.disc(112, 48, 3.4, 0.03); light.disc(112, 48, 2.5, 1); light.set(112, 48, 0.1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.shade(x, y, light.level[y * W + x]);
  },
  windowsill(p) {
    // from the street at night: one lit window, somebody watering, and a vine that has got out and is coming down the wall
    const r = seeded(29); p.wash(0, 0, W, H, (x, y) => 0.13 + Math.max(0, 0.2 - Math.hypot(x - 80, y - 55) / 520));
    for (let y = 0, j = 0; y < H; y += 5, j++) for (let x = -(j % 2) * 6; x < W; x += 12) { p.rect(x, y, 12, 1, 13); p.rect(x, y, 1, 5, 13); if (r() > 0.8) p.wash(x + 1, y + 1, 11, 4, 0.08 + r() * 0.24); }
    // the window and the room
    p.rect(22, 0, 117, 98, 13); p.rect(24, 0, 113, 97, 204); p.rect(26, 0, 109, 97, 13); p.wash(27, 0, 107, 97, (x, y) => 0.97 - Math.hypot(x - 58, y - 22) / 210);
    p.rect(74, 0, 2, 13, 13); poly(p, [[69, 12], [81, 12], [90, 22], [60, 22]], 13); p.rect(61, 22, 29, 1, 122); p.disc(75, 24, 3, 247);
    p.rect(30, 30, 17, 1, 122); for (const [x, h, g] of [[31, 9, 84], [34, 11, 122], [37, 8, 163], [39, 10, 84], [43, 9, 122]]) p.rect(x, 30 - h, 2, h, g);
    // whoever lives here, and the can
    poly(p, [[106, 98], [104, 72], [110, 60], [119, 56], [130, 58], [134, 66], [134, 98]], 13); p.disc(119, 44, 9, 13); p.disc(127, 38, 5, 13); p.rect(116, 50, 8, 9, 13); p.disc(116, 45, 6, 84); p.set(112, 45, 13); p.line(110, 48, 113, 49, 13); for (let x = 111; x < 126; x++) p.rect(x, 36 + Math.abs(x - 118) * 0.4, 1, 6, 13);
    limb(p, 111, 65, 98, 58, 4, 3, 13); limb(p, 111, 65, 98, 58, 2.6, 1.8, 84); poly(p, [[88, 50], [100, 50], [101, 62], [87, 62]], 13); poly(p, [[89, 51], [99, 51], [100, 61], [88, 61]], 163); p.line(88, 57, 78, 49, 13); p.line(88, 58, 78, 50, 204); p.line(88, 59, 78, 51, 13); p.line(77, 47, 76, 52, 13); for (let a = 0; a < 3.2; a += 0.1) p.set(95 + Math.cos(a) * 5, 50 - Math.sin(a) * 5, 13);
    for (let i = 0; i < 26; i++) { const t = r(); p.set(76 - t * 5 + (r() - 0.5) * 4, 52 + t * 22, i % 3 ? 122 : 13); }
    // the sill and what is on it
    p.rect(14, 97, 133, 8, 13); p.wash(15, 98, 131, 5, (x, y) => 0.86 - y * 0.08); p.rect(15, 98, 131, 1, 247);
    drawPlant(p, "sunflower", 42, 76, 1, 0.3); drawPlant(p, "geranium", 71, 76, 0.84, -0.4); drawPot(p, 2, 42, 76); drawPot(p, 1, 71, 76); drawPot(p, 0, 102, 76);
    // the vine
    let [x, y] = [97, 77]; for (let i = 0; i < 74; i++) { const t = i / 74; x += t < 0.42 ? 1.42 : Math.sin(i * 0.35) * 0.8 - 0.35; y += t < 0.2 ? -0.35 : t < 0.42 ? 0.7 : 0.85; p.rect(x - 1, y, 3, 2, 13); p.set(x, y, 163); if (i % 6 === 3) { const s = i % 12 === 3 ? -1 : 1; p.disc(Math.round(x + s * 4), Math.round(y), 3, 13); p.disc(Math.round(x + s * 4), Math.round(y), 2, i % 4 === 3 ? 122 : 163); p.set(x + s * 4, y, 204); } if ([28, 47, 66].includes(i)) { p.disc(Math.round(x + 7), Math.round(y - 1), 6, 13); p.disc(Math.round(x + 7), Math.round(y - 1), 5, 247); for (let a = 0; a < 5; a++) p.line(x + 7, y - 1, x + 7 + Math.cos(a * 1.257) * 4, y - 1 + Math.sin(a * 1.257) * 4, 204); p.set(x + 7, y - 1, 13); } }
    // the light on the wall under it, and a cat who has noticed
    for (let j = 105; j < H; j++) for (let i = 20 - (j - 105); i < 118; i++) if ((i + j * 3) % 4 === 0) p.set(i, j, 84);
    p.rect(0, 116, W, 4, 13); for (const [a, b, c] of [[30, 110, 4], [33, 107, 3]]) p.disc(a, b, c, 13); p.rect(27, 110, 9, 7, 13); p.disc(33, 104, 3, 13); p.set(31, 100, 13); p.set(35, 100, 13); p.rect(31, 101, 1, 2, 13); p.rect(35, 101, 1, 2, 13); p.set(32, 103, 247); p.set(35, 103, 247); for (let a = 0; a < 8; a++) p.set(26 - a, 115 - Math.round(Math.sin(a * 0.45) * 3), 13);
  },
  "music-box"(p) {
    // the paper comes out of the box, over the table and away up the valley, and its holes go up as stars
    const r = seeded(63); p.wash(0, 0, W, H, (x, y) => 0.03 + (y / 70) * 0.2);
    land(p, (x) => 47 + Math.sin(x * 0.045 + 2) * 6, 0.2, 0); mast(p, 34, 47, 36, 122); land(p, (x) => 58 + Math.sin(x * 0.05) * 4, 0.13, 0); for (const [x, y, w, h] of [[8, 60, 9, 6], [24, 63, 8, 6], [140, 60, 10, 7]]) house(p, x, y, w, h, 30, 13, 247); for (let i = 0; i < 14; i++) { const x = r() * W; if (x < 52 || x > 134) tree(p, x | 0, 64 + r() * 4, 6 + r() * 7, 13); }
    // the table
    p.rect(0, 84, W, 36, 13); p.wash(0, 85, W, 35, (x, y) => 0.34 - y / 190 + (((x + y * 3) % 23) < 1 ? -0.08 : 0)); p.rect(0, 84, W, 1, 163);
    // the paper: a ribbon that narrows as it goes
    const at = (t) => { const e = t ** 0.8; return { x: 76 + Math.sin(t * 5.6) * (30 * (1 - e * 0.55)) + e * 26, y: 88 - e * 46, w: 13 * (1 - e) ** 1.25 + 1.3 }; };
    for (let t = 1; t >= 0; t -= 0.0015) { const { x, y, w } = at(t), f = 0.98 - t * 0.35; p.shade(x - w - 1, y + 1, 0); p.shade(x + w + 1, y + 1, 0); for (let a = -w; a <= w; a += 0.5) p.shade(x + a, y, f - (a > w - 1.4 ? 0.3 : 0)); }
    const tune = [2, 4, 6, 5, 3, 4, 1, 3, 5, 6, 4, 2, 3, 5, 1, 4, 6, 3, 2, 5]; tune.forEach((n, i) => { const { x, y, w } = at((i + 0.5) / 22); const X = x + (n / 3.5 - 1) * w * 0.74; if (w > 7) { p.rect(X - 1, y - 1, 3, 2, 13); } else if (w > 3) p.rect(X, y, 2, 1, 13); else p.set(X, y, 30); });
    // and where it ends, the same tune goes on up
    [3, 5, 2, 4, 6, 1, 3, 5, 4, 2, 6, 3, 5, 1, 4].forEach((n, i) => { const X = 104 + i * 3.2 + Math.sin(i * 0.9) * 4, Y = 38 - i * 2.4 + (n - 3) * 2.2; p.set(X, Y, 247); if (i % 3 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(X + a, Y + b, 122); }); for (let i = 0; i < 40; i++) p.set(r() * W, r() * 34, r() > 0.7 ? 163 : 84);
    // the box
    poly(p, [[16, 82], [88, 82], [98, 90], [6, 90]], 13); poly(p, [[18, 83], [86, 83], [94, 89], [10, 89]], 122); p.rect(44, 84, 40, 4, 13); p.rect(46, 85, 36, 2, 247); for (let i = 0; i < 12; i++) p.rect(46 + i * 3, 87, 2, 2, i % 2 ? 204 : 163);
    p.rect(6, 90, 92, 26, 13); p.wash(8, 91, 88, 23, (x, y) => 0.62 - x / 330 - y / 90 - ((y * 5 + Math.sin(x * 0.12) * 5) % 9 < 1.3 ? 0.12 : 0)); p.rect(8, 91, 88, 1, 204); for (const [x, y] of [[8, 91], [92, 91], [8, 110], [92, 110]]) p.rect(x, y, 4, 4, 13), p.rect(x + 1, y + 1, 2, 2, 204);
    p.rect(39, 96, 26, 13, 13); p.rect(40, 97, 24, 11, 204); p.line(41, 106, 46, 101, 13); for (let i = 0; i < 5; i++) p.rect(44 + i * 4, 99 + [4, 2, 3, 0, 2][i], 2, 2, 13); p.rect(4, 116, 6, 3, 13); p.rect(94, 116, 6, 3, 13);
    // the crank, and a hand on it
    p.rect(98, 101, 9, 4, 13); p.rect(98, 102, 9, 1, 204); limb(p, 107, 103, 118, 93, 2.6, 2.6, 13); limb(p, 107, 103, 118, 93, 1.2, 1.2, 204); p.disc(107, 103, 3, 13); p.set(107, 103, 247); p.rect(116, 86, 7, 10, 13); p.rect(118, 87, 3, 8, 122);
    limb(p, 164, 112, 130, 95, 9, 6, 13); limb(p, 164, 112, 131, 95, 8, 5, 84); limb(p, 140, 99, 126, 91, 6, 5, 13); limb(p, 140, 99, 126, 91, 5, 4, 232); for (const [a, b] of [[88, 120], [91.5, 119], [95, 120]]) { limb(p, 127, a + 1.5, b, a, 2.3, 2, 13); limb(p, 127, a + 1.5, b, a, 1.4, 1.2, 247); } limb(p, 144, 101, 146, 103, 7, 7, 13); limb(p, 145, 102, 147, 103, 6, 6, 163);
  },
  "night-post"(p) {
    // the sorting room at some small hour: one bulb, a wall of pigeonholes, and a letter held up to the light
    const r = seeded(41), BX = 74, BY = 27;
    p.wash(0, 0, W, H, (x, y) => 0.1 + Math.max(0, 0.42 - Math.hypot(x - BX, (y - BY) * 1.1) / 190));
    // the window, with the valley asleep in it
    p.rect(4, 8, 34, 48, 13); p.wash(6, 10, 30, 44, (x, y) => 0.04 + y / 260); for (let i = 0; i < 20; i++) p.set(7 + r() * 28, 11 + r() * 22, r() > 0.6 ? 247 : 122); p.disc(14, 18, 4, 204); p.disc(12, 17, 4, 30); for (let x = 6; x < 36; x++) for (let y = (44 + Math.sin(x * 0.2) * 2.4) | 0; y < 54; y++) p.shade(x, y, 0.14); mast(p, 28, 46, 23, 163, 4); p.rect(10, 45, 5, 4, 13); p.rect(9, 44, 7, 1, 13); p.set(12, 47, 247); p.rect(20, 10, 2, 44, 13); p.rect(6, 30, 30, 2, 13); p.rect(2, 55, 38, 3, 84); p.rect(2, 58, 38, 1, 13);
    // the frame of pigeonholes
    const X = 92, Y = 6, CW = 13, CH = 13; p.rect(X - 3, Y - 3, CW * 5 + 6, CH * 5 + 7, 13); p.rect(X - 2, Y - 2, CW * 5 + 4, 1, 122);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = X + i * CW, y = Y + j * CH, near = 0.34 - i * 0.05 - Math.abs(j - 2) * 0.03; p.wash(x, y, CW - 2, CH - 3, (a, b) => near * (0.45 + b / 14)); p.rect(x, y + CH - 3, CW - 2, 1, 163 - i * 16 > 122 ? 163 : 122); p.rect(x + 3, y + CH - 3, 5, 2, 204);
      const n = [2, 0, 3, 1, 2, 1, 3, 0, 2, 0, 3, 1, 1, 0, 2, 0, 2, 3, 1, 1, 2, 1, 0, 3, 0][j * 5 + i]; for (let k = 0; k < n; k++) { const h = 6 + ((i * 3 + j + k * 2) % 3); p.rect(x + 1 + k * 3, y + CH - 3 - h, 2, h, k % 2 ? 163 : 232); p.set(x + 2 + k * 3, y + CH - 2 - h, 84); } }
    // the bulb on its cord
    p.rect(BX, 0, 1, 13, 13); poly(p, [[BX - 3, 13], [BX + 4, 13], [BX + 12, 21], [BX - 11, 21]], 13); p.rect(BX - 11, 21, 24, 1, 204); p.disc(BX, 23, 3, 247);
    for (let y = 26; y < 92; y++) for (let x = 40; x < 90; x++) if (Math.abs(x - BX) < 10 + (y - 24) * 0.5 && ((x + y * 3) % 7 === 0)) p.set(x, y, 163);
    // whoever has the night shift, holding one up
    limb(p, 60, 66, 69, 49, 3, 2.4, 13); limb(p, 48, 66, 44, 82, 4, 3, 13); poly(p, [[43, 63], [51, 59], [58, 60], [64, 66], [64, 94], [41, 94]], 13); p.line(58, 61, 63, 66, 122); p.disc(55, 51, 6, 13); p.rect(52, 55, 6, 6, 13); poly(p, [[48, 47], [50, 43], [59, 42], [62, 46], [66, 48], [48, 49]], 30); p.rect(49, 47, 13, 1, 122); p.set(61, 51, 163); p.set(61, 52, 163);
    // the letter, with the light through it and a key showing inside
    poly(p, [[66, 32], [90, 30], [91, 46], [67, 48]], 13); poly(p, [[67, 33], [89, 31], [90, 45], [68, 47]], 247); p.line(67, 33, 78, 41, 163); p.line(78, 41, 89, 31, 163); ring(p, 74, 41, 2, 84); p.line(77, 41, 84, 40, 84); p.set(82, 42, 84); p.set(84, 42, 84); p.rect(68, 45, 4, 5, 13);
    // the bench: the tray, the ink, the stamp, the sack
    p.rect(0, 88, W, 4, 163); p.rect(0, 88, W, 1, 247); p.wash(0, 92, W, 28, (x, y) => 0.2 - y / 220); p.rect(0, 92, W, 1, 13); for (let x = 6; x < W; x += 39) p.rect(x, 93, 1, 27, 13); for (const x of [25, 64, 103]) { p.rect(x - 4, 101, 9, 2, 122); p.rect(x - 4, 103, 9, 1, 13); }
    for (let i = 0; i < 7; i++) p.rect(8 + ((i * 5) % 3), 85 - i * 2, 26, 2, i % 2 ? 204 : 247), p.rect(8 + ((i * 5) % 3), 86 - i * 2, 26, 1, 84); p.rect(10, 71, 24, 2, 247); p.rect(29, 71, 3, 2, 84);
    p.rect(76, 80, 10, 8, 13); p.rect(79, 72, 4, 8, 13); p.disc(81, 71, 3, 13); p.rect(76, 86, 10, 1, 122); p.set(80, 70, 163); p.rect(90, 84, 14, 4, 13); p.rect(91, 84, 12, 1, 122);
    p.disc(112, 82, 5, 13); p.disc(112, 82, 4, 232); p.line(112, 82, 112, 79, 13); p.line(112, 82, 114, 83, 13); p.rect(108, 87, 9, 1, 13);
    poly(p, [[128, 88], [125, 104], [128, 119], [156, 119], [158, 102], [152, 88], [146, 81], [133, 81]], 13); poly(p, [[130, 89], [127, 104], [130, 117], [154, 117], [156, 102], [151, 89]], (x, y) => 0.5 - (x - 128) / 90); for (const [x, y, g] of [[133, 77, 247], [138, 74, 204], [143, 78, 232]]) { p.rect(x, y, 9, 10, 13); p.rect(x + 1, y + 1, 7, 9, g); p.rect(x + 5, y + 2, 2, 2, 84); } p.rect(130, 86, 22, 3, 13); p.line(131, 87, 150, 87, 163); text(p, 134, 99, "POST", 13);
  },
  lamplight(p) {
    // one tall dark house, somebody on the stairs with a lamp, and the light going ahead of them
    p.wash(0, 0, W, H, (x, y) => 0.03 + (y / 95) * 0.2); const r = seeded(27); for (let i = 0; i < 60; i++) p.set(r() * W, r() * 60, r() > 0.5 ? 247 : 122);
    land(p, (x) => 84 + Math.sin(x * 0.05 + 1) * 5, 0.13, 0); mast(p, 17, 84, 44, 84); for (const [x, w, h] of [[2, 9, 6], [140, 12, 8]]) house(p, x, 92, w, h, 30, 13, 13);
    land(p, (x) => 96 + Math.sin(x * 0.06 + 3) * 2, 0.08, 0); for (let i = 0; i < 16; i++) { const x = r() * W; if (x < 30 || x > 130) tree(p, x | 0, 97, 6 + r() * 10, 13); }
    // the house, cut open so its rooms show
    const X = 38, T = 30, RW = 21, RH = 22; p.rect(X - 3, T - 3, RW * 4 + 7, RH * 3 + 6, 13); poly(p, [[X - 9, T - 2], [X + 18, T - 24], [X + 66, T - 24], [X + 93, T - 2]], 13); for (let i = 0; i < 6; i++) p.line(X + 15 - i * 4, T - 21 + i * 3.4, X + 69 + i * 4, T - 21 + i * 3.4, 52); p.rect(X + 60, T - 32, 8, 12, 13); p.rect(X + 59, T - 33, 10, 2, 52);
    const lamp = [1, 1], glow = (c, l) => (l === lamp[1] || c === lamp[0]);
    for (let l = 0; l < 3; l++) for (let c = 0; c < 4; c++) { const x = X + c * RW, y = T + l * RH, on = glow(c, l), far = Math.abs(c - lamp[0]) + Math.abs(l - lamp[1]); p.wash(x, y, RW - 1, RH - 2, (i, j) => (on ? 1.02 - far * 0.13 - (j / RH) * 0.12 : 0.1 + (j / RH) * 0.05)); p.rect(x, y + RH - 5, RW - 1, 1, on ? 122 : 13); }
    const at = (c, l) => [X + c * RW, T + l * RH + RH - 2];
    { const [x, y] = at(0, 0); p.rect(x + 3, y - 9, 14, 7, 30); p.rect(x + 3, y - 13, 2, 11, 52); } // a bed
    { const [x, y] = at(1, 0); p.rect(x + 6, y - 12, 9, 7, 13); p.rect(x + 7, y - 11, 7, 5, 204); p.line(x + 10, y - 11, x + 10, y - 7, 13); p.rect(x + 5, y - 4, 11, 2, 52); }
    { const [x, y] = at(2, 0); for (let i = 0; i < 3; i++) { p.rect(x + 3, y - 14 + i * 4, 14, 1, 52); for (let k = 0; k < 6; k++) p.rect(x + 4 + k * 2, y - 13 + i * 4, 1, 3, k % 2 ? 52 : 84); } }
    { const [x, y] = at(3, 0); p.disc(x + 10, y - 11, 4, 52); p.line(x + 10, y - 11, x + 10, y - 13, 163); p.line(x + 10, y - 11, x + 12, y - 11, 163); }
    { const [x, y] = at(0, 1); p.rect(x + 4, y - 9, 10, 1, 13); p.rect(x + 5, y - 8, 1, 5, 13); p.rect(x + 12, y - 8, 1, 5, 13); p.rect(x + 7, y - 12, 3, 3, 84); p.rect(x + 16, y - 10, 1, 7, 13); p.rect(x + 14, y - 6, 3, 1, 13); }
    { const [x, y] = at(2, 1); p.rect(x + 3, y - 10, 13, 7, 84); p.rect(x + 3, y - 14, 13, 4, 122); p.rect(x + 3, y - 10, 13, 1, 13); for (let k = 0; k < 5; k++) p.rect(x + 5 + k * 2, y - 12, 1, 2, 13); }
    { const [x, y] = at(3, 1); p.rect(x + 6, y - 7, 8, 4, 84); p.line(x + 10, y - 7, x + 10, y - 13, 13); p.line(x + 10, y - 10, x + 14, y - 15, 13); p.line(x + 10, y - 9, x + 6, y - 14, 13); p.disc(x + 14, y - 15, 1, 52); p.disc(x + 6, y - 14, 1, 52); }
    { const [x, y] = at(1, 2); for (let i = 0; i < 6; i++) p.rect(x + 1 + i * 3, y - 3 - i * 3, 4, 1 + i * 3, 84); for (let i = 0; i < 6; i++) p.rect(x + 1 + i * 3, y - 3 - i * 3, 4, 1, 13); }
    { const [x, y] = at(0, 2); p.rect(x + 7, y - 14, 8, 12, 13); p.rect(x + 8, y - 13, 6, 11, 52); p.set(x + 13, y - 8, 163); }
    { const [x, y] = at(2, 2); p.rect(x + 3, y - 8, 14, 5, 52); p.disc(x + 7, y - 9, 2, 84); p.disc(x + 13, y - 9, 2, 84); }
    { const [x, y] = at(3, 2); for (const [a, b] of [[4, 6], [10, 6], [7, 11]]) { p.rect(x + a, y - b, 6, 4, 52); p.rect(x + a, y - b, 6, 1, 84); } }
    // whoever it is, holding the lamp up
    { const [x, y] = at(1, 1); p.disc(x + 6, y - 14, 2, 13); p.rect(x + 4, y - 11, 5, 6, 13); p.rect(x + 4, y - 5, 2, 3, 13); p.rect(x + 7, y - 5, 2, 3, 13); p.line(x + 8, y - 10, x + 13, y - 12, 13); p.rect(x + 13, y - 15, 5, 7, 13); p.rect(x + 14, y - 14, 3, 5, 247); p.rect(x + 14, y - 17, 3, 1, 13); p.set(x + 14, y - 16, 13); p.set(x + 16, y - 16, 13); p.rect(x + 15, y - 12, 1, 2, 84); }
    // the light at the windowsill side falls out onto the grass
    poly(p, [[X + RW * 4 + 4, T + RH + 6], [W, T + RH + 22], [W, T + RH + 38], [X + RW * 4 + 4, T + RH + 18]], (x, y) => 0.5 - (x - 126) / 80); p.rect(X + RW * 4 + 2, T + RH + 6, 2, 12, 247);
    land(p, (x) => 101 + Math.sin(x * 0.09) * 1.2, 0.06, 0); poly(p, [[X + 8, 101], [X + 15, 101], [X + 4, 120], [X - 14, 120]], 52); for (let x = 0; x < W; x += 2) if (x < X - 14 || x > X + 14) p.line(x, 118, x + (r() - 0.5) * 3, 111 + r() * 5, 13);
  },
  mothlight(p) {
    p.wash(0, 0, W, H, (x, y) => 0.05 + Math.max(0, 0.86 - (Math.hypot(x - 42, y - 50) / 84) ** 0.8));
    const r = seeded(21); for (let i = 0; i < 40; i++) p.set(70 + r() * 90, r() * 70, r() > 0.5 ? 247 : 122);
    land(p, (x) => 98 + Math.sin(x * 0.05 + 1) * 5, 0.13, 0); mast(p, 144, 98, 30, 122);
    for (let i = 0; i < 16; i++) { const x = 60 + r() * 100; tree(p, x | 0, (102 + Math.sin(x * 0.05 + 1) * 5) | 0, 5 + r() * 9, 13); }
    // the lantern
    p.line(42, 0, 42, 12, 13); ring(p, 42, 15, 4, 13); poly(p, [[42, 17], [60, 28], [24, 28]], 13); p.rect(22, 28, 41, 3, 30); p.rect(26, 31, 33, 42, 13);
    p.wash(28, 32, 29, 40, (x, y) => 1.04 - Math.hypot(x - 14, (y - 22) * 0.7) / 60); p.rect(42, 32, 1, 40, 122); p.rect(28, 51, 29, 1, 122);
    poly(p, [[42, 40], [47, 52], [45, 60], [39, 60], [37, 52]], 247); poly(p, [[42, 48], [44, 55], [42, 60], [40, 55]], 163); p.rect(39, 61, 7, 11, 204); p.rect(39, 61, 1, 11, 84); p.rect(45, 61, 1, 11, 84);
    p.rect(22, 73, 41, 4, 30); p.rect(28, 77, 29, 3, 13); p.rect(22, 73, 41, 1, 122); p.line(24, 29, 24, 73, 13); p.line(60, 29, 60, 73, 13);
    // the moth, wings open
    const cx = 105, cy = 53, turn = 0.34, at = ([x, y]) => [cx + (x * Math.cos(turn) - y * Math.sin(turn)) * 1.02, cy + (x * Math.sin(turn) + y * Math.cos(turn)) * 1.02];
    const up = [[1, -5], [12, -19], [27, -26], [40, -24], [38, -13], [30, -2], [18, 5], [3, 4]], low = [[2, 2], [17, 4], [27, 9], [29, 19], [21, 28], [11, 25], [4, 14]];
    for (const s of [-1, 1]) for (const [shape, l] of [[low, 0.66], [up, 0.84]]) { const pts = shape.map(([x, y]) => at([x * s, y])); poly(p, pts.map(([x, y]) => [x, y]), (x, y) => l - Math.hypot(x - cx, y - cy) / 160 + ((Math.hypot(x - cx, y - cy) | 0) % 9 < 2 ? -0.26 : 0) + (s < 0 ? 0.08 : -0.12)); pts.forEach((a, i) => p.line(...a, ...pts[(i + 1) % pts.length], 13)); }
    for (const s of [-1, 1]) { const [a, b] = at([25 * s, -14]).map(Math.round); p.disc(a, b, 4, 13); p.disc(a, b, 2, 247); p.set(a, b, 13); const [c, d] = at([17 * s, 16]).map(Math.round); p.disc(c, d, 3, 13); p.disc(c, d, 1, 232); }
    limb(p, ...at([0, -8]), ...at([0, 20]), 3.4, 1.4, 30); for (let y = 0; y < 19; y += 3) p.line(...at([-2, y]), ...at([2, y]), 163); limb(p, ...at([0, -7]), ...at([0, -5]), 4, 4, 204); const [hx, hy] = at([0, -12]).map(Math.round); p.disc(hx, hy, 2, 13);
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const [a, b] = at([s * (1 + i * 0.9), -14 - i * 1.1 + i * i * 0.03]); p.set(a, b, 247); if (i > 2) p.set(a + 1, b + 1, 204); }
    for (let i = 0; i < 9; i++) if (i % 2) p.rect(100 - i * 4, 92 - i * 1.5 + Math.sin(i) * 5, 2, 1, 163);
  },
  "last-kick"(p) {
    // the spot, the keeper, the lights
    const hz = 58, r = seeded(18); p.wash(0, 0, W, hz + 4, (x, y) => 0.03 + (y / hz) * 0.24); mast(p, 97, 48, 26, 122);
    land(p, (x) => 47 + Math.sin(x * 0.05 + 2) * 2, 0.13, 0);
    for (const x of [16, 143]) { for (let y = 0; y < 34; y++) for (let a = -y * 0.8 - 8; a < y * 0.8 + 8; a++) { const px = x + a, i = (17 + y) * W + (px | 0); if (px >= 0 && px < W && p.pixels[i] < 60) p.shade(px, 17 + y, 0.24 - y / 210); } p.rect(x - 1, 14, 3, 44, 122); p.rect(x - 10, 4, 21, 11, 13); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) p.disc(x - 7 + i * 5, 7 + j * 5, 1, 247); }
    // the crowd
    for (let y = 47; y < 57; y += 3) for (let x = (y % 2) * 2; x < W; x += 4) { p.disc(x, y, 1, r() > 0.5 ? 84 : 52); if (r() > 0.86) p.rect(x, y - 3, 1, 3, 163); } p.rect(0, 57, W, 3, 13); p.rect(0, 57, W, 1, 163);
    // the grass, mown in stripes
    for (let y = 60; y < H; y++) { const z = 90 / (y - 48); for (let x = 0; x < W; x++) p.shade(x, y, (Math.floor((x - 80) * z * 0.055 + 40) % 2 ? 0.5 : 0.4) + (y - 60) / 500); }
    p.line(20, 70, 140, 70, 247); p.line(20, 70, 2, 92, 247); p.line(140, 70, 158, 92, 247);
    // the goal
    for (let x = 51; x < 110; x += 4) p.line(x, 37, x + (80 - x) * 0.08, 66, 122); for (let y = 39; y < 66; y += 4) p.line(50, y, 110, y, 122); for (const [x, y, w, h] of [[48, 34, 64, 3], [48, 34, 3, 34], [109, 34, 3, 34]]) p.rect(x, y, w, h, 247);
    // the keeper, waiting
    for (const [g, d] of [[13, 1], [232, 0]]) { limb(p, 80 + d, 49, 80 + d, 57, 3, 2.4, g === 13 ? 13 : 30); limb(p, 78, 57, 74, 67, 1.6, 1.2, 30); limb(p, 82, 57, 86, 67, 1.6, 1.2, 30); limb(p, 77, 49, 68, 45, 1.4, 1, 30); limb(p, 83, 49, 92, 45, 1.4, 1, 30); } p.disc(80, 43, 2, 204); p.rect(78, 40, 5, 2, 13); p.disc(67, 44, 1, 247); p.disc(93, 44, 1, 247);
    // the ball, near enough to touch
    const bx = 72, by = 97, br = 20; for (let a = -26; a < 44; a++) for (let b = -3; b < 5; b++) if ((a - 8) ** 2 / 900 + (b * b) / 18 < 1) p.set(bx + a, by + 18 + b, 13);
    for (let y = -br; y <= br; y++) for (let x = -br; x <= br; x++) { const d = Math.hypot(x, y); if (d <= br) p.shade(bx + x, by + y, d > br - 1.2 ? 0.02 : 1.03 - Math.max(0, (x + y + 6) / 58)); }
    const patch = (cx, cy, s, sq = 1, rot = 0) => poly(p, Array.from({ length: 5 }, (_, i) => { const g = (i / 5) * 6.283 - 1.57 + rot; return [bx + cx + Math.cos(g) * s * sq, by + cy + Math.sin(g) * s]; }), 13);
    patch(-2, -1, 6.4); for (let i = 0; i < 5; i++) { const g = (i / 5) * 6.283 - 1.57, c = Math.cos(g), s = Math.sin(g); p.line(bx - 2 + c * 6, by - 1 + s * 6, bx - 1 + c * 13, by + s * 13, 52); const q = [bx + c * 17.4, by + s * 17.4]; for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) if (Math.hypot(x, y) < 4.2 && Math.hypot(q[0] + x - bx, q[1] + y - by) < br) p.set(q[0] + x, q[1] + y, 13); const g2 = g + 0.628; p.line(bx - 1 + c * 13, by + s * 13, bx - 1 + Math.cos(g2) * 15, by + Math.sin(g2) * 15, 122); const g3 = g - 0.628; p.line(bx - 1 + c * 13, by + s * 13, bx - 1 + Math.cos(g3) * 15, by + Math.sin(g3) * 15, 122); }
    // and one boot
    poly(p, [[121, 120], [120, 104], [118, 94], [133, 91], [137, 104], [139, 120]], 13); poly(p, [[137, 120], [139, 108], [131, 104], [116, 106], [106, 111], [104, 117], [107, 120]], 30); for (let i = 0; i < 4; i++) p.line(114 + i * 4, 108 - i * 0.6, 118 + i * 4, 113 - i * 0.6, 247); p.line(105, 117, 137, 118, 204); for (let y = 94; y < 104; y += 3) p.line(120, y, 134, y - 2, 204);
    for (let x = 0; x < W; x += 3) if (r() > 0.4) p.line(x, 119, x + r() * 3 - 1, 115 + r() * 3, 52);
  },
  roundhouse(p) {
    // the hall, late: one kick against the big window
    p.wash(0, 0, W, H, 0.09); for (let y = 0; y < 92; y += 7) for (let x = ((y / 7) % 2) * 9; x < W; x += 18) { p.rect(x, y, 1, 7, 13); p.rect(x, y, 18, 1, 13); }
    const cx = 80, R = 52; for (let y = 4; y < 92; y++) for (let x = cx - R; x <= cx + R; x++) if (y > 56 || Math.hypot(x - cx, y - 56) < R) p.shade(x, y, 0.62 + y / 260 + Math.max(0, 0.3 - Math.hypot(x - 104, y - 36) / 90));
    p.disc(106, 34, 11, 247); for (let x = cx - R; x <= cx + R; x++) { const t = 78 + Math.sin(x * 0.08) * 4; for (let y = t | 0; y < 92; y++) p.shade(x, y, 0.42); } mast(p, 47, 80, 30, 84);
    for (const x of [45, 62, 80, 98, 115]) for (let y = 4; y < 92; y++) if (y > 56 || Math.hypot(x - cx, y - 56) < R) p.rect(x, y, x === 80 ? 2 : 1, 1, 52); p.rect(cx - R, 56, R * 2 + 1, 2, 52); ring(p, cx, 56, 0, 13); for (let g = 3.14; g < 6.29; g += 0.008) for (let w = 0; w < 3; w++) p.set(cx + Math.cos(g) * (R + w), 56 + Math.sin(g) * (R + w), 13); p.rect(cx - R - 2, 56, 3, 36, 13); p.rect(cx + R, 56, 3, 36, 13);
    // the floor, with the window lying across it
    p.wash(0, 92, W, 28, (x, y) => 0.2 + (Math.abs(x - 80) < 50 + y * 1.4 ? 0.34 : 0) - ((x - 80) % 17 === 0 ? 0.1 : 0)); p.rect(0, 92, W, 1, 13); p.rect(0, 93, W, 1, 122);
    for (let i = -2; i < 3; i++) p.line(80 + i * 18, 94, 80 + i * 30, 119, 84);
    const K = 13;
    // the kick
    limb(p, 60, 113, 58, 97, 2.2, 3, K); limb(p, 58, 97, 62, 80, 3, 4.6, K); limb(p, 60, 114, 66, 115, 2, 1.4, K); limb(p, 62, 79, 50, 60, 5.2, 6, K); limb(p, 63, 78, 80, 67, 4.8, 3.4, K); limb(p, 80, 67, 97, 55, 3.3, 2, K); limb(p, 97, 55, 101, 49, 2, 1.6, K);
    limb(p, 47, 56, 38, 66, 3, 2.2, K); limb(p, 38, 66, 47, 71, 2.2, 1.8, K); limb(p, 53, 56, 63, 60, 2.8, 2, K); limb(p, 63, 60, 66, 51, 2, 2.2, K); limb(p, 44, 47, 43, 45, 5, 5, K); limb(p, 38, 44, 29, 49, 1.2, 0.7, K); limb(p, 38, 45, 31, 55, 1.2, 0.6, K); p.line(38, 42, 47, 41, 204); p.line(54, 72, 65, 75, 204); limb(p, 56, 74, 50, 84, 1, 0.7, K);
    // the lean
    limb(p, 104, 114, 108, 98, 2.2, 3, K); limb(p, 108, 98, 113, 83, 3, 4.6, K); limb(p, 128, 113, 126, 98, 2.2, 3, K); limb(p, 126, 98, 115, 83, 3, 4.6, K); limb(p, 104, 115, 99, 115, 2, 1.3, K); limb(p, 128, 114, 133, 115, 2, 1.4, K); limb(p, 114, 82, 121, 62, 5.2, 6.2, K); limb(p, 118, 60, 108, 66, 2.8, 2.2, K); limb(p, 108, 66, 107, 56, 2.2, 2.4, K); limb(p, 125, 61, 119, 71, 2.8, 2.2, K); limb(p, 119, 71, 112, 63, 2.2, 2.2, K); limb(p, 124, 50, 125, 48, 5, 5, K); p.line(120, 45, 129, 47, 204); limb(p, 129, 46, 136, 43, 1.1, 0.6, K); p.line(110, 77, 120, 80, 204); 
    p.wash(48, 117, 34, 2, 0.1); p.wash(96, 117, 42, 2, 0.1);
    for (const [a, b, c, d] of [[88, 80, 97, 72], [94, 85, 102, 76], [84, 86, 89, 82]]) p.line(a, b, c, d, 247);
  },
  hangman(p) {
    p.wash(0, 0, W, H, (x, y) => 0.5 + (y / 80) * 0.36 + Math.max(0, 0.3 - Math.hypot(x - 116, y - 66) / 130)); p.disc(116, 66, 21, 247);
    for (const [y, a, b] of [[16, 90, 150], [21, 104, 158], [30, 4, 40]]) for (let x = a; x < b; x++) if (Math.sin(x * 0.35 + y) > -0.7) p.rect(x, y, 1, 2, 204);
    land(p, (x) => 72 + Math.sin(x * 0.05 + 0.6) * 5, 0.52, 0.1); mast(p, 141, 74, 30, 52);
    const r = seeded(33); p.wash(0, 82, W, 38, (x, y) => 0.34 - y / 170); for (let q = 0; q < 5; q++) for (let x = 0; x < W; x += 3) { const y = 84 + q * 8, t = 5 + q * 2 + r() * 3; p.line(x, y, x + r() * 3 - 1, y - t, q % 2 ? 163 : 122); p.rect(x, y - t, 1, 2, 204); }
    // the scarecrow
    p.rect(66, 22, 4, 90, 13); p.rect(30, 43, 77, 4, 13); p.rect(30, 43, 77, 1, 122);
    poly(p, [[36, 40], [100, 40], [102, 50], [84, 54], [85, 86], [79, 82], [75, 90], [70, 84], [64, 91], [60, 83], [53, 87], [53, 54], [35, 50]], (x, y) => 0.13 + ((x >> 2) + (y >> 2)) % 3 * 0.07);
    for (const [x, d] of [[34, -1], [102, 1]]) for (let i = 0; i < 6; i++) p.line(x, 42 + i * 1.4, x + d * (6 + r() * 5), 41 + i * 2.4, 232);
    for (let i = 0; i < 8; i++) p.line(55 + i * 4, 85, 53 + i * 4.4, 92 + r() * 5, 232);
    p.rect(68, 54, 1, 30, 122); for (const y of [58, 66, 74]) p.disc(71, y, 1, 232); poly(p, [[56, 62], [64, 61], [65, 71], [57, 72]], 163); for (const [a, b] of [[55, 63], [57, 60], [65, 62], [66, 69], [57, 73]]) p.set(a, b, 247);
    p.disc(68, 28, 10, 13); p.disc(68, 28, 9, 204); for (let y = -8; y < 9; y++) for (let x = 2; x < 9; x++) if (Math.hypot(x, y) < 9 && (x + y) % 2) p.set(68 + x, 28 + y, 163); for (const x of [63, 71]) { p.line(x, 25, x + 3, 28, 13); p.line(x + 3, 25, x, 28, 13); } p.line(62, 32, 74, 32, 13); for (let x = 63; x < 75; x += 3) p.rect(x, 31, 1, 3, 13); p.rect(60, 37, 17, 3, 84);
    poly(p, [[50, 21], [86, 18], [87, 21], [51, 25]], 13); poly(p, [[57, 21], [60, 8], [66, 5], [75, 8], [79, 20]], 30); p.line(58, 18, 79, 16, 204); p.line(58, 19, 79, 17, 204);
    // the crows, and the word along the fence
    const crow = (x, y, d) => { limb(p, x, y, x - d * 6, y + 3, 3, 1, 13); p.disc(x + d * 3, y - 3, 2, 13); p.line(x + d * 5, y - 3, x + d * 8, y - 2, 13); p.set(x + d * 3, y - 4, 247); p.line(x, y + 3, x, y + 5, 13); };
    crow(94, 37, -1); crow(42, 37, 1); for (const [x, y] of [[20, 20], [31, 13], [133, 26]]) { p.line(x - 6, y - 3, x, y, 13); p.line(x, y, x + 6, y - 4, 13); p.line(x - 6, y - 2, x, y + 1, 13); }
    p.rect(0, 100, W, 3, 13); p.rect(0, 100, W, 1, 163); for (const x of [6, 154]) p.rect(x, 92, 4, 28, 13);
    const tag = (x, draw) => { p.line(x + 7, 101, x + 7, 105, 13); p.rect(x, 104, 15, 14, 13); p.rect(x + 1, 105, 13, 12, 247); if (draw) draw(x + 5, 108); else p.rect(x + 4, 114, 7, 1, 84); };
    const letter = (rows) => (x, y) => rows.forEach((row, j) => { for (let b = 0; b < 5; b++) if (row & (16 >> b)) p.rect(x + b, y + j, 1, 1, 13); });
    tag(24); tag(47, letter([14, 17, 31, 17, 17, 17])); tag(70); tag(93, letter([30, 17, 30, 20, 18, 17])); tag(116);
  },
  "signal-room"(p) {
    // the tape deck by the window, still turning
    p.wash(0, 0, W, H, (x, y) => 0.12 + Math.max(0, 0.12 - Math.hypot(x - 80, y - 50) / 500)); const r = seeded(9);
    p.rect(104, 5, 50, 38, 13); p.wash(107, 8, 44, 32, (x, y) => 0.05 + y / 130); for (let i = 0; i < 16; i++) p.set(108 + r() * 42, 9 + r() * 18, 204); for (let x = 107; x < 151; x++) for (let y = (34 + Math.sin(x * 0.12) * 2) | 0; y < 40; y++) p.shade(x, y, 0.2); mast(p, 134, 35, 20, 204, 4); p.rect(128, 8, 1, 32, 13); p.rect(101, 43, 56, 2, 122);
    // the map, with a pin where the signal should be
    p.rect(5, 6, 52, 36, 13); p.rect(6, 7, 50, 34, 204); for (let q = 0; q < 4; q++) for (let x = 0; x < 48; x++) p.set(7 + x, 12 + q * 7 + Math.sin(x * 0.2 + q) * 3, 122); p.line(12, 36, 30, 20, 30); p.line(30, 20, 49, 26, 30); p.disc(30, 20, 2, 13); p.disc(49, 26, 1, 13); p.disc(12, 36, 1, 13); for (const [x, y] of [[6, 7], [54, 7], [6, 39], [54, 39]]) p.rect(x, y, 2, 2, 13);
    p.rect(64, 9, 32, 26, 13); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { p.rect(66 + i * 10, 11 + j * 12, 8, 10, j && i === 1 ? 247 : 84); p.rect(67 + i * 10, 13 + j * 12, 6, 1, 13); p.rect(67 + i * 10, 15 + j * 12, 4, 1, 13); }
    // the machine
    p.rect(9, 48, 142, 62, 13); p.wash(11, 50, 138, 58, (x, y) => 0.4 - y / 330); p.rect(11, 50, 138, 1, 204); p.rect(12, 86, 136, 1, 13); for (const [x, y] of [[14, 53], [145, 53], [14, 104], [145, 104]]) p.rect(x, y, 2, 2, 204);
    const reel = (x, y, full, a) => { p.disc(x, y, 17, 13); p.disc(x, y, 16, 204); p.disc(x, y, 15, 122); p.disc(x, y, full, 30); for (let q = full - 1; q > 6; q -= 2) ring(p, x, y, q, 52); for (let i = 0; i < 3; i++) { const g = a + i * 2.094; for (let w = -0.34; w < 0.34; w += 0.04) for (let q = 5; q < 15; q++) p.set(x + Math.cos(g + w * (1.4 - q / 24)) * q, y + Math.sin(g + w * (1.4 - q / 24)) * q, 232); } p.disc(x, y, 5, 247); p.disc(x, y, 2, 13); for (let i = 0; i < 3; i++) p.set(x + Math.cos(a + i * 2.094) * 4, y + Math.sin(a + i * 2.094) * 4, 13); };
    reel(37, 68, 13, 0.4); reel(123, 68, 10, 1.1); p.line(31, 84, 66, 80, 13); p.line(94, 80, 128, 84, 13); p.rect(66, 76, 28, 9, 13); p.rect(68, 78, 24, 5, 163); for (const x of [72, 80, 88]) p.rect(x, 77, 2, 7, 13);
    for (const [x, a] of [[60, -0.5], [82, 0.35]]) { p.rect(x, 54, 19, 14, 13); p.rect(x + 1, 55, 17, 12, 247); for (let g = -0.9; g < 1; g += 0.22) p.set(x + 9 + Math.sin(g) * 9, 67 - Math.cos(g) * 9, 30); p.line(x + 9, 66, x + 9 + Math.sin(a) * 9, 66 - Math.cos(a) * 9, 13); p.rect(x + 1, 65, 17, 2, 122); }
    for (let i = 0; i < 6; i++) { p.rect(18 + i * 10, 91, 8, 10, 13); p.rect(19 + i * 10, 92, 6, i === 2 ? 7 : 6, i === 2 ? 247 : 163); } for (const x of [90, 104]) { p.disc(x, 96, 6, 13); p.disc(x, 96, 4, 163); p.line(x, 96, x + 2, 93, 13); } for (let y = 90; y < 103; y += 3) for (let x = 116; x < 145; x += 3) p.rect(x, y, 2, 2, 13);
    p.rect(0, 110, W, 10, 30); p.rect(0, 110, W, 1, 122);
    p.line(150, 100, 156, 110, 13); poly(p, [[62, 112], [96, 111], [98, 118], [60, 119]], 247); for (let i = 0; i < 3; i++) p.rect(66, 113 + i * 2, 24 - i * 5, 1, 84);
  },
  exchange(p) {
    // the bell, a moment before the morning begins
    p.wash(0, 0, W, H, (x, y) => 0.2 + Math.max(0, 0.2 - Math.hypot(x - 40, y - 20) / 420));
    for (const x of [6, 146]) { p.wash(x, 0, 12, 84, (a) => 0.9 - Math.abs(a - 4) * 0.08); for (const a of [3, 6, 9]) p.rect(x + a, 4, 1, 78, 122); p.rect(x - 3, 0, 18, 4, 232); p.rect(x - 3, 4, 18, 1, 13); p.rect(x - 3, 80, 18, 5, 204); }
    // the tall window
    p.disc(37, 30, 16, 13); p.rect(21, 30, 33, 48, 13); p.wash(23, 30, 29, 46, (x, y) => 0.98 - y / 300); for (let y = -14; y < 0; y++) for (let x = -14; x < 15; x++) if (Math.hypot(x, y) < 14.4) p.set(37 + x, 30 + y, 247); for (let x = 23; x < 52; x++) for (let y = (66 + Math.sin(x * 0.15) * 3) | 0; y < 76; y++) p.shade(x, y, 0.56); mast(p, 43, 67, 27, 52, 4); p.rect(37, 16, 1, 60, 13); p.rect(23, 44, 29, 1, 13); p.rect(23, 60, 29, 1, 13); p.rect(19, 77, 37, 3, 163);
    // the board, chalked by hand
    p.rect(62, 5, 80, 62, 122); p.rect(64, 7, 76, 58, 13); p.wash(65, 8, 74, 56, 0.06); for (let y = 16; y < 62; y += 9) p.rect(67, y, 70, 1, 52);
    const pts = [0, 5, 3, 9, 7, 14, 10, 17, 24, 20, 26, 33, 29, 38]; pts.forEach((v, i) => { if (i) for (const o of [0, 1]) p.line(68 + (i - 1) * 5.1, 58 - pts[i - 1] + o, 68 + i * 5.1, 58 - v + o, 247); }); [2, 6, 5, 9, 8, 13, 9, 14, 11, 10, 15, 13, 18, 16].forEach((v, i, q) => { if (i) p.line(68 + (i - 1) * 5.1, 60 - q[i - 1], 68 + i * 5.1, 60 - v, 122); });
    text(p, 68, 10, "+2.4", 204); text(p, 88, 10, "-1.1", 122); text(p, 108, 10, "+0.6", 204); p.rect(134, 18, 3, 1, 247); p.line(137, 23, 134, 20, 247);
    // ladder against it
    for (const x of [122, 134]) p.line(x, 84, x - 6, 24, 204); for (let y = 30; y < 84; y += 8) p.line(116 + (y - 24) * 0.1, y, 128 + (y - 24) * 0.1, y, 204);
    p.wash(0, 84, W, 36, (x, y) => 0.42 - y / 110 + (((x - 80) * (60 / (y + 22)) + 800) % 16 < 1 ? -0.14 : 0)); p.rect(0, 84, W, 1, 13);
    const r = seeded(14); for (let i = 0; i < 22; i++) { const x = r() * W, y = 88 + r() * 30; poly(p, [[x, y], [x + 5, y - 1], [x + 6, y + 2], [x + 1, y + 3]], r() > 0.4 ? 247 : 163); }
    // the bell
    const cx = 78; p.wash(44, 114, 74, 4, 0.03); p.rect(50, 107, 56, 8, 13); p.rect(51, 108, 54, 3, 122); p.rect(54, 103, 48, 4, 30); for (const x of [52, 101]) { p.rect(x, 54, 4, 52, 13); p.rect(x + 1, 55, 1, 50, 163); } p.rect(50, 50, 57, 5, 13); p.rect(51, 51, 55, 1, 163); p.rect(cx - 2, 55, 5, 4, 13);
    for (let y = 58; y < 97; y++) { const t = (y - 58) / 38, w = 6 + Math.min(1, t * 3.2) * 6 + t ** 4 * 9; for (let x = -Math.round(w); x <= w; x++) { const u = x / w; p.shade(cx + x, y, Math.abs(u) > 0.94 ? 0.02 : 0.52 + Math.max(0, 0.48 - Math.abs(u + 0.42) * 1.5) - Math.max(0, u) * 0.4 - (y % 38 === 14 || y === 88 ? 0.24 : 0)); } } p.rect(cx - 22, 96, 45, 2, 13); p.disc(cx, 100, 3, 13); p.line(cx, 100, cx + 1, 112, 204); p.disc(cx + 1, 113, 1, 247);
  },
  radio(p) {
    // the long way home, with something good on
    const r = seeded(17); p.wash(0, 0, W, 74, (x, y) => 0.03 + (y / 74) * 0.3); for (let i = 0; i < 60; i++) p.set(r() * W, r() * 40, r() > 0.6 ? 247 : 122); ring(p, 30, 17, 7, 247, 8); p.disc(33, 15, 6, 13);
    land(p, (x) => 47 + Math.sin(x * 0.045 + 0.6) * 5, 0.16, 0); mast(p, 112, 45, 32, 204, 5); for (let k = 1; k < 4; k++) for (let g = -0.75; g < 0.76; g += 0.09 / k) { p.set(112 + Math.cos(g) * k * 7, 9 + Math.sin(g) * k * 7, [247, 204, 122][k - 1]); p.set(112 - Math.cos(g) * k * 7, 9 + Math.sin(g) * k * 7, [247, 204, 122][k - 1]); }
    land(p, (x) => 54 + Math.sin(x * 0.06 + 3) * 2, 0.09, 0); for (let i = 0; i < 7; i++) p.rect(12 + r() * 40, 53 + r() * 4, 2, 1, 247);
    // the road, in the headlights
    for (let y = 55; y < 76; y++) { const t = (y - 55) / 21, c = 84 - t * t * 14, w = 2 + t * 46; for (let x = 0; x < W; x++) { const d = Math.abs(x - c); if (d < w) p.shade(x, y, 0.3 + t * 0.32 - (d / w) * 0.16); else if (d < w + 1 + t * 2) p.set(x, y, 247); else if (y > 58) p.shade(x, y, 0.1 + Math.max(0, 0.18 - (d - w) / 140)); } if ((((1 - t) * 20) | 0) % 5 < 3) p.rect(c - t * 1.5, y, 1 + t * 3, 1, 247); }
    for (const [x, f, t] of [[20, 64, 13], [38, 60, 8], [134, 66, 17], [118, 61, 9], [148, 72, 22]]) tree(p, x, f, t, 13);
    // the car
    poly(p, [[0, 0], [9, 0], [2, 74], [0, 74]], 13); poly(p, [[160, 0], [151, 0], [158, 74], [160, 74]], 13); p.rect(0, 0, W, 3, 13); p.rect(76, 0, 3, 5, 13); poly(p, [[62, 5], [96, 5], [93, 12], [65, 12]], 13); p.rect(66, 6, 27, 4, 52); p.rect(70, 8, 5, 1, 163);
    for (let y = 72; y < H; y++) for (let x = 0; x < W; x++) if (y > 77 - Math.sin((x / W) * 3.14) * 5) p.shade(x, y, 0.14 - (y - 74) / 700 + (y < 80 ? 0.1 : 0)); for (let x = 0; x < W; x++) p.set(x, 78 - Math.sin((x / W) * 3.14) * 5, 122);
    // the radio, lit
    p.rect(44, 82, 100, 34, 13); p.wash(46, 84, 96, 30, 0.3); p.rect(46, 84, 96, 1, 163); p.rect(62, 87, 64, 13, 13); p.wash(63, 88, 62, 11, (x) => 1 - Math.abs(x - 36) / 150); for (let x = 66; x < 124; x += 4) p.rect(x, 89, 1, (x - 66) % 20 === 0 ? 4 : 2, 13); text(p, 66, 94, "5", 30); text(p, 82, 94, "7", 30); text(p, 106, 94, "10", 30); p.rect(98, 88, 2, 11, 13); 
    for (const x of [53, 135]) { p.disc(x, 94, 6, 13); p.disc(x, 94, 5, 204); p.disc(x, 94, 3, 122); p.line(x, 94, x + 2, 90, 13); } for (let i = 0; i < 5; i++) { p.rect(63 + i * 13, 103, 11, 8, 13); p.rect(64 + i * 13, 104, 9, 5, i === 2 ? 247 : 122); }
    // hand on the wheel
    for (let g = 3.05; g < 6.5; g += 0.008) for (let w = 0; w < 5; w++) p.set(18 + Math.cos(g) * (33 + w), 124 + Math.sin(g) * (38 + w), w === 4 ? 122 : 13); limb(p, 40, 93, 50, 101, 4, 4, 204); for (let i = 0; i < 4; i++) p.line(41 + i * 3, 90 + i * 3, 37 + i * 3, 95 + i * 3, 84);
  },
  "pixel-draw"(p) {
    // the same hill twice: once in grass, once in squares
    const r = seeded(23), scene = (q, w, h) => { q.wash(0, 0, w, h, (x, y) => 0.7 + (y / h) * 0.28); };
    scene(p, W, H); p.disc(24, 22, 9, 247); ring(p, 24, 22, 10, 204); for (const [x, y, w] of [[8, 38, 26], [118, 14, 34], [132, 19, 22]]) for (let a = 0; a < w; a++) p.rect(x + a, y - Math.sin((a / w) * 3.14) * 3, 1, 4, 247);
    land(p, (x) => 58 + Math.sin(x * 0.05 + 2.6) * 7, 0.66, 0.06); mast(p, 144, 60, 34, 52); land(p, (x) => 72 + Math.sin(x * 0.04) * 5, 0.52, 0); for (const [x, f, t] of [[6, 77, 12], [15, 79, 9], [138, 74, 12], [148, 73, 9], [27, 79, 7]]) tree(p, x, f, t, 52);
    land(p, (x) => 92 + Math.sin(x * 0.06 + 1) * 3, 0.36, 0); for (let i = 0; i < 90; i++) { const x = r() * W, y = 96 + r() * 24; p.line(x, y, x + 1, y - 3, r() > 0.5 ? 122 : 52); if (r() > 0.88) p.disc(x, y - 3, 1, 247); }
    // the easel
    for (const [a, b, c, d] of [[60, 88, 44, 119], [108, 88, 124, 119], [84, 88, 84, 113]]) { limb(p, a, b, c, d, 1.5, 1.5, 13); p.line(a - 1, b, c - 1, d, 122); } p.rect(82, 4, 5, 9, 13); p.rect(43, 87, 82, 5, 13); p.rect(43, 87, 82, 1, 163);
    p.rect(42, 10, 84, 78, 13); p.rect(44, 12, 80, 74, 247);
    const g = ["00000000000000000000", "00000000000000000000", "00110000000000000000", "01111000000000300000", "01111000000000300000", "00110000000003330000", "00000022200000300000", "00002222222003330000", "00222222222223033000", "02222222222223333322", "22222444422222222222", "22224433442222255222", "24444433444422555522", "44444444444444455444", "44464444444444455444", "46664444664444444444", "44444446666444444444", "55555555555555555555"]; const tone = { 1: 247, 2: 163, 3: 13, 4: 122, 5: 52, 6: 247 };
    g.forEach((row, y) => [...row].forEach((v, x) => { const u = 44 + x * 4, w = 13 + y * 4; if (v === "0") p.rect(u, w, 4, 4, y < 4 ? 204 : 232); else p.rect(u, w, 4, 4, tone[v]); if (v === "1") p.rect(u, w, 4, 4, 247); }));
    // the last square, about to go in
    p.rect(100, 61, 4, 4, 13); p.rect(101, 62, 2, 2, 247); for (let i = 0; i < 40; i++) { const x = 103 + i * 0.9, y = 65 + i * 0.62; p.rect(x, y, 3, 3, i < 7 ? 13 : i < 11 ? 204 : 52); if (i >= 11) p.set(x, y, 163); } limb(p, 134, 84, 159, 104, 5, 9, 13); limb(p, 131, 82, 135, 87, 4, 4, 204); for (let i = 0; i < 3; i++) p.line(127 + i * 2, 81 + i * 3, 132 + i * 2, 80 + i * 3, 84); p.rect(138, 85, 3, 3, 204);
  },
  "pattern-maker"(p) {
    // washing day: every quilt a different one
    p.wash(0, 0, W, H, (x, y) => 0.6 + (y / H) * 0.38); const r = seeded(29);
    for (const [x, y, w] of [[10, 12, 34], [86, 9, 44], [120, 15, 34]]) for (let a = 0; a < w; a++) p.rect(x + a, y - Math.sin((a / w) * 3.14) * 4, 1, 5, 247);
    land(p, (x) => 66 + Math.sin(x * 0.045 + 2) * 8, 0.62, 0.1); mast(p, 80, 60, 44, 84, 6); land(p, (x) => 90 + Math.sin(x * 0.05) * 5, 0.42, 0); for (let i = 0; i < 14; i++) { const x = r() * W; tree(p, x | 0, (92 + Math.sin(x * 0.05) * 5) | 0, 4 + r() * 7, 52); }
    const rope = (x) => 22 + Math.sin((x / W) * 3.14) * 7; for (const x of [3, 154]) { p.rect(x, 12, 4, 102, 13); p.rect(x, 12, 1, 102, 122); p.rect(x - 5, 17, 14, 3, 13); } for (let x = 3; x < 158; x++) p.set(x, rope(x), 13);
    const quilts = [(a, b) => { const x = a % 12, y = b % 12; return Math.abs(x - 6) + Math.abs(y - 6) < 6 ? (Math.abs(x - 6) + Math.abs(y - 6) < 3 ? 247 : 30) : 204; }, (a, b) => ((a >> 3) + (b >> 3)) % 2 ? ((a % 8) + (b % 8) < 8 ? 13 : 247) : (a % 8) > (b % 8) ? 122 : 232, (a, b) => { const u = (a + Math.abs((b % 16) - 8)) % 12; return u < 3 ? 13 : u < 6 ? 247 : u < 9 ? 122 : 232; }, (a, b) => { const d = Math.hypot((a % 14) - 7, (b % 14) - 7); return d < 2 ? 13 : d < 4 ? 247 : d < 6 ? 52 : 204; }];
    [[11, 32, 60], [47, 30, 70], [82, 32, 64], [119, 31, 58]].forEach(([x0, w, h], q) => { for (let a = 0; a < w; a++) { const top = rope(x0 + a), sway = Math.sin(a * 0.42 + q) * 1.6; for (let b = 0; b < h + sway; b++) { const lean = Math.round((b / h) ** 2 * 5 * [1, 0.8, 1.1, 0.9][q]); const edge = a < 2 || a >= w - 2 || b < 3 || b > h + sway - 3; let g = edge ? (q % 2 ? 30 : 247) : quilts[q](a, b); if (!edge && Math.sin(a * 0.42 + q) < -0.82) g = g === 247 ? 204 : g === 204 || g === 232 ? 163 : g; p.set(x0 + a + lean, top + b, g); if (a === 0 || a === w - 1 || b > h + sway - 1) p.set(x0 + a + lean, top + b, 13); } } for (const a of [3, w - 5]) { p.rect(x0 + a, rope(x0 + a) - 3, 2, 7, 13); p.rect(x0 + a, rope(x0 + a) - 2, 1, 5, 232); } });
    for (let i = 0; i < 120; i++) { const x = r() * W, y = 104 + r() * 16; p.line(x, y, x + 2, y - 3, r() > 0.5 ? 163 : 52); }
    // the basket
    poly(p, [[60, 104], [96, 104], [92, 118], [64, 118]], 13); for (let y = 106; y < 117; y += 3) for (let x = 63; x < 93; x += 4) p.rect(x + (y % 2) * 2, y, 3, 2, 163); poly(p, [[62, 105], [68, 98], [80, 101], [90, 97], [94, 105]], 247); p.line(68, 99, 74, 104, 122); p.line(86, 99, 82, 104, 122); p.rect(59, 104, 38, 2, 13);
  },
  "photo-booth"(p) {
    // four flashes, after hours
    p.wash(0, 0, W, H, (x, y) => 0.04 + (y / H) * 0.14); const r = seeded(37); for (let i = 0; i < 34; i++) p.set(r() * W, r() * 40, r() > 0.5 ? 247 : 122); mast(p, 143, 62, 36, 122, 5);
    for (const [x, w, t] of [[0, 18, 42], [120, 16, 52], [134, 26, 60]]) { p.rect(x, t, w, 60, 30); for (let y = t + 4; y < 96; y += 7) for (let a = 3; a < w - 3; a += 5) p.rect(x + a, y, 2, 3, r() > 0.62 ? 247 : 13); }
    p.wash(0, 100, W, 20, (x, y) => 0.2 + Math.max(0, 0.62 - Math.hypot((x - 60) * 0.5, y * 1.6) / 34)); p.rect(0, 100, W, 1, 13); for (let x = -20; x < W; x += 22) p.line(x + 10, 101, x, 119, 30);
    // the booth
    p.rect(17, 22, 100, 86, 13); p.wash(19, 24, 96, 82, (x) => 0.58 - (x > 86 ? 0.16 : 0)); p.rect(12, 8, 110, 16, 13); p.rect(14, 10, 106, 12, 247);
    const L = { P: [30, 17, 30, 16, 16], H: [17, 17, 31, 17, 17], O: [14, 17, 17, 17, 14], T: [31, 4, 4, 4, 4], S: [15, 16, 14, 1, 30] }; [..."PHOTOS"].forEach((ch, i) => L[ch].forEach((row, j) => { for (let b = 0; b < 5; b++) if (row & (16 >> b)) p.rect(37 + i * 11 + b * 1.6, 12 + j * 1.7, 2, 2, 13); })); for (let x = 16; x < 119; x += 6) { p.set(x, 9, 247); p.set(x, 22, 247); }
    // inside, behind the curtain
    p.rect(23, 28, 52, 78, 13); p.wash(25, 30, 48, 76, (x, y) => 1 - y / 190); 
    for (let a = 0; a < 48; a++) { const fold = Math.sin(a * 0.75), b0 = 86 + Math.round(fold * 1.4); if (a < 38) for (let y = 31; y < b0; y++) p.shade(25 + a + (y - 31) * 0.04, y, 0.26 + fold * 0.17 - (a > 35 ? 0.2 : 0)); } p.rect(23, 30, 52, 2, 204); for (let a = 2; a < 40; a += 5) p.rect(25 + a, 29, 2, 4, 13);
    // two pairs of legs
    p.rect(30, 95, 34, 3, 13); for (const [x, g] of [[35, 13], [42, 13], [52, 84], [59, 84]]) { p.rect(x, 86, 4, 17, g); } for (const [x, g] of [[33, 30], [40, 30]]) poly(p, [[x, 107], [x, 104], [x + 3, 101], [x + 7, 101], [x + 7, 107]], g); for (const x of [52, 59]) { p.rect(x, 101, 4, 2, 247); poly(p, [[x - 1, 107], [x - 1, 103], [x + 5, 103], [x + 8, 107]], 247); p.rect(x - 1, 106, 9, 1, 13); }
    // the strip, just dropped
    p.rect(82, 30, 18, 66, 13); p.rect(83, 31, 16, 64, 247); for (let i = 0; i < 4; i++) { const y = 33 + i * 15.5; p.rect(85, y, 12, 13, 13); p.wash(86, y + 1, 10, 11, 0.62); const h = [0, 1, -1, 0][i]; p.disc(89 + h, y + 5, 2, 247); p.disc(93 - h, y + 6 - (i === 2 ? 2 : 0), 2, i % 2 ? 247 : 204); p.rect(87 + h, y + 2, 4, 2, 13); p.rect(91 - h, y + 4 - (i === 2 ? 2 : 0), 1, 3, 30); p.rect(87, y + 8, 4, 4, 30); p.rect(91, y + 9, 5, 3, 84); }
    p.rect(104, 34, 9, 9, 13); p.disc(108, 38, 3, 163); p.set(107, 37, 247); p.rect(104, 48, 9, 2, 13); p.rect(104, 54, 9, 14, 13); for (let y = 56; y < 67; y += 3) p.rect(106, y, 5, 1, 204); p.rect(17, 106, 100, 3, 13);
  },
  camera(p) {
    // on the hill at golden hour, with the mast in the frame
    const r = seeded(41), sky = (q, w, h, sx, sy, k) => { q.wash(0, 0, w, h, (x, y) => 0.42 + (y / h) * 0.34 + Math.max(0, 0.34 - Math.hypot(x - sx, y - sy) / (90 * k))); q.disc(sx, sy, Math.round(11 * k), 247); };
    sky(p, W, H, 132, 46, 1); for (const [y, a, b] of [[20, 96, 150], [25, 114, 158], [14, 4, 38], [33, 92, 118]]) for (let x = a; x < b; x++) if (Math.sin(x * 0.3 + y) > -0.8) p.rect(x, y, 1, 2, 232);
    land(p, (x) => 64 + Math.sin(x * 0.05 + 2.4) * 6, 0.5, 0.08); mast(p, 112, 62, 26, 30); land(p, (x) => 80 + Math.sin(x * 0.05 + 4) * 5, 0.32, 0); for (let i = 0; i < 16; i++) { const x = r() * W; tree(p, x | 0, (82 + Math.sin(x * 0.05 + 4) * 5) | 0, 5 + r() * 8, 13); } land(p, (x) => 104 + Math.sin(x * 0.04) * 3, 0.1, 0); for (let i = 0; i < 90; i++) { const x = r() * W; p.line(x, 108 + r() * 10, x + r() * 4 - 2, 101 + r() * 8, r() > 0.7 ? 84 : 13); }
    // the tripod
    for (const [x1, x2] of [[48, 24], [60, 60], [70, 94]]) { limb(p, x1, 82, x2, 119, 2, 1.4, 13); p.line(x1 - 1, 82, x2 - 1, 119, 122); } p.rect(44, 77, 31, 6, 13); p.rect(45, 78, 29, 1, 163);
    // the camera, from behind
    p.rect(13, 20, 90, 58, 13); p.wash(15, 22, 86, 54, (x, y) => (y < 9 || y > 48 ? 0.72 - y / 300 : 0.16 + ((x * 3 + y * 5) % 7 === 0 ? 0.12 : 0))); p.rect(15, 31, 86, 1, 13); p.rect(15, 70, 86, 1, 13); p.rect(15, 22, 86, 1, 247);
    p.rect(42, 11, 32, 10, 13); p.rect(44, 13, 28, 8, 163); p.rect(50, 14, 16, 6, 13); p.rect(52, 15, 12, 4, 232); p.rect(20, 14, 16, 7, 13); p.rect(21, 15, 14, 5, 204); for (let x = 22; x < 35; x += 2) p.rect(x, 15, 1, 5, 84); p.rect(82, 15, 10, 6, 13); p.rect(83, 16, 8, 3, 247); p.rect(77, 17, 4, 4, 13);
    // what it sees
    const v = new PixelBuffer(56, 34); sky(v, 56, 34, 41, 14, 0.62); for (let x = 0; x < 56; x++) { for (let y = (22 + Math.sin(x * 0.12 + 1) * 2) | 0; y < 34; y++) v.shade(x, y, 0.52); } mast(v, 18, 24, 19, 13, 4); for (let x = 0; x < 56; x++) for (let y = (28 + Math.sin(x * 0.1 + 3) * 2) | 0; y < 34; y++) v.shade(x, y, 0.14);
    p.rect(20, 33, 60, 37, 13); for (let y = 0; y < 34; y++) for (let x = 0; x < 56; x++) p.set(22 + x, 35 + y, v.pixels[y * 56 + x]); for (const [x, y, a, b] of [[24, 37, 1, 1], [75, 37, -1, 1], [24, 66, 1, -1], [75, 66, -1, -1]]) { p.line(x, y, x + a * 6, y, 247); p.line(x, y, x, y + b * 5, 247); } p.rect(34, 45, 12, 1, 247); p.rect(34, 58, 12, 1, 247); p.rect(34, 45, 1, 14, 247); p.rect(45, 45, 1, 14, 247);
    for (const [x, y, q] of [[91, 40, 5], [91, 54, 3], [91, 64, 3]]) { p.disc(x, y, q, 13); p.disc(x, y, q - 1, 163); if (q > 4) { p.disc(x, y, 1, 13); p.set(x - 2, y, 13); p.set(x + 2, y, 13); } } p.disc(97, 27, 1, 247);
    // the strap
    for (let t = 0; t < 1; t += 0.006) { const x = 13 - Math.sin(t * 3.14) * 9, y = 26 + t * 58; p.rect(x, y, 3, 2, 30); if ((t * 60 | 0) % 3 === 0) p.set(x + 1, y, 204); }
  },
  calendar(p) {
    // one hill, one tree, one year
    const r = seeded(52), ground = (x) => 82 + Math.sin(x * 0.04 + 0.4) * 5;
    for (let s = 0; s < 4; s++) {
      const x0 = s * 40, clip = new PixelBuffer(W, H); const q = clip; q.pixels.set(p.pixels);
      const top = [0.8, 0.96, 0.6, 0.34][s]; q.wash(0, 0, W, H, (x, y) => top + (y / 90) * (s === 3 ? 0.36 : 0.16));
      if (s === 1) { q.disc(66, 19, 8, 247); ring(q, 66, 19, 10, 204); } if (s === 0) for (let i = 0; i < 26; i++) { const x = r() * 40, y = r() * 70; q.line(x, y, x - 2, y + 5, 122); }
      const far = (x) => 66 + Math.sin(x * 0.05 + 1) * 5; for (let x = x0; x < x0 + 40; x++) for (let y = far(x) | 0; y < H; y++) q.shade(x, y, [0.62, 0.58, 0.5, 0.86][s]); if (s === 2) mast(q, 103, 66, 38, 30, 6);
      for (let x = x0; x < x0 + 40; x++) { const g = ground(x); for (let y = g | 0; y < H; y++) q.shade(x, y, [0.44, 0.34, 0.4, 0.98][s] - (y - g) / 300); }
      const tx = x0 + 19, ty = ground(tx) + 4, bark = s === 3 ? 13 : 30;
      limb(q, tx, ty, tx, ty - 22, 2.4, 1.6, bark); const tips = []; const branch = (x, y, a, l, w) => { const u = x + Math.cos(a) * l, v = y + Math.sin(a) * l; limb(q, x, y, u, v, w, w * 0.6, bark); if (l > 4) { branch(u, v, a - 0.52, l * 0.7, w * 0.6); branch(u, v, a + 0.46, l * 0.72, w * 0.6); } else tips.push([u, v]); }; branch(tx, ty - 20, -1.57, 12, 1.5);
      if (s === 0) for (const [x, y] of tips) for (let i = 0; i < 7; i++) q.disc(Math.round(x + r() * 9 - 4.5), Math.round(y + r() * 7 - 3.5), r() > 0.5 ? 1 : 0, r() > 0.25 ? 247 : 163);
      if (s === 1) for (const [x, y] of tips) for (let b = -5; b < 6; b++) for (let a = -6; a < 7; a++) if (a * a + b * b < 26 + r() * 10) q.shade(x + a, y + b, 0.2 + (a - b < -2 ? 0.24 : 0) + r() * 0.1);
      if (s === 2) { for (const [x, y] of tips) for (let i = 0; i < 6; i++) q.rect(x + r() * 8 - 4, y + r() * 7 - 3, 2, 1, r() > 0.45 ? 84 : 232); for (let i = 0; i < 26; i++) q.rect(x0 + r() * 38, ty - 3 + r() * 14, 2, 1, r() > 0.5 ? 232 : 13); for (let i = 0; i < 7; i++) q.rect(x0 + 20 + r() * 18, 40 + r() * 40, 2, 1, 30); }
      if (s === 3) { for (const [x, y] of tips) q.rect(x - 1, y - 1, 3, 1, 247); for (let i = 0; i < 46; i++) q.set(x0 + r() * 40, r() * 82, 247); q.disc(x0 + 31, Math.round(ground(x0 + 31)) + 6, 4, 247); ring(q, x0 + 31, Math.round(ground(x0 + 31)) + 6, 4, 122); q.disc(x0 + 31, Math.round(ground(x0 + 31)), 2, 247); ring(q, x0 + 31, Math.round(ground(x0 + 31)), 3, 122); q.rect(x0 + 29, ground(x0 + 31) - 5, 5, 3, 13); q.set(x0 + 30, ground(x0 + 31), 13); q.set(x0 + 32, ground(x0 + 31), 13); }
      for (let y = 0; y < H; y++) for (let x = x0; x < x0 + 40; x++) p.set(x, y, q.pixels[y * W + x]);
    }
    for (let i = 0; i < 12; i++) { const x = 72 + i * 4; if (i < 3) p.line(x - 3, 28 - i * 5, x, 30 - i * 5, 13), p.line(x, 30 - i * 5, x + 3, 28 - i * 5, 13); }
    // the days, along the foot of it
    p.rect(0, 101, W, 19, 247); p.rect(0, 101, W, 1, 13); for (let i = 0; i < 52; i++) { const x = 3 + (i % 26) * 6, y = 105 + ((i / 26) | 0) * 7; p.rect(x, y, 4, 5, i < 41 ? 163 : i === 41 ? 13 : 232); if (i < 41 && i % 7 === 3) p.rect(x + 1, y + 1, 2, 2, 30); } p.rect(3 + 15 * 6 - 1, 111, 6, 7, 13); p.rect(3 + 15 * 6 + 1, 113, 2, 3, 247);
    for (const x of [40, 80, 120]) { p.rect(x - 1, 0, 2, 101, 247); p.rect(x + 1, 0, 1, 101, 13); }
  },
  calculator(p) {
    // the block on the corner, working late
    const r = seeded(61); p.wash(0, 0, W, H, (x, y) => 0.05 + (y / H) * 0.3); for (let i = 0; i < 60; i++) p.set(r() * W, r() * 70, r() > 0.6 ? 247 : 122); ring(p, 139, 18, 8, 247, 9);
    land(p, (x) => 88 + Math.sin(x * 0.06) * 4, 0.16, 0); mast(p, 14, 90, 46, 163, 6); for (const [x, f, w, h] of [[-4, 110, 16, 14], [22, 109, 14, 11], [128, 109, 15, 13], [147, 111, 16, 18]]) house(p, x, f, w, h, 52, 13, 247);
    p.wash(0, 108, W, 12, (x, y) => 0.12 + Math.max(0, 0.42 - Math.abs(x - 80) / 110)); p.rect(0, 108, W, 1, 13);
    // the building
    poly(p, [[118, 14], [126, 20], [126, 110], [118, 110]], 13); p.rect(40, 12, 79, 99, 13); p.wash(42, 14, 75, 96, (x, y) => 0.42 - y / 420 + (y % 6 === 0 || (x + ((y / 6) | 0) % 2 * 5) % 10 === 0 ? -0.1 : 0)); p.rect(37, 9, 85, 5, 13); p.rect(37, 9, 85, 1, 204); for (let x = 40; x < 120; x += 4) p.rect(x, 14, 2, 2, 13);
    for (const x of [51, 104]) p.rect(x, 4, 1, 6, 122); p.rect(82, 1, 13, 9, 13); p.rect(83, 2, 11, 7, 84); for (let y = 3; y < 9; y += 2) p.rect(83, y, 11, 1, 13);
    // the sign across the top
    p.rect(46, 19, 67, 17, 13); p.rect(47, 20, 65, 15, 30); p.rect(48, 21, 63, 13, 232); text(p, 64, 22, "1225", 163, 2); text(p, 66, 23, "", 13, 2); p.rect(48, 21, 63, 13, 232); text(p, 56, 23, "12.5x8", 13, 2);
    // the keys: people home, people out
    const keys = ["789/", "456x", "123-", "0.=+"], out = "4-3."; keys.forEach((row, j) => [...row].forEach((k, i) => { const x = 47 + i * 17, y = 40 + j * 15; const lit = !out.includes(k); p.rect(x, y, 14, 12, 13); p.rect(x + 1, y + 1, 12, 10, lit ? (i === 3 ? 204 : 247) : 52); if (lit) p.wash(x + 1, y + 7, 12, 4, i === 3 ? 0.68 : 0.9); text(p, x + 4, y + 1, k, lit ? 13 : 122, 2); p.rect(x - 1, y + 12, 16, 1, 204); }));
    p.rect(71, 99, 17, 12, 13); p.rect(73, 101, 13, 10, 247); p.rect(79, 101, 1, 10, 13); p.rect(68, 97, 23, 3, 122); p.disc(76, 106, 0, 13);
    // a bicycle by the door
    for (const x of [98, 110]) ring(p, x, 109, 4, 204); p.line(98, 109, 102, 103, 204); p.line(102, 103, 108, 103, 204); p.line(108, 103, 110, 109, 204); p.line(98, 109, 104, 109, 204); p.line(104, 109, 108, 103, 204); p.rect(100, 101, 4, 1, 247); p.line(108, 103, 108, 100, 204); p.rect(108, 100, 3, 1, 204);
  },
  bulletin(p) {
    // the board on the hill, first thing
    const r = seeded(71); p.wash(0, 0, W, H, (x, y) => 0.98 - Math.max(0, 0.34 - y / 160)); p.disc(18, 40, 11, 247); ring(p, 18, 40, 12, 204);
    land(p, (x) => 58 + Math.sin(x * 0.05 + 3) * 6, 0.66, 0.08); mast(p, 146, 62, 42, 52, 6); land(p, (x) => 76 + Math.sin(x * 0.045 + 1) * 5, 0.5, 0); for (const [x, f] of [[2, 84], [136, 80], [148, 84]]) house(p, x, f, 11, 8, 232, 30, 30); for (let i = 0; i < 9; i++) tree(p, (r() * W) | 0, 84, 5 + r() * 7, 52); land(p, (x) => 95 + Math.sin(x * 0.05 + 2) * 3, 0.3, 0); for (let i = 0; i < 150; i++) { const x = r() * W, y = 100 + r() * 20; p.line(x, y, x + r() * 3 - 1, y - 4, r() > 0.6 ? 122 : 30); } poly(p, [[70, 120], [84, 96], [92, 96], [112, 120]], (x, y) => 0.7 - (y - 96) / 160);
    // posts, roof, lamp
    for (const x of [27, 126]) { p.rect(x, 22, 6, 90, 13); p.rect(x + 1, 22, 1, 88, 122); }
    poly(p, [[80, 1], [146, 20], [146, 27], [14, 27], [14, 20]], 13); for (let y = 5; y < 26; y += 4) { const w = Math.min(64, (y - 1) * 3.4); for (let x = -w; x < w; x += 7) p.rect(80 + x + ((y >> 2) % 2) * 3, y, 5, 2, 84); } p.rect(15, 24, 130, 2, 163);
    p.rect(30, 29, 99, 62, 13); p.wash(33, 32, 93, 56, (x, y) => 0.52 + ((x * 7 + y * 13) % 11 === 0 ? -0.18 : 0));
    const note = (x, y, w, h, g, d, mark) => { poly(p, [[x + 2, y + 2], [x + w + 2, y + d + 2], [x + w - d + 2, y + h + d + 2], [x - d + 2, y + h + 2]], 30); poly(p, [[x, y], [x + w, y + d], [x + w - d, y + h + d], [x - d, y + h]], g); mark?.(x, y); p.disc(Math.round(x + w / 2), Math.round(y + 2 + d / 2), 1, 13); p.set(x + w / 2, y + 1 + d / 2, 247); };
    const lines = (n, w, g = 84) => (x, y) => { for (let i = 0; i < n; i++) p.rect(x + 3, y + 6 + i * 3, w - (i === n - 1 ? 7 : (i % 2) * 2), 1, g); };
    note(37, 34, 24, 21, 247, 1, lines(5, 18)); note(66, 35, 19, 25, 204, -1, (x, y) => { p.rect(x + 3, y + 5, 13, 11, 13); p.rect(x + 4, y + 6, 11, 9, 163); ring(p, x + 11, y + 9, 1, 247, 2); for (let i = 0; i < 11; i++) p.line(x + 4 + i, y + 14 - Math.abs(5 - i) * 0.6, x + 4 + i, y + 14, 30); lines(2, 13)(x, y + 12); }); note(92, 34, 28, 17, 247, 1, lines(4, 22)); note(36, 61, 20, 22, 232, -1, (x, y) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) p.rect(x + 4 + i * 5, y + 6 + j * 5, 3, 3, (i + j) % 2 ? 13 : 122); }); note(62, 65, 27, 18, 247, 1, lines(4, 21)); note(95, 56, 25, 28, 30, -1, (x, y) => { p.disc(x + 12, y + 12, 6, 247); p.disc(x + 15, y + 10, 5, 30); for (let i = 0; i < 6; i++) p.set(x + 3 + i * 4, y + 6 + (i * 7) % 13, 247); lines(2, 18, 204)(x, y + 16); });
    // one corner lifting in the wind, and the next note on its way
    poly(p, [[119, 78], [124, 72], [125, 80]], 204); poly(p, [[136, 100], [150, 96], [153, 107], [139, 111]], 247); for (let i = 0; i < 3; i++) p.line(140, 102 + i * 3, 149, 99.5 + i * 3, 122); limb(p, 159, 116, 151, 107, 6, 3, 13);
  },
  video(p) {
    // the last film of the summer, in the field
    const r = seeded(83); p.wash(0, 0, W, H, (x, y) => 0.04 + (y / H) * 0.22); for (let i = 0; i < 70; i++) p.set(r() * W, r() * 60, r() > 0.6 ? 247 : 122);
    land(p, (x) => 66 + Math.sin(x * 0.05 + 1) * 5, 0.16, 0); mast(p, 14, 68, 40, 163, 5); land(p, (x) => 80 + Math.sin(x * 0.05) * 2, 0.1, 0);
    for (let y = 14; y < 112; y++) for (let x = 24; x < 146; x++) { const t = (112 - y) / 98; if (Math.abs(x - 84) < 4 + t * 54 && (x + y) % 2) p.shade(x, y, 0.2 + t * 0.1); }
    for (const x of [30, 136]) p.rect(x, 12, 3, 76, 13); p.rect(28, 10, 113, 66, 13); p.rect(31, 13, 107, 60, 247);
    // the picture: a train, coming in
    p.wash(33, 15, 103, 56, (x, y) => 0.9 - y / 190); for (let i = 0; i < 9; i++) p.disc(Math.round(92 + i * 4.4), Math.round(24 - Math.sin(i * 0.8) * 3), 3 + (i % 3), 247); for (let x = 33; x < 136; x++) for (let y = (52 + Math.sin(x * 0.07) * 4) | 0; y < 71; y++) p.shade(x, y, 0.5); poly(p, [[50, 71], [82, 50], [92, 50], [122, 71]], 122); for (let i = 0; i < 6; i++) p.rect(56 + i * 4.5, 68 - i * 3.4, 60 - i * 8.6, 1.5, 30); p.line(60, 71, 84, 50, 13); p.line(112, 71, 90, 50, 13); p.disc(87, 42, 13, 13); p.rect(74, 42, 27, 15, 13); p.disc(87, 42, 10, 84); p.disc(87, 42, 8, 30); p.disc(87, 38, 3, 247); p.rect(84, 22, 7, 9, 13); p.rect(82, 21, 11, 2, 13); poly(p, [[74, 57], [101, 57], [106, 64], [69, 64]], 13); for (let i = 0; i < 6; i++) p.rect(73 + i * 5, 58, 1, 6, 163);
    p.rect(33, 15, 2, 56, 204);
    // everyone watching
    for (const [y, n, k] of [[88, 11, 2], [99, 8, 3], [112, 6, 5]]) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * 150 + 5 + r() * 5 - 2; if (Math.abs(x - 84) < k * 2.4) continue; p.disc(Math.round(x), y, k, 13); poly(p, [[x - k * 2, y + k * 4], [x - k * 1.7, y + k * 1.5], [x, y + k], [x + k * 1.7, y + k * 1.5], [x + k * 2, y + k * 4]], 13); for (let g = 3.5; g < 5.9; g += 0.1) p.set(x + Math.cos(g) * k, y + Math.sin(g) * k, 163); if (r() > 0.6) p.rect(x - k, y - k - 1, k * 2, 2, 13); }
    p.rect(76, 108, 17, 10, 13); p.rect(77, 109, 15, 8, 84); p.disc(80, 105, 4, 13); p.disc(89, 104, 4, 13); p.disc(80, 105, 2, 163); p.disc(89, 104, 2, 163); p.rect(82, 111, 5, 3, 247);
  },
};
