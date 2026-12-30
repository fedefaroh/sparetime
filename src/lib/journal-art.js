// What journals look like, drawn a pixel at a time from above: their covers, what's set into them, the open book, loose
// pages and the basket. A pixel of 0 is clear and 1 is a shadow on whatever is under it. No React.
import { PixelBuffer } from "./pixel-buffer.js";
import { tint } from "./wood.js";

export const CLEAR = 0;
export const SHADOW = 1;
const INK = 13;
const hash = (a, b) => { let n = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); n ^= n >>> 15; n = Math.imul(n, 2246822519); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
const ease = (t) => t * t * (3 - 2 * t);
/** Smooth noise, from 0 to 1. */
const cloud = (x, y, seed) => {
  const [i, j] = [Math.floor(x), Math.floor(y)], [u, v] = [ease(x - i), ease(y - j)], at = (a, b) => hash(i + a + seed * 57, j + b + seed * 131);
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
};
const mod = (a, n) => ((a % n) + n) % n;

// Each cover gives the gray at a place on it. They're cloth, paper and leather, so none of them is a flat tone.
const weave = (x, y) => ((x + y) & 1 ? 5 : -5) + (hash(x, y) - 0.5) * 12;
const LEAF = ["....#....", "...##....", "#..##..#.", "##.##.##.", ".######..", "..####...", "#..##..##", "##.##.##.", ".######..", "..####...", "...##....", "...##...."];
export const COVER = {
  cloth: (x, y) => 82 + weave(x, y) + (cloud(x / 9, y / 1.5, 3) - 0.5) * 16,
  leather: (x, y) => { const creased = Math.abs(cloud(x / 5, y / 5, 4) - 0.5) < 0.05; return 48 + (cloud(x / 26, y / 26, 5) - 0.5) * 34 + (creased ? -13 : 0) + (hash(x, y) > 0.93 ? 9 : 0); },
  kraft: (x, y) => 178 + (cloud(x / 11, y / 3, 6) - 0.5) * 14 + (hash(x >> 1, y) > 0.95 ? -26 : 0) + (hash(x, y + 90) > 0.97 ? 18 : 0),
  speckled: (x, y) => (cloud(x / 2.6, y / 2.6, 7) * 0.72 + cloud(x / 6, y / 6, 8) * 0.28 > 0.5 ? 218 : 26) + (hash(x, y) - 0.5) * 8,
  marbled: (x, y) => { const bend = cloud(x / 19, y / 19, 9) * 46 + cloud(x / 7, y / 9, 10) * 9; return 128 + Math.round(Math.sin((x * 0.5 + y * 0.8 + bend) / 3.1) * 2.2) * 33; },
  ticking: (x, y) => (mod(x, 12) < 5 ? (mod(x, 12) === 2 ? 208 : 62) : 208) + weave(x, y) * 0.7,
  gingham: (x, y) => 212 - ((x >> 3) & 1) * 68 - ((y >> 3) & 1) * 68 + weave(x, y) * 0.8,
  scales: (x, y) => {
    for (const row of [1, 0]) { // the row in front hides the one behind
      const top = (Math.floor(y / 8) + row) * 8, cx = (Math.floor((x + ((top >> 3) & 1) * 8) / 16) + 0.5) * 16 - ((top >> 3) & 1) * 8, d = Math.hypot(x - cx + 0.5, y - top - 0.5);
      if (d < 8.6 && y <= top) return [214, 214, 58, 58, 186, 58, 58, 214, 26][Math.min(8, Math.floor(d))];
    }
    return 58;
  },
  ferns: (x, y) => { const c = Math.floor(x / 13), b = mod(y + (c & 1) * 8, 16), a = mod(x, 13) - 2; return (b < 12 && a >= 0 && a < 9 && LEAF[b][c & 1 ? 8 - a : a] === "#" ? 34 : 164) + weave(x, y) * 0.8; },
  rain: (x, y) => { const c = Math.floor((x + (y >> 2)) / 5), b = mod(y + Math.floor(hash(c, 2) * 40), 18); return (mod(x + (y >> 2), 5) === 2 && b < 7 ? 214 : 98) + (hash(x, y) - 0.5) * 9; },
  sky: (x, y) => { const s = hash(x, y * 3 + 1); return s > 0.988 ? 244 : s > 0.972 ? 132 : 26 + (cloud(x / 16, y / 11, 11) > 0.62 ? 14 : 0) + (hash(x, y) > 0.6 ? 4 : 0); },
  valley: (x, y, w, h) => {
    const at = y / h, ridge = (base, size, turn) => at > base + Math.sin(x * 0.075 + turn) * size + (cloud(x / 4, turn, 12) - 0.5) * 0.02;
    if (ridge(0.88, 0.035, 4)) return 24;
    if (ridge(0.76, 0.05, 1.5)) return 66 + (hash(x, y) > 0.8 ? 8 : 0);
    if (ridge(0.64, 0.045, 3)) return 112;
    return Math.hypot(x - w * 0.72, y - h * 0.55) < 6 ? 247 : 156 + Math.round(at * 6) * 12 + ((x + y) & 1 ? 3 : -3);
  },
};

