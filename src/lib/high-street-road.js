// Station Road: everything drawn on the far side of the railway, and the railway. The shops here are built by the same `front` as High Street's.
import { limb, speck, mix } from "./sports-ground-people.js";
import { wideOf, write } from "./high-street-letters.js";

export const ROAD_FACES = {
  Nora: { skin: 0.7, hair: 0.14, style: "scarf", hat: 0.9 },
  Una: { skin: 0.76, hair: 0.84, style: "bun", glasses: true, frame: 0.03 },
  Sam: { skin: 0.4, hair: 0.05, style: "curls", beard: 0.08 },
  Ada: { skin: 0.8, hair: 0.92, style: "bun", glasses: true },
  Ivor: { skin: 0.72, hair: 0.5, style: "short", glasses: true, beard: 0.5 },
  Greta: { skin: 0.78, hair: 0.24, style: "bun" },
  Theo: { skin: 0.6, hair: 0.12, style: "cap", hat: 0.1, beard: 0.14 },
  Dora: { skin: 0.5, hair: 0.8, style: "curls" },
  Bram: { skin: 0.74, hair: 0.4, style: "bald", beard: 0.4 },
  Tom: { skin: 0.76, hair: 0.88, style: "cap", hat: 0.5, beard: 0.9 },
  Hugh: { skin: 0.72, hair: 0.94, style: "short", beard: 0.94 },
};
export const ROAD_COATS = {
  Nora: [0.9, 0.3], Una: [0.6, 0.9], Wen: [0.14, 0.9], Sam: [0.34, 0.8], Ada: [0.4, 0.95], Edie: [0.96, 0.4], Dot: [0.66, 0.2], Ivor: [0.24, 0.7], Rowan: [0.5, 0.12], Greta: [0.08, 0.95],
  Theo: [0.86, 0.15], Dora: [0.3, 0.9], Bram: [0.7, 0.1], Tom: [0.36, 0.7], Hugh: [0.18, 0.96], Tam: [0.1, 0.8], Eli: [0.56, 0.85], Lou: [0.12, 0.98],
};
const cup = (p, x, y, r, tone) => p.disc(x, y, r, tone);
const wheel = (p, x, y, r, tone) => {
  for (let i = 0; i < 40; i += 1) p.set(x + Math.cos((i * Math.PI) / 20) * r, y + Math.sin((i * Math.PI) / 20) * r, tone);
};
function bicycle(p, x, y, r, tone) {
  wheel(p, x, y - r, r, tone);
  wheel(p, x + r * 2.8, y - r, r, tone);
  const thick = Math.max(1, r / 6);
  for (const [a, b, c, d] of [[0, -1, 1.2, -1], [1.2, -1, 0.9, -2.2], [0, -1, 0.9, -2], [0.9, -2, 2.3, -2.1], [1.2, -1, 2.3, -2.1], [2.8, -1, 2.2, -2.7], [2, -2.7, 2.7, -2.8], [0.6, -2.3, 1.2, -2.3]]) limb(p, x + a * r, y + b * r, x + c * r, y + d * r, thick, tone);
}
/** What's in the window, about 30 across and 17 up from the sill. */
export const ROAD_GOODS = {
  wash: (p, x, y, n) => {
    p.rect(x, y - 15, 29, 1, 0.8);
    for (const [k, w, h, t] of [[2, 7, 9, 0.96], [11, 5, 7, 0.6], [18, 9, 8, 0.86]]) p.rect(x + k, y - 14, w, h, t);
    if (n) for (let i = 0; i < 3; i += 1) p.rect(x + 3 + i * 9, y - 4, 7, 4, (c, r) => (r & 1 ? 0.7 : 0.98));
  },
  wool: (p, x, y, n) => {
    for (let r = 0; r <= (n ? 1 : 0); r += 1) for (let i = 0; i < 5; i += 1) {
      cup(p, x + 3 + i * 6, y - 3 - r * 7, 2.7, 0.3 + ((i * 3 + r) % 5) * 0.16);
      p.rect(x + 2 + i * 6, y - 3 - r * 7, 3, 1, 0.12);
    }
  },
  chips: (p, x, y, n) => {
    for (let i = 0; i < 2 + (n ? 1 : 0); i += 1) {
      const k = x + 1 + i * 10;
      for (let j = 0; j < 4; j += 1) p.rect(k + j * 2, y - 11 + (j & 1) * 2, 1.2, 6, 0.96);
      p.shape([[k - 1, y - 6], [k + 8, y - 6], [k + 6, y], [k + 1, y]], (c) => (c & 1 ? 0.5 : 0.8));
    }
  },
  bikes: (p, x, y, n) => {
    bicycle(p, x + 5, y, 4.4, 0.92);
    if (n) wheel(p, x + 26, y - 12, 3.4, 0.8);
  },
  flowers: (p, x, y, n) => {
    for (let i = 0; i < (n ? 4 : 3); i += 1) {
      const k = x + 2 + i * 7;
      p.rect(k, y - 5, 5, 5, 0.5 + (i & 1) * 0.2);
      limb(p, k + 2, y - 5, k + 2, y - 10, 1, 0.3);
      p.disc(k + 2, y - 11, 2.4, 0.95 - (i % 3) * 0.2);
      p.set(k + 2, y - 11, 0.1);
    }
  },
  sweets: (p, x, y, n) => {
    for (let i = 0; i < (n ? 4 : 3); i += 1) {
      const k = x + 1 + i * 7;
      p.rect(k, y - 9, 6, 9, (c, r) => (speck(c, r + i) > 0.5 ? 0.92 : 0.36));
      p.rect(k + 1, y - 11, 4, 2, 0.8);
    }
  },
  pets: (p, x, y, n) => {
    p.rect(x + 1, y - 11, 12, 11, 0.3);
    for (let i = 0; i < 5; i += 1) p.rect(x + 1 + i * 3, y - 12, 1, 12, 0.85);
    p.disc(x + 7, y - 4, 2.4, 0.98);
    p.disc(x + 22, y - 5, 4.6, 0.6);
    p.rect(x + 20, y - 5, 3, 1, 0.98);
    if (n) { p.disc(x + 22, y - 14, 1.8, 0.9); p.rect(x + 18, y - 12, 9, 1, 0.7); }
  },
  toys: (p, x, y, n) => {
    p.rect(x + 1, y - 7, 9, 5, 0.75);
    p.rect(x + 7, y - 10, 4, 8, 0.75);
    p.rect(x + 2, y - 10, 2, 3, 0.95);
    for (const k of [2, 6, 10]) p.disc(x + k, y - 1, 1.3, 0.15);
    cup(p, x + 19, y - 4, 3.6, 0.6); cup(p, x + 19, y - 9, 2.6, 0.7);
    if (n) for (const [k, h, t] of [[24, 0, 0.95], [25, 5, 0.4], [24, 10, 0.75]]) p.rect(x + k, y - 5 - h, 5, 5, t);
  },
  shoes: (p, x, y, n) => {
    for (let r = 0; r <= (n ? 1 : 0); r += 1) for (let i = 0; i < 3; i += 1) {
      const [k, b, t] = [x + 1 + i * 10, y - r * 8, 0.9 - ((i + r) % 3) * 0.28];
      p.rect(k, b - 6, 3, 5, t); p.rect(k, b - 3, 7, 2, t); p.rect(k, b - 1, 8, 1, 0.98);
    }
  },
  tailor: (p, x, y, n) => {
    for (const k of n ? [2, 19] : [10]) {
      p.shape([[x + k, y - 13], [x + k + 9, y - 13], [x + k + 7, y - 6], [x + k + 9, y], [x + k, y], [x + k + 2, y - 6]], 0.62);
      p.rect(x + k + 4, y - 13, 1, 9, 0.98); p.disc(x + k + 4.5, y - 15, 1.6, 0.8);
    }
    if (n) p.rect(x + 14, y - 8, 2, 8, 0.9);
  },
  photos: (p, x, y, n) => {
    for (const [k, h, w] of n ? [[1, 15, 9], [12, 13, 7], [21, 15, 8]] : [[4, 14, 9], [17, 13, 8]]) {
      p.rect(x + k, y - h, w, 11, 0.95); p.rect(x + k + 1, y - h + 1, w - 2, 9, 0.3);
      p.disc(x + k + w / 2, y - h + 4, 1.6, 0.85); p.rect(x + k + 2, y - h + 7, w - 4, 3, 0.7);
    }
  },
  music: (p, x, y, n) => {
    cup(p, x + 6, y - 4, 4, 0.7); cup(p, x + 6, y - 9, 2.8, 0.7); p.rect(x + 5.5, y - 17, 1.4, 9, 0.35); p.disc(x + 6, y - 5, 1.2, 0.08);
    p.rect(x + 14, y - 7, 14, 7, 0.24); p.rect(x + 14, y - 4, 14, 2, (c) => (c % 2 ? 0.98 : 0.5));
    if (n) { p.disc(x + 20, y - 12, 3.4, 0.9); p.disc(x + 20, y - 12, 1.4, 0.2); p.rect(x + 23, y - 13, 6, 1.5, 0.9); }
  },
  inn: (p, x, y, n) => {
    p.rect(x + 1, y - 14, 9, 14, (c) => 0.5 + ((c - x) % 3) * 0.14); p.rect(x + 20, y - 14, 9, 14, (c) => 0.5 + ((c - x) % 3) * 0.14);
    p.rect(x + 14, y - 4, 2, 4, 0.8); p.disc(x + 15, y - 7, 3, 0.98);
    if (n) for (const k of [11, 17]) p.rect(x + k, y - 3, 2, 3, 0.9);
  },
};
/** What gets put out on the pavement once the sign's been painted. */
export const ROAD_OUTSIDE = {
  wash: (p, x, y) => { p.shape([[x - 7, y - 9], [x + 7, y - 9], [x + 5, y], [x - 5, y]], (c, r) => ((c + r) % 3 ? 0.62 : 0.4)); p.disc(x - 2, y - 10, 3.4, 0.96); p.disc(x + 3, y - 10, 2.8, 0.8); },
  wool: (p, x, y) => { p.disc(x, y - 7, 7, 0.78); for (let i = -2; i < 3; i += 1) limb(p, x - 5, y - 7 + i * 2.4, x + 5, y - 9 + i * 2.4, 0.8, 0.45); limb(p, x - 7, y - 19, x + 3, y - 5, 1.4, 0.98); limb(p, x + 7, y - 19, x - 3, y - 5, 1.4, 0.98); },
  chips: (p, x, y) => { p.rect(x - 0.5, y - 14, 1.4, 14, 0.5); p.rect(x - 8, y - 15, 16, 2, 0.96); p.disc(x + 4, y - 20, 2.4, 0.3); p.disc(x + 5, y - 23, 1.8, 0.92); p.rect(x + 6, y - 23, 2, 1, 0.1); p.rect(x - 5, y - 18, 4, 3, 0.8); },
  bikes: (p, x, y) => bicycle(p, x - 8, y, 5.4, 0.95),
  flowers: (p, x, y) => { for (const [k, h, t] of [[-6, 7, 0.4], [1, 9, 0.55], [7, 6, 0.36]]) { p.rect(x + k - 3, y - h, 6, h, t); for (let i = 0; i < 4; i += 1) p.disc(x + k - 3 + i * 2, y - h - 3 - (i & 1) * 3, 1.7, i & 1 ? 0.98 : 0.74); } },
  sweets: (p, x, y) => { p.rect(x - 0.5, y - 18, 1.6, 18, 0.8); for (let r = 8; r > 0; r -= 2) p.disc(x, y - 22, r, r % 4 ? 0.98 : 0.3); },
  pets: (p, x, y) => { p.disc(x - 1, y - 4, 4.6, 0.7); p.disc(x + 4, y - 9, 3.2, 0.7); p.rect(x + 1, y - 13, 2, 4, 0.3); p.rect(x + 6, y - 9, 3, 2, 0.2); p.rect(x - 4, y - 3, 2, 3, 0.7); p.rect(x + 2, y - 3, 2, 3, 0.7); limb(p, x - 5, y - 6, x - 8, y - 10, 1.4, 0.7); },
  toys: (p, x, y) => { limb(p, x - 7, y - 1, x + 7, y - 1, 1.4, 0.9); p.rect(x - 5, y - 12, 10, 5, 0.86); p.rect(x + 3, y - 17, 3, 7, 0.86); p.rect(x + 3, y - 18, 6, 4, 0.86); for (const k of [-4, 3]) p.rect(x + k, y - 7, 2, 6, 0.86); p.rect(x - 2, y - 13, 4, 2, 0.2); },
  shoes: (p, x, y) => { p.rect(x - 5, y - 21, 6, 16, 0.86); p.rect(x - 5, y - 7, 13, 5, 0.86); p.rect(x - 6, y - 2, 14, 2, 0.24); for (let i = 0; i < 4; i += 1) p.rect(x - 1, y - 19 + i * 3, 3, 1, 0.1); },
  tailor: (p, x, y) => { p.rect(x - 0.5, y - 8, 1.6, 8, 0.6); p.rect(x - 4, y - 1, 9, 1, 0.5); p.shape([[x - 6, y - 24], [x + 6, y - 24], [x + 4, y - 15], [x + 6, y - 7], [x - 6, y - 7], [x - 4, y - 15]], 0.14); p.rect(x - 1, y - 24, 2, 7, 0.98); p.disc(x, y - 26, 2, 0.8); },
  photos: (p, x, y) => { for (const k of [-6, 0, 6]) limb(p, x, y - 14, x + k, y, 1.2, 0.8); p.rect(x - 6, y - 23, 11, 10, 0.24); p.disc(x + 5, y - 18, 3, 0.9); p.disc(x + 5, y - 18, 1.4, 0.05); p.rect(x - 8, y - 24, 5, 13, 0.1); },
  music: (p, x, y) => { p.disc(x, y - 6, 6, 0.6); p.disc(x, y - 14, 4.4, 0.6); p.rect(x - 0.5, y - 28, 2, 14, 0.24); p.disc(x, y - 9, 1.7, 0.05); p.rect(x - 0.2, y - 24, 1, 19, 0.98); },
  inn: (p, x, y) => { p.rect(x - 1, y - 30, 2, 30, 0.3); p.rect(x - 7, y - 31, 14, 14, 0.96); p.rect(x - 5, y - 27, 9, 5, 0.1); p.rect(x + 2, y - 29, 2, 3, 0.1); for (const k of [-3, 1]) p.disc(x + k, y - 21, 1.4, 0.1); },
};
export const ROAD_FRONTS = {
  wash: [0.7, "plain", 78, "slate", 12, 1],
  wool: [0.54, "beam", 80, "gable", 14, -1],
  chips: [0.82, "stone", 78, "flat", 6, 1],
  bikes: [0.38, "brick", 84, "slate", 12, -1],
  flowers: [0.76, "plain", 80, "gable", 15, 1],
  sweets: [0.6, "beam", 78, "gable", 15, -1],
  pets: [0.46, "brick", 82, "slate", 12, 1],
  toys: [0.66, "plain", 86, "round", 10, -1],
  shoes: [0.36, "brick", 78, "gable", 14, 1],
  tailor: [0.5, "stone", 88, "flat", 7, -1],
  photos: [0.74, "plain", 82, "slate", 12, 1],
  music: [0.42, "brick", 84, "round", 10, -1],
  inn: [0.8, "beam", 90, "gable", 15, 1],
};
export const ROAD_PAPER = {
  wash: [0.62, "tile"], wool: [0.46, "stripe"], chips: [0.6, "tile"], bikes: [0.3, "board"], flowers: [0.56, "flower"], sweets: [0.6, "stripe"], pets: [0.46, "board"],
  toys: [0.5, "stripe"], shoes: [0.28, "board"], tailor: [0.4, "panel"], photos: [0.3, "panel"], music: [0.44, "flower"], inn: [0.38, "panel"],
};
/** Something of their own, on the left of the counter in each room. */
export const ROAD_OWN = {
  wash: (p) => {
    p.disc(38, 74, 20, 0.7); p.rect(18, 74, 41, 18, 0.7); p.disc(38, 72, 14, 0.12); p.disc(38, 72, 11, (0.5));
    for (const [x, y, r] of [[33, 70, 5], [42, 75, 6], [40, 66, 3]]) p.disc(x, y, r, 0.96);
    p.rect(12, 28, 58, 1, 0.9);
    for (const [x, w, h] of [[16, 14, 16], [34, 9, 12], [48, 16, 14]]) p.rect(x, 29, w, h, 0.97);
  },
  wool: (p) => {
    p.rect(16, 30, 3, 62, 0.75); p.rect(62, 30, 3, 62, 0.75); p.rect(14, 30, 53, 4, 0.85); p.rect(14, 74, 53, 4, 0.85);
    p.rect(20, 34, 41, 40, (x, y) => (y > 54 ? (((x >> 2) + (y >> 2)) & 1 ? 0.95 : 0.4) : x % 3 ? 0.2 : 0.9));
    p.rect(18, 53, 46, 3, 0.98);
  },
  chips: (p) => {
    p.rect(12, 66, 58, 26, 0.76); p.rect(12, 66, 58, 3, 0.98);
    for (const x of [18, 44]) { p.rect(x, 58, 20, 9, (c, r) => ((c + r) % 3 ? 0.3 : 0.85)); limb(p, x + 10, 58, x + 16, 44, 1.5, 0.8); }
    p.rect(22, 20, 1.6, 14, 0.6); p.rect(14, 34, 22, 2, 0.8); p.disc(25, 28, 5, 0.36); p.disc(27, 21, 3.6, 0.95); p.rect(30, 21, 4, 2, 0.08); limb(p, 23, 32, 19, 42, 3, 0.3); p.set(28, 20, 0);
  },
  bikes: (p) => { bicycle(p, 26, 91, 12, 0.92); wheel(p, 32, 30, 12, 0.7); wheel(p, 32, 30, 11, 0.7); for (let i = 0; i < 6; i += 1) limb(p, 32, 30, 32 + Math.cos(i) * 11, 30 + Math.sin(i) * 11, 0.6, 0.5); },
  flowers: (p) => {
    for (const [x, h, t] of [[24, 18, 0.5], [44, 24, 0.7], [62, 14, 0.42]]) {
      p.shape([[x - 9, 92 - h], [x + 9, 92 - h], [x + 6, 92], [x - 6, 92]], t);
      for (let i = 0; i < 9; i += 1) { const [a, b] = [x - 12 + i * 3, 92 - h - 8 - speck(i, x) * 20]; limb(p, x, 92 - h, a, b, 1, 0.18); p.disc(a, b, 3, 0.6 + (i % 3) * 0.19); p.set(a, b, 0.05); }
    }
  },
  sweets: (p) => {
    for (let r = 0; r < 3; r += 1) { p.rect(10, 47 + r * 22, 60, 2, 0.4); for (let i = 0; i < 4; i += 1) { const [x, y] = [12 + i * 15, 47 + r * 22]; p.rect(x, y - 15, 11, 15, (c, q) => (speck(c >> 1, (q >> 1) + i * 9 + r) > 0.45 ? 0.94 : 0.3 + i * 0.1)); p.rect(x + 1, y - 18, 9, 3, 0.8); } }
  },
  pets: (p) => {
    p.rect(12, 56, 34, 36, 0.2); for (let i = 0; i < 9; i += 1) p.rect(12 + i * 4, 54, 1, 38, 0.8); p.rect(11, 53, 36, 3, 0.9);
    p.disc(28, 84, 7, 0.97); p.disc(33, 77, 4.4, 0.97); p.rect(31, 66, 2, 9, 0.97); p.rect(35, 66, 2, 9, 0.97); p.set(35, 77, 0);
    p.disc(61, 82, 10, 0.62); p.rect(54, 71, 14, 2, 0.95); p.rect(57, 82, 6, 3, 0.98); p.set(56, 82, 0.98);
  },
  toys: (p) => {
    p.disc(28, 78, 13, 0.6); p.disc(28, 58, 9, 0.66); for (const x of [20, 36]) p.disc(x, 51, 3.6, 0.6); p.disc(28, 61, 3.4, 0.9); for (const x of [25, 31]) p.set(x, 56, 0.02); p.rect(27, 60, 2, 1, 0.05); p.disc(28, 80, 7, 0.82);
    for (const [x, y, t] of [[48, 80, 0.95], [60, 80, 0.4], [54, 68, 0.7]]) { p.rect(x, y, 12, 12, t); p.rect(x + 3, y + 3, 6, 6, 1 - t * 0.8); }
    p.rect(8, 30, 66, 2, 0.8); p.rect(20, 22, 18, 7, 0.9); p.rect(33, 17, 6, 12, 0.9); for (const x of [23, 29, 36]) p.disc(x, 29, 2, 0.1); p.rect(42, 23, 14, 6, 0.5);
  },
  shoes: (p) => {
    for (let r = 0; r < 2; r += 1) { p.rect(10, 38 + r * 20, 60, 2, 0.6); for (let i = 0; i < 4; i += 1) { const [x, y, t] = [12 + i * 15, 38 + r * 20, 0.9 - ((i + r) % 3) * 0.25]; p.rect(x, y - 10, 5, 8, t); p.rect(x, y - 5, 11, 3, t); p.rect(x, y - 2, 12, 2, 0.3); } }
    p.rect(34, 78, 5, 14, 0.4); p.shape([[26, 78], [48, 72], [50, 76], [40, 80]], 0.85); limb(p, 56, 68, 62, 84, 2, 0.7); p.rect(50, 64, 11, 5, 0.9);
  },
  tailor: (p) => {
    p.rect(12, 18, 24, 58, 0.1); p.rect(14, 20, 20, 54, (x, y) => 0.6 + ((x + y) % 22 < 3 ? 0.3 : 0));
    p.shape([[42, 42], [66, 42], [61, 62], [68, 86], [40, 86], [47, 62]], 0.2); p.shape([[50, 42], [58, 42], [54, 60]], 0.97); p.rect(53, 86, 3, 6, 0.6); p.disc(54, 38, 4, 0.8);
    for (let i = 0; i < 3; i += 1) p.disc(54, 66 + i * 6, 1, 0.9); limb(p, 45, 44, 42, 74, 1.6, 0.96);
  },
  photos: (p) => {
    p.rect(8, 16, 34, 70, (x, y) => (y < 50 ? 0.8 - (y % 9 < 2 ? 0.1 : 0) : Math.sin(x * 0.6 + y) > 0.2 ? 0.36 : 0.56)); p.rect(6, 14, 38, 3, 0.95); p.disc(33, 26, 5, 0.98);
    for (const k of [-10, 0, 10]) limb(p, 58, 64, 58 + k, 92, 1.8, 0.8); p.rect(46, 44, 24, 20, 0.16); p.disc(47, 54, 6, 0.9); p.disc(47, 54, 3.4, 0.03); p.rect(62, 40, 13, 30, 0.07);
  },
  music: (p) => {
    p.rect(12, 46, 56, 46, 0.12); p.rect(12, 46, 56, 3, 0.5); p.rect(16, 53, 48, 12, 0.2); p.rect(26, 50, 26, 14, 0.96); for (let i = 0; i < 4; i += 1) p.rect(28, 53 + i * 3, 22, 1, 0.4);
    p.rect(10, 70, 60, 8, (x, y) => ((x - 10) % 4 === 0 ? 0.4 : y < 75 && (x - 10) % 8 > 5 ? 0.04 : 0.97)); p.rect(20, 28, 2, 17, 0.7); p.disc(21, 28, 3, 0.95); limb(p, 21, 28, 27, 20, 1.4, 0.8);
  },
  inn: (p) => {
    p.rect(12, 36, 54, 56, (x, y) => ((y % 9 === 0 || (x + ((y / 9) & 1) * 8) % 16 === 0) ? 0.3 : 0.52)); p.rect(8, 32, 62, 5, 0.85); p.rect(22, 54, 34, 38, 0.04);
    for (let i = 0; i < 7; i += 1) p.shape([[25 + i * 4, 90], [28 + i * 4, 68 + speck(i, 4) * 12], [31 + i * 4, 90]], 0.7 + (i & 1) * 0.28);
    p.glow(39, 82, 34, 0.35); p.rect(16, 22, 3, 10, 0.9); p.rect(58, 24, 3, 8, 0.9); p.disc(39, 26, 6, 0.95); p.rect(39, 22, 1, 5, 0.04); p.rect(39, 26, 4, 1, 0.04);
  },
};

