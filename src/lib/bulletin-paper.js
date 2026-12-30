// What Bulletin is made of, drawn a pixel at a time: sheets of paper that have been handled, what holds them up, the cloth of
// a pocket and the top of a writing desk. A pixel of 0 is clear and 1 is a shadow on whatever is under it. No React.
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { lay, tint } from "./wood.js";

const [CLEAR, SHADOW, INK] = [0, 1, 13];
/** Room kept round a sheet, in drawn pixels, for its pin, its shadow and the papers behind it. */
export const AROUND = { top: 4, right: 4, bottom: 9 };
export const RULE = 13; // from one ruled line to the next
const LIGHT = { morning: -4, day: 0, evening: -7, night: -11 };

export const hash = (a, b) => { let n = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); n ^= n >>> 15; n = Math.imul(n, 2246822519); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
const ease = (t) => t * t * (3 - 2 * t);
/** Smooth noise, from 0 to 1. */
export const cloud = (x, y, seed) => {
  const [i, j] = [Math.floor(x), Math.floor(y)], [u, v] = [ease(x - i), ease(y - j)], at = (a, b) => hash(i + a + seed * 57, j + b + seed * 131);
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
};
/** The same number for the same words, so a paper is always the paper it was. */
export const seedOf = (words) => [...String(words)].reduce((sum, letter) => (Math.imul(sum, 31) + letter.codePointAt(0)) | 0, 7) >>> 0;

const BASE = { plain: 212, lined: 222, squared: 228, typed: 196, night: 30 };
/** Paper: its fibres, where it's been handled, and where it was once folded. */
function stock(paper, seed, w, h, tall) {
  const base = BASE[paper], dark = paper === "night", s = seed % 911, fold = paper === "plain" && h > 44 ? Math.round(h * (0.42 + hash(s, 3) * 0.2)) : -9, across = paper === "plain" && hash(s, 4) > 0.5 ? Math.round(w * (0.4 + hash(s, 5) * 0.2)) : -9;
  const cup = !dark && tall && hash(s, 6) > 0.72 ? { x: w * (0.55 + hash(s, 7) * 0.3), y: h * (0.3 + hash(s, 8) * 0.4), r: 13 } : null;
  return (x, y) => {
    let gray = base + (cloud(x / 17, y / 13, s) - 0.5) * 13 + (hash(x + s, y) - 0.5) * 5;
    if (hash((x >> 1) + s, y * 3) > 0.985) gray -= dark ? -16 : 19; // a fibre in the pulp
    const near = Math.min(x, y, w - 1 - x, h - 1 - y);
    if (near < 9) gray += (dark ? 1 : -1) * (9 - near) * (0.7 + cloud(x / 6, y / 6, s + 1) * 1.3);
    if (y === fold || x === across) gray -= 24; else if (y === fold + 1 || x === across + 1) gray += 16; else if (Math.abs(y - fold) < 5) gray -= y < fold ? 3 : -4;
    if (cup) { const d = Math.abs(Math.hypot(x - cup.x, y - cup.y) - cup.r); if (d < 1.2 && cloud(x / 5, y / 5, s + 2) > 0.36) gray -= 15; }
    return gray;
  };
}