// ---------- Things to set into a cover ----------

const poly = (p, points, gray) => {
  for (let y = 0; y < p.height; y += 1) for (let x = 0; x < p.width; x += 1) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) { const [[a, b], [c, d]] = [points[i], points[j]]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside; }
    if (inside) p.set(x, y, gray);
  }
};
const oval = (p, cx, cy, rx, ry, gray) => { for (let y = Math.ceil(cy - ry); y <= cy + ry; y += 1) for (let x = Math.ceil(cx - rx); x <= cx + rx; x += 1) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.02) p.set(x, y, gray); };
const [LIT, PALE, SOFT, MID, DEEP] = [244, 212, 168, 118, 26];
/** Each is drawn in a square of 25, pale, for a dark hollow. */
const THING = {
  moon(p) { oval(p, 12, 12, 9.4, 9.4, PALE); oval(p, 11, 11, 8, 8, LIT); oval(p, 16.5, 9.5, 7.6, 7.6, DEEP); for (const [x, y] of [[18, 7], [20, 14], [16, 11]]) p.rect(x, y, 1, 1, LIT); p.rect(17, 7, 3, 1, PALE); p.rect(18, 6, 1, 3, PALE); },
  star(p) { const at = (r, i) => [12.5 + Math.sin((i * Math.PI) / 5) * r, 13.2 - Math.cos((i * Math.PI) / 5) * r]; const all = Array.from({ length: 10 }, (_, i) => at(i % 2 ? 4.8 : 11.6, i)); poly(p, all, PALE); for (let i = 0; i < 10; i += 2) poly(p, [[12.5, 13.2], all[i], all[(i + 1) % 10]], LIT); for (let i = 1; i < 10; i += 2) poly(p, [[12.5, 13.2], all[i], all[(i + 1) % 10]], SOFT); },
  heart(p) { for (const [k, gray] of [[1, SOFT], [0.86, LIT]]) { oval(p, 12 - 4.6 * k, 9.4, 5.2 * k, 5.2 * k, gray); oval(p, 12 + 4.6 * k, 9.4, 5.2 * k, 5.2 * k, gray); poly(p, [[12.5 - 9.8 * k, 11], [12.5 + 9.8 * k, 11], [12.5, 11 + 10.6 * k]], gray); } p.rect(6, 7, 3, 1, 250); p.rect(5, 8, 1, 2, DEEP); },
  leaf(p) { poly(p, [[21, 3], [22, 12], [17, 19], [9, 20], [5, 15], [7, 8], [13, 4]], PALE); poly(p, [[21, 3], [5, 19], [9, 20], [17, 19], [22, 12]], SOFT); p.line(20, 4, 3, 21, DEEP); for (const n of [0, 1, 2]) { p.line(16 - n * 4, 8 + n * 4, 11 - n * 3, 7 + n * 3, DEEP); p.line(17 - n * 4, 7 + n * 4, 18 - n * 4, 13 + n * 3, DEEP); } p.line(5, 19, 2, 22, PALE); },
  flower(p) { p.rect(12, 13, 1, 11, SOFT); poly(p, [[12, 21], [5, 19], [7, 16], [12, 19]], SOFT); poly(p, [[13, 20], [20, 17], [18, 15], [13, 18]], MID); for (let i = 0; i < 6; i += 1) oval(p, 12 + Math.sin((i * Math.PI) / 3) * 5.2, 8.5 - Math.cos((i * Math.PI) / 3) * 5.2, 2.9, 2.9, i % 2 ? PALE : LIT); oval(p, 12, 8.5, 2.6, 2.6, DEEP); p.rect(12, 8, 1, 1, SOFT); },
  mushroom(p) { poly(p, [[10, 12], [15, 12], [17, 22], [8, 22]], PALE); p.rect(15, 14, 1, 8, SOFT); for (let y = 0; y < 10; y += 1) { const half = Math.sqrt(1 - ((9 - y) / 10) ** 2) * 11; p.rect(Math.round(12.5 - half), 4 + y, Math.round(half * 2), 1, y > 7 ? SOFT : LIT); } for (const [x, y, r] of [[8, 9, 2], [15, 7, 1.5], [18, 11, 1.2], [12, 12, 1]]) oval(p, x, y, r, r, MID); p.rect(5, 22, 15, 1, SOFT); },
  cat(p) { poly(p, [[7, 2], [12, 7], [13, 7], [18, 2], [19, 13], [6, 13]], PALE); oval(p, 12.5, 10, 6.4, 5, PALE); poly(p, [[9, 13], [16, 13], [19, 23], [6, 23]], PALE); p.line(20, 22, 22, 17, PALE); p.line(21, 22, 23, 17, PALE); p.line(22, 16, 21, 14, PALE); for (const x of [9, 14]) { p.rect(x, 9, 2, 2, DEEP); } p.rect(12, 12, 1, 1, DEEP); p.rect(8, 5, 1, 2, SOFT); p.rect(16, 5, 1, 2, SOFT); p.rect(12, 18, 1, 5, SOFT); },
  moth(p) { for (const s of [-1, 1]) { poly(p, [[12.5, 9], [12.5 + s * 11, 4], [12.5 + s * 11, 11], [12.5 + s * 7, 14]], LIT); poly(p, [[12.5, 12], [12.5 + s * 8, 13], [12.5 + s * 7, 20], [12.5 + s * 2, 18]], SOFT); oval(p, 12 + s * 7.5, 8.5, 1.6, 1.6, DEEP); p.rect(12 + s * 5, 15, 2, 2, DEEP); p.line(12 + s, 6, 12 + s * 4, 2, PALE); } p.rect(11, 7, 3, 12, PALE); p.rect(12, 9, 1, 10, MID); },
  fish(p) { oval(p, 11, 12, 8.6, 5.6, PALE); poly(p, [[17, 12], [23, 6], [22, 12], [23, 18]], SOFT); poly(p, [[8, 7], [13, 3], [15, 8]], SOFT); p.rect(5, 10, 2, 2, DEEP); for (const x of [10, 13, 16]) { p.rect(x, 10, 1, 1, MID); p.rect(x - 1, 11, 1, 3, MID); p.rect(x, 14, 1, 1, MID); } p.rect(5, 8, 6, 1, LIT); },
  boat(p) { p.rect(12, 2, 1, 16, PALE); poly(p, [[11, 3], [11, 16], [3, 16]], LIT); poly(p, [[14, 6], [14, 16], [20, 16]], SOFT); poly(p, [[2, 18], [23, 18], [19, 23], [6, 23]], PALE); p.rect(3, 18, 19, 1, LIT); p.rect(5, 20, 15, 1, MID); },
  key(p) { oval(p, 12, 6.5, 5.6, 5.6, PALE); oval(p, 12, 6.5, 2.8, 2.8, DEEP); p.rect(11, 12, 3, 12, PALE); p.rect(11, 12, 1, 12, LIT); p.rect(14, 18, 4, 2, PALE); p.rect(14, 21, 3, 2, PALE); p.rect(10, 13, 5, 1, SOFT); },
  cup(p) { poly(p, [[4, 10], [18, 10], [16, 21], [6, 21]], PALE); p.rect(4, 10, 14, 1, LIT); p.rect(5, 11, 1, 6, LIT); for (const [x, y, w, h] of [[18, 12, 4, 1], [21, 13, 1, 4], [17, 17, 4, 1]]) p.rect(x, y, w, h, PALE); p.rect(3, 22, 17, 1, SOFT); for (const x of [7, 11, 15]) { p.rect(x, 6, 1, 2, SOFT); p.rect(x + 1, 3, 1, 3, SOFT); } },
  lamp(p) { poly(p, [[8, 3], [17, 3], [21, 13], [4, 13]], LIT); p.rect(4, 12, 17, 1, SOFT); p.rect(12, 13, 1, 8, PALE); poly(p, [[7, 21], [18, 21], [19, 24], [6, 24]], PALE); p.rect(17, 13, 1, 4, MID); p.rect(17, 17, 1, 1, LIT); },
};

