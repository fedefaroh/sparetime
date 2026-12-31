// How Sparetime's rooms are made: the beam, hollows, panelled fronts, windows, ledges and shelves that Home, the App Store and
// Settings are all built from. No React.
import { SETTINGS, SETTINGS_CLOSE, engrave } from "./home-lettering.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { LIGHT, drawValley } from "./valley-view.js";
import { lay, peg, tint } from "./wood.js";

export const HEAD = 34; // the beam
export const SILL = 8;
export const PLINTH = 13;
export const BELL = 26; // moments a bell rings for
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const stepped = (x, y, value) => {
  const at = value / 8;
  const low = Math.floor(at);
  return Math.max(13, Math.min(247, (low + (at - low > (DITHER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 1 : 0)) * 8));
};
/** Light falling on what's there: `much` at (cx, cy), gone `wide` away. */
export function glow(p, { x, y, w, h }, cx, cy, much, wide) {
  for (let b = y; b < y + h; b += 1) for (let a = x; a < x + w; a += 1) {
    const add = Math.exp(-(((a - cx) / wide) ** 2) - ((b - cy) / (wide * 0.8)) ** 2) * much;
    if (add > 0.5) p.set(a, b, Math.min(247, p.pixels[b * p.width + a] + stepped(a, b, add + 13) - 13));
  }
}
/** Pale boards, to lay words on. */
export function boards(width, height, hour) {
  const p = new PixelBuffer(width, height);
  lay(p, 0, 0, width, height, hour.back + 8, 71, { knots: 2, strength: 0.6 });
  return p;
}
export const opaque = (gray) => ((255 << 24) | (gray << 16) | (gray << 8) | gray) >>> 0;
/** What a moving picture draws with: one pixel, and a box of them, kept inside the picture. */
export function brushes(target, w, h) {
  const put = (px, py, gray) => {
    const x = Math.round(px);
    const y = Math.round(py);
    if (x >= 0 && y >= 0 && x < w && y < h) target[y * w + x] = opaque(gray);
  };
  const box = (x, y, a, b, gray) => {
    for (let j = 0; j < b; j += 1) for (let i = 0; i < a; i += 1) put(x + i, y + j, gray);
  };
  return { put, box };
}

/** A hollow in the wood: dark under its upper edge, light on its lower one. */
export function hollow(p, x, y, w, h, back, { light, dark }) {
  p.rect(x - 1, y - 1, w + 2, h + 2, 13);
  tint(p, x - 1, y + h + 1, w + 3, 1, 44);
  p.rect(x, y, w, h, back);
  p.rect(x, y, w, 2, 13);
  p.rect(x, y + 2, w, 2, Math.max(13, back - 34));
  p.rect(x, y + 2, 1, h - 2, dark);
}
/** A line cut round with a round chisel: shade on the near side, light on the far one. */
function groove(p, x, y, w, h) {
  tint(p, x, y, w, 1, -84); tint(p, x, y + 1, 1, h - 1, -84); tint(p, x + 1, y + 1, w - 2, 1, 40); tint(p, x + 1, y + 2, 1, h - 3, 34);
  tint(p, x + 1, y + h - 1, w - 1, 1, -84); tint(p, x + w - 1, y + 1, 1, h - 2, -84); tint(p, x, y + h, w + 1, 1, 44); tint(p, x + w, y, 1, h, 34);
}
/** A door or a drawer's front, made as they're made: two uprights, two rails pegged between them, and a panel let in. `upright` is which way its panel's grain runs. */
export function front(p, { x, y, w, h }, gray, seed, frame, upright = h > 60) {
  p.rect(x - 1, y - 1, w + 2, h + 2, 13);
  lay(p, x + frame, y + frame, w - frame * 2, h - frame * 2, gray + 6, seed, { upright, knots: upright ? 1 : 0, strength: 0.8 });
  lay(p, x, y, w, frame, gray, seed + 1); lay(p, x, y + h - frame, w, frame, gray, seed + 2);
  lay(p, x, y, frame, h, gray + 4, seed + 3, { upright: true }); lay(p, x + w - frame, y, frame, h, gray - 3, seed + 4, { upright: true });
  for (const a of [x + frame - 1, x + w - frame]) for (const b of [y, y + h - frame]) tint(p, a, b, 1, frame, -44); // the joints
  groove(p, x + frame - 1, y + frame - 1, w - frame * 2 + 1, h - frame * 2 + 1);
  if (frame > 5) for (const a of [x + 2, x + w - 5]) for (const b of [y + 2, y + h - 6]) peg(p, a, b);
  tint(p, x, y, w, 1, 50); tint(p, x, y + 1, 1, h - 1, 26); tint(p, x, y + h - 1, w, 1, -58); tint(p, x + w - 1, y + 1, 1, h - 1, -40);
}
/** The opening a picture sits behind. */
export function opening(p, { x, y, w, h }) {
  tint(p, x - 3, y - 3, w + 6, 1, -60); tint(p, x - 3, y - 2, 1, h + 5, -46); tint(p, x - 2, y - 2, w + 4, 1, -84); tint(p, x - 2, y - 1, 1, h + 3, -66);
  tint(p, x - 2, y + h + 1, w + 5, 1, 34); tint(p, x + w + 1, y - 1, 1, h + 3, 24); tint(p, x - 2, y + h + 2, w + 5, 1, 54); p.rect(x - 1, y - 1, w + 2, h + 2, 13);
}
export function wall(p, w, to, level, pools) {
  for (let y = HEAD; y < to; y += 1) for (let x = 0; x < w; x += 1) p.set(x, y, stepped(x, y, level + pools.reduce((sum, [a, b, much, wide]) => sum + Math.exp(-(((x - a) / wide) ** 2) - ((y - b) / (wide * 0.8)) ** 2) * much, 0)));
}
export const shader = (p, w, to) => (x, y, a, b, by = 34) => { for (let j = Math.max(HEAD, y); j < Math.min(to, y + b); j += 1) for (let i = Math.max(0, x); i < Math.min(w, x + a); i += 1) p.set(i, j, Math.max(13, p.pixels[j * w + i] - by)); };
/** The beam, with a key for the way home let into it, and the room's name: a recess `sign` wide for lit letters, or its name cut into the wood, set `loose` or `close`. */
export function beam(p, w, hour, narrow, sign = 0, [loose, close] = [SETTINGS, SETTINGS_CLOSE]) {
  lay(p, 0, 0, w, HEAD, hour.wood, 11, { knots: Math.max(1, Math.round(w / 210)) });
  tint(p, 0, 0, w, 1, 48); tint(p, 0, HEAD - 5, w, 1, -76); tint(p, 0, HEAD - 4, w, 1, 46); tint(p, 0, HEAD - 3, w, 2, -34); p.rect(0, HEAD - 1, w, 1, 13);
  const tight = w < 230, back = { x: 5, y: 4, w: tight ? 22 : 45, h: 22 };
  p.rect(back.x - 1, back.y - 1, back.w + 2, back.h + 2, 13); tint(p, back.x - 1, back.y + back.h + 1, back.w + 3, 1, 48);
  const name = sign ? { wide: sign } : tight ? close : loose, left = back.x + back.w + 8;
  const x = narrow ? Math.max(left - 3, Math.round((w - name.wide) / 2) + (tight ? 10 : 0)) : left + 4;
  if (sign) hollow(p, x - 4, 5, sign + 8, 20, 23, hour); else engrave(p, x, 5, name.pixels, Math.min(247, hour.wood + 62));
  return { back, title: { x, y: 5, w: name.wide, h: 22 } };
}
export function ledge(p, w, y, hour, tall = SILL) {
  lay(p, 0, y, w, tall, hour.lip, 23, { strength: 0.9 }); tint(p, 0, y, w, 1, 46);
  p.rect(0, y + tall - 4, w, 1, hour.dark); tint(p, 0, y + tall - 3, w, 2, -78); p.rect(0, y + tall - 1, w, 1, 13);
}
/** What a room stands on: one long board, proud of the front, as Home's is. */
export function plinth(p, w, h, hour) {
  const y = h - PLINTH; p.rect(0, y, w, 1, 13);
  lay(p, 0, y + 1, w, PLINTH - 1, hour.wood + 6, 97, { knots: Math.max(1, Math.round(w / 260)), strength: 0.9 });
  tint(p, 0, y + 1, w, 1, 50); tint(p, 0, y + 2, w, 1, 22); tint(p, 0, h - 2, w, 1, -44); p.rect(0, h - 1, w, 1, 13);
  for (const x of [2, w - 5]) peg(p, x, y + 5);
}
/** Shelves of any depth: three rows, a board to each column, to repeat. */
export function shelves(width, columns, row, lip, hour) {
  const p = new PixelBuffer(width, row * 3), deep = row - lip;
  for (let c = 0; c < columns; c += 1) {
    const [a, b] = [c, c + 1].map((n) => Math.round((n * width) / columns));
    lay(p, a, 0, b - a, row * 3, hour.back + ((c * 37) % 15) - 7, 70 + c * 7, { upright: true, knots: c % 3 === 1 ? 2 : 1, strength: 0.72 });
    if (c) { tint(p, a, 0, 1, row * 3, -62); tint(p, a + 1, 0, 1, row * 3, 22); }
  }
  for (let r = 0; r < 3; r += 1) {
    const y = r * row;
    p.rect(0, y, width, 1, 13); tint(p, 0, y + 1, width, 3, -62); tint(p, 0, y + 4, width, 3, -26);
    p.rect(0, y, 1, deep, 13); tint(p, 1, y + 7, 2, deep - 7, -26); p.rect(width - 1, y, 1, deep, 13);
    lay(p, 0, y + deep - 2, width, 2, hour.light - 8, 30 + r, { strength: 0.6 }); tint(p, 0, y + deep - 1, width, 1, -20);
    lay(p, 0, y + deep, width, lip, hour.lip, 40 + r * 5, { strength: 0.7 }); tint(p, 0, y + deep, width, 1, 34); tint(p, 0, y + row - 2, width, 1, -44); p.rect(0, y + row - 1, width, 1, 13);
  }
  return p;
}
/** A window on the valley, let into the wall. Returns how to draw its weather. */
export function windowOn(p, win, part, shade) {
  const day = part === "day" || part === "morning", bar = 4, frame = day ? 70 : 40, shine = day ? 163 : 92;
  shade(win.x + 2, win.y, win.w + 3, win.h);
  p.rect(win.x - 1, win.y - 1, win.w + 2, win.h + 1, 13);
  const out = new PixelBuffer(win.w, win.h), beacon = drawValley(out, win.w, win.h, part);
  const cy = Math.round(win.h * (win.h < 70 ? 0.44 : 0.3)), posts = win.w > 170 ? [1, 2].map((i) => Math.round((win.w - bar) * i / 3)) : [Math.round((win.w - bar) / 2)];
  for (const [x, y, a, b] of [[0, 0, win.w, bar], [0, 0, bar, win.h], [win.w - bar, 0, bar, win.h], [0, cy, win.w, 3], ...posts.map((x) => [x, 0, bar, win.h])]) { out.rect(x, y, a, b, frame); out.outdoors(x, y, a, b, false); out.rect(x, y + b, a > bar ? a : 0, 1, 13); out.rect(x + a, y, b > bar ? 1 : 0, b, 13); }
  out.rect(0, 0, win.w, 1, shine); out.rect(0, 0, 1, win.h, shine);
  for (let y = 0; y < win.h; y += 1) for (let x = 0; x < win.w; x += 1) { const [a, b] = [y * win.w + x, (win.y + y) * p.width + win.x + x]; p.pixels[b] = out.pixels[a]; p.open[b] = out.open[a]; }
  const random = seeded(9), drops = Array.from({ length: Math.round((win.w * win.h) / 330) }, () => ({ x: win.x + ((random() * win.w) | 0), y: random() * win.h, speed: 2.4 + random() * 2.2, long: 2 + ((random() * 3) | 0) }));
  return (put, n) => {
    for (const { x, y, speed, long } of drops) { const from = win.y + ((y + n * speed) % win.h | 0); for (let j = from; j < from + long && j < win.y + win.h; j += 1) if (p.open[j * p.width + x]) put(x, j, LIGHT[part].rain); }
    if (n % 24 < 12) for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) { const [x, y] = [win.x + beacon.x + a, win.y + beacon.y + b]; if (p.open[y * p.width + x]) put(x, y, 247); }
  };
}