/** What a pin can be held up with. Everyone has their own way. */
const HOLDS = {
  tack(p, x, y) { p.rect(x + 1, y + 3, 6, 5, SHADOW); p.disc(x + 2, y + 2, 3, INK); p.disc(x + 2, y + 2, 2, 92); p.rect(x + 1, y + 1, 2, 1, 214); p.set(x + 1, y + 2, 163); },
  tape(p, x, y) { for (let j = 0; j < 8; j += 1) for (let i = -13; i < 17; i += 1) { const ragged = (j & 1) * 1; if (i < -13 + ragged || i > 16 - ragged) continue; const at = (y + j) * p.width + x + i, under = p.pixels[at]; p.set(x + i, y + j, under > 1 ? Math.min(240, under * 0.72 + 58 + (i % 5 === 0 ? 7 : 0) + (j === 0 ? 14 : 0)) : j === 0 ? 176 : 150 + (i % 5 === 0 ? 8 : 0)); } p.rect(x - 11, y + 8, 27, 1, SHADOW); },
  nail(p, x, y) { p.rect(x + 2, y + 4, 2, 5, SHADOW); p.rect(x, y + 1, 5, 4, INK); p.rect(x + 1, y + 1, 3, 2, 163); p.set(x + 1, y + 1, 232); p.line(x + 1, y + 6, x - 1, y + 9, 122); },
  staples(p, x, y) { for (const a of [-16, 14]) { p.rect(x + a, y + 5, 8, 1, 60); p.rect(x + a, y + 4, 8, 1, 232); p.rect(x + a, y + 5, 1, 2, INK); p.rect(x + a + 7, y + 5, 1, 2, INK); } },
  clip(p, x, y) { p.rect(x - 7, y + 7, 19, 2, SHADOW); p.rect(x - 8, y, 19, 8, INK); p.rect(x - 7, y + 1, 17, 6, 74); p.rect(x - 7, y + 1, 17, 1, 150); p.rect(x - 2, y - 3, 7, 4, INK); p.rect(x - 1, y - 2, 5, 3, 178); p.rect(x, y - 1, 3, 2, INK); p.rect(x - 5, y + 3, 2, 2, 163); p.rect(x + 6, y + 3, 2, 2, 163); },
  thread(p, x, y) { p.line(x - 5, y + 2, x + 7, y + 8, 236); p.line(x + 7, y + 2, x - 5, y + 8, 250); for (const [a, b] of [[-6, 2], [7, 2], [-6, 8], [7, 8]]) p.rect(x + a, y + b, 2, 2, INK); },
};
export const HOLD_IDS = Object.keys(HOLDS);

const NEW = ["#..#.###.#...#", "##.#.#...#...#", "####.##..#.#.#", "#.##.#...##.##", "#..#.###.#...#"];
/** The tag tied to a pin you haven't seen. */
function tag(p, x, y) {
  p.line(x + 2, y + 5, x - 6, y - 1, INK);
  p.rect(x + 2, y + 2, 22, 11, SHADOW); p.rect(x, y, 22, 11, INK); p.rect(x + 1, y + 1, 20, 9, 247); p.set(x + 1, y + 1, INK); p.set(x + 1, y + 9, INK);
  p.rect(x + 2, y + 5, 1, 1, INK);
  NEW.forEach((row, j) => [...row].forEach((dot, i) => { if (dot === "#") p.set(x + 5 + i, y + 3 + j, INK); }));
}

/**
 * One sheet, `w` by `h` with the room round it. `first` is how far down its words begin, so ruled lines run under them.
 * `answers` are papers tucked behind it, and `loose` leaves out whatever holds it.
 */