/** A picture at twice the size, its corners rounded off so it's drawn as finely as everything round it. */
function finer(art) {
  const { width: w, height: h } = art, big = new PixelBuffer(w * 2, h * 2), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : art.pixels[y * w + x]);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const [o, a, b, c, d] = [at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)];
    big.pixels[y * 2 * w * 2 + x * 2] = c === a && c !== d && a !== b ? a : o;
    big.pixels[y * 2 * w * 2 + x * 2 + 1] = a === b && a !== c && b !== d ? b : o;
    big.pixels[(y * 2 + 1) * w * 2 + x * 2] = d === c && d !== b && c !== a ? c : o;
    big.pixels[(y * 2 + 1) * w * 2 + x * 2 + 1] = b === d && b !== a && d !== c ? d : o;
  }
  return big;
}
/** A thing in its hollow: round, or square for a drawing. `k` is 2 on a large cover. */
function setIn(p, cx, cy, thing, drawing, k = 1) {
  if (thing === "drawing") {
    const s = 32 * k + 2, [x, y] = [cx - s / 2, cy - s / 2];
    p.rect(x - 1, y - 1, s + 2, s + 2, INK); tint(p, x - 1, y + s + 1, s + 3, 1, 60); tint(p, x + s + 1, y - 1, 1, s + 2, 34); p.rect(x, y, s, s, 232); p.rect(x, y, s, 1, 150); p.rect(x, y, 1, s, 176);
    for (let i = 0; i < 1024; i += 1) if (drawing[i] === "1") p.rect(x + 1 + (i % 32) * k, y + 1 + (i >> 5) * k, k, k, INK);
    return;
  }
  const r = 17 * k;
  for (let y = -r - 1; y <= r + 1; y += 1) for (let x = -r - 1; x <= r + 1; x += 1) {
    const d = Math.hypot(x, y);
    if (d < r - 1.6) p.set(cx + x, cy + y, d > r - 3.4 && x + y < 0 ? 11 : DEEP);
    else if (d < r - 0.4) p.set(cx + x, cy + y, INK);
    else if (d < r + 0.8) tint(p, cx + x, cy + y, 1, 1, x + y > 0 ? 58 : -46);
  }
  const art = new PixelBuffer(25, 25);
  THING[thing](art);
  const done = k > 1 ? finer(art) : art, half = (done.width - 1) >> 1;
  done.pixels.forEach((gray, i) => gray && p.set(cx - half + (i % done.width), cy - half + Math.floor(i / done.width), gray));
}

