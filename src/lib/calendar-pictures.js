// The twelve pictures on the wall calendar: the valley, once round the year. They're printed, so they never move. No React.
import { Light } from "./night-drive-light.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { land, mix, moon, odd, pine, roll, sky, someone, stars } from "./radio-places.js";

const cloud = (l, x, y, long, thick, tone = 0.97) => { for (let i = 0; i < long; i += 1) { const t = Math.sin((i / long) * Math.PI) ** 0.6, up = t * thick * (0.7 + 0.3 * Math.sin(i * 0.4 + x)); l.rect(x - long / 2 + i, y - up, 1, up + 1.5, tone); } };
const cottage = (l, x, y, k, { wall = 0.8, roof = 0.2, lit = false } = {}) => {
  const [w, h] = [Math.round(26 * k), Math.round(14 * k)]; l.rect(x, y - h, w, h, wall); l.rect(x + w - 4 * k, y - h, 4 * k, h, wall - 0.14); for (let j = 0; j < 9 * k; j += 1) l.rect(x - 2 + j * 1.1, y - h - j, w + 4 - j * 2.2, 1, roof);
  l.rect(x + w * 0.7, y - h - 11 * k, 3 * k, 7 * k, roof); l.rect(x + w * 0.42, y - 8 * k, 4 * k, 8 * k, 0.12); for (const a of [0.14, 0.68]) { l.rect(x + w * a, y - 10 * k, 5 * k, 5 * k, lit ? 0.98 : 0.16); if (lit) l.glow(x + w * a + 2, y - 8 * k, 13 * k, 0.24); }
};
/** A round-headed tree, its leaves in `tone`, with `spots` of another tone on it: blossom, or fruit. */
const tree = (l, x, y, k, tone, spots = null, many = 40) => {
  l.rect(x - 1.5 * k, y - 16 * k, 3 * k + 1, 17 * k, 0.14); l.line(x, y - 14 * k, x + 7 * k, y - 23 * k, 0.14); l.line(x, y - 12 * k, x - 7 * k, y - 21 * k, 0.14);
  if (tone === null) return; for (const [a, b, r] of [[0, -29, 12], [-10, -24, 9], [10, -25, 9], [-5, -36, 8], [6, -35, 8]]) { l.disc(x + a * k, y + b * k, r * k, tone); l.disc(x + (a - 2) * k, y + (b - 2) * k, r * k * 0.55, Math.min(0.97, tone + 0.1)); }
  if (spots !== null) for (let i = 0; i < many; i += 1) { const a = odd(i * 3 + x) * 6.283, r = Math.sqrt(odd(i + x * 2)) * 15 * k; l.rect(x + Math.cos(a) * r * 1.15, y - 28 * k + Math.sin(a) * r, Math.max(1, k * 1.6), Math.max(1, k * 1.6), spots); }
};