export function drawSheet(w, h, { paper = "plain", seed = 1, hold = "tack", fresh = false, answers = 0, part = "day", first = 13, loose = false } = {}) {
  const p = new PixelBuffer(w, h), top = AROUND.top, wide = w - AROUND.right, tall = h - top - AROUND.bottom, s = seed % 911, dark = paper === "night", at = stock(paper, seed, wide, tall, tall > 90);
  p.pixels.fill(CLEAR);
  const curl = paper === "typed" || wide < 60 ? 0 : 6 + Math.floor(hash(s, 9) * 6);
  const nick = (n, k) => (cloud(n / 5, k, s) > 0.66 ? 1 : 0);
  const left = (y) => (paper === "lined" ? [2, 0, 0, 0, 1, 3, 4, 3][(y + s) & 7] : nick(y, 11));
  const inside = (x, y) => {
    if (x < left(y) || x >= wide - nick(y, 12) || y < (paper === "squared" ? [0, 0, 1][x % 3] : nick(x, 13)) || y >= tall - nick(x, 14)) return false;
    if (paper === "typed") { const a = Math.min(x, wide - 1 - x), b = Math.min(y, tall - 1 - y); if (a + b < 3) return false; }
    return !(curl && x + y > wide + tall - 2 - curl);
  };
  // Papers behind it, each an answer, not quite straight.
  for (let n = Math.min(2, answers); n > 0; n -= 1) {
    const a = 4 + n * 5 + (s % 5), b = wide - 6 - n * 7, y = top + tall + n * 3 - 4;
    p.rect(a + 3, y + 5, b - a, 2, SHADOW); p.rect(a, y, b - a, 5, INK); p.rect(a + 1, y, b - a - 2, 4, 196 - n * 16 + LIGHT[part]);
  }
  for (let y = 0; y < tall; y += 1) for (let x = 0; x < wide; x += 1) if (inside(x, y)) for (const [a, b] of [[2, 3], [1, 2]]) { const spot = (y + top + b) * w + x + a; if (p.pixels[spot] === CLEAR) p.pixels[spot] = SHADOW; }
  for (let y = 0; y < tall; y += 1) for (let x = 0; x < wide; x += 1) {
    if (!inside(x, y)) continue;
    let gray = at(x, y) + (dark ? 0 : LIGHT[part]);
    if (paper === "lined") { if (y >= first && (y - first + 1) % RULE === 0) gray -= 40; if (x === 17 || x === 19) gray -= 46; }
    if (paper === "squared" && (x % 7 === 3 || y % 7 === 3)) gray -= 25;
    if (paper === "typed" && ((y === 5 || y === tall - 6) && x > 4 && x < wide - 5 || (x === 5 || x === wide - 6) && y > 4 && y < tall - 5)) gray -= 62;
    if (paper === "night" && ((y === 3 || y === tall - 4) && x > 3 && x < wide - 4 && x % 4 < 2)) gray += 74;
    if (!inside(x, y - 1) || !inside(x - 1, y)) gray += dark ? 34 : 20;
    if (!inside(x, y + 1) || !inside(x + 1, y)) gray -= dark ? 14 : 58;
    p.set(x, y + top, Math.max(INK, Math.min(247, Math.round(gray / 3) * 3)));
  }
  if (paper === "lined") for (let y = 14; y < tall - 6; y += Math.max(26, Math.floor((tall - 28) / 2))) { p.disc(9, y + top, 3, 60); p.disc(9, y + top + 1, 2, 84); p.rect(7, y + top + 3, 5, 1, 240); } // punched holes, the cork seen through them
  if (curl) for (let j = 0; j < curl; j += 1) for (let i = 0; i < curl - j; i += 1) { // the corner that has lifted
    const x = wide - 1 - curl + i, y = tall - 1 - curl + j, rim = i === 0 || j === 0 || i + j === curl - 1;
    p.set(x, y + top, rim ? (dark ? 120 : INK + 60) : dark ? 92 : 240 - (i + j) * 4);
  }
  if (loose) return p;
  const middle = Math.round(wide / 2) - 2 + ((s % 7) - 3);
  (HOLDS[hold] ?? HOLDS.tack)(p, middle, paper === "typed" ? 2 : 3);
  if (fresh) tag(p, wide - 26, 6);
  return p;
}
/** Only what a paper would be held up with, to choose from. */
export function drawHold(id) {
  const p = drawSheet(46, 36, { paper: "plain", seed: 5, hold: id });
  return p;
}
/** A strip torn off a pad, for a few words. */
export function drawStrip(w, h, part = "day", seed = 3) {
  const p = new PixelBuffer(w, h), s = seed % 911, edge = (x, k) => (cloud(x / 3, k, s) > 0.5 ? 1 : 0) + (cloud(x / 9, k + 2, s) > 0.6 ? 1 : 0), at = stock("plain", seed, w, h, false);
  for (let y = 0; y < h - 2; y += 1) for (let x = 0; x < w - 2; x += 1) if (x >= edge(y, 1) && x < w - 2 - edge(y, 5)) { if (p.pixels[(y + 2) * w + x + 2] === CLEAR) p.pixels[(y + 2) * w + x + 2] = SHADOW; p.set(x, y, Math.min(244, at(x, y) + 8 + LIGHT[part] + (y === 0 ? 14 : y === h - 3 ? -44 : 0))); }
  return p;
}