/** Where the label and the hollow are on a cover, in drawn pixels. */
export function coverPlan(w, h, thing) {
  const [cw, ch] = [w - 5, h - 5], wide = cw - 9 - 12, tall = w > 110 ? 44 : 28;
  const bare = thing === "none";
  return { cover: { w: cw, h: ch }, label: { x: 9 + 6, y: bare ? Math.round(ch * 0.27) : Math.round(ch * 0.1), w: wide, h: tall }, thing: { x: 9 + Math.round((cw - 9) / 2), y: Math.round(ch * 0.1 + tall + (ch * 0.9 - tall) / 2) - 2 } };
}
const shadowOf = (p, w, h, deep = 4) => { for (let y = deep; y < h; y += 1) for (let x = deep; x < w; x += 1) if ((x < w - 1 || y < h - 1) && p.pixels[y * w + x] === CLEAR) p.pixels[y * w + x] = SHADOW; };

/** A journal lying closed, `w` by `h` with its shadow. Its name is written over the label by the page. `ribbon` marks the one last written in. */
export function drawJournal(w, h, { cover = "cloth", thing = "none", drawing = null }, { ribbon = false } = {}) {
  const p = new PixelBuffer(w, h), { cover: size, label, thing: at } = coverPlan(w, h, thing), [cw, ch] = [size.w, size.h];
  // The pages, seen past the cover's edge.
  p.rect(3, 3, cw - 1, ch - 1, INK); for (let i = 0; i < 2; i += 1) { p.rect(cw - 1 + i, 4, 1, ch - 3, i ? 176 : 232); p.rect(5, ch - 1 + i, cw - 5, 1, i ? 160 : 220); }
  p.rect(cw + 1, 4, 1, ch - 1, INK); p.rect(4, ch + 1, cw - 2, 1, INK);
  if (ribbon) { p.rect(cw - 17, ch - 1, 4, 6, 40); p.rect(cw - 17, ch - 1, 1, 6, 96); p.set(cw - 16, ch + 4, CLEAR); p.set(cw - 15, ch + 4, CLEAR); }
  const paint = COVER[cover];
  for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) p.set(x, y, Math.max(INK, Math.min(247, Math.round(paint(x, y, cw, ch) / 4) * 4)));
  // The spine, its crease, and the light along the edges.
  const plain = cover === "leather" || cover === "sky";
  for (let y = 0; y < ch; y += 1) for (let x = 0; x < 7; x += 1) p.set(x, y, plain ? 30 + (hash(x, y) > 0.7 ? 6 : 0) : 44 + weave(x, y) * 0.6);
  tint(p, 1, 0, 1, ch, 40); tint(p, 2, 0, 1, ch, 18); p.rect(7, 0, 1, ch, INK); tint(p, 8, 0, 1, ch, 34); tint(p, 9, 0, 1, ch, -18);
  tint(p, 0, 1, cw, 1, 34); tint(p, cw - 2, 1, 1, ch - 2, -30); tint(p, 1, ch - 2, cw - 2, 1, -34);
  if (cover === "leather") { for (let x = 13; x < cw - 5; x += 4) for (const y of [4, ch - 6]) p.rect(x, y, 2, 1, 142); for (let y = 6; y < ch - 7; y += 4) for (const x of [12, cw - 6]) p.rect(x, y, 1, 2, 142); }
  p.rect(0, 0, cw, 1, INK); p.rect(0, ch - 1, cw, 1, INK); p.rect(0, 0, 1, ch, INK); p.rect(cw - 1, 0, 1, ch, INK);
  for (const [x, y] of [[0, 0], [0, ch - 1], [cw - 1, 0]]) p.set(x, y, CLEAR);
  // The label, let into the cover: a pressed edge, then paper with a ruled frame.
  const { x, y, w: a, h: b } = label;
  p.rect(x - 1, y - 1, a + 2, b + 2, INK); tint(p, x - 1, y + b + 1, a + 3, 1, 52); tint(p, x + a + 1, y - 1, 1, b + 2, 32);
  for (let j = 0; j < b; j += 1) for (let i = 0; i < a; i += 1) p.set(x + i, y + j, 232 + (hash(i, j) > 0.86 ? -8 : 0) - (j < 1 ? 70 : 0) - (i < 1 ? 34 : 0));
  for (const j of [2, b - 3]) p.rect(x + 2, y + j, a - 4, 1, 150);
  if (thing !== "none") setIn(p, at.x, at.y, thing, drawing, w > 110 ? 2 : 1);
  shadowOf(p, w, h);
  for (const [i, j] of [[0, 0], [w - 1, 4], [4, h - 1]]) p.set(i, j, CLEAR);
  return p;
}
/** A piece of a cover, to choose from: cut with pinking shears, so its edges are teeth. */
export function drawPiece(size, cover) {
  const p = new PixelBuffer(size, size), last = size - 3;
  for (let y = 0; y < last; y += 1) for (let x = 0; x < last; x += 1) {
    const tooth = (n) => (mod(n, 4) < 2 ? mod(n, 4) : 3 - mod(n, 4));
    if (Math.min(x - tooth(y), y - tooth(x), last - 1 - x - tooth(y + 2), last - 1 - y - tooth(x + 2)) < 0) continue;
    p.set(x, y, Math.max(INK, Math.min(247, COVER[cover](x + 14, cover === "valley" ? y + 38 : y + 10, 74, 74))));
  }
  shadowOf(p, size, size, 2);
  return p;
}
/** A thing to choose, in the hollow it will have. */
export function drawThing(thing, drawing) {
  const p = new PixelBuffer(38, 38);
  p.rect(0, 0, 38, 38, 128);
  if (thing !== "none") setIn(p, 18, 18, thing, drawing);
  else { for (let i = 0; i < 64; i += 1) { const a = (i / 64) * Math.PI * 2; if (i % 4 < 2) p.set(18 + Math.round(Math.cos(a) * 16), 18 + Math.round(Math.sin(a) * 16), INK); } }
  p.pixels.forEach((gray, i) => { if (gray === 128) p.pixels[i] = CLEAR; });
  return p;
}
/** What paper is ruled with, as a tile to repeat: { w, h, pixels }, on clear. `line` is how far apart lines of writing are. */
export function drawRuling(paper, line = 14) {
  const p = new PixelBuffer(line, line);
  if (paper === "lined") p.rect(0, line - 1, line, 1, 170);
  if (paper === "squared") { p.rect(0, line - 1, line, 1, 190); p.rect(line - 1, 0, 1, line, 190); }
  if (paper === "dotted") p.rect(line - 1, line - 1, 1, 1, 90);
  return p;
}

