// Windowsill's eight plants and five pots, seen close to: drawn as light, at any size, `k` pixels to a unit. A plant is worked out
// from how far along it is (0 to 1), how it leans to the window (-1 to 1) and how it's being moved. No React.
import { seeded } from "./pixel-buffer.js";

const { PI, sin, cos, max, min, round, hypot } = Math;
const between = (from, to, along) => max(0, min(1, (along - from) / (to - from)));
/** The grays of a plant: against the light, under the lamp, in the dark, and pressed on paper. */
export const INKS = {
  day: { hi: 0.52, mid: 0.36, lo: 0.2, edge: 0.03, bloom: 0.99, fold: 0.8, heart: 0.36, cane: 0.6 },
  lamp: { hi: 0.8, mid: 0.6, lo: 0.36, edge: 0.03, bloom: 0.99, fold: 0.8, heart: 0.34, cane: 0.5 },
  dark: { hi: 0.32, mid: 0.23, lo: 0.13, edge: 0.02, bloom: 0.66, fold: 0.5, heart: 0.2, cane: 0.24 },
  faint: { hi: 0.9, mid: 0.86, lo: 0.8, edge: 0.56, bloom: 0.93, fold: 0.87, heart: 0.8, cane: 0.86 },
  paper: { hi: 0.62, mid: 0.46, lo: 0.3, edge: 0.14, bloom: 0.97, fold: 0.78, heart: 0.42, cane: 0.6 },
};

/** Draws in the plant's own units: across from its stem, and up from the soil. What's higher moves further. */
function pen(p, x, y, k, sway) {
  const at = (a, b) => [x + (a + sway * (max(0, b) / 40) ** 1.5 * 5) * k, y - b * k];
  const stem = (path, from, to, ink, t1 = 1) => {
    const [a0, b0] = path(0), [a1, b1] = path(t1), steps = max(2, Math.ceil((hypot(a1 - a0, b1 - b0) * 1.4 + 3) * k * 1.4));
    for (let i = 0; i <= steps; i += 1) { const t = (i / steps) * t1, [c, d] = at(...path(t)), w = max(1, (from + (to - from) * (i / steps)) * k); p.rect(round(c - w / 2), round(d), round(w), 1, ink.lo); if (w >= 2) p.rect(round(c - w / 2) + round(w) - max(1, round(w * 0.4)), round(d), max(1, round(w * 0.4)), 1, ink.hi); }
  };
  // One leaf, its two halves either side of its rib. `full` is how round it is where it's widest, and `far` where that is.
  const leaf = (a, b, angle, long, wide, ink, { far = 0.45, rib = true, turned = false } = {}) => {
    const [dx, dy, e] = [cos(angle), sin(angle), Math.log(0.5) / Math.log(far)], side = (s) => { const points = [[a, b]]; for (let i = 1; i < 8; i += 1) { const t = i / 8, out = sin(PI * t ** e) * wide * s; points.push([a + dx * long * t - dy * out, b + dy * long * t + dx * out]); } points.push([a + dx * long, b + dy * long]); return points.map(([c, d]) => at(c, d)); };
    const up = (dx >= 0) !== turned; p.shape(side(1), up ? ink.hi : ink.lo); p.shape(side(-1), up ? ink.mid : ink.mid);
    if (rib && long * k > 7) p.line(...at(a, b), ...at(a + dx * long * 0.86, b + dy * long * 0.86), ink.lo);
  };
  const petal = (a, b, angle, long, wide, v) => { const [dx, dy] = [cos(angle), sin(angle)]; p.shape([[0, 0], [0.35, 0.75], [0.7, 1], [0.92, 0.6], [1, 0], [0.92, -0.6], [0.7, -1], [0.35, -0.75]].map(([t, s]) => at(a + dx * long * t - dy * wide * s, b + dy * long * t + dx * wide * s)), v); };
  const dot = (a, b, r, v) => { const [c, d] = at(a, b); p.disc(c, d, max(0.4, r * k), v); };
  const line = (a, b, c, d, v) => p.line(...at(a, b), ...at(c, d), v);
  return { at, stem, leaf, petal, dot, line, k };
}
/** A heart, for whatever twines: two round shoulders and a point, hanging at `angle`. */
function heart({ at, dot, line }, p, a, b, size, angle, ink) {
  const [dx, dy] = [cos(angle), sin(angle)], to = (t, s) => [a + (dx * t - dy * s) * size, b + (dy * t + dx * s) * size];
  for (const [s, v] of [[-1, ink.mid], [1, ink.hi]]) { dot(...to(0.25, s * 0.42), size * 0.46, v); p.shape([to(0, 0), to(0.3, s * 0.88), to(0.75, s * 0.5), to(1.35, 0)].map((one) => at(...one)), v); }
  line(...to(0.05, 0), ...to(1.1, 0), ink.lo);
}

