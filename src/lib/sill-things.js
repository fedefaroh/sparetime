// What's kept on Windowsill's shelf: the can, the snips, the turning stand, the basket, the trowel, the seed tin and the book,
// each drawn to fill a place `w` by `h`; and the seed packets out of the tin. No React.
import { INKS, growPlant, outlined } from "./sill-plants.js";

const { max, min, round, PI, sin, cos, abs } = Math, INK = 0.03;
/** Drawing in a box 40 across and 32 up, however big the place is, standing on its bottom edge. */
function kit(p, w, h, turn = 0, about = [20, 16]) {
  const k = min(w / 42, h / 33), ox = w / 2, oy = h - 1.5 * k, [c, s] = [cos(turn), sin(turn)];
  const at = (a, b) => { const [x, y] = [a - about[0], b - about[1]]; return [ox + (about[0] - 20 + x * c - y * s) * k, oy - (about[1] + x * s + y * c) * k]; };
  return { k, at, shape: (points, v) => p.shape(points.map((one) => at(...one)), v), line: (a, b, c2, d, v, wide = 1) => { const [x0, y0] = at(a, b), [x1, y1] = at(c2, d), n = max(1, round(wide * k)); for (let i = 0; i < n; i += 1) { const o = i - (n - 1) / 2; if (abs(x1 - x0) > abs(y1 - y0)) p.line(x0, y0 + o, x1, y1 + o, v); else p.line(x0 + o, y0, x1 + o, y1, v); } }, disc: (a, b, r, v) => p.disc(...at(a, b), max(0.5, r * k), v), ring(a, b, r, v, wide = 1.4) { for (let i = 0; i < 48; i += 1) { const e = (i / 48) * PI * 2; p.disc(...at(a + cos(e) * r, b + sin(e) * r), max(0.45, (wide * k) / 2), v); } } };
}
const sheen = (p, x0, x1, base, glint = 0.3) => (x) => { const u = (x - x0) / max(1, x1 - x0); return base + glint * Math.exp(-(((u - 0.3) / 0.13) ** 2)) - 0.22 * max(0, u - 0.55); };