// The places on Station Road that aren't shops, each 64 across, standing on `base`.
const lampOn = (glow, dark, put) => { if (dark > 0.4) glow.push(put); };
export function office(p, x, base, dark, glow) {
  p.rect(x, base - 74, 64, 74, (c, r) => ((r - base) % 11 === 0 ? 0.42 : 0.54) + (speck(c, r) - 0.5) * 0.03);
  p.shape([[x - 2, base - 74], [x + 8, base - 86], [x + 56, base - 86], [x + 66, base - 74]], (c, r) => (r % 4 === 0 ? 0.15 : 0.26));
  p.rect(x + 2, base - 68, 60, 14, 0.94);
  write(p, x + 8.5, base - 64, "LETTINGS", 0.05, 1, 1);
  // Every key to every empty shop, on its own hook, in the window.
  const keys = (q, wall) => {
    q.rect(x + 5, base - 48, 38, 40, wall);
    for (let r = 0; r < 4; r += 1) for (let i = 0; i < 6; i += 1) { q.disc(x + 9 + i * 6, base - 44 + r * 9, 1.4, 0.98); q.rect(x + 9 + i * 6, base - 43 + r * 9, 1, 5, 0.86); q.rect(x + 10 + i * 6, base - 40 + r * 9, 1.4, 1, 0.86); }
  };
  keys(p, 0.14);
  p.rect(x + 4, base - 8, 40, 3, 0.8);
  p.rect(x + 48, base - 40, 12, 40, 0.2); p.rect(x + 50, base - 36, 8, 12, 0.5); p.disc(x + 50, base - 16, 1, 0.95);
  lampOn(glow, dark, (q) => { keys(q, 0.42); q.glow(x + 24, base + 4, 30, 0.2); });
}
export function market(p, x, base, dark, glow) {
  p.rect(x, base - 58, 64, 58, (c, r) => 0.22 + speck(c >> 1, r >> 1) * 0.05);
  const stall = (q, k, y, w, odd) => {
    for (const a of [1, w - 2]) q.rect(k + a, y - 38, 1.6, 38, 0.72);
    for (let i = 0; i < w; i += 1) q.rect(k + i, y - 42 + Math.abs(i - w / 2) * 0.16, 1, 9, (((i / 5) | 0) + odd) & 1 ? 0.97 : 0.16);
    q.rect(k + 1, y - 15, w - 2, 4, 0.86); q.rect(k + 1, y - 11, w - 2, 9, (c) => (c % 4 ? 0.5 : 0.34));
    for (let i = 0; i < w / 5 - 1; i += 1) q.disc(k + 4 + i * 5, y - 17, 2.2, 0.55 + ((i + odd) % 3) * 0.2);
  };
  stall(p, x + 1, base - 12, 30, 0); stall(p, x + 33, base - 12, 30, 1); stall(p, x + 14, base, 36, 0);
  p.rect(x + 8, base - 70, 48, 12, 0.95); write(p, x + 13, base - 67, "MARKET", 0.05, 1, 1);
  for (const k of [9, 53]) p.rect(x + k, base - 60, 2, 20, 0.6);
  lampOn(glow, dark, (q) => { for (const k of [16, 48, 32]) { q.disc(x + k, base - 34, 1.6, 1); q.glow(x + k, base - 30, 24, 0.36); } });
}
export function notices(p, x, base, dark, glow) {
  p.rect(x, base - 40, 64, 40, (c, r) => (r < base - 26 ? 0.15 + speck(c, r) * 0.06 : 0.36 + speck(c, r) * 0.1)); // a hedge, and grass
  const board = (q) => {
    for (const k of [6, 55]) q.rect(x + k, base - 62, 4, 62, 0.6);
    q.shape([[x + 1, base - 58], [x + 32, base - 72], [x + 63, base - 58]], 0.28); q.rect(x + 1, base - 58, 62, 2, 0.75);
    q.rect(x + 9, base - 56, 46, 38, 0.1); q.rect(x + 11, base - 54, 42, 34, 0.42);
    [[13, 52, 11, 14], [26, 53, 9, 10], [37, 52, 14, 9], [14, 35, 15, 11], [31, 40, 8, 15], [41, 40, 10, 12]].forEach(([k, t, w, h], i) => {
      q.rect(x + k, base - t, w, h, i % 3 === 1 ? 0.76 : 0.98);
      for (let r = 3; r < h - 1; r += 2) q.rect(x + k + 1, base - t + r, w - 2 - (r % 4 ? 2 : 0), 1, 0.4);
      q.set(x + k + w / 2, base - t + 1, 0.05);
    });
  };
  board(p);
  lampOn(glow, dark, (q) => { board(q); q.glow(x + 32, base - 40, 36, 0.12); });
}