const GROWN = {
  cress({ stem, dot, k }, along, lean, ink) {
    const luck = seeded(3), many = 26;
    for (let n = 0; n < many; n += 1) {
      const from = -10.5 + (n * 21) / (many - 1), own = luck(), high = between(0.03, 1, along) * (8 + own * 9), side = luck() - 0.5;
      if (high < 0.9) { if (n % 2) dot(from, 0.4, 0.6, ink.lo); continue; }
      const to = from + (lean * 0.32 + side * 0.22) * high; stem((t) => [from + (to - from) * t ** 1.4, high * t], 0.55, 0.5, along < 0.28 ? { lo: ink.fold, hi: ink.bloom } : ink);
      const size = min(1.7, 0.6 + high * 0.09); dot(to - size, high + 0.2, size * 0.8, ink.mid); dot(to + size, high + 0.4, size * 0.85, n % 3 ? ink.hi : ink.mid); if (high > 8 && k > 1.4) dot(to, high + size * 1.1, size * 0.7, ink.hi);
    }
  },
  bean({ stem, dot, line, petal, at }, along, lean, ink, _, p) {
    stem((t) => [3, -3 + t * 80], 1.1, 0.9, { lo: ink.cane * 0.7, hi: ink.cane });
    const high = between(0.05, 0.95, along) * 74, round_ = (b) => 3 + sin(b * 0.36) * min(2.6, 0.8 + b * 0.05);
    if (high < 3) { if (along > 0.02) stem((t) => [sin(t * PI) * 3 - 2, high * 1.6 * sin(t * PI * 0.8) + 0.4], 1.2, 1.4, ink); return; }
    stem((t) => [t * high < 6 ? (3 * t * high) / 6 : round_(t * high), t * high], 1.3, 0.7, ink);
    for (let b = 9, n = 0; b < high - 1; b += 8.4, n += 1) {
      const s = n % 2 ? 1 : -1, size = min(5.6, 1.6 + (high - b) * 0.16) * (n > 6 ? 0.8 : 1), a = 3 + s * (2.6 + size * 0.5) + lean * 1.4; line(round_(b), b, a, b + 2, ink.lo);
      for (const turn of [0.95, -0.95, 0]) heart({ at, dot, line }, p, a + s * (turn ? 0.4 : 1.6) * size * 0.4, b + 2 + turn * size * 0.55, size * 0.72, (s > 0 ? 0 : PI) - s * 0.35 + turn * s, ink);
    }
    if (along > 0.75) for (const [a, b] of [[8.5, 41], [-3, 50], [9, 59], [-2, 68]]) if (b < high) { line(round_(b), b - 3, a, b, ink.lo); for (const [c, d] of [[0, 0], [1.6, 1.8], [-0.6, 3.2]]) { petal(a + c, b + d, 0.6, 2.2, 1.2, ink.bloom); petal(a + c, b + d, 2.4, 2, 1.1, ink.fold); } }
    if (along >= 1) for (const [a, b, s] of [[-8.6, 30, 1], [14.4, 36, -1], [-8.2, 48, 1], [14.2, 55, -1]]) { line(3, b + 1, a, b, ink.lo); stem((t) => [a + sin(t * PI) * 1.6 * s, b - t * 15], 2.7, 1.5, { lo: ink.edge, hi: ink.edge }); stem((t) => [a + sin(t * PI) * 1.6 * s, b - 0.5 - t * 14], 1.7, 0.7, { lo: ink.hi, hi: ink.fold }); }
  },
  paperwhite({ stem, dot, petal, at, line }, along, lean, ink, _, p) {
    p.shape([[-5.4, 1], [-4.6, 4.2], [-1.8, 7], [0, 9], [1.8, 7], [4.6, 4.2], [5.4, 1], [4, -2], [-4, -2]].map((one) => at(...one)), ink.cane); for (const a of [-3, -0.6, 2]) line(a, 0, a * 0.5, 7, ink.mid);
    const high = between(0.08, 0.7, along) * 40;
    for (const [out, size] of [[-12, 0.74], [12, 0.78], [-6, 0.92], [6.5, 1], [0.5, 0.9]]) if (high > 0.6) stem((t) => [(out + lean * 5) * ((t * high * size) / 38) ** 1.6 + out * 0.1, 6 + t * high * size], 2.3, 0.7, ink);
    const tall = between(0.5, 0.88, along) * 52; if (tall > 1) stem((t) => [lean * 5 * ((t * tall) / 52) ** 2, 6 + t * tall], 1.6, 1.2, ink);
    const [a, b] = [lean * 5 * (tall / 52) ** 2, 6 + tall];
    if (along > 0.6 && along < 0.88) { petal(a, b - 1, PI / 2, 8, 1.9, ink.fold); line(a, b, a, b + 6, ink.mid); }
    const open = along < 0.88 ? 0 : max(1, Math.floor(between(0.86, 1, along) * 6 + 0.001));
    [[0, 7], [-7.5, 3], [7.5, 2.5], [-3.6, -4], [5, -4.5], [0.6, 0.8]].slice(0, open).forEach(([c, d], n) => { line(a, b - 2, a + c, b + d, ink.lo); for (let i = 0; i < 6; i += 1) petal(a + c, b + d, (i / 6) * PI * 2 + n * 0.4, 4.4, 1.5, i % 2 ? ink.fold : ink.bloom); dot(a + c, b + d, 1.2, ink.bloom); dot(a + c, b + d, 0.6, ink.heart); });
  },
  geranium({ stem, dot, line, petal }, along, lean, ink) {
    const luck = seeded(12), size = 0.28 + between(0.05, 0.75, along) * 0.72, many = round(2 + between(0.08, 0.8, along) * 21);
    for (const [a, b] of [[-10, 19], [-4, 27], [4, 25], [11, 17]]) stem((t) => [(a + lean * 4) * size * t, b * size * t], 1.5, 0.9, ink);
    const leaves = Array.from({ length: many }, () => { const angle = luck() * PI, far = Math.sqrt(luck()); return [cos(angle) * 15.5 * far * size + lean * 4 * size, sin(angle) * 22 * far * size + 6 * size, luck()]; }).sort((one, two) => two[1] - one[1]);
    for (const [a, b, own] of leaves) {
      const r = (2.5 + own * 1.5) * (0.5 + size * 0.5), v = own > 0.45 ? ink.hi : ink.mid; dot(a, b, r + 0.55, ink.edge);
      for (let i = 0; i < 7; i += 1) dot(a + cos((i / 7) * PI * 2) * r * 0.62, b + sin((i / 7) * PI * 2) * r * 0.62, r * 0.5, v);
      dot(a, b, r * 0.62, ink.lo); dot(a, b, r * 0.42, v); line(a, b, a, b - r * 0.8, ink.lo);
    }
    const neck = between(0.8, 0.95, along);
    if (neck > 0) for (const [a, b] of [[-11, 38], [1, 47], [12, 40]]) {
      const [c, d] = [a + lean * 5, 19 + (b - 19) * neck]; stem((t) => [a * 0.35 + lean * 3 + (c - a * 0.35 - lean * 3) * t, 17 + (d - 17) * t], 0.8, 0.8, ink);
      if (along < 1) for (const e of [-1.2, 0, 1.2]) petal(c, d, PI / 2 + e * 0.7, 3, 0.8, e ? ink.mid : ink.fold);
      else for (const [e, f, g] of [[0, 5, 0], [-4, 3, 1], [4, 3, 0.5], [-2.4, 0, 0.2], [2.6, 0, 0.8], [0, 2.4, 0.4]]) { dot(c + e, d + f, 2.5, ink.edge); for (let i = 0; i < 5; i += 1) petal(c + e, d + f, g + (i / 5) * PI * 2, 2.5, 1.1, i % 2 ? ink.fold : ink.bloom); dot(c + e, d + f, 0.45, ink.heart); }
    }
  },
  fern({ at, leaf, stem, dot }, along, lean, ink) {
    const outs = [[0.25, 40], [-0.7, 36], [0.95, 35], [-1.3, 31], [1.45, 30], [-0.2, 43], [0.6, 40], [-1, 28], [1.2, 27]];
    if (along < 0.09) { for (const a of [-7, -3, 1, 5, 8]) dot(a, 0.3, 0.6, ink.lo); return; }
    outs.forEach(([out, tall], n) => {
      const own = between(0.05 + n * 0.075, 0.42 + n * 0.072, along); if (own <= 0) return;
      const long = own * tall, points = [[0, 0]]; let [a, b, turned] = [0, 0, PI / 2 - out * 0.35];
      for (let j = 0; j < long; j += 1) { turned -= (out * 0.034 + lean * 0.006) * (0.5 + j / 22); a += cos(turned); b += sin(turned); points.push([a, b, turned]); }
      for (let j = 3; j < points.length; j += 1.7) { const [c, d, way] = points[Math.floor(j)], size = sin(min(1, (j + 1.5) / long) * PI) ** 0.7 * 6.4 * own; if (size > 0.8) for (const s of [-1, 1]) leaf(c, d, way + s * 1.15, size, 0.85, s * out > 0 ? { ...ink, hi: ink.mid, mid: ink.lo } : ink, { rib: false }); }
      stem((t) => points[min(points.length - 1, Math.floor(t * points.length))], 0.9, 0.5, ink);
      if (own < 0.92) for (let i = 0; i < 7.4; i += 0.25) dot(a + cos(turned - i * 0.9) * (2.9 - i * 0.33), b + sin(turned - i * 0.9) * (2.9 - i * 0.33), 0.5, ink.hi);
    }); void at;
  },
  sunflower({ stem, leaf, dot, petal, line }, along, lean, ink) {
    const high = between(0.04, 0.9, along) * 64, path = (b) => lean * 6 * (b / 64) ** 2; if (high < 0.6) { dot(1, 0.6, 1, ink.lo); return; }
    stem((t) => [path(t * high), t * high], 1 + between(0.2, 0.8, along) * 1.3, 1 + between(0.4, 0.9, along) * 0.7, ink);
    for (let b = 8, s = 1, n = 0; b < high - 4; b += 8.5, s = -s, n += 1) { const long = min(15, (high - b) * 0.42) * (n > 4 ? 0.8 : 1); line(path(b), b, path(b) + s * long * 0.25, b + long * 0.12, ink.lo); leaf(path(b) + s * long * 0.18, b + long * 0.09, s > 0 ? 0.12 : PI - 0.12, long, long * 0.34, ink, { far: 0.36 }); }
    const [a, b] = [path(high), high]; if (along < 0.72) { const size = 2 + between(0.05, 0.4, along) * 4; for (const s of [-1, 1]) leaf(a, b, PI / 2 - s * (along < 0.2 ? 1.1 : 0.7), size, size * 0.34, ink, { rib: false }); if (along < 0.14) dot(a, b + 2, 1, ink.lo); }
    const head = between(0.72, 1, along); if (head <= 0) return; const core = 2 + head * 4.2;
    if (along >= 0.94) { const far = along >= 1 ? 1 : 0.72; for (const [many, long, wide, v, turn] of [[17, 13.4, 1.75, ink.fold, 0.18], [15, 12, 1.7, ink.bloom, 0]]) for (let i = 0; i < many; i += 1) petal(a, b, (i / many) * PI * 2 + turn, long * far, wide, v); dot(a, b, core + 0.7, ink.edge); dot(a, b, core, ink.heart * 0.6); for (let i = 0; i < 46; i += 1) { const r = Math.sqrt(i / 46) * core * 0.92; dot(a + cos(i * 2.4) * r, b + sin(i * 2.4) * r, 0.42, r > core * 0.5 ? ink.fold : ink.mid); } }
    else { for (let i = 0; i < 9; i += 1) petal(a, b, (i / 9) * PI * 2, core * 1.55, core * 0.36, i % 2 ? ink.hi : ink.mid); dot(a, b, core * 0.72, ink.lo); }
  },
  moonflower({ stem, dot, line, petal, at }, along, lean, ink, night, p) {
    const hoop = (t) => [cos(PI * (1 - t)) * -15, 27 + sin(PI * t) * 27], path = (t) => (t < 0.25 ? [-9 - t * 24, t * 108] : t > 0.9 ? [15 - (t - 0.9) * 50, 27 - (t - 0.9) * 220] : [-hoop((t - 0.25) / 0.65)[0] * -1, hoop((t - 0.25) / 0.65)[1]]), wire = { lo: ink.cane * 0.7, hi: ink.cane };
    stem((t) => [-9 - 6 * t, -2 + 29 * t], 0.8, 0.8, wire); stem((t) => [9 + 6 * t, -2 + 29 * t], 0.8, 0.8, wire); for (let i = 0; i <= 90; i += 1) dot(...hoop(i / 90), 0.42, ink.cane);
    if (along > 0.03 && along < 0.2) { stem((t) => [lean * t, 7 * t], 0.9, 0.7, ink); for (const s of [-1, 1]) heart({ at, dot, line }, p, s * 1.2, 7, 2.6, s > 0 ? 0.3 : PI - 0.3, ink); }
    const reach = between(0.12, 0.7, along); if (reach <= 0) return; const twine = (t) => { const [a, b] = path(t); return [a + sin(t * 60) * 1.3, b]; };
    for (let t = 0; t < reach; t += 0.004) dot(...twine(t), 0.55, ink.mid);
    for (let t = 0.06, n = 0; t < reach; t += 0.068, n += 1) { const [a, b] = path(t), s = n % 2 ? 1 : -1, size = t > reach - 0.12 ? 2.6 : 4.4; heart({ at, dot, line }, p, a + s * 2.4 + lean, b + (n % 3) - 1, size, -PI / 2 + s * 0.6, ink); }
    if (along > 0.82) for (const [n, t] of [0.34, 0.575, 0.8].entries()) {
      const [a, b] = path(t);
      if (along >= 1 && night) { dot(a, b + 2, 8.1, ink.edge); dot(a, b + 2, 7.6, ink.bloom); for (let i = 0; i < 5; i += 1) { const w = i * 1.2566 + PI / 2 + n * 0.3; for (const s of [-0.1, 0.1]) line(a, b + 2, a + cos(w + s) * 6.8, b + 2 + sin(w + s) * 6.8, ink.fold); petal(a, b + 2, w + 0.628, 7.8, 0.3, ink.fold * 0.8); } dot(a, b + 2, 1.3, ink.heart); dot(a, b + 2, 0.6, ink.bloom); }
      else { petal(a, b - 1, 1.25, 14, 2.1, ink.fold); petal(a + 0.5, b, 1.25, 12.5, 1.1, ink.bloom); line(a + 0.4, b + 3, a + 3.6, b + 7, ink.mid); line(a + 1.6, b + 7, a + 4, b + 10.5, ink.mid); petal(a, b - 1.4, 1.25, 4, 1.7, ink.mid); }
    }
  },
  cactus({ at, dot, line, petal, k }, along, lean, ink, _, p) {
    const size = between(0.06, 0.92, along); if (size <= 0) { dot(2, 0.4, 0.5, ink.fold); return; }
    const [w, h] = [1.8 + size * 10.6, 2.4 + size * 17], across = (b) => Math.sqrt(max(0, 1 - ((b - h * 0.43) / (h * 0.6)) ** 2)) * w, [, y0] = at(0, 0);
    for (let row = Math.floor(-h * k * 1.05); row <= 0; row += 1) { const b = -row / k, half = across(b), [c] = at(0, b); for (let i = Math.ceil(-half * k); i <= half * k; i += 1) { const u = i / (half * k + 0.01), rib = (Math.asin(max(-1, min(1, u))) / PI + 0.5) * 7, part = rib - Math.floor(rib); p.set(c + i, y0 + row, part < 0.16 ? ink.lo * 0.7 : part > 0.62 ? ink.mid : u > 0.72 || u < -0.86 ? ink.mid : ink.hi); } }
    if (along > 0.28) for (let b = 2; b < h * 1.0; b += 3.3) for (let n = 0; n < 7; n += 1) { const u = sin(((n + 0.55) / 7 - 0.5) * PI), a = u * across(b); dot(a, b, 0.42, ink.bloom); if (k > 1.6) { line(a, b, a + u * 2.2 - 0.6, b + 1.5, ink.fold); line(a, b, a + u * 2.2 + 0.8, b + 1.1, ink.bloom); } }
    if (along > 0.9 && along < 1) petal(0, h * 1.02, PI / 2, 4.2, 1.7, ink.fold);
    if (along >= 1) { const b = h * 1.03; for (const [many, long, v] of [[9, 8.4, ink.fold], [8, 6.6, ink.bloom]]) for (let i = 0; i < many; i += 1) petal(0, b, 0.1 + (i / (many - 1)) * (PI - 0.2), long, 1.35, v); for (let i = 0; i < 5; i += 1) line(0, b, (i - 2) * 0.9, b + 3.6, ink.heart); } void lean;
  },
};
/** One plant, its soil at (x, y). `sway` is how far it's being pushed about, and `night` opens the moonflower. */
export function growPlant(p, kind, x, y, k, { along, lean = 0, sway = 0, ink = INKS.day, night = false }) { GROWN[kind](pen(p, x, y, k, sway), along, lean, ink, night, p); }