const TOOL = {
  water(p, w, h, { tip = 0 }) {
    const { at, shape, line, disc, ring } = kit(p, w, h, tip * 0.62, [24, 14]), [l] = at(13, 0), [r] = at(33, 0), v = sheen(p, l, r, 0.44);
    ring(34, 14, 7.5, INK, 3.4); ring(34, 14, 7.5, 0.5, 1.4); for (const [wide, tone] of [[4.6, INK], [2.6, 0.5]]) line(14, 8, 3, 23, tone, wide); shape([[-1, 21], [5, 27], [7, 24], [1.6, 18.6]], INK); shape([[0.6, 21.6], [4.8, 25.6], [5.8, 24], [1.9, 20.2]], 0.7);
    shape([[11, 1], [33, 1], [32, 21], [13, 21]], INK); shape([[12.2, 2.2], [31.8, 2.2], [30.9, 20], [14, 20]], v); line(13.6, 16.5, 31, 16.5, 0.2); line(12.8, 5.5, 31.6, 5.5, 0.2); shape([[13, 20], [32, 20], [27, 24], [15, 24]], INK); shape([[15, 20.6], [22, 20.6], [22, 23], [16.4, 23]], 0.6); disc(28, 11, 0.6, 0.85);
  },
  pick(p, w, h, { shut = false }) {
    const { shape, line, disc, ring } = kit(p, w, h), o = shut ? 0.8 : 4.6; for (const s of [-1, 1]) { ring(20 + s * 7, 7, 5, INK, 4); ring(20 + s * 7, 7, 5, 0.36, 2); line(20 + s * 4.4, 11, 20, 16, INK, 3.6); line(20 + s * 4.4, 11, 20, 16, 0.36, 1.8); }
    for (const s of [1, -1]) { shape([[20 - s * 1.8, 14], [20 + s * 1.8, 16], [20 + s * (o + 1.4), 30], [20 + s * (o - 1.6), 28]], INK); shape([[20 - s * 0.8, 15.6], [20 + s * 0.8, 16.8], [20 + s * (o + 0.6), 28.6], [20 + s * (o - 0.7), 27]], s > 0 ? 0.88 : 0.66); } disc(20, 16, 1.8, INK); disc(20, 16, 0.9, 0.9);
  },
  turn(p, w, h) {
    // A little round stand with a pot's worth of arrow over it.
    const { at, shape, line } = kit(p, w, h); shape([[6, 5], [34, 5], [31, 0], [9, 0]], INK); shape([[8, 4], [32, 4], [30, 1.2], [10, 1.2]], 0.42); line(6, 6, 34, 6, INK, 3); line(7, 6.4, 33, 6.4, 0.8, 1); shape([[13, 21], [27, 21], [24.6, 8], [15.4, 8]], INK); const [l] = at(14, 0), [r] = at(26, 0); shape([[14.2, 17], [25.8, 17], [24, 9], [16, 9]], sheen(p, l, r, 0.5)); shape([[12, 21.6], [28, 21.6], [28, 17], [12, 17]], INK); shape([[13, 20.8], [27, 20.8], [27, 18], [13, 18]], sheen(p, l, r, 0.6));
    for (const [tone, wide] of [[INK, 3.6], [0.95, 1.5]]) { for (let i = 0; i < 30; i += 1) { const e = PI * 1.12 - (i / 29) * PI * 1.1; p.disc(...at(20 + cos(e) * 13, 23.5 + sin(e) * 5.6), max(0.5, (wide * min(w / 42, h / 33)) / 2), tone); } shape(tone === INK ? [[27.4, 25], [38, 25], [33, 17]] : [[29.6, 23.8], [36, 23.8], [33, 18.8]], tone); }
  },
  give(p, w, h) {
    const { at, shape, line, ring } = kit(p, w, h); for (const [v, wide] of [[INK, 3.4], [0.6, 1.5]]) for (let i = 0; i < 40; i += 1) { const e = (i / 39) * PI; p.disc(...at(20 + cos(e) * 13, 13 + sin(e) * 15), max(0.5, (wide * min(w / 42, h / 33)) / 2), v); }
    shape([[4, 15], [36, 15], [32, 0], [8, 0]], INK); shape([[5.6, 13], [34.4, 13], [31, 1.2], [9, 1.2]], (x, y) => { const s = min(w / 42, h / 33) * 2.4, a = Math.floor(x / s), b = Math.floor(y / (s * 0.8)); return (a + b) % 2 ? 0.62 : 0.34; }); line(4, 14.4, 36, 14.4, INK, 3.6); line(5, 14.8, 35, 14.8, 0.78, 1.6);
    shape([[20, 14], [13, 18], [12, 11]], INK); shape([[20, 14], [27, 18], [28, 11]], INK); shape([[19, 14], [14, 16.6], [13.4, 12.4]], 0.97); shape([[21, 14], [26, 16.6], [26.6, 12.4]], 0.97); ring(20, 14, 1.2, INK, 2.2);
  },
  dig(p, w, h) {
    const { at, shape, line } = kit(p, w, h, 0.5, [20, 15]); line(20, 14, 20, 21, INK, 3); line(20, 14, 20, 21, 0.7, 1.2); shape([[17.4, 20], [22.6, 20], [23, 31], [17, 31]], INK); const [l] = at(17, 26), [r] = at(23, 26); shape([[18.3, 21], [21.7, 21], [22, 30], [18, 30]], sheen(p, l, r, 0.46, 0.4)); shape([[14, 14], [26, 14], [25.6, 5], [20, -3], [14.4, 5]], INK); shape([[15.3, 13], [20, 13], [20, -1], [15.6, 5.4]], 0.86); shape([[20, 13], [24.7, 13], [24.4, 5.4], [20, -1]], 0.54);
  },
  seeds(p, w, h) {
    const { at, shape, line } = kit(p, w, h), [l] = at(5, 0), [r] = at(35, 0); for (const [a, b, v] of [[9, 29, 0.9], [16, 31, 0.7], [23, 30, 0.97], [30, 28, 0.8]]) { shape([[a - 4, b], [a + 4, b], [a + 4, 10], [a - 4, 10]], INK); shape([[a - 2.9, b - 1.2], [a + 2.9, b - 1.2], [a + 2.9, 10], [a - 2.9, 10]], v); line(a, b - 8, a, b - 4, 0.24, 1); shape([[a, b - 6], [a + 2, b - 4], [a + 2.2, b - 5.6]], 0.24); }
    shape([[3.5, 17], [36.5, 17], [36.5, 0], [3.5, 0]], INK); shape([[4.8, 15.6], [35.2, 15.6], [35.2, 1.2], [4.8, 1.2]], sheen(p, l, r, 0.5)); line(4.8, 13, 35.2, 13, 0.2); shape([[11, 11], [29, 11], [29, 3.6], [11, 3.6]], INK); shape([[12, 10], [28, 10], [28, 4.6], [12, 4.6]], 0.94); line(14, 7.4, 26, 7.4, 0.3, 1);
  },
  book(p, w, h) {
    const { shape, line } = kit(p, w, h); shape([[7, 30], [31, 30], [33, 28], [33, 1], [31, 0], [7, 0]], INK); shape([[29, 28.6], [31.8, 27.6], [31.8, 2], [29, 1.4]], 0.92); for (const a of [29.8, 30.8]) line(a, 2, a, 28, 0.6); shape([[8.2, 28.8], [28.8, 28.8], [28.8, 1.2], [8.2, 1.2]], 0.3); shape([[8.2, 28.8], [11, 28.8], [11, 1.2], [8.2, 1.2]], 0.16); shape([[13.6, 25], [26, 25], [26, 6], [13.6, 6]], 0.88);
    line(19.8, 8, 19.8, 21, 0.24, 1); for (const [b, s] of [[11, 1], [13.6, -1], [16, 1], [18.4, -1]]) shape([[19.8, b], [19.8 + s * 4, b + 3.6], [19.8 + s * 3.6, b + 0.4]], 0.32); shape([[24, 0.6], [27, 0.6], [27, -1.4], [25.5, -0.4], [24, -1.4]], 0.97);
  },
};
export const drawTool = (p, w, h, id, how = {}) => TOOL[id](p, w, h, how);

