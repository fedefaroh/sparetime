// What goes by outside the carriage: far hills with the mast on them, then houses and trees, then the hedge and the telegraph
// poles beside the line, each at its own pace. And the window it's seen through, with its blind. No React.
import { opaque } from "./joinery.js";
import { PixelBuffer, seeded, toneOf } from "./pixel-buffer.js";
import { LIGHT } from "./valley-view.js";

const NONE = 255 + 1, INK = 13;
export const PACE = [0.7, 3, 11, 34]; // drawn pixels a second: the hills, the fields, the hedge, the poles

/** A picture `long` by `h` that joins up with itself at its ends, clear wherever nothing's drawn. */
function strip(long, h) {
  const inked = new PixelBuffer(long, h), at = new Int16Array(long * h).fill(NONE), wrap = (x) => ((x % long) + long) % long;
  const set = (x, y, gray) => { const a = wrap(Math.round(x)), b = Math.round(y); if (b >= 0 && b < h) at[b * long + a] = gray; };
  const shade = (x, y, light) => { const a = wrap(Math.round(x)), b = Math.round(y); if (b < 0 || b >= h) return; inked.shade(a, b, light); at[b * long + a] = inked.pixels[b * long + a]; };
  const rect = (x, y, w, tall, gray) => { for (let j = 0; j < tall; j += 1) for (let i = 0; i < w; i += 1) set(x + i, y + j, gray); };
  /** Ground whose top is `top(x)`, made only of waves that fit the strip exactly. */
  const ground = (top, light, lip = 0) => { for (let x = 0; x < long; x += 1) { const from = Math.round(top(x)); for (let y = from; y < h; y += 1) shade(x, y, light + (y === from ? lip : 0)); } };
  return { at, long, set, shade, rect, ground, wave: (x, times, much, turn = 0) => Math.sin((x / long) * Math.PI * 2 * times + turn) * much };
}

function mast(s, x, foot, tall, gray) {
  for (let i = 0; i < tall; i += 1) { const half = Math.round((i / tall) * tall * 0.13); s.set(x - half, foot - tall + i, gray); s.set(x + half, foot - tall + i, gray); if (i % 4 === 0) s.rect(x - half, foot - tall + i, half * 2 + 1, 1, gray); }
  for (let i = 1; i < 5; i += 1) s.set(x, foot - tall - i, gray);
}
function house(s, x, foot, w, tall, { wall, roof, lit }, seed) {
  s.rect(x, foot - tall, w, tall + 4, wall); const up = Math.round(w * 0.36);
  for (let i = 0; i <= up; i += 1) s.rect(x - 1 + Math.round((i * w) / up / 2.4), foot - tall - i, w + 2 - Math.round((i * w) / up / 1.2), 1, roof);
  s.rect(x + w - 4, foot - tall - up - 2, 2, up, roof);
  for (let i = 0; i < Math.floor((w - 3) / 5); i += 1) s.rect(x + 2 + i * 5, foot - tall + 3, 2, 3, (seed + i) % 3 ? lit : roof);
}
function tree(s, x, foot, tall, gray) { for (let i = 0; i < tall; i += 1) s.rect(x - Math.round((i / tall) * tall * 0.24), foot - tall + i, Math.round((i / tall) * tall * 0.24) * 2 + 1, 1, gray); }
function bush(s, x, foot, r, gray) { for (let y = -r; y <= 0; y += 1) for (let i = -r; i <= r; i += 1) if (i * i + y * y <= r * r + r * 0.5) s.set(x + i, foot + y, gray); }

