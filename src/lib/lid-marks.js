// What's cut into the lid of each game: a sow and her piglets, the Point with its boats, nine tiles, five dice. No React.
import { tint } from "./wood.js";

const CUT = 2, SHADE = 1;
const DIGITS = ["010110010010111", "110001010100111", "110001010001110", "101101111001001", "111100110001110", "011100111101111", "111001010010010", "111101111101111", "111101111001110"];
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };

/** A plate to cut into, `w` by `h`: 0 where the wood is left, SHADE for the fine strokes and CUT for the deep ones. */
function plate(w, h) {
  const at = new Uint8Array(w * h), set = (x, y, v) => { const a = Math.round(x), b = Math.round(y); if (a >= 0 && b >= 0 && a < w && b < h) at[b * w + a] = v; };
  const rect = (x, y, rw, rh, v = CUT) => { for (let b = 0; b < rh; b += 1) for (let a = 0; a < rw; a += 1) set(Math.round(x) + a, Math.round(y) + b, v); };
  const line = (x, y, x2, y2, thick = w > 300 ? 2 : 1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y)))); for (let i = 0; i <= n; i += 1) rect(x + ((x2 - x) * i) / n, y + ((y2 - y) * i) / n, thick, thick); };
  /** A closed shape: clear inside with an edge, and fine strokes wherever `shaded(across, down)` says, both from -1 to 1. */
  const oval = (cx, cy, rx, ry, shaded = () => false) => { for (let y = -ry; y <= ry; y += 1) for (let x = -rx; x <= rx; x += 1) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d > 1) continue; const edge = d > (1 - (w > 300 ? 2.3 : 1.5) / Math.min(rx, ry)) ** 2; set(cx + x, cy + y, edge ? CUT : shaded(x / rx, y / ry) && (Math.round(cx + x) + Math.round(cy + y)) % 3 === 0 ? SHADE : 0); } };
  return { at, w, h, set, rect, line, oval };
}

/** One die, its near face `s` across, with its top and one side showing. */
function die(d, x, y, s, face) {
  const deep = Math.round(s * 0.34), r = Math.max(1, Math.round(s * 0.085));
  for (let i = 0; i <= deep; i += 1) for (let a = 0; a <= s; a += 1) { d.set(x + a + i, y - i, 0); d.set(x + s + i, y + a - i, (a + i) % 3 === 0 ? SHADE : 0); }
  d.rect(x, y, s + 1, s + 1, 0);
  for (const [a, b, c, e] of [[x, y, x + s, y], [x, y + s, x + s, y + s], [x, y, x, y + s], [x + s, y, x + s, y + s], [x, y, x + deep, y - deep], [x + s, y, x + s + deep, y - deep], [x + s, y + s, x + s + deep, y + s - deep], [x + deep, y - deep, x + s + deep, y - deep], [x + s + deep, y - deep, x + s + deep, y + s - deep]]) d.line(a, b, c, e);
  for (const [a, b] of PIPS[face]) for (let v = -r; v <= r; v += 1) for (let u = -r; u <= r; u += 1) if (u * u + v * v <= r * r + 0.5) d.set(x + s / 2 + a * s * 0.27 + u, y + s / 2 + b * s * 0.27 + v, CUT);
}