// The railway. It comes straight down out of the hills and between the two streets, so a train comes at you.
export const LINE = 640;
export const halfTrack = (y) => mix(1.5, 25, Math.max(0, (y - 70) / 260)) ;
export function rails(p, high) {
  for (let y = 70; y < high; y += 1) {
    const h = halfTrack(y);
    p.rect(LINE - h * 1.35, y, h * 2.7, 1, (c, r) => 0.24 + speck(c, r) * 0.13);
  }
  for (let i = 0, y = 74; y < high; i += 1, y += 1.6 + (y - 70) * 0.045) { const h = halfTrack(y); p.rect(LINE - h * 1.12, y, h * 2.24, Math.max(1, (y - 60) * 0.014), 0.13); }
  for (let y = 70; y < high; y += 1) { const h = halfTrack(y); for (const s of [-1, 1]) p.rect(LINE + s * h * 0.76 - 0.5, y, Math.max(1, h * 0.1), 1, 0.92); }
}
export function boards(p, from, to) { // planks where a road or a pavement goes over
  for (let y = from; y < to; y += 1) { const h = halfTrack(y); p.rect(LINE - h * 1.5, y, h * 3, 1, (c) => (Math.abs(Math.abs(c + 0.5 - LINE) - h * 0.76) < 1.5 ? 0.9 : y % 5 === 0 ? 0.3 : 0.46)); }
}
export function signalBox(p, base, dark, glow) {
  const x = 590;
  p.rect(x + 2, base - 38, 30, 38, (c, r) => (r % 5 === 0 || (c + ((r / 5) & 1) * 5) % 10 === 0 ? 0.36 : 0.48));
  p.rect(x, base - 66, 34, 30, 0.8);
  const inside = (q, v) => {
    q.rect(x + 2, base - 62, 30, 17, v); for (const k of [11, 21]) q.rect(x + k, base - 62, 1, 17, 0.86);
    for (let i = 0; i < 6; i += 1) limb(q, x + 6 + i * 4, base - 45, x + 7 + i * 4, base - 53, 1, 0.08); q.disc(x + 24, base - 55, 2.6, 0.08); q.rect(x + 22, base - 52, 6, 7, 0.08);
  };
  inside(p, 0.56);
  p.rect(x + 1, base - 44, 32, 8, 0.95); write(p, x + 3, base - 44, "GATES", 0.05, 1, 1);
  p.shape([[x - 3, base - 66], [x + 6, base - 77], [x + 28, base - 77], [x + 37, base - 66]], (c, r) => (r % 4 === 0 ? 0.14 : 0.26));
  p.rect(x + 8, base - 26, 9, 26, 0.16);
  for (let i = 0; i < 7; i += 1) p.rect(x + 20 + i * 2, base - 4 - i * 5, 4, 1.4, 0.85);
  lampOn(glow, dark, (q) => { inside(q, 0.86); q.glow(x + 17, base - 52, 30, 0.3); });
}
/** The signal says whether a train's coming, and so do the gates. */
export function gates(p, down, dark) {
  const arm = (x, y, dir, long) => {
    p.rect(x - 1.5, y - 17, 4, 17, 0.9); p.rect(x - 1.5, y - 9, 4, 3, 0.1);
    const [dx, dy] = down ? [1, 0] : [0.26, -0.965];
    for (let i = 0; i < long; i += 1) p.rect(x + dir * dx * i, y - 14 + dy * i, down ? 1 : 2.4, 3, (i >> 2) & 1 ? 0.1 : 0.99);
    if (down) { p.disc(x + dir * long * 0.55, y - 9, 2.4, 0.98); if (dark > 0.25) p.glow(x + dir * long * 0.55, y - 9, 16, 0.5); }
  };
  for (const y of [154, 188, 300]) { const h = halfTrack(y) * 1.5 + 3; arm(LINE - h, y, 1, h - 1); arm(LINE + h, y, -1, h - 1); }
  p.rect(679, 80, 2, 56, 0.85); p.rect(677, 80, 6, 2, 0.98);
  limb(p, 680, 86, 666, down ? 94 : 86, 3, 0.96); p.disc(686, 87, 2.2, down ? 1 : 0.5); if (dark > 0.2) p.glow(686, 87, 12, 0.4);
}
/** The station: a footbridge over the line with the name on it, and a platform each side. It's kept clear of the train, which goes underneath. */
export const BRIDGE = [590, 176, 100, 66];
export function station(p, base, dark, glow) {
  const deck = base - 62;
  for (const x of [592, 680]) { p.rect(x, deck - 24, 8, base - deck + 24, (c, r) => ((r - c + 900) % 9 < 1 ? 0.35 : 0.62)); p.rect(x - 2, deck - 28, 12, 4, 0.9); }
  p.rect(590, deck, 100, 5, 0.86); p.rect(590, deck + 5, 100, 2, 0.1);
  for (let i = 0; i < 13; i += 1) limb(p, 594 + i * 7.6, deck, 594 + (i + (i & 1 ? -1 : 1)) * 7.6, deck - 11, 1, 0.8);
  p.rect(590, deck - 12, 100, 2, 0.9);
  const name = (q) => { q.rect(613, deck - 25, 54, 13, 0.97); q.rect(614, deck - 24, 52, 11, 0.05); write(q, 640.5 - wideOf("STATION", 1, 1) / 2, deck - 22, "STATION", 0.98, 1, 1); };
  name(p);
  for (const [x, w] of [[588, 23], [669, 23]]) {
    p.rect(x, base - 12, w, 12, (c, r) => (r < base - 10 ? 0.96 : r % 4 === 0 ? 0.34 : 0.46));
    p.rect(x + 7, base - 20, 11, 2, 0.8); p.rect(x + 7, base - 18, 2, 6, 0.6); p.rect(x + 16, base - 18, 2, 6, 0.6); p.rect(x + 7, base - 26, 11, 2, 0.8);
  }
  for (const k of [595, 683]) lampOn(glow, dark, (q) => { q.rect(k - 1, deck + 10, 4, 5, 1); q.glow(k + 1, deck + 14, 24, 0.4); });
  lampOn(glow, dark, name);
}
/** A train, coming at you. `t` runs 0 to 1, from the hills to past the bottom of the picture. */
export function train(p, t, dark) {
  const at = 76 + t ** 1.7 * 330; // where its wheels are
  const back = 72 + Math.max(0, t - 0.3) ** 1.7 * 330;
  const [u, v] = [halfTrack(at) / 25, halfTrack(back) / 25];
  const left = (s) => LINE - 25 * s, tall = 58;
  p.shape([[left(u), at - tall * u], [left(v), back - tall * v], [LINE + 25 * v, back - tall * v], [LINE + 25 * u, at - tall * u]], (c, r) => (r % 7 === 0 ? 0.2 : 0.42)); // the roofs behind
  p.rect(left(u), at - tall * u, 50 * u, tall * u, 0.16);
  p.rect(left(u), at - tall * u, 50 * u, Math.max(1, 3 * u), 0.8);
  p.disc(LINE, at - 34 * u, 20 * u, 0.5); p.disc(LINE, at - 34 * u, 17 * u, 0.24); p.disc(LINE, at - 34 * u, 6 * u, 0.7);
  p.rect(LINE - 6 * u, at - (tall + 9) * u, 12 * u, 12 * u, 0.12);
  p.rect(left(u), at - 13 * u, 50 * u, 5 * u, 0.9);
  for (const s of [-1, 1]) { p.disc(LINE + s * 17 * u, at - 10.5 * u, 4 * u, 0.4); p.disc(LINE + s * 17 * u, at - 21 * u, 3.4 * u, 1); p.glow(LINE + s * 17 * u, at - 21 * u, 20 * u + 4, 0.3 + dark * 0.4); }
  for (let i = 0; i < 5; i += 1) p.glow(LINE + Math.sin(i * 2 + t * 9) * 7 * u, at - (tall + 14 + i * 9) * u, (9 + i * 3) * u, 0.5 - i * 0.07);
}

