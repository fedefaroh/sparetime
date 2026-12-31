// Where the person in Sparetime Chat sits: a porch, a lighthouse, a night train or a kitchen, in the light of your own hour,
// with a lamp that can be pressed. No React.
import { Light } from "./night-drive-light.js";
import { seeded } from "./pixel-buffer.js";

const { sin, cos, max, min, round, floor, abs, PI } = Math, INK = 0.04;
export const PLACES = [["porch", "The porch"], ["lighthouse", "Lighthouse"], ["train", "Night train"], ["kitchen", "The kitchen"]];
const SKY = { morning: 0.7, day: 0.84, evening: 0.36, night: 0.12 }, ROOM = { morning: 1, day: 1.05, evening: 0.72, night: 0.55 };
export const isDark = (part) => part === "evening" || part === "night";

/** The place, `w` by `h`. `back` paints what's behind them, and `front` the table: { t, lamp, still }. `lamp` is where the lamp is. */
export function createPlace(id, w, h, part) {
  const k = max(0.42, min(2, h / 150)), sky = SKY[part], amb = ROOM[part], dark = isDark(part), table = round(h * 0.86), random = seeded(id.length * 31 + 5), v = (n) => n * amb, bases = {};
  const stars = Array.from({ length: dark ? round((w * h) / 420) : 0 }, () => [random() * w, random() * h * 0.6, 0.25 + random() * 0.6, random() * 9]), drops = Array.from({ length: 5 }, () => random() * 9);
  const hills = (l, x0, x1, y, seed) => { for (let i = 0; i < 3; i += 1) for (let x = x0; x < x1; x += 1) { const top = y + i * 9 * k + sin(x / ((31 - i * 6) * k) + seed + i * 2) * 5 * k; l.rect(x, top, 1, h - top, sky * (0.72 - i * 0.2) + 0.02); } };
  const mast = (l, x, y, high) => { for (let j = 0; j < high; j += 1) { const half = (j / high) * 5 * k; l.set(x - half, y + j, sky * 0.4 + 0.12); l.set(x + half, y + j, sky * 0.4 + 0.12); if (j % round(6 * k) === 0) l.rect(x - half, y + j, half * 2, 1, sky * 0.4 + 0.12); } };
  const crescent = (l, x, y, r) => { for (let j = floor(y - r); j <= y + r; j += 1) for (let i = floor(x - r); i <= x + r; i += 1) if ((i - x) ** 2 + (j - y) ** 2 < r * r && (i - x - r * 0.5) ** 2 + (j - y + r * 0.34) ** 2 > (r * 0.86) ** 2) l.set(i, j, 0.93); };
  const boards = (l, x, y, a, b, tone, step, up = false) => l.rect(x, y, a, b, (i, j) => { const at = up ? i - x : j - y, n = floor(at / step); return at % step < 1 ? tone - 0.13 * amb : tone + ((n * 7) % 5) * 0.012 * amb + ((i * 3 + j * 7 + n * 11) % 19 === 0 ? -0.04 : 0); });
  const lampAt = { porch: [w * 0.84, h * 0.27], lighthouse: [w * 0.13, h * 0.52], train: [w * 0.12, h * 0.63], kitchen: [w * 0.82, h * 0.2] }[id], [lx, ly] = lampAt.map(round);
  const shade = (l, x, y, a, on) => { l.shape([[x - a * 0.55, y - a], [x + a * 0.55, y - a], [x + a, y], [x - a, y]], on ? 0.95 : v(0.6)); l.line(x - a * 0.55, y - a, x + a * 0.55, y - a, INK); l.line(x - a, y, x + a, y, INK); l.line(x - a * 0.55, y - a, x - a, y, INK); l.line(x + a * 0.55, y - a, x + a, y, INK); };
  const make = {
    porch(l, on) {
      l.rect(0, 0, w, h, (_, y) => sky + (y / h) * 0.12); hills(l, 0, w, h * 0.5, 1); mast(l, round(w * 0.2), h * 0.47, h * 0.1);
      for (const [x, y] of [[0.09, 0.64], [0.31, 0.6], [0.66, 0.62], [0.93, 0.66]]) { const [a, b] = [w * x, h * y]; l.rect(a - 5 * k, b, 10 * k, 7 * k, sky * 0.3 + 0.03); l.shape([[a - 7 * k, b], [a + 7 * k, b], [a, b - 5 * k]], sky * 0.22 + 0.03); if (dark) l.rect(a - 2 * k, b + 2 * k, 2 * k, 2 * k, 0.94); }
      const rail = round(h * 0.68); for (let x = 4 * k; x < w; x += 13 * k) { l.rect(x, rail, 4 * k, h - rail, v(0.66)); l.rect(x, rail, 1, h - rail, v(0.84)); l.rect(x + 4 * k, rail, 1, h - rail, INK); } l.rect(0, rail - 5 * k, w, 5 * k, v(0.8)); l.rect(0, rail - 5 * k, w, 1, v(0.98)); l.rect(0, rail, w, 1, INK);
      for (const x of [0, w - 9 * k]) { boards(l, x, 0, 9 * k, h, v(0.7), 9 * k, true); l.rect(x ? x - 1 : 9 * k, 0, 1, h, INK); } boards(l, 0, 0, w, 11 * k, v(0.6), 5 * k); l.rect(0, 11 * k, w, 1, INK);
      l.rect(lx, 11 * k, 1, ly - 11 * k - 9 * k, INK); if (on) l.glow(lx, ly, 62 * k, 0.5); l.rect(lx - 5 * k, ly - 9 * k, 10 * k, 2 * k, INK); l.rect(lx - 4 * k, ly - 7 * k, 8 * k, 12 * k, on ? 0.97 : sky * 0.5 + 0.2); l.rect(lx - 4 * k, ly - 7 * k, 1, 12 * k, INK); l.rect(lx + 4 * k - 1, ly - 7 * k, 1, 12 * k, INK); l.rect(lx - 5 * k, ly + 5 * k, 10 * k, 2 * k, INK);
    },
    lighthouse(l, on) {
      l.rect(0, 0, w, h, (_, y) => sky + (y / h) * 0.1); const sea = round(h * 0.58); l.rect(0, sea, w, h - sea, (_, y) => sky * 0.5 + 0.04 + ((y - sea) / h) * 0.08); l.rect(0, sea, w, 1, sky * 0.8 + 0.16);
      l.shape([[w * 0.72, sea], [w, sea - 13 * k], [w, sea]], sky * 0.34 + 0.02); const sill = round(h * 0.74); boards(l, 0, sill, w, h - sill, v(0.62), 11 * k, true); l.rect(0, sill - 4 * k, w, 4 * k, v(0.84)); l.rect(0, sill - 4 * k, w, 1, v(1)); l.rect(0, sill, w, 1, INK);
      for (const x of [0.02, 0.27, 0.73, 0.98]) { const a = round(w * x - 3 * k); l.rect(a - 1, 0, 6 * k + 2, sill - 4 * k, INK); l.rect(a, 0, 6 * k, sill - 4 * k, v(0.74)); l.rect(a, 0, 1, sill - 4 * k, v(0.95)); } l.rect(0, 0, w, 9 * k, v(0.56)); l.rect(0, 9 * k, w, 1, INK); for (let x = 5; x < w; x += 16 * k) l.disc(x, 4 * k, 1.2 * k, v(0.85));
      if (on) l.glow(lx, ly, 56 * k, 0.46); l.rect(lx - 1.5 * k, ly, 3 * k, sill - 4 * k - ly, INK); l.rect(lx - 6 * k, sill - 6 * k, 12 * k, 2 * k, INK); shade(l, lx, ly, 10 * k, on);
      const [x, y] = [w * 0.88, sill - 4 * k]; l.rect(x - 9 * k, y - 5 * k, 18 * k, 5 * k, v(0.4)); l.rect(x - 7 * k, y - 9 * k, 15 * k, 4 * k, v(0.75)); l.rect(x - 9 * k, y - 5 * k, 18 * k, 1, INK); l.rect(x - 7 * k, y - 9 * k, 15 * k, 1, INK);
    },
    train(l, on) {
      l.rect(0, 0, w, h, v(0.5)); boards(l, 0, 0, w, h, v(0.5), 26 * k, true); const [x0, x1, y0, y1] = view; l.rect(x0 - 5 * k, y0 - 5 * k, x1 - x0 + 10 * k, y1 - y0 + 10 * k, INK); l.rect(x0 - 4 * k, y0 - 4 * k, x1 - x0 + 8 * k, y1 - y0 + 8 * k, v(0.78)); l.rect(x0 - 4 * k, y0 - 4 * k, x1 - x0 + 8 * k, 1, v(1));
      l.rect(0, 0, w, 10 * k, v(0.34)); l.rect(0, 10 * k, w, 1, INK); for (let x = 3 * k; x < w; x += 6 * k) l.rect(x, 4 * k, 1, 4 * k, v(0.62));
      // The seat behind them, buttoned, with a cloth over the top.
      const [a, b, top] = [w / 2 - 47 * k, w / 2 + 47 * k, h * 0.42]; l.shape([[a + 7, top], [b - 7, top], [b, top + 9], [b, h], [a, h], [a, top + 9]], (x, y) => (x < a + 1 || x > b - 2 || y < top + 1 ? INK : v(0.27) + (abs(((x - a) % (15 * k)) - 7.5 * k) + abs(((y - top) % (15 * k)) - 7.5 * k) < 1.6 ? 0.2 * amb : 0) + (((x - a) + (y - top)) % (15 * k) < 1 ? -0.07 : 0))); l.rect(w / 2 - 25 * k, top, 50 * k, 12 * k, v(0.9)); for (let x = -25; x < 25; x += 3) l.rect(w / 2 + x * k, top + 12 * k, 1.6 * k, 2, v(0.9));
      if (on) l.glow(lx, ly, 52 * k, 0.5); l.rect(lx - 1, ly, 2, table - ly, INK); shade(l, lx, ly, 9 * k, on);
    },
    kitchen(l, on) {
      l.rect(0, 0, w, h, (x, y) => (y > h * 0.44 && (floor(x % (11 * k)) === 0 || floor((y - h * 0.44) % (11 * k)) === 0) ? v(0.6) : v(0.76) + (((floor(x / (11 * k)) * 5 + floor(y / (11 * k)) * 3) % 7) * 0.005))); const [x0, x1, y0, y1] = view;
      l.rect(x0 - 5 * k, y0 - 5 * k, x1 - x0 + 10 * k, y1 - y0 + 10 * k, INK); l.rect(x0 - 4 * k, y0 - 4 * k, x1 - x0 + 8 * k, y1 - y0 + 8 * k, v(0.95)); const worktop = round(h * 0.68); l.rect(0, worktop, w, 5 * k, v(0.9)); l.rect(0, worktop, w, 1, INK); l.rect(0, worktop + 5 * k, w, 1, INK); boards(l, 0, worktop + 5 * k + 1, w, h, v(0.55), 30 * k, true);
      // A shelf of jars, the stove, and pans.
      const s = round(h * 0.4), from = w * 0.64; l.rect(from, s, w - from, 3 * k, v(0.5)); l.rect(from, s - 1, w - from, 1, INK); l.rect(from, s + 3 * k, w - from, 1, INK); for (let i = 0, x = from + 4 * k; x < w - 10 * k; i += 1, x += (i % 2 ? 11 : 13) * k) { const [a, b] = [(i % 2 ? 7 : 9) * k, (i % 3 ? 11 : 15) * k]; l.rect(x - 1, s - b - 1, a + 2, b, INK); l.rect(x, s - b, a, b - 1, v([0.9, 0.42, 0.68, 0.3][i % 4])); l.rect(x, s - b, a, 2 * k, v(0.2)); l.rect(x + 1, s - b + 4 * k, 1, b - 6 * k, v(1)); }
      const [x, y] = kettle; l.rect(x - 15 * k, worktop - 3 * k, 30 * k, 3 * k, INK); l.shape([[x - 9 * k, y + 13 * k], [x + 9 * k, y + 13 * k], [x + 6 * k, y], [x - 6 * k, y]], (a) => v(a < x - 3 * k ? 0.8 : 0.5)); l.line(x - 9 * k, y + 13 * k, x - 6 * k, y, INK); l.line(x + 9 * k, y + 13 * k, x + 6 * k, y, INK); l.rect(x - 6 * k, y - 1, 12 * k, 1, INK); l.disc(x, y - 2 * k, 1.5 * k, INK); for (let i = 0; i < 5 * k; i += 1) l.rect(x + 8 * k + i, y + 7 * k - i, 2, 2, INK); for (let i = -7; i <= 7; i += 1) l.set(x + i * k, y - 4 * k - cos((i / 7) * PI * 0.5) * 6 * k, INK);
      l.rect(lx, 0, 1, ly - 9 * k, INK); if (on) l.glow(lx, ly, 66 * k, 0.42); shade(l, lx, ly, 13 * k, on);
    },
  };
  const view = id === "train" ? [round(w * 0.05), round(w * 0.95), round(h * 0.13), round(h * 0.56)] : [round(w * 0.07), round(w * 0.31), round(h * 0.13), round(h * 0.44)], kettle = [round(w * 0.17), round(h * 0.68 - 17 * k)];
  const inView = (l, x, y, value) => { if (x >= view[0] && x < view[1] && y >= view[2] && y < view[3]) l.set(x, y, value); };
  return {
    table, lamp: { x: lx - 14 * k, y: ly - 16 * k, w: 28 * k, h: 30 * k }, dark,
    back(l, { t = 0, lamp = dark, still = false }) {
      const at = still ? 3 : t, on = lamp && true; if (!bases[on]) { bases[on] = new Light(w, h); make[id](bases[on], on); } const base = bases[on]; l.level.set(base.level);
      const star = (keep) => { for (const [x, y, a, s] of stars) if (keep(x, y)) l.set(x, y, a * (0.7 + 0.3 * sin(at * 1.6 + s))); };
      if (id === "porch") { star((x, y) => y > 12 * k && y < h * 0.42 && x > 10 * k && x < w - 10 * k && abs(x - lx) > 7 * k); if (dark) { crescent(l, w * 0.22, h * 0.24, 6.5 * k); if (sin(at * 2.4) > 0) l.disc(w * 0.2, h * 0.47, max(1, k), 0.98); if (on) for (const [i, a] of drops.slice(0, 3).entries()) { const e = at * (1.3 + i * 0.4) + a; l.rect(lx + cos(e) * (11 + i * 4) * k, ly + sin(e * 1.7) * 8 * k, 2, sin(at * 22 + i) > 0 ? 2 : 1, 0.92); } } else for (const i of [0, 1]) { const x = ((at * 5 + i * 70) % (w + 60)) - 30, y = h * (0.18 + i * 0.09); for (const [a, b, r] of [[0, 0, 6], [8, 1, 5], [-8, 2, 4]]) l.disc(x + a * k, y + b * k, r * k, min(0.98, sky + 0.14)); boardsOver(l, base); } }
      if (id === "lighthouse") {
        const sea = round(h * 0.58), sill = round(h * 0.7) ; star((x, y) => y > 10 * k && y < sea - 2 && base.level[floor(y) * w + floor(x)] < sky + 0.12);
        if (dark) { const e = at * 0.7, a = cos(e), x0 = w * 0.5, y0 = -10 * k; if (sin(e) > -0.5) for (let y = floor(10 * k); y < sea; y += 1) { const [mid, half] = [x0 + a * (y - y0) * 3.2, 3 + (y - y0) * 0.24]; for (let x = floor(mid - half); x < mid + half; x += 1) if (x >= 0 && x < w && base.level[y * w + x] < sky + 0.12) l.add(x, y, 0.13); } }
        for (let i = 0; i < 26 * k; i += 1) { const y = sea + 2 + ((i * 7) % max(3, sill - sea - 2)), x = ((i * 53 + at * (4 + (i % 5))) % (w + 20)) - 10; for (let j = 0; j < 4 + (i % 4); j += 1) if (base.level[y * w + floor(x + j)] < sky * 0.5 + 0.13) l.set(x + j, y, sky * 0.7 + 0.2); }
        const bx = ((at * 2.4 + w * 0.4) % (w + 40)) - 20, by = sea - 1 + sin(at * 1.2) * 0.8; if (base.level[floor(sea - 3) * w + max(0, min(w - 1, floor(bx)))] < sky + 0.14) { l.shape([[bx - 9 * k, by - 2 * k], [bx + 9 * k, by - 2 * k], [bx + 6 * k, by + 3 * k], [bx - 6 * k, by + 3 * k]], 0.06); l.rect(bx, by - 9 * k, 1, 8 * k, 0.06); if (dark) l.disc(bx, by - 9 * k, k, 0.98); }
      }
      if (id === "train") {
        const [x0, x1, y0, y1] = view, go = at * 34 * k; for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if (base.level[y * w + x] === base.level[y0 * w + x0] || y < h * 0.42 || abs(x - w / 2) > 47 * k) l.level[y * w + x] = sky + ((y - y0) / (y1 - y0)) * 0.1;
        for (const [x, y, a] of stars) inView(l, x, y0 + (y / h) * (y1 - y0) * 0.9, a); if (dark) for (let j = -5; j <= 5; j += 1) for (let i = -5; i <= 5; i += 1) if (i * i + j * j < 26) inView(l, round(w * 0.74 + i * k), round(y0 + 12 * k + j * k), 0.92);
        for (let x = x0; x < x1; x += 1) { const far = y0 + (y1 - y0) * (0.62 + 0.12 * sin((x + go * 0.12) / (38 * k))), near = y0 + (y1 - y0) * (0.83 + 0.06 * sin((x + go * 0.5) / (23 * k))); for (let y = floor(far); y < y1; y += 1) inView(l, x, y, y > near ? sky * 0.22 + 0.02 : sky * 0.55 + 0.02); }
        for (let i = 0; i < 9; i += 1) { const x = x1 + 30 - ((go * 0.5 + i * 47 * k) % (x1 - x0 + 60)), y = y0 + (y1 - y0) * 0.86, tall = (9 + (i % 3) * 5) * k; if (i % 3 === 1) { for (let b = 0; b < 7 * k; b += 1) for (let a = 0; a < 11 * k; a += 1) inView(l, floor(x + a), floor(y - b), dark && b > 2 * k && b < 5 * k && a > 3 * k && a < 6 * k ? 0.95 : 0.06 + sky * 0.2); } else for (let b = 0; b < tall; b += 1) for (let a = -(1 - b / tall) * 4 * k; a < (1 - b / tall) * 4 * k; a += 1) inView(l, floor(x + a), floor(y - b), 0.03 + sky * 0.12); }
        const post = x1 + 20 - ((go * 2.6) % (x1 * 2.4)); for (let y = y0; y < y1; y += 1) for (let a = 0; a < 3 * k; a += 1) inView(l, floor(post + a), y, 0.04);
        for (let y = floor(h * 0.42); y < y1; y += 1) for (let x = max(x0, floor(w / 2 - 47 * k)); x < min(x1, w / 2 + 47 * k); x += 1) l.level[y * w + x] = base.level[y * w + x]; if (on) l.glow(lx, ly, 30 * k, 0.12);
        const swing = sin(at * 2.1) * 2.5 * k; for (const x of [0.33, 0.67]) { l.line(w * x, 10 * k, w * x + swing, 21 * k, INK); for (let e = 0; e < 14; e += 1) l.disc(w * x + swing + cos(e * 0.45) * 4 * k, 25 * k + sin(e * 0.45) * 4 * k, 0.6, INK); }
      }
      if (id === "kitchen") {
        const [x0, x1, y0, y1] = view; for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const hill = y0 + (y1 - y0) * (0.68 + 0.08 * sin(x / (9 * k))); l.set(x, y, y > hill ? sky * 0.45 + 0.02 : sky + 0.05); } for (const [x, y, a, s] of stars) inView(l, x0 + (x / w) * (x1 - x0), y0 + (y / h) * (y1 - y0), a * (0.7 + 0.3 * sin(at + s)));
        if (dark && at % 1.4 < 0.7) inView(l, round(x0 + (x1 - x0) * 0.7), round(y0 + (y1 - y0) * 0.34), 0.98); l.rect((x0 + x1) / 2 - 1, y0, 2 * k, y1 - y0, v(0.95)); l.rect(x0, (y0 + y1) / 2, x1 - x0, 2 * k, v(0.95));
        if (!still) for (let i = 0; i < 9; i += 1) { const e = (at * 0.5 + i / 9) % 1, [x, y] = kettle; l.disc(x + 14 * k + sin(e * 7 + i) * 3 * k + e * 3 * k, y + 1 - e * 30 * k, (0.8 + e * 2.4) * k, v(0.86) + (1 - e) * 0.12); }
      }
      function boardsOver(out, from) { for (let y = 0; y < 12 * k; y += 1) for (let x = 0; x < w; x += 1) out.level[y * w + x] = from.level[y * w + x]; for (const x0 of [0, floor(w - 9 * k - 1)]) for (let y = 0; y < h; y += 1) for (let x = x0; x < x0 + 9 * k + 1 && x < w; x += 1) out.level[y * w + x] = from.level[y * w + x]; for (let y = floor(ly - 10 * k); y < ly + 8 * k; y += 1) for (let x = floor(lx - 6 * k); x < lx + 6 * k; x += 1) if (from.level[y * w + x] !== undefined) out.level[y * w + x] = from.level[y * w + x]; }
    },
    front(l, { lamp = dark }) {
      const tone = v(lamp && dark ? 0.8 : 0.64); l.rect(0, table - 1, w, 1, INK); boards(l, 0, table, w, h - table, tone, max(4, (h - table) / 3)); l.rect(0, table, w, 1, min(0.98, tone + 0.2));
      const x = w * 0.2, y = table + 2; l.shape([[x - 13 * k, y + 5 * k], [x - 9 * k, y], [x + 12 * k, y], [x + 9 * k, y + 5 * k]], v(0.34)); l.rect(x - 13 * k, y + 5 * k, 22 * k, 3 * k, v(0.95)); l.rect(x - 13 * k, y + 8 * k, 22 * k, 1, INK); l.line(x - 13 * k, y + 5 * k, x - 9 * k, y, INK); // the book
    },
  };
}