// ---------- A stamp for whoever put a pin up ----------
/** The paper round a stamp, with its edge perforated, `n` across. Its picture goes 3 in from every side. */
export function drawStamp(n) {
  const p = new PixelBuffer(n + 1, n + 1);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const rim = Math.min(x, y, n - 1 - x, n - 1 - y), along = x === rim || x === n - 1 - rim ? y : x;
    if (rim === 0 && along % 3 === 1) continue;
    p.set(x, y, rim === 2 ? 40 : 236 - (hash(x, y) > 0.9 ? 12 : 0));
  }
  for (let i = 2; i <= n; i += 1) { p.set(n, i, SHADOW); p.set(i, n, SHADOW); }
  return p;
}
/** The postmark over it: a ring, with the hour in bars across its middle, inked unevenly. */
export function drawPostmark(n) {
  const p = new PixelBuffer(n, n), r = (n - 1) / 2;
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const d = Math.hypot(x - r, y - r), bar = Math.abs(y - r) === 2 || Math.abs(y - r) === 0;
    if (cloud(x / 4, y / 4, 6) > 0.3 && (Math.abs(d - r + 0.4) < 0.6 || (bar && d < r - 3 && (y !== r || x % 3)))) p.set(x, y, 44);
  }
  return p;
}

// ---------- A pocket ----------
/** Tweed: two yarns woven in broken chevrons, with flecks in it. */
const tweed = (x, y, base) => {
  const leg = ((x + 800) >> 3) & 1, twill = (((leg ? x : -x) + y + 8000) & 3) < 2;
  return base + (twill ? 13 : -11) + (hash(x, y) - 0.5) * 14 + (hash(x >> 1, y >> 1) > 0.985 ? 58 : 0) + (cloud(x / 30, y / 30, 4) - 0.5) * 12;
};
const CLOTH = { morning: 104, day: 112, evening: 88, night: 74 };
/** A square of the lining, to repeat: quilted cotton, softer than the coat. */
export function drawLining(part, size = 64) {
  const p = new PixelBuffer(size, size), base = CLOTH[part] - 34;
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const a = (x + y) & 31, b = (x - y + 640) & 31, seam = a === 0 || b === 0, puff = Math.min(a, 32 - a, b, 32 - b);
    p.set(x, y, base + (seam ? ((x + y * 3) & 3 ? -26 : 34) : puff * 1.5 - 8 + ((x ^ y) & 1 ? 3 : -2) + (hash(x, y) - 0.5) * 5));
  }
  return p;
}
/** The front of the pocket: a turned hem, two rows of stitching, a label sewn on and a button. The top edge sags with use. */
export function drawPocketFront(w, h, part) {
  const p = new PixelBuffer(w, h), base = CLOTH[part] + 14, edge = (x) => 5 + Math.round(Math.sin((x / w) * Math.PI) * 4), stitch = (x, y) => { p.set(x, y, 224); p.set(x, y + 1, INK + 10); };
  for (let x = 0; x < w; x += 1) for (let y = edge(x) - 5; y < h; y += 1) {
    const down = y - edge(x), gray = tweed(x, y, base);
    if (down < 0) { if (hash(x, y) > 0.35 + down * -0.12) p.set(x, y, SHADOW); } else p.set(x, y, Math.max(INK, Math.min(240, Math.round((gray + (down < 2 ? 40 : down < 17 ? 10 : down < 20 ? -44 : 0)) / 3) * 3)));
  }
  for (let x = 4; x < w - 4; x += 1) { if (x % 6 < 4) { stitch(x, edge(x) + 4); stitch(x, edge(x) + 14); } }
  for (let y = 26; y < h - 5; y += 1) if (y % 6 < 4) { p.set(5, y, 224); p.set(6, y, INK + 20); p.set(w - 6, y, 224); p.set(w - 5, y, INK + 20); }
  for (let x = 5; x < w - 5; x += 1) if (x % 6 < 4) stitch(x, h - 6);
  const bx = w - 26, by = edge(bx) + 9;
  p.disc(bx + 1, by + 2, 7, INK); p.disc(bx, by, 7, 42); p.disc(bx, by, 6, 122); p.disc(bx, by, 4, 92); p.rect(bx - 4, by - 5, 6, 1, 214);
  for (const [a, b] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) p.rect(bx + a, by + b, 2, 2, INK);
  p.line(bx - 1, by - 1, bx + 1, by + 1, 232); p.line(bx + 1, by - 1, bx - 1, by + 1, 232);
  return p;
}
/** A woven label, its ends sewn down. */
export function drawLabel(w, h) {
  const p = new PixelBuffer(w, h);
  for (let y = 0; y < h - 1; y += 1) for (let x = 0; x < w - 1; x += 1) { p.set(x + 1, y + 1, SHADOW); }
  for (let y = 0; y < h - 1; y += 1) for (let x = 0; x < w - 1; x += 1) p.set(x, y, 24 + ((x + y) & 1 ? 9 : 0) + (y & 1 ? 4 : 0) + (y === 2 || y === h - 4 ? 60 : 0));
  for (let y = 2; y < h - 3; y += 1) if (y % 4 < 2) { p.set(3, y, 232); p.set(w - 5, y, 232); }
  return p;
}