/** Behind whoever's there, in the panel: the four new places and the station. `air` is how light it is outside. */
export const ROAD_PLACES = {
  crossing: (p, W, H, air) => {
    p.rect(0, 0, W, H, (x, y) => (y < 58 ? air : 0.32 + speck(x, y) * 0.1)); p.shape([[0, 58], [50, 40], [110, 52], [170, 38], [W, 56], [W, 60], [0, 60]], 0.2);
    for (const x of [20, 34, 188, 202]) limb(p, x < 100 ? 78 : 136, 50, x < 100 ? x - 20 : x + 20, H, 2.4, 0.8);
    p.rect(0, 74, W, 12, (x) => (((x / 14) | 0) & 1 ? 0.12 : 0.98)); p.rect(8, 66, 8, 60, 0.85); p.disc(44, 80, 9, 0.98); p.disc(44, 80, 6, 0.4);
  },
  office: (p, W, H) => {
    p.rect(0, 0, W, H, (x, y) => (0.36 + speck(x >> 3, y >> 3) * 0.03) * (0.7 + 0.5 * Math.exp(-(((x - 124) / 80) ** 2))));
    for (const from of [10, 168]) { p.rect(from - 3, 12, 50, 68, 0.14); for (let r = 0; r < 5; r += 1) for (let i = 0; i < 5; i += 1) { p.disc(from + 4 + i * 9, 19 + r * 13, 2.6, 0.96); p.disc(from + 4 + i * 9, 19 + r * 13, 1, 0.1); p.rect(from + 3.5 + i * 9, 21 + r * 13, 1.5, 7, 0.86); p.rect(from + 5 + i * 9, 25 + r * 13, 2, 1.5, 0.86); } }
  },
  notice: (p, W, H, air) => {
    p.rect(0, 0, W, H, (x, y) => (y < 50 ? air : 0.3 + speck(x, y) * 0.1)); p.rect(2, 10, 78, 84, 0.1); p.rect(6, 14, 70, 76, 0.42);
    [[10, 18, 26, 30], [42, 20, 28, 20], [12, 54, 22, 28], [40, 46, 30, 36]].forEach(([x, y, w, h], i) => { p.rect(x, y, w, h, i & 1 ? 0.8 : 0.98); for (let r = 6; r < h - 3; r += 4) p.rect(x + 3, y + r, w - 6 - (r % 3) * 4, 1, 0.35); p.disc(x + w / 2, y + 2, 1.5, 0.05); });
  },
  market: (p, W, H, air) => {
    p.rect(0, 0, W, H, (x, y) => (y < 60 ? air : 0.34)); for (let x = 0; x < W; x += 1) p.rect(x, 0, 1, 20 + Math.abs(((x + 8) % 16) - 8) * 0.5, ((x / 16) | 0) & 1 ? 0.97 : 0.14);
    p.rect(8, 0, 4, H, 0.6); p.rect(212, 0, 4, H, 0.6);
  },
  station: (p, W, H, air) => {
    p.rect(0, 0, W, H, (x, y) => (y < 14 ? (x % 10 < 5 ? 0.9 : 0.3) : 0.4)); for (const x of [2, 156]) { p.rect(x, 26, 66, 60, 0.2); p.rect(x + 5, 34, 24, 26, air); p.rect(x + 36, 34, 24, 26, air); p.rect(x, 66, 66, 4, 0.9); p.disc(x + 17, 52, 6, 0.3); p.disc(x + 48, 53, 6, 0.36); }
  },
};
/** On the counter, or in front, once whoever it is has been drawn. */
export const ROAD_BEFORE = {
  office: (p, W, H, top) => { p.rect(0, top, W, H, 0.24); p.rect(0, top, W, 4, 0.8); p.rect(20, top - 8, 34, 8, 0.96); p.rect(24, top - 6, 24, 1, 0.3); p.rect(24, top - 3, 18, 1, 0.3); limb(p, 178, top - 4, 200, top - 4, 2, 0.95); p.disc(176, top - 5, 4, 0.95); p.disc(176, top - 5, 1.6, 0.2); },
  market: (p, W, H, top) => { p.rect(0, top, W, H, (x) => (x % 12 < 1 ? 0.3 : 0.56)); p.rect(0, top, W, 3, 0.92); for (let i = 0; i < 16; i += 1) if (i < 5 || i > 10) p.disc(8 + i * 14, top - 5, 6, 0.5 + (i % 3) * 0.2); },
};