/** A pig walking to the right, `s` high at the back, standing on `ground`. */
function pig(d, x, ground, s, step) {
  const r = (n) => n * s, body = ground - r(0.62), under = (a, b) => b > 0.35 - a * 0.1;
  for (const [at, lean] of [[-0.42, step], [-0.2, -step], [0.3, step], [0.5, -step]]) {
    const wide = Math.max(3, Math.round(r(0.15))), tall = Math.round(r(0.36)), far = lean === -step;
    for (let i = 0; i < tall; i += 1) { const a = x + r(at) + lean * r(0.08) * (i / tall); for (let b = 0; b <= wide; b += 1) d.set(a + b, ground - tall + i, b === 0 || b === wide || i > tall - r(0.07) - 1 ? CUT : far && (b + i) % 3 === 0 ? SHADE : 0); }
  }
  for (let i = 0; i < 60; i += 1) { const t = i / 59; d.rect(x - r(0.7) - r(0.24) * t + Math.sin(t * 8) * r(0.05), body - r(0.16) - Math.cos(t * 8) * r(0.07), s > 40 ? 2 : 1, s > 40 ? 2 : 1); }
  d.oval(x, body, r(0.76), r(0.41), under);
  d.oval(x + r(0.76), body - r(0.02), r(0.33), r(0.31), under);
  d.oval(x + r(1.07), body + r(0.06), r(0.1), r(0.14)); for (let i = 0; i < r(0.3); i += 1) for (let a = 0; a <= i * 0.7; a += 1) d.set(x + r(0.55) + i * 0.25 + a * 0.9, body - r(0.52) + i, a < 1.2 || a > i * 0.7 - 1.2 ? CUT : (Math.round(a) + i) % 2 ? SHADE : 0);
  d.rect(x + r(0.84), body - r(0.12), Math.max(1, r(0.05)), Math.max(1, r(0.06))); d.line(x + r(0.8), body + r(0.14), x + r(0.98), body + r(0.12));
}