const MONTHS = [
  // January: new snow, and one line of footprints to the door.
  (l, w, h, k) => {
    sky(l, 0.62, 0.86, h * 0.6); land(l, h * 0.5, h * 0.09, 3, 0.7); for (let i = 0; i < w / 8; i += 1) { const x = odd(i + 3) * w; pine(l, x, h * 0.56 - roll(x, 3) * h * 0.05, (12 + odd(i) * 12) * k, 0.44); }
    land(l, h * 0.62, h * 0.05, 8, 0.96, 0.1); const x = w * 0.62, y = h * 0.66; cottage(l, x, y, 1.5 * k, { wall: 0.5, roof: 0.98, lit: true }); for (let i = 0; i < 30; i += 1) l.rect(x + 27 * k + Math.sin(i * 0.3) * (1 + i * 0.14), y - 37 * k - i * 0.9 * k, 2 + i * 0.09, 1, 0.52);
    for (let i = 0; i < 26; i += 1) { const t = i / 26, a = mix(w * 0.2, x + 14 * k, t) + Math.sin(t * 5) * 14 * k, b = mix(h * 0.99, y + 1, t); l.rect(a + (i % 2 ? 3 : 0) * (1.2 - t), b, 3 - t * 2, 2 - t, 0.5); }
    for (const [a, tall] of [[0.08, 58], [0.17, 40], [0.93, 66]]) { pine(l, w * a, h * 0.94, tall * k, 0.12); for (let j = 4; j < tall * k; j += 5) l.rect(w * a - j * 0.22, h * 0.94 - tall * k + j, j * 0.34, 1, 0.97); }
    for (let i = 0; i < w * h / 170; i += 1) l.set(odd(i) * w, odd(i + 700) * h, 1);
  },
  // February: the pond has frozen, and somebody trusts it.
  (l, w, h, k) => {
    sky(l, 0.5, 0.8, h * 0.55); land(l, h * 0.46, h * 0.08, 6, 0.56); land(l, h * 0.58, h * 0.03, 2, 0.88);
    for (let y = Math.round(h * 0.6); y < h; y += 1) for (let x = 0; x < w; x += 1) { const d = Math.hypot((x - w * 0.5) / (w * 0.44), (y - h * 0.8) / (h * 0.17)); if (d < 1) l.set(x, y, 0.66 + 0.18 * Math.max(0, 1 - Math.abs(x - w * 0.42) / 40) - (d > 0.95 ? 0.22 : 0)); else l.set(x, y, 0.95 - (d < 1.08 ? 0.14 : 0)); }
    for (let i = 0; i < 90; i += 1) { const a = i * 0.075; l.set(w * 0.52 + Math.sin(a) * 58 * k, h * 0.81 + Math.sin(a * 2) * h * 0.06, 0.98); }
    const x = w * 0.56, y = h * 0.8; l.disc(x + 2 * k, y - 31 * k, 3.4 * k, 0.08); l.rect(x - k, y - 35 * k, 6 * k, 2 * k, 0.08); for (let j = 0; j < 13 * k; j += 1) l.rect(x - 3 * k + j * 0.05, y - 27 * k + j, 7 * k + j * 0.12, 1, 0.08); for (let i = 0; i < 16 * k; i += 1) l.rect(x - 4 * k - i, y - 26 * k + Math.sin(i * 0.5) * 1.6, 1, 3 * k, 0.92); l.line(x + 3 * k, y - 25 * k, x + 13 * k, y - 21 * k, 0.08); l.line(x - 2 * k, y - 24 * k, x - 10 * k, y - 17 * k, 0.08); for (const o of [0, 1]) { l.line(x + o, y - 14 * k, x + 3 * k + o, y - 1, 0.08); l.line(x + o, y - 14 * k, x - 12 * k + o, y - 8 * k, 0.08); } l.rect(x, y - 1, 7 * k, 1, 0.05); l.rect(x - 16 * k, y - 8 * k, 6 * k, 1, 0.05);
    for (const [a, s] of [[0.1, 1.5], [0.9, 1.7], [0.24, 0.9]]) { const c = w * a, b = h * (s > 1 ? 0.66 : 0.6); l.rect(c - s * k, b - 34 * s * k, 2 * s * k, 34 * s * k, 0.12); for (const [d, e, q] of [[-14, -40, 18], [13, -44, 14], [-9, -30, 12], [10, -32, 22], [2, -50, 30]]) l.line(c, b - q * s * k, c + d * s * k, b + e * s * k, 0.12); }
    for (let i = 0; i < w / 5; i += 1) { const c = odd(i + 60) * w, side = c < w * 0.16 || c > w * 0.84; if (side) for (let j = 0; j < (9 + odd(i) * 12) * k; j += 1) l.set(c + j * 0.1, h * 0.86 - j + odd(i + 9) * h * 0.1, 0.2); }
  },
  // March: the wind, and everything that can fly in it.
  (l, w, h, k) => {
    sky(l, 0.6, 0.9, h * 0.7); for (const [x, y, long, t] of [[0.2, 0.24, 80, 11], [0.68, 0.16, 100, 12], [0.95, 0.4, 70, 9], [0.44, 0.44, 60, 6]]) cloud(l, w * x, h * y, long * k, t * k);
    for (let x = 0; x < w; x += 1) { const y = Math.round(h * 0.86 - h * 0.2 * Math.exp(-(((x - w * 0.3) / (w * 0.26)) ** 2))); l.rect(x, y, 1, h - y, (a, b) => 0.44 - (b - y) * 0.002 + (odd(a * 2.1 + b * 7) > 0.85 ? 0.12 : 0)); }
    for (let i = 0; i < w / 3; i += 1) { const x = odd(i) * w, y = h * 0.88 + odd(i + 5) * h * 0.12; l.line(x, y, x + 7 * k, y - 5 * k, 0.26); }
    const px = w * 0.3, py = h * 0.665; someone(l, px, py, 25 * k, 0.07); for (let i = 0; i < 12 * k; i += 1) l.rect(px - 4 * k - i, py - 18 * k + Math.sin(i * 0.7) * 2, 1, 3 * k, 0.07); l.line(px + 3 * k, py - 17 * k, px + 9 * k, py - 22 * k, 0.07);
    const kite = (x, y, s, a, b) => { for (let j = -s; j <= s * 1.5; j += 1) { const half = j < 0 ? (s + j) * 0.75 : (s * 1.5 - j) * 0.5; l.rect(x - half, y + j, half, 1, a); l.rect(x, y + j, half, 1, b); } for (let i = 0; i < s * 3; i += 1) { const c = x - i * 0.7, d = y + s * 1.5 + i * 0.5 + Math.sin(i * 0.35) * 3; l.set(c, d, 0.1); if (i % 8 === 5) l.rect(c - 2, d - 1, 5, 3, a); } };
    const kx = w * 0.72, ky = h * 0.26; for (let i = 0; i <= 200; i += 1) { const t = i / 200; l.set(mix(px + 9 * k, kx, t), mix(py - 22 * k, ky + 14 * k, t) + Math.sin(t * Math.PI) * 11 * k, 0.24); } kite(kx, ky, 14 * k, 0.08, 0.98); kite(w * 0.9, h * 0.6, 7 * k, 0.98, 0.2); kite(w * 0.5, h * 0.14, 6 * k, 0.15, 0.6);
  },
  // April: a shower going over, with the sun still out behind it.
  (l, w, h, k) => {
    l.rect(0, 0, w, h, (x, y) => mix(0.32, 0.72, (x / w) * 0.7 + (y / h) * 0.4)); for (let a = 2.62; a < 6.35; a += 0.003) for (let r = 0; r < 9; r += 1) { const x = w * 0.52 + Math.cos(a) * (w * 0.36 + r * k), y = h * 0.92 + Math.sin(a) * (h * 0.76 + r * k); l.set(x, y, [0.98, 0.98, 0.86, 0.86, 0.72, 0.72, 0.58, 0.58, 0.5][r]); }
    cloud(l, w * 0.24, h * 0.24, 120 * k, 19 * k, 0.2); cloud(l, w * 0.12, h * 0.32, 90 * k, 13 * k, 0.26); land(l, h * 0.7, h * 0.05, 5, 0.42); land(l, h * 0.8, h * 0.03, 2, 0.3);
    for (let i = 0; i < 110; i += 1) { const x = odd(i) * w * 0.46, y = h * 0.3 + odd(i + 200) * h * 0.62; l.line(x, y, x - 3 * k, y + 8 * k, 0.86); }
    for (const [x, y, s, tilt] of [[0.62, 0.9, 1.5, 0.98], [0.74, 0.92, 1.1, 0.12]]) { const c = w * x, b = h * y; for (let j = 0; j < 11 * s * k; j += 1) { const half = Math.sqrt(1 - (1 - j / (11 * s * k)) ** 2) * 15 * s * k; l.rect(c - half, b - 36 * s * k + j, half * 2, 1, (a) => (Math.floor((a - c + 60) / (7 * s * k)) % 2 ? tilt : tilt > 0.5 ? 0.6 : 0.3)); } l.rect(c, b - 37 * s * k, 1, 2, 0.05); l.rect(c, b - 25 * s * k, 1, 8 * s * k, 0.05); someone(l, c, b, 21 * s * k, 0.06); }
    for (let i = 0; i < w / 6; i += 1) { const x = odd(i + 30) * w, y = h * 0.93 + odd(i + 2) * h * 0.06; l.rect(x, y, 1, 4 * k, 0.12); l.rect(x - 1, y - 2, 3, 2, 0.98); }
  },
  // May: the orchard, all at once.
  (l, w, h, k) => {
    sky(l, 0.44, 0.66, h * 0.6); cloud(l, w * 0.76, h * 0.18, 80 * k, 9 * k); land(l, h * 0.54, h * 0.07, 4, 0.5); land(l, h * 0.64, h * 0.03, 9, 0.4); cottage(l, w * 0.44, h * 0.63, 0.9 * k, { wall: 0.9 });
    l.rect(0, h * 0.68, w, h, (x, y) => 0.34 + (odd(x * 1.7 + y * 5) > 0.86 ? 0.2 : 0)); for (const [y, s, n, off] of [[0.74, 0.8, 9, 0.03], [0.86, 1.35, 6, 0.09], [1.02, 2.1, 4, 0.02]]) for (let i = 0; i < n; i += 1) { const x = w * ((i + 0.5) / n + off); if (s > 2 && i === 1) continue; for (let a = -13; a < 14; a += 1) l.rect(x + a * s * k, h * y - 1, s * k + 1, 2.5 * k, 0.24); tree(l, x, h * y, s * k, 0.8, 0.99, 60); for (let j = 0; j < 14; j += 1) l.rect(x + (odd(j + i * 9) - 0.5) * 34 * s * k, h * y + odd(j + 4) * 4 * k, 1.5, 1, 0.98); }
    const c = w * 0.38, b = h * 0.97; someone(l, c, b, 25 * k, 0.07); l.rect(c + 5 * k, b - 8 * k, 9 * k, 6 * k, 0.12); l.line(c + 5 * k, b - 8 * k, c + 9 * k, b - 13 * k, 0.12); l.line(c + 14 * k, b - 8 * k, c + 9 * k, b - 13 * k, 0.12);
  },
  // June: the longest day, spent in a boat.
  (l, w, h, k) => {
    const sea = Math.round(h * 0.5), sx = w * 0.3; l.rect(0, 0, w, sea, (x, y) => mix(0.6, 0.9, y / sea) + 0.2 * Math.max(0, 1 - Math.hypot(x - sx, y - sea * 0.62) / (h * 0.7))); l.disc(sx, sea * 0.62, 13 * k, 1); for (let a = 0; a < 12; a += 1) { const t = (a / 12) * 6.283; for (let r = 17 * k; r < 22 * k; r += 0.6) { const y = sea * 0.62 + Math.sin(t) * r; if (y < sea - 1) l.set(sx + Math.cos(t) * r, y, 1); } }
    for (let x = 0; x < w; x += 1) { const y = sea - Math.max(0, roll(x, 7) * 9 * k + (x > w * 0.6 ? 7 * k : -5)); l.rect(x, y, 1, sea - y, 0.5); }
    l.rect(0, sea, w, h - sea, (x, y) => mix(0.6, 0.34, (y - sea) / (h - sea))); for (let i = 0; i < w * 0.9; i += 1) { const y = sea + 2 + odd(i + 9) ** 1.4 * (h - sea), x = odd(i) * w; l.rect(x, y, 2 + ((y - sea) / h) * 14, 1, Math.abs(x - sx) < 10 + (y - sea) * 0.4 ? 0.99 : 0.72); }
    const x = w * 0.62, y = h * 0.8; for (let j = 0; j < 11 * k; j += 1) l.rect(x - 34 * k + j * 0.9, y + j, 68 * k - j * 2.2, 1, j < 2 ? 0.98 : 0.12); l.rect(x - 27 * k, y + 11 * k, 54 * k, 2, 0.24); for (let i = 0; i < 20 * k; i += 1) { l.set(x - 8 * k + i, y - 2 * k - i * 0.1, 0.08); l.rect(x - 14 * k + i, y - 4 * k + (i > 12 * k ? -2 : 0), 1, 5 * k, 0.94); } l.disc(x - 17 * k, y - 5 * k, 4 * k, 0.08); for (let j = 0; j < 3 * k; j += 1) l.rect(x - 25 * k + j, y - 8 * k - j, 15 * k - j * 2, 1, 0.97); for (let i = 0; i < 60 * k; i += 1) l.set(x + 20 * k + i * 0.62, y - 2 * k - Math.sin(Math.min(1, i / (46 * k)) * 2.2) * 22 * k, 0.06); l.line(x + 20 * k + 37 * k, y - 16 * k, x + 20 * k + 37 * k, y + 9 * k, 0.9);
  },
  // July: a tent under every star there is.
  (l, w, h, k) => {
    sky(l, 0.05, 0.4, h * 0.8); stars(l, w * h / 90, h * 0.66, 77); for (let i = 0; i < w * 3; i += 1) { const x = odd(i) * w, y = h * 0.5 - x * (h * 0.44 / w) + (odd(i + 40) - 0.5) * 26 * k * (0.4 + odd(i + 90)); if (y > 0 && y < h * 0.66) l.add(x, y, 0.34); } l.line(w * 0.7, h * 0.12, w * 0.8, h * 0.2, 0.7); l.line(w * 0.78, h * 0.185, w * 0.8, h * 0.2, 1);
    land(l, h * 0.68, h * 0.08, 2, 0.16); land(l, h * 0.8, h * 0.03, 6, 0.09); for (let i = 0; i < w / 22; i += 1) { const x = odd(i + 14) * w; if (x < w * 0.24 || x > w * 0.66) pine(l, x, h * 0.86, (26 + odd(i) * 34) * k, 0.03); }
    const x = w * 0.42, y = h * 0.9; l.glow(x, y - 8 * k, 58 * k, 0.4); for (let j = 0; j < 30 * k; j += 1) { const half = j * 0.95; l.rect(x - half, y - 30 * k + j, half * 2, 1, (a) => (Math.abs(a - x) < j * 0.3 ? 0.99 : a < x ? 0.8 : 0.62)); } for (const s of [-1, 1]) l.line(x + s * 28 * k, y, x + s * 36 * k, y + 2, 0.4); l.rect(x - 2 * k, y - 11 * k, 5 * k, 11 * k, 0.12); l.disc(x, y - 12 * k, 3 * k, 0.12); someone(l, w * 0.58, y + 2, 22 * k, 0.03); l.line(w * 0.58 + 3 * k, y - 15 * k, w * 0.58 + 9 * k, y - 23 * k, 0.03);
  },
  // August: the hay is in.
  (l, w, h, k) => {
    sky(l, 0.78, 0.97, h * 0.5); cloud(l, w * 0.22, h * 0.2, 110 * k, 10 * k, 1); land(l, h * 0.46, h * 0.07, 9, 0.62); for (let i = 0; i < w / 12; i += 1) { const x = odd(i + 1) * w; l.disc(x, h * 0.485, (3 + odd(i) * 4) * k, 0.36); }
    const top = Math.round(h * 0.5); l.rect(0, top, w, h - top, (x, y) => { const deep = (y - top + 4) / h, lane = (x - w * 0.36) / (deep * 150 * k + 6); return Math.abs(lane - Math.round(lane)) < 0.16 ? 0.52 : 0.8 + (odd(x * 3 + y * 11) > 0.8 ? -0.12 : 0); });
    const bale = (x, y, r) => { for (let i = 0; i < r * 2.6; i += 1) l.rect(x + i - r * 0.2, y - r * 2 + 1, 1, r * 2, (a, b) => 0.36 + ((b + i) % 4 ? 0.08 : -0.06) - (b > y - r * 0.6 ? 0.1 : 0)); l.rect(x, y - r * 2, r * 2.4, 1, 0.92); l.disc(x, y - r, r, 0.2); l.disc(x, y - r, r - 1, 0.68); for (let a = 0; a < 24; a += 0.05) l.set(x + Math.cos(a) * a * r / 25, y - r + Math.sin(a) * a * r / 25, 0.3); l.rect(x - r, y, r * 4, 2, 0.4); };
    for (const [x, y, r] of [[0.52, 0.56, 4], [0.68, 0.57, 4], [0.2, 0.58, 5], [0.84, 0.64, 8], [0.42, 0.68, 9], [0.12, 0.92, 21], [0.66, 0.95, 24]]) bale(w * x, h * y, r * k);
    const x = w * 0.68, y = h * 0.95 - 47 * k; l.disc(x + 16 * k, y - 6 * k, 3 * k, 0.07); for (let j = 0; j < 10 * k; j += 1) l.rect(x + 13 * k, y - 3 * k + j, 7 * k, 1, 0.07); l.rect(x + 19 * k, y + 5 * k, 9 * k, 3 * k, 0.07); l.rect(x + 26 * k, y + 5 * k, 3 * k, 11 * k, 0.07); for (const [a, b] of [[0.34, 0.14], [0.4, 0.17], [0.45, 0.12]]) { l.line(w * a - 4 * k, h * b - 2 * k, w * a, h * b, 0.12); l.line(w * a, h * b, w * a + 4 * k, h * b - 2 * k, 0.12); }
  },
  // September: apples, a ladder, and one for now.
  (l, w, h, k) => {
    sky(l, 0.76, 0.92, h * 0.7); land(l, h * 0.6, h * 0.08, 5, 0.68); land(l, h * 0.72, h * 0.03, 2, 0.5); for (let i = 0; i < 7; i += 1) tree(l, w * (0.04 + i * 0.155), h * 0.76, 0.6 * k, 0.4); l.rect(0, h * 0.8, w, h, (x, y) => 0.44 + (odd(x * 2.7 + y * 3) > 0.84 ? 0.16 : 0));
    const x = w * 0.4, y = h * 0.95; for (let a = -40; a < 41; a += 1) l.rect(x + a * k, y - 2 * k, k + 1, 5 * k * Math.sqrt(1 - (a / 41) ** 2), 0.28); tree(l, x, y, 2.5 * k, 0.3, 0.97, 34); const lx = x + 22 * k; for (const s of [0, 8]) l.line(lx + s * k, y + 3, lx + (s * 0.6 - 9) * k, y - 62 * k, 0.94); for (let j = 0; j < 9; j += 1) { const t = j / 9; l.rect(lx - 9 * k * t + 1, y - 62 * k * t, (8 - 3 * t) * k, 1, 0.94); }
    const b = y - 24 * k, c = lx + 0.5 * k; l.rect(c - 1 * k, b - 9 * k, 3 * k, 10 * k, 0.05); l.rect(c + 3 * k, b - 14 * k, 3 * k, 12 * k, 0.05); for (let j = 0; j < 15 * k; j += 1) l.rect(c - 2 * k, b - 23 * k + j, 8 * k, 1, 0.94); l.disc(c + 2 * k, b - 27 * k, 4 * k, 0.05); l.line(c, b - 21 * k, c - 10 * k, b - 28 * k, 0.05); l.line(c, b - 20 * k, c - 10 * k, b - 27 * k, 0.05);
    const q = w * 0.74; l.rect(q, y - 13 * k, 30 * k, 13 * k, (a, d) => ((Math.round(d - y) + 60) % Math.max(3, Math.round(4 * k)) === 0 ? 0.1 : 0.62)); for (let i = 0; i < 11; i += 1) { l.disc(q + (3 + (i % 6) * 4.8) * k, y - (14 + (i > 5 ? 4 : 0)) * k, 2.6 * k, 0.1); l.disc(q + (3 + (i % 6) * 4.8) * k, y - (14 + (i > 5 ? 4 : 0)) * k, 1.8 * k, 0.86); } for (const [a, d] of [[0.56, 1], [0.6, 0.98], [0.2, 1.01], [0.29, 0.99]]) { l.disc(w * a, h * d - 3 * k, 2 * k, 0.12); l.set(w * a, h * d - 4 * k, 0.95); }
  },
  // October: leaves, and something in the pumpkin patch.
  (l, w, h, k) => {
    sky(l, 0.28, 0.72, h * 0.66); moon(l, w * 0.74, h * 0.3, 15 * k); land(l, h * 0.64, h * 0.07, 7, 0.36); cottage(l, w * 0.52, h * 0.64, 1.1 * k, { wall: 0.3, roof: 0.1, lit: true }); l.rect(0, h * 0.72, w, h, (x, y) => 0.24 + (odd(x * 1.3 + y * 4) > 0.88 ? 0.16 : 0));
    const x = w * 0.16, y = h * 0.9; tree(l, x, y, 2.3 * k, null); for (const [a, b, q] of [[-26, -78, 40], [22, -84, 44], [34, -58, 30], [-32, -56, 34], [4, -92, 50]]) l.line(x, y - q * k, x + a * k, y + b * k, 0.1); for (let i = 0; i < 90; i += 1) { const t = odd(i + 8); l.rect(i < 40 ? x + (odd(i) - 0.5) * 74 * k : odd(i) * w, i < 40 ? y - (40 + t * 52) * k : h * 0.1 + t * h * 0.86, 2 * k, 1.4 * k, i % 3 ? 0.9 : 0.6); }
    const pumpkin = (a, b, r, face) => { if (face) l.glow(a, b - r * 0.8, r * 2.8, 0.34); for (const [o, t] of (face ? [[-0.55, 0.3], [0.55, 0.28], [0, 0.4]] : [[-0.55, 0.52], [0.55, 0.5], [0, 0.72]])) for (let j = -r * 0.78; j < r * 0.78; j += 1) { const half = Math.sqrt(Math.max(0, 1 - (j / (r * 0.78)) ** 2)) * r * 0.55; l.rect(a + o * r - half, b - r * 0.76 + j, half * 2, 1, (c) => (Math.abs(c - a - o * r) > half - 1.2 ? 0.1 : t)); } l.rect(a - 1, b - r * 1.75, 2 * k + 1, r * 0.4, 0.08); if (face) { for (const s of [-1, 1]) for (let j = 0; j < r * 0.3; j += 1) l.rect(a + s * r * 0.38 - j * 0.6, b - r * 1.1 + j, j * 1.2 + 1, 1, 1); for (let i = -r * 0.62; i < r * 0.62; i += 1) l.rect(a + i, b - r * 0.42 + (Math.floor((i + 60) / 3) % 2) * 1.5 - Math.abs(i) * 0.3, 1, r * 0.2, 1); } };
    pumpkin(w * 0.44, h * 0.8, 7 * k); pumpkin(w * 0.86, h * 0.84, 10 * k); pumpkin(w * 0.66, h * 0.96, 18 * k, true); pumpkin(w * 0.36, h * 0.97, 11 * k); const c = w * 0.9, d = h * 0.7; l.rect(c, d - 34 * k, 2 * k, 38 * k, 0.06); l.rect(c - 15 * k, d - 26 * k, 32 * k, 2 * k, 0.06); for (let j = 0; j < 14 * k; j += 1) l.rect(c - 5 * k - j * 0.1, d - 25 * k + j, 12 * k + j * 0.2, 1, 0.1); l.disc(c + k, d - 32 * k, 4.6 * k, 0.8); l.rect(c - 7 * k, d - 37 * k, 17 * k, 2 * k, 0.06); l.rect(c - 3 * k, d - 43 * k, 9 * k, 6 * k, 0.06); l.rect(c - 17 * k, d - 27 * k, 5 * k, 4 * k, 0.8);
  },
  // November: a bonfire, and the whole street round it.
  (l, w, h, k) => {
    sky(l, 0.07, 0.3, h * 0.8); stars(l, w / 3, h * 0.4, 5); land(l, h * 0.62, h * 0.08, 8, 0.15); const x = w * 0.5, y = h * 0.86; l.glow(x, y - 20 * k, w * 0.42, 0.6); l.rect(0, h * 0.8, w, h, (a, b) => 0.12 + 0.42 * Math.max(0, 1 - Math.hypot((a - x) / 1.9, (b - y) * 1.5) / (74 * k)));
    for (const [n, high, tone, half, seed] of [[9, 64, 0.62, 12, 0], [8, 50, 0.86, 9, 20], [6, 34, 1, 7, 40]]) for (let i = 0; i < n; i += 1) { const u0 = (i + 0.5) / n, c = x + (u0 - 0.5) * 50 * k, tall = high * k * (0.4 + 0.6 * Math.sin(u0 * Math.PI)) * (0.8 + odd(i + seed) * 0.4); for (let j = 0; j < tall; j += 1) { const u = j / tall, b = half * k * (1 - u) ** 0.7; l.rect(c - b + Math.sin(j * 0.12 + i * 2) * u * 6 * k, y - j, b * 2, 1, tone); } }
    for (const [a, b, c, d] of [[-30, 2, 24, -12], [-24, -12, 30, 2], [-28, 1, 28, 1]]) for (let j = 0; j < 4 * k; j += 1) l.line(x + a * k, y + b * k + j, x + c * k, y + d * k + j, 0.05); for (let i = 0; i < 34; i += 1) l.set(x + (odd(i) - 0.5) * 90 * k, y - (40 + odd(i + 60) * 74) * k, 1);
    for (const [i, a] of [0.1, 0.19, 0.25, 0.33, 0.67, 0.75, 0.81, 0.91].entries()) someone(l, w * a, h * (0.95 + (i % 3) * 0.015), [34, 38, 24, 36, 36, 22, 38, 33][i] * k, 0.02); l.line(w * 0.25 + 3 * k, h * 0.95 - 14 * k, w * 0.25 + 12 * k, h * 0.95 - 21 * k, 0.4); for (let i = 0; i < 9; i += 1) l.set(w * 0.25 + 12 * k + Math.cos(i * 0.7) * 3 * k, h * 0.95 - 22 * k + Math.sin(i * 0.7) * 3 * k, 1);
  },
  // December: the green, the tree, and snow that waited for the evening.
  (l, w, h, k) => {
    sky(l, 0.08, 0.36, h * 0.7); stars(l, w / 6, h * 0.4, 21); land(l, h * 0.56, h * 0.09, 4, 0.26); for (const [x, s] of [[0.04, 1.6], [0.2, 1.3], [0.7, 1.4], [0.86, 1.7]]) cottage(l, w * x, h * 0.76, s * k, { wall: 0.46, roof: 0.92, lit: true });
    l.rect(0, h * 0.76, w, h, (x, y) => 0.9 - (y - h * 0.76) * 0.0012 - (odd(x * 2 + y * 9) > 0.9 ? 0.12 : 0)); const x = w * 0.5, y = h * 0.9; l.glow(x, y - 40 * k, 74 * k, 0.24); for (let a = -34; a < 35; a += 1) l.rect(x + a * k, y - 1, k + 1, 4 * k * Math.sqrt(1 - (a / 35) ** 2), 0.62); l.rect(x - 3 * k, y - 8 * k, 6 * k, 9 * k, 0.08); pine(l, x, y - 6 * k, 76 * k, 0.12);
    for (let i = 0; i < 46; i += 1) { const j = 8 + odd(i) * 64, b = (odd(i + 60) - 0.5) * j * 0.5; l.rect(x + b * k, y - (82 - j) * k, 2 * k, 2 * k, i % 4 ? 1 : 0.7); } for (let j = -7; j <= 7; j += 1) { l.rect(x - (7 - Math.abs(j)) * 0.32 * k, y - 85 * k + j * k, (7 - Math.abs(j)) * 0.64 * k + 1, k + 1, 1); l.rect(x + j * k, y - 85 * k - (7 - Math.abs(j)) * 0.32 * k, k + 1, (7 - Math.abs(j)) * 0.64 * k + 1, 1); }
    for (const [a, t] of [[0.33, 26], [0.37, 17], [0.64, 27]]) { someone(l, w * a, h * 0.955, t * k, 0.05); for (let i = 0; i < 6 * k; i += 1) l.rect(w * a - 4 * k - i, h * 0.955 - t * 0.7 * k, 1, 2 * k, 0.6); } for (let i = 0; i < w * h / 150; i += 1) l.rect(odd(i + 11) * w, odd(i + 900) * h, i % 6 ? 1 : 2, i % 6 ? 1 : 2, 1);
  },
];

/** A month's picture, `month` from 0. */
export function drawMonth(month, w, h) {
  const light = new Light(w, h), p = new PixelBuffer(w, h);
  MONTHS[month](light, w, h, Math.max(0.3, Math.min(h / 124, w / 230)));
  light.level.forEach((value, i) => p.shade(i % w, Math.floor(i / w), Math.max(0, Math.min(1, value))));
  return p;
}