/** The view, `w` by `h`. `paint(target, seconds, blind)`: `blind` is how far down it is, from 0 to 1. */
export function createView(w, h, part) {
  const { top, horizon, hills, tree: leaf, town } = LIGHT[part], dark = part === "night" || part === "evening", k = Math.max(0.6, h / 62), line = Math.round(h * 0.56);
  const sky = new PixelBuffer(w, h), random = seeded(173);
  sky.wash(0, 0, w, h, (x, y) => top + (horizon - top) * Math.min(1, y / line) ** 1.3);
  if (part === "night") for (let i = 0; i < w / 7; i += 1) sky.set(random() * w, random() * line * 0.8, i % 3 ? 163 : 247);
  const mx = Math.round(w * 0.2), r = Math.round(6 * k), my = Math.round(h * 0.26);
  if (dark) { sky.disc(mx, my, r, 247); sky.disc(mx - Math.round(r * 0.3), my - Math.round(r * 0.2), Math.round(r * 0.28), 204); sky.rect(mx + Math.round(r * 0.3), my + Math.round(r * 0.4), 2, 2, 204); }
  else for (let i = 0; i < Math.max(2, w / 110); i += 1) { const x = random() * w, y = 4 + random() * line * 0.5, long = 16 + random() * 22; sky.rect(x, y, long, 1, 247); sky.rect(x + 5, y - 1, long * 0.5, 1, 247); sky.rect(x - 4, y + 1, long * 0.7, 1, 232); }

  const far = strip(w + 260, h), fields = strip(w + 330, h), hedge = strip(w + 190, h), wires = strip(Math.max(w + 40, 170), h);
  const hill = (x) => line - 6 * k + far.wave(x, 2, 4 * k) + far.wave(x, 5, 2 * k, 1);
  far.ground(hill, hills[0], part === "night" ? 0.08 : 0.06);
  const mastAt = Math.round(far.long * 0.64); mast(far, mastAt, hill(mastAt) + 2, Math.round(24 * k), toneOf(hills[1] * 0.7));
  const second = (x) => line + 4 * k + far.wave(x, 3, 2.5 * k, 2); far.ground(second, (hills[0] + hills[1]) / 2, 0.05);
  const land = (x) => line + 10 * k + fields.wave(x, 2, 2.5 * k, 1) + fields.wave(x, 5, k); fields.ground(land, hills[1], 0.08);
  for (let x = 0; x < fields.long; x += 1) for (let y = Math.round(land(x)) + 3; y < h; y += 5) if ((x + y * 3) % 11 < 6) fields.shade(x, y, hills[1] - 0.08);
  const walls = { wall: toneOf(dark ? town + 0.05 : 0.86), roof: toneOf(dark ? 0.02 : 0.22), lit: dark ? 247 : 52 };
  for (let i = 0, x = 12; x < fields.long - 30; i += 1) { const kind = i % 7; if (kind === 0 || kind === 1 || kind === 4) { const wide = Math.round((12 + ((i * 5) % 9)) * k); house(fields, x, Math.round(land(x + wide / 2)) + 2, wide, Math.round((8 + (i % 3) * 2) * k), walls, i); x += wide + 5; } else { tree(fields, x, Math.round(land(x)) + 3, Math.round((9 + ((i * 7) % 8)) * k), leaf === INK ? INK : toneOf(hills[2] + 0.06)); x += 7 + ((i * 11) % 26); } }
  const verge = (x) => h - 7 * k + hedge.wave(x, 4, k); for (let x = 0; x < hedge.long; x += 6 + ((x * 7) % 9)) bush(hedge, x, Math.round(verge(x)) + 3, Math.round((4 + ((x * 5) % 4)) * k), toneOf(hills[2] * 0.9 + (x % 3 ? 0 : 0.07)));
  hedge.ground(verge, hills[2] * 0.8, 0.1); for (let x = 0; x < hedge.long; x += 9) hedge.set(x + ((x * 13) % 7), h - 3 * k + ((x * 5) % 4), toneOf(hills[1]));
  const pole = Math.round(wires.long / 2), high = Math.round(h * 0.17), tone = dark ? 30 : 40;
  for (const y of [high + 1, high + 5]) for (let x = 0; x < wires.long; x += 1) wires.set(x, y + Math.round(Math.sin((((x - pole + wires.long) % wires.long) / wires.long) * Math.PI) * 5 * k), dark ? 52 : 84);
  wires.rect(pole - 1, high - 5, 3, h, tone); wires.rect(pole - 6, high, 13, 1, tone); wires.rect(pole - 5, high + 4, 11, 1, tone); for (const x of [-6, 6]) wires.rect(pole + x, high - 2, 1, 2, tone);

  // The window: a rail along the top and bottom, a post every so often, and the light on the glass.
  const many = Math.max(1, Math.round(w / 190)), posts = Array.from({ length: many - 1 }, (_, i) => Math.round(((i + 1) * w) / many)), frame = new Int16Array(w * h).fill(NONE), edge = (x, y, gray) => { if (x >= 0 && x < w) frame[y * w + x] = gray; };
  for (let y = 0; y < h; y += 1) for (const x of [...posts, 0, w - 1]) for (let i = -4; i <= 4; i += 1) edge(x + i, y, Math.abs(i) === 4 ? INK : i === -3 ? 122 : i === 3 ? 30 : 62);
  for (let x = 0; x < w; x += 1) { edge(x, 0, INK); edge(x, 1, 52); edge(x, 2, INK); edge(x, h - 1, INK); }
  const cloth = dark ? 122 : 163;
  return {
    posts,
    paint(target, seconds, blind = 0) {
      const down = Math.round(blind * (h - 5)) + 3, moved = [far, fields, hedge, wires].map((s, i) => Math.floor(seconds * PACE[i]) % s.long), layers = [far, fields, hedge, wires];
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
        const at = y * w + x; let gray = frame[at];
        if (gray === NONE && y < down + 3) gray = y < down ? (y % 6 === 5 ? cloth - 34 : cloth + ((x * 7 + y * 3) % 13 === 0 ? -14 : 0)) : y === down ? INK : y === down + 1 ? 84 : INK;
        if (gray === NONE) { gray = sky.pixels[at]; for (let i = 0; i < 4; i += 1) { const { at: from, long } = layers[i], px = from[y * long + ((x + moved[i]) % long)]; if (px !== NONE) gray = px; } }
        target[at] = opaque(gray);
      }
      // A cord with a ring on the end of each blind, to pull it by.
      for (let i = 0; i < many; i += 1) { const x = Math.round(((i + 0.5) * w) / many); for (let y = down + 3; y < Math.min(h - 2, down + 8); y += 1) target[y * w + x] = opaque(INK); for (const [a, b] of [[-1, 8], [0, 8], [1, 8], [-2, 9], [2, 9], [-2, 10], [2, 10], [-1, 11], [0, 11], [1, 11]]) if (down + b < h - 1) target[(down + b) * w + x + a] = opaque(dark ? 232 : INK); }
    },
  };
}