/** A dark line round whatever has been drawn on a clear piece, so it stands out from any sky. */
export function outlined(p, edge) {
  const { width: w, height: h, level } = p, was = Float32Array.from(level);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const i = y * w + x; if (was[i] < 0 && ((x && was[i - 1] >= 0) || (x < w - 1 && was[i + 1] >= 0) || (y && was[i - w] >= 0) || (y < h - 1 && was[i + w] >= 0))) level[i] = edge; }
}

export const POT = { tall: 21, wide: 15.5 }; // units
/** One of the five pots, its rim's top at (x, y). `room` is how light it is where it stands: 1 by day, less by the lamp. */
export function drawPot(p, face, x, y, k, { dry = false, blank = false, room = 1, from = 1 } = {}) {
  const [rim, foot, tone] = [[13.5, 9.5, 0.56], [12.6, 9, 0.4], [14, 10.6, 0.82], [12.4, 10.4, 0.48], [13.6, 9.8, 0.68]][face], T = POT.tall, lip = face === 3 ? 1.6 : 5.4;
  const half = (b) => (b < lip ? rim + (face === 3 ? 0.4 : 0.8) : rim - ((rim - foot) * (b - lip)) / (T - lip) + (face === 4 ? sin(((b - lip) / (T - lip)) * PI) * 1.6 : 0));
  const rows = round(T * k); for (let j = 0; j < rows; j += 1) {
    const b = j / k, w = half(b) * k, l = round(x - w), r = round(x + w);
    for (let i = l; i <= r; i += 1) {
      const u = (i - x) / w, round_ = 1 - 0.62 * max(0, -u * from - 0.1) ** 1.3 - 0.3 * max(0, u * from - 0.66) + 0.16 * Math.exp(-(((u * from - 0.4) / 0.16) ** 2)); let v = tone;
      const turn = Math.asin(max(-1, min(1, u))) * 9.5;
      if (face === 0) { if (b > lip + 4 && b < lip + 5) v -= 0.2; if ((j * 7 + i * 13) % 53 === 0) v += 0.09; }
      if (face === 1 && b > 9 && b < 15.5) v = ((turn + b * 1.1 + 60) % 4) < 1.5 ? 0.86 : v - 0.1; if (face === 1 && (Math.abs(b - 8.6) < 0.4 || Math.abs(b - 16) < 0.4)) v = 0.86;
      if (face === 2 && ((b > 8.4 && b < 9.8) || (b > 14.4 && b < 15.8) || b < 1)) v = 0.22;
      if (face === 3) { v += sin(b * 2.2) * 0.07; if (b > 6 && b < 15.5 && Math.abs(u) < 0.66) v = b < 7 || b > 14.5 || (b > 9.2 && b < 12.2 && Math.abs(u) < 0.42 && (i + round(b * k)) % 3) ? 0.16 : 0.86; }
      if (face === 4 && b > lip + 1) { const c = ((turn + 60) % 5) - 2.5, d = b - 12; if (c * c + d * d * 0.8 < 2) v = 0.2; if (Math.abs(b - 16.6) < 0.4) v = 0.24; }
      if (b < lip && b > lip - 0.9 && face !== 3) v -= 0.16; if (b < 0.8) v += 0.12; if (b >= lip && b < lip + 1.3) v -= 0.2;
      p.set(i, y + j, max(0.03, min(0.99, v * round_ * room)));
    }
    p.set(l - 1, y + j, 0.02); p.set(r + 1, y + j, 0.02);
  }
  const top = half(0) * k; p.rect(x - top, y - 1, top * 2 + 1, 1, 0.02); p.rect(x - foot * k - 1, y + rows, foot * k * 2 + 2, 1, 0.02);
  // What's in it: dark when it's damp, pale and cracked when it's dry.
  const deep = max(2, round(2.2 * k)), w = (rim - 1) * k; p.rect(x - w, y, w * 2 + 1, deep, (i, j) => (blank ? 0.05 + (j - y) * 0.02 : (dry ? 0.42 : 0.13) + ((i * 5 + j * 11) % 7 === 0 ? 0.12 : 0) - (dry && (i * 3 + j) % 13 === 0 ? 0.26 : 0)) * max(0.4, room));
  // The saucer.
  const s = (foot + 3.4) * k; p.rect(x - s - 1, y + rows, s * 2 + 2, max(3, round(2.4 * k)) + 1, 0.02); p.rect(x - s, y + rows + 1, s * 2, max(2, round(2.4 * k)) - 1, (i) => (0.5 + ((i - x) / s) * 0.1 * from) * room); p.rect(x - s, y + rows + 1, s * 2, 1, 0.76 * room);
}