/** A paper packet from the tin, with what's in it on the front. `up` is the one that's been picked out. */
export function drawPacket(p, w, h, kind, { up = false } = {}) {
  const top = up ? 1 : 5, wide = Math.min(w - 4, 44), x = round((w - wide) / 2), paper = up ? 0.98 : 0.84; p.rect(x - 1, top, wide + 2, h - top, INK); p.rect(x, top + 1, wide, h - top, (a, b) => paper - ((a * 7 + b * 13) % 29 === 0 ? 0.07 : 0)); p.rect(x, top + 1, wide, 4, up ? 0.3 : 0.24); for (let a = x; a < x + wide; a += 2) p.set(a, top + 5, 0.24);
  const tall = h - top - 7, k = Math.min((wide - 3) / 34, 1.3, tall / 23), high = { cress: 20, cactus: 27, fern: 40, geranium: 54, bean: 76, paperwhite: 70, sunflower: 79, moonflower: 66 }[kind] * k, foot = high > tall - 2 ? 2 + high : tall + 1, art = p.constructor ? new p.constructor(wide, tall) : p; art.level.fill(-1);
  growPlant(art, kind, wide / 2, foot, k, { along: 1, ink: INKS.paper, night: true }); outlined(art, INKS.paper.edge); art.level.forEach((v, i) => { if (v >= 0) p.set(x + (i % wide), top + 6 + Math.floor(i / wide), v); });
}
/** A drop, for a pot that could do with some. */
export function drawDrop(p) { const { width: w, height: h } = p, c = w / 2; p.shape([[c, 0], [w, h * 0.62], [w * 0.8, h], [w * 0.2, h], [0, h * 0.62]], 0.58); p.rect(Math.floor(w * 0.3), Math.floor(h * 0.6), 1, 2, 0.99); }
/** A page of the book: the plant pressed flat, held by two strips of paper, or only its outline where nothing's been pressed yet. */
export function drawPressed(p, w, h, kind, faint) {
  const high = { cress: 20, cactus: 27, fern: 40, geranium: 54, bean: 76, paperwhite: 70, sunflower: 79, moonflower: 66 }[kind], k = min((w - 6) / (kind === "fern" ? 46 : 42), (h - 12) / high, 4.4), art = new p.constructor(w, h), foot = round(h / 2 + (high * k) / 2), ink = INKS[faint ? "faint" : "paper"]; art.level.fill(-1);
  growPlant(art, kind, round(w / 2), foot, k, { along: 1, ink, night: true }); outlined(art, ink.edge); p.level.set(art.level); if (faint) for (let i = 0; i < p.level.length; i += 1) if (Math.abs(p.level[i] - ink.edge) > 0.001) p.level[i] = -1;
  if (!faint) for (const [y, turn] of [[foot - high * k * 0.24, 0.12], [foot - high * k * 0.62, -0.1]]) { const half = min(w / 2 - 4, 13 * k); for (const [grow, v] of [[1, 0.4], [0, 0.93]]) p.shape([[-half - grow, -2.4 * k ** 0.5 - grow], [half + grow, -2.4 * k ** 0.5 - grow], [half + grow, 2.4 * k ** 0.5 + grow], [-half - grow, 2.4 * k ** 0.5 + grow]].map(([a, b]) => [w / 2 + a * cos(turn) - b * sin(turn), y + a * sin(turn) + b * cos(turn)]), v); }
}