// ---------- A writing desk ----------
const WOOD = { morning: 146, day: 152, evening: 134, night: 124 };
/** The top of the desk: three boards, with what years of writing have left on them. */
export function drawDesk(w, h, part) {
  const p = new PixelBuffer(w, h), base = WOOD[part], each = Math.ceil(h / 3), random = seeded(77);
  for (let i = 0; i < 3; i += 1) { lay(p, 0, i * each, w, each, base + [4, -6, 0][i], 301 + i * 9, { knots: 2, strength: 1.05 }); tint(p, 0, i * each, w, 1, 26); tint(p, 0, (i + 1) * each - 1, w, 1, -70); }
  for (let i = 0; i < 26; i += 1) { const x = random() * w, y = random() * h, long = 6 + random() * 26, lean = (random() - 0.5) * 0.7; for (let j = 0; j < long; j += 1) tint(p, Math.round(x + j), Math.round(y + j * lean), 1, 1, i % 3 ? 17 : -24); }
  const ring = (cx, cy, r) => { for (let y = -r - 1; y <= r + 1; y += 1) for (let x = -r - 1; x <= r + 1; x += 1) { const d = Math.abs(Math.hypot(x, y) - r); if (d < 1.3 && cloud((x + 40) / 6, (y + 40) / 6, 9) > 0.3) tint(p, Math.round(cx + x), Math.round(cy + y), 1, 1, -26); } };
  ring(w * 0.93, h * 0.86, 13); ring(w * 0.95, h * 0.8, 13);
  for (let i = 0; i < 60; i += 1) { const a = random() * 6.3, d = random() ** 2 * 11; tint(p, Math.round(w * 0.04 + Math.cos(a) * d + 6), Math.round(h * 0.9 + Math.sin(a) * d * 0.7), 2, 1, -64); } // where the ink went over
  return p;
}
/** A pad of one paper, to choose it by. */
export function drawPad(paper, w = 40, h = 46) {
  const p = new PixelBuffer(w, h), sheet = drawSheet(w - 3, h - 3, { paper, seed: 21, loose: true, first: 15 });
  for (let i = 3; i > 0; i -= 1) { p.rect(2 + i, 6 + i * 2, w - 10, h - 17, INK); p.rect(2 + i, 6 + i * 2, w - 11, h - 18, paper === "night" ? 58 : 176); }
  sheet.pixels.forEach((gray, i) => { if (gray !== CLEAR) p.set(i % sheet.width, Math.floor(i / sheet.width), gray); });
  p.rect(0, 3, w - 7, 5, 40); p.rect(0, 3, w - 7, 1, 104); p.rect(0, 8, w - 7, 1, SHADOW);
  return p;
}