const DRAWN = {
  pig(d) {
    const { w, h } = d, ground = h - 6, s = Math.min(h * 0.8, w * 0.148), small = s * 0.44, from = w / 2 + s * 0.72;
    d.line(0, ground, w, ground); for (let x = 5; x < w; x += 23) { d.line(x, ground, x + 2, ground - 4); d.line(x + 4, ground, x + 3, ground - 3); }
    pig(d, from, ground, s, 1); [0, 1, 2].forEach((n) => pig(d, from - s * 1.02 - small * (1.35 + n * 2.25), ground, small, n % 2 ? 1 : -1));
    const side = Math.round(s * 0.42); die(d, Math.round(from + s * 1.62), ground - side, side, 6);
  },
  point(d) {
    const { w, h } = d, sea = Math.round(h * 0.66), cx = Math.round(w / 2), k = h / 100, top = Math.round(h * 0.16);
    for (const way of [-1, 1]) for (const rise of [-0.1, 0.02, 0.14]) for (let i = 14 * k; i < w * 0.36; i += 1) if (Math.floor(i / 9) % 3 !== 2) d.set(cx + way * i, top + rise * i, CUT);
    d.line(0, sea, w, sea);
    for (let row = 0, y = sea + 6 * k; y < h - 2; row += 1, y += 7 * k) for (let x = (row % 2) * 17; x < w; x += 34) for (let i = 0; i < 16; i += 1) d.set(x + i, y + Math.sin((i / 16) * Math.PI) * -2, CUT);
    for (let y = 0; y < 26 * k; y += 1) { const half = Math.round((12 + y * 1.7 + Math.sin(y) * 1.5) * k); for (let x = -half; x <= half; x += 1) d.set(cx + x, sea - 12 * k + y, Math.abs(x) >= half - 1 || y < 1 ? CUT : (x + Math.round(y)) % 3 === 0 ? SHADE : 0); }
    const foot = sea - Math.round(12 * k); for (let y = top + Math.round(6 * k); y <= foot; y += 1) { const t = (y - top) / (foot - top), half = Math.max(2, Math.round((4 + t * 4) * k)), band = Math.floor(t * 5) % 2; for (let x = -half; x <= half; x += 1) d.set(cx + x, y, Math.abs(x) === half || band ? CUT : 0); }
    d.rect(cx - 6 * k, top + 5 * k, 12 * k + 1, Math.max(1, 2 * k)); d.rect(cx - 4 * k, top - 3 * k, 8 * k + 1, 1); d.line(cx - 3 * k, top - 3 * k, cx - 3 * k, top + 5 * k); d.line(cx + 3 * k, top - 3 * k, cx + 3 * k, top + 5 * k); d.line(cx - 4 * k, top - 3 * k, cx, top - 8 * k); d.line(cx + 4 * k, top - 3 * k, cx, top - 8 * k);
    for (const [at, size, way] of [[0.12, 1, 1], [0.27, 0.7, 1], [0.76, 0.75, -1], [0.9, 1.05, -1]]) {
      const x = w * at, y = sea + (size > 0.9 ? 9 : 2) * k, r = (n) => n * k * size;
      for (let i = 0; i < r(9); i += 1) for (let a = -r(20) + i; a <= r(20) - i; a += 1) d.set(x + a, y + i, i < 1 || i > r(9) - 1.5 || Math.abs(a) > r(20) - i - 1.5 ? CUT : (Math.round(a) + i) % 3 === 0 ? SHADE : 0);
      d.line(x, y, x, y - r(40)); d.line(x, y - r(40), x + way * r(17), y - r(5)); d.line(x + way * r(17), y - r(5), x, y - r(5)); d.line(x, y - r(34), x - way * r(10), y - r(5)); d.line(x - way * r(10), y - r(5), x, y - r(5));
    }
  },
  box(d) {
    const { w, h } = d, tall = Math.round(Math.min(h * 0.74, w * 0.12)), wide = Math.round(tall * 0.72), gap = Math.max(2, Math.round(wide * 0.13)), from = Math.round((w - wide * 9 - gap * 8) / 2), foot = Math.round((h + tall) / 2), size = Math.max(1, Math.floor(wide / 7));
    d.line(from - 9, foot + 1, from + wide * 9 + gap * 8 + 9, foot + 1); d.line(from - 9, foot + 4, from + wide * 9 + gap * 8 + 9, foot + 4);
    for (let i = 0; i < 9; i += 1) {
      const x = from + i * (wide + gap), down = i === 3 || i === 4 || i === 8, y = down ? foot - Math.round(tall * 0.2) : foot - tall;
      for (let b = y; b <= foot; b += 1) for (let a = 0; a < wide; a += 1) d.set(x + a, b, b === y || b === foot || a === 0 || a === wide - 1 ? CUT : (down || a > wide - 4 || b > foot - 4) && (a + b) % 3 === 0 ? SHADE : 0);
      if (!down) [...DIGITS[i]].forEach((on, n) => (on === "1" ? d.rect(x + Math.round((wide - size * 3) / 2) + (n % 3) * size, y + Math.round((tall - size * 5) / 2) + Math.floor(n / 3) * size, size, size) : null));
    }
  },
  five(d) {
    const { w, h } = d, s = Math.round(Math.min(h * 0.56, w * 0.105)), step = Math.round(s * 1.72), from = Math.round((w - step * 4 - s * 1.34) / 2), y = Math.round((h - s * 0.66) / 2);
    [2, 5, 6, 5, 3].forEach((face, i) => { const x = from + i * step, lift = [4, -3, 2, -4, 3][i]; for (let a = -4; a < s * 1.5; a += 3) d.line(x + a, y + s + 5, x + a + 2, y + s + 3); die(d, x, y + Math.min(0, lift), s, face); });
  },
};

/** Cuts the picture for `id` into the lid at `{ x, y, w, h }`: the dark of the cut, and light caught along its lower edge. */
export function cutMark(p, id, { x, y, w, h }) {
  const d = plate(w, h); DRAWN[id](d);
  for (let b = 0; b < h; b += 1) for (let a = 0; a < w; a += 1) {
    const v = d.at[b * w + a];
    if (v) tint(p, x + a, y + b, 1, 1, v === CUT ? -138 : -58); else if (b && d.at[(b - 1) * w + a] === CUT) tint(p, x + a, y + b, 1, 1, 30);
  }
}