/** A piece of paper to choose, ruled closer than the real one. */
export function drawPaper(size, paper) {
  const p = new PixelBuffer(size, size), rule = drawRuling(paper, 6);
  sheet(p, 1, 1, size - 5, size - 5, 236, 2);
  for (let y = 0; y < size - 8; y += 1) for (let x = 0; x < size - 5; x += 1) { const gray = rule.pixels[((y + 1) % 6) * 6 + (x % 6)]; if (gray) p.set(x + 1, y + 3, gray - 30); }
  shadowOf(p, size, size, 2);
  return p;
}

// ---------- Paper ----------

const sheet = (p, x, y, w, h, gray, seed) => {
  p.rect(x - 1, y - 1, w + 2, h + 2, INK);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) p.set(x + i, y + j, gray + (hash(i + seed * 91, j) > 0.93 ? -5 : 0));
};
/** A journal lying open: one page, or `two` with the fold between them, on its own cover. Loose pages have no cover. */
export function drawOpen(w, h, { cover = null, two = true, paper = 240 }) {
  const p = new PixelBuffer(w, h), [cw, ch] = [w - 5, h - 5];
  if (cover) {
    for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) p.set(x, y, Math.max(INK, Math.min(247, COVER[cover](x, y, cw, ch))));
    tint(p, 1, 1, cw - 2, 1, 40); tint(p, 1, ch - 2, cw - 2, 1, -36);
    p.rect(0, 0, cw, 1, INK); p.rect(0, ch - 1, cw, 1, INK); p.rect(0, 0, 1, ch, INK); p.rect(cw - 1, 0, 1, ch, INK);
    for (const i of [2, 1, 0]) { // the pages under this one, each a little further out
      const left = two ? 10 - i * 2 : 7;
      sheet(p, left, 7, cw - left - 10 + i * 2, ch - 17 + i * 2, paper - i * 14, i);
    }
  } else {
    if (two) { sheet(p, 3, 5, (cw >> 1) - 7, ch - 10, paper - 26, 5); sheet(p, 1, 2, (cw >> 1) - 5, ch - 8, paper, 6); }
    const x = two ? (cw >> 1) + 5 : 1;
    sheet(p, x + 3, 5, cw - x - 5, ch - 7, paper - 26, 7); sheet(p, x, 2, cw - x - 5, ch - 8, paper, 8);
  }
  if (cover && two) { // the fold: the paper falls into it, and the thread shows
    const mid = cw >> 1;
    for (let i = 0; i < 13; i += 1) { const by = -Math.round(58 * (1 - i / 13) ** 2.2); tint(p, mid - i, 7, 1, ch - 17, by); tint(p, mid + 1 + i, 7, 1, ch - 17, Math.round(by * 0.7)); }
    p.rect(mid, 6, 1, ch - 15, 60); for (let y = 24; y < ch - 24; y += 22) p.rect(mid, y, 1, 7, 226);
  } else if (cover) for (let i = 0; i < 9; i += 1) tint(p, 7 + i, 7, 1, ch - 17, -Math.round(46 * (1 - i / 9) ** 2));
  shadowOf(p, w, h, 5);
  return p;
}
/** Where the words go on an open book or on loose pages, in drawn pixels from its corner. */
export function openPlan(w, h, two) {
  const [cw, ch] = [w - 5, h - 5], mid = cw >> 1, edge = 18;
  const page = (x, wide) => ({ x, y: 14, w: wide, h: ch - 29 });
  return two ? [page(edge, mid - edge - 14), page(mid + 15, cw - mid - 15 - edge)] : [page(14, cw - 28)];
}
/** A stack of loose pages held by a clip, the size of a journal. */
export function drawLoose(w, h) {
  const p = new PixelBuffer(w, h), [cw, ch] = [w - 9, h - 9];
  sheet(p, 6, 6, cw - 2, ch - 2, 176, 1); sheet(p, 4, 2, cw - 1, ch, 206, 2); sheet(p, 1, 4, cw, ch, 238, 3);
  for (let y = 44; y < ch - 6; y += 9) { const long = cw - 18 - Math.round(hash(y, 3) * cw * 0.35); for (let x = 9; x < long + 9; x += 1) if (hash(x >> 2, y) > 0.16) p.set(x, y + (hash(x >> 1, y + 1) > 0.5 ? 1 : 0), 150); }
  const cx = 1 + (cw >> 1); p.rect(cx - 9, 0, 19, 10, INK); p.rect(cx - 8, 1, 17, 8, 112); p.rect(cx - 8, 1, 17, 1, 200); p.rect(cx - 8, 7, 17, 1, 60); p.rect(cx - 4, 10, 9, 2, INK);
  shadowOf(p, w, h);
  return p;
}
/** The basket from above, with what was thrown away in it and a tag hung on it. */
export function drawBasket(w, h) {
  const p = new PixelBuffer(w, h), r = Math.min(w, h) / 2 - 5, cx = Math.floor(w / 2) - 2, cy = Math.floor(h / 2) + 4;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const d = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
    if (d > r + 0.4) { if (Math.hypot(x - cx - 4, y - cy - 4) < r) p.set(x, y, SHADOW); continue; }
    if (d > r - 6) p.set(x, y, d > r - 0.8 || d < r - 5.2 ? INK : (Math.floor((a / Math.PI) * 26 + (d > r - 3 ? 0.5 : 0)) & 1 ? 176 : 96) + (x + y < cx + cy ? 26 : -10));
    else p.set(x, y, 28 + (Math.floor(d) % 5 === 0 ? 12 : 0));
  }
  for (const [ox, oy, s, seed] of [[-0.34, -0.2, 0.34, 1], [0.3, -0.3, 0.3, 2], [0.08, 0.3, 0.38, 3]]) {
    const [bx, by, br] = [cx + ox * r, cy + oy * r, s * r];
    for (let y = Math.floor(by - br - 2); y <= by + br + 2; y += 1) for (let x = Math.floor(bx - br - 2); x <= bx + br + 2; x += 1) {
      const a = Math.atan2(y - by, x - bx), d = Math.hypot(x - bx, y - by), edge = br * (0.86 + cloud(a * 2.2 + 9, seed, seed) * 0.26);
      if (d < edge) p.set(x, y, d > edge - 1.2 ? INK : 226 - Math.floor(cloud(x / 4, y / 4, seed + 20) * 4) * 24 - (x + y > bx + by ? 20 : 0));
    }
  }
  const label = basketLabel(w, h); p.rect(label.x - 1, label.y - 1, label.w + 2, label.h + 2, INK); p.rect(label.x, label.y, label.w, label.h, 226); p.rect(label.x, label.y, label.w, 1, 247);
  return p;
}
export const basketLabel = (w, h) => ({ x: 5, y: Math.floor(h / 2) - 10, w: w - 15, h: 28 });
export const looseLabel = (w) => ({ x: 6, y: 15, w: w - 19, h: 28 });

