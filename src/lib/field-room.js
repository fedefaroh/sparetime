// Hangman's place: the edge of a cornfield, and the shed behind it. Out in the field the word is on the fence, and the letters
// hang on their nails underneath. In the shed the words are kept in crates, and there's a slate to chalk one on. No React.
import { glow, hollow, opaque, shader } from "./joinery.js";
import { HEAD, lintel, planks, shapeOf } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const INK = 13, KEY = 24;
export const NAMES = ["Hangman"];
export const ALPHABET = [..."abcdefghijklmnopqrstuvwxyz"];
export const CRATES = ["any", "kitchen", "garden", "weather", "workshop", "music", "journeys", "creatures", "valley"];
const LEAST = { wide: 300, low: 187, narrow: 284 };

const split = (x, w, count, gap) => Array.from({ length: count }, (_, i) => { const a = Math.round(x + (i * (w + gap)) / count), b = Math.round(x + ((i + 1) * (w + gap)) / count) - gap; return { x: a, w: b - a }; });

/** Out in the field. `scene` is the picture, `says` the rail the words are cut into, `keys` a tag for each letter, `foot` the four keys under them. */
export function planField(W, H) {
  const base = shapeOf(W, H, LEAST), { w, h, shape } = base;
  if (shape === "low") {
    const side = 182, x = w - side + 3, wide = side - 6, says = { x, y: HEAD + 1, w: wide, h: 28 }, top = HEAD + 31, footY = h - KEY - 3, tall = Math.min(26, Math.floor((footY - 3 - top) / 4));
    return { ...base, scene: { x: 0, y: HEAD, w: w - side, h: h - HEAD }, says, keys: letters(x, top, wide, 7, tall), foot: split(x, wide, 4, 2).map((one) => ({ ...one, y: footY, h: KEY })) };
  }
  const wide = shape === "wide", x = wide ? Math.max(6, Math.round((w - 760) / 2)) : Math.max(3, Math.round((w - 380) / 2)), long = w - x * 2;
  const footY = h - KEY - (wide ? 7 : 3), tall = wide ? 30 : KEY, rows = wide ? 2 : 4, top = footY - rows * tall - 5, says = { x: x + (wide ? 4 : 3), y: top - (wide ? 28 : 34), w: long - (wide ? 8 : 6), h: wide ? 24 : 31 };
  return { ...base, scene: { x: 0, y: HEAD, w, h: says.y - HEAD - 2 }, says, keys: letters(x, top, long, wide ? 13 : 7, tall), foot: split(wide ? x + 2 : x, wide ? long - 4 : long, 4, wide ? 8 : 2).map((one) => ({ ...one, y: footY, h: KEY })) };
}
/** Tags in rows. A last row that isn't full sits in the middle. */
function letters(x, y, w, across, tall) {
  const places = split(x, w, across, 0), over = ALPHABET.length % across, step = places[1].x - places[0].x;
  return ALPHABET.map((_, i) => { const row = Math.floor(i / across), last = over && row === Math.floor(ALPHABET.length / across); const at = places[i % across]; return { x: at.x + (last ? Math.round(((across - over) * step) / 2) : 0), y: y + row * tall, w: at.w, h: tall }; });
}

/** In the shed. `crates` are the boxes of words, `levels` how hard, `words` what's been found in the one that's chosen, `out` the way back to the field, and `slate` where a word is chalked up for somebody. */
export function planShed(W, H) {
  const base = shapeOf(W, H, LEAST), { w, h, shape } = base, gap = 4;
  const slateW = Math.min(w - 20, 330), slateH = Math.min(h - HEAD - 26, 206), slate = { x: Math.round((w - slateW) / 2), y: HEAD + Math.max(13, Math.round((h - HEAD - slateH) * 0.42)), w: slateW, h: slateH };
  if (shape === "narrow") {
    const long = Math.min(w - 8, 380), x = Math.round((w - long) / 2), rowsY = HEAD + 35, tall = Math.min(44, Math.floor((h - rowsY - 74) / 5)), pairs = split(x, long, 2, gap);
    const crates = CRATES.map((_, i) => (i ? { ...pairs[(i - 1) % 2], y: rowsY + (1 + ((i - 1) >> 1)) * tall, h: tall - gap } : { x, w: long, y: rowsY, h: tall - gap }));
    const wordsY = rowsY + tall * 5 + 1, footY = h - KEY - 4;
    return { ...base, slate, crates, levels: split(x + 1, long - 2, 3, 2).map((one) => ({ ...one, y: HEAD + 6, h: KEY })), words: { x: x + 1, y: wordsY, w: long - 2, h: footY - wordsY - 5 }, out: { x: x + 1, y: footY, w: long - 2, h: KEY } };
  }
  const low = shape === "low", side = low ? 148 : Math.min(208, Math.round(w * 0.32)), edge = low ? 4 : 10, right = w - side - edge, top = HEAD + (low ? 5 : 12), foot = h - (low ? 4 : 12);
  const cols = split(edge, right - edge - (low ? 5 : 12), 3, low ? 4 : 10), step = (foot - top + (low ? 4 : 10)) / 3;
  const crates = CRATES.map((_, i) => ({ ...cols[i % 3], y: Math.round(top + Math.floor(i / 3) * step), h: Math.round(step) - (low ? 4 : 10) }));
  const levels = split(right + 1, side - 2, 3, 2).map((one) => ({ ...one, y: top + 1, h: KEY })), out = { x: right + 1, y: foot - KEY - 1, w: side - 2, h: KEY }, wordsY = top + KEY + 8;
  return { ...base, slate, crates, levels, words: { x: right + 1, y: wordsY, w: side - 2, h: out.y - wordsY - 7 }, out };
}

const arc = (cx, cy, rx, ry, from = 0, to = 6.3) => Array.from({ length: 25 }, (_, i) => { const a = from + ((to - from) * i) / 24; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
/** What's branded on each crate. */
const BRANDS = {
  any: [[[-13, -8], [13, -8], [13, 8], [-13, 8], [-13, -8]], [[-13, -2], [13, -2]], arc(0, -4.5, 1.5, 1.5), [[-4, -8], [-7, -13], [-1, -9], [0, -14], [2, -9], [7, -13], [4, -8]]],
  kitchen: [arc(0, 3, 9, 7), [[-5, -4], [5, -4]], [[0, -4], [0, -7]], [[8, 0], [14, -4]], arc(0, -2, 9, 9, 3.4, 6.0)],
  garden: [[[0, 11], [0, -3]], arc(-5, -4, 5, 3.4), arc(5, -7, 5, 3.4), [[-9, 11], [9, 11]], [[0, 3], [-6, 0]], [[0, 1], [6, -2]]],
  weather: [arc(-5, -2, 5, 5, 1.8, 5), arc(2, -5, 6, 6, 3.5, 6.2), arc(8, -1, 4, 4, 4.6, 7.8), [[-6, 3], [8, 3]], [[-5, 6], [-7, 11]], [[1, 6], [-1, 11]], [[7, 6], [5, 11]]],
  workshop: [[[-9, -9], [6, -9], [9, -5], [6, -3], [-9, -3], [-9, -9]], [[-3, -3], [-3, 12]], [[1, -3], [1, 12]], [[-3, 12], [1, 12]]],
  music: [arc(-6, 8, 4, 3), arc(7, 5, 4, 3), [[-2, 8], [-2, -9], [11, -12], [11, 5]], [[-2, -5], [11, -8]]],
  journeys: [[[-13, 5], [13, 5], [8, 11], [-8, 11], [-13, 5]], [[0, 5], [0, -12]], [[0, -12], [10, 2], [0, 2]], [[-3, -8], [-9, 2], [-3, 2], [-3, -8]]],
  creatures: [arc(0, 0, 9, 5), [[8, 0], [14, -5], [14, 5], [8, 0]], [[-5, -1], [-4, -1]], arc(-1, 0, 2, 4, -1.3, 1.3), [[-2, -5], [2, -9], [4, -4]]],
  valley: [[[-15, 9], [-6, 0], [0, 5], [5, 1], [15, 9]], [[7, 2], [9, -12], [11, 5]], [[8, -4], [10, -4]], [[-15, 9], [15, 9]], arc(-7, -7, 3, 3)],
};
function brand(p, id, cx, cy, k, gray, light) {
  for (const [dx, tone] of [[1, light], [0, gray]]) for (const points of BRANDS[id]) for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1], points[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * k * 1.6));
    for (let t = 0; t <= n; t += 1) p.rect(Math.round(cx + (a[0] + ((b[0] - a[0]) * t) / n) * k) + dx, Math.round(cy + (a[1] + ((b[1] - a[1]) * t) / n) * k) + dx, k > 0.9 ? 2 : 1, k > 0.9 ? 2 : 1, tone);
  }
}

let kept = null;
const once = (plan, part, name, make) => { if (kept?.plan !== plan || kept.part !== part) kept = { plan, part, ...make(name) }; return kept; };
const still = (plan, { back, title }, own) => { const base = Uint32Array.from(own.pixels, opaque); return { width: plan.w, height: plan.h, back, title, display: plan.display, pixels: own, steady: true, frame(target) { target.set(base); } }; };
const copy = (plan, from) => { const own = new PixelBuffer(plan.w, plan.h); own.pixels.set(from.pixels); return own; };

/** The wood round the field. The picture draws itself. `used` says of each letter: true for one in the word, false for one that isn't. */
export function drawFieldRoom(plan, part, used) {
  const { w, h, scene, says, keys, foot, shape } = plan, hour = HOUR[part], low = shape === "low", dark = part === "night" || part === "evening";
  const made = once(plan, part, "field", () => {
    const p = new PixelBuffer(w, h), x = low ? scene.w : 0, railY = low ? HEAD : scene.y + scene.h;
    planks(p, x, HEAD, w - x, h - HEAD, hour.back - (dark ? 36 : 22), 911);
    if (low) { p.rect(x, HEAD, 2, h - HEAD, INK); tint(p, x + 2, HEAD, 3, h - HEAD, -40); }
    // The rail the words are cut into.
    const tall = says.y + says.h - railY + 1;
    lay(p, x + (low ? 2 : 0), railY + 1, w - x, tall, hour.wood, 921, { knots: 3 }); p.rect(x, railY, w - x, 1, INK); tint(p, x, railY + 1, w - x, 1, 50); tint(p, x, railY + tall - 2, w - x, 2, -50); p.rect(x, railY + tall, w - x, 1, INK); tint(p, x, railY + tall + 1, w - x, 3, -44);
    const { back, title } = lintel(p, plan, hour, NAMES);
    // Each letter's nail, and where its tag has kept the boards from fading.
    for (const key of keys) { tint(p, key.x + 2, key.y + 3, key.w - 4, key.h - 5, -26); p.rect(key.x + (key.w >> 1), key.y + 1, 2, 2, INK); }
    for (const key of foot) tint(p, key.x, key.y + key.h, key.w, 2, -40);
    return { p, back, title };
  });
  const own = copy(plan, made.p), shade = shader(own, w, h);
  keys.forEach((key, i) => {
    const { x, y, w: kw, h: kh } = { x: key.x + 2, y: key.y + 2, w: key.w - 4, h: key.h - 5 }, found = used[ALPHABET[i]];
    if (found === false) return; // taken down, and only its mark is left
    if (found) { hollow(own, x, y, kw, kh, 23, hour); return; }
    shade(x + 2, y + kh + 1, kw - 1, 2); own.rect(x - 1, y - 1, kw + 2, kh + 2, INK);
    lay(own, x, y, kw, kh, Math.min(236, hour.lip + 6), 931 + i, { strength: 0.8, knots: i % 5 === 2 ? 1 : 0 });
    tint(own, x, y, kw, 1, 36); tint(own, x, y, 1, kh, 18); tint(own, x, y + kh - 2, kw, 2, -52); tint(own, x + kw - 1, y, 1, kh, -34);
    own.rect(x + (kw >> 1) - 1, y, 2, 2, INK);
  });
  return still(plan, made, own);
}

function shedWall(plan, part) {
  const { w, h } = plan, hour = HOUR[part], p = new PixelBuffer(w, h), dark = part === "night" || part === "evening";
  planks(p, 0, HEAD, w, h - HEAD, hour.back - (dark ? 42 : 30), 951);
  tint(p, 0, HEAD, w, 6, -34);
  const { back, title } = lintel(p, plan, hour, NAMES);
  return { p, back, title, hour, dark };
}

/** The shed, with its crates. The one that's chosen is pulled out into the light. */
export function drawShed(plan, part, chosen) {
  const { w, crates, words, h, shape } = plan;
  const made = once(plan, part, "shed", () => {
    const wall = shedWall(plan, part), { p, hour, dark } = wall;
    hollow(p, words.x, words.y, words.w, words.h, 23, hour);
    if (dark) glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, w * 0.5, HEAD + 10, 30, w * 0.5);
    return wall;
  });
  const own = copy(plan, made.p), { hour } = made, shade = shader(own, w, h);
  crates.forEach((crate, i) => {
    const on = CRATES[i] === chosen, { x, y, w: cw, h: ch } = crate, slats = ch >= 60 ? 3 : ch >= 34 ? 2 : 1, each = Math.floor(ch / slats), gray = on ? Math.min(238, hour.lip + 14) : hour.wood - 16;
    shade(x + 3, y + 3, cw + (on ? 3 : 0), ch + (on ? 3 : 0)); own.rect(x - 1, y - 1, cw + 2, ch + 2, INK);
    for (let s = 0; s < slats; s += 1) { const sy = y + s * each, sh = s === slats - 1 ? ch - s * each : each - 1; lay(own, x, sy, cw, sh, gray - s * 3, 961 + i * 7 + s, { knots: (i + s) % 2 }); tint(own, x, sy, cw, 1, 40); tint(own, x, sy + sh - 1, cw, 1, -48); if (s) own.rect(x, sy - 1, cw, 1, INK); }
    const end = shape === "wide" ? 9 : 6;
    for (const a of [x, x + cw - end]) { lay(own, a, y, end, ch, gray + 6, 971 + i + a, { upright: true }); tint(own, a, y, 1, ch, 30); tint(own, a + end - 1, y, 1, ch, -54); tint(own, a, y, end, 1, 40); tint(own, a, y + ch - 2, end, 2, -54); if (end > 6) { peg(own, a + 3, y + 4); peg(own, a + 3, y + ch - 9); } }
    if (ch >= 60) brand(own, CRATES[i], x + cw / 2, y + (ch - 30) / 2 + 2, Math.min(1.7, (ch - 36) / 27), on ? 30 : 52, Math.min(247, gray + 34));
    else if (cw >= 118 && i) brand(own, CRATES[i], x + end + 18, y + ch / 2, Math.min(1, (ch - 8) / 26), on ? 30 : 52, Math.min(247, gray + 34));
  });
  return still(plan, made, own);
}

/** The slate, hung up on its string. */
export function drawSlate(plan, part) {
  const { slate } = plan;
  const made = once(plan, part, "slate", () => {
    const wall = shedWall(plan, part), { p, hour } = wall, { x, y, w, h } = slate, f = 6, shade = shader(p, plan.w, plan.h);
    const nail = { x: x + (w >> 1), y: Math.max(HEAD + 5, y - 22) };
    if (y - nail.y > 8) { for (const side of [-1, 1]) p.line(nail.x, nail.y, nail.x + side * w * 0.3, y - f, 40); p.disc(nail.x, nail.y, 2, INK); p.set(nail.x - 1, nail.y - 1, 220); } else for (const a of [x + 28, x + w - 29]) { p.rect(a, HEAD, 1, y - HEAD, 40); tint(p, a + 1, HEAD, 1, y - HEAD, -34); }
    shade(x - f + 4, y - f + 4, w + f * 2, h + f * 2); p.rect(x - f - 1, y - f - 1, w + f * 2 + 2, h + f * 2 + 2, INK);
    lay(p, x - f, y - f, w + f * 2, f, hour.lip, 981); lay(p, x - f, y + h, w + f * 2, f, hour.lip - 8, 983); lay(p, x - f, y, f, h, hour.lip - 2, 985, { upright: true }); lay(p, x + w, y, f, h, hour.lip - 10, 987, { upright: true });
    tint(p, x - f, y - f, w + f * 2, 1, 44); tint(p, x - f, y + h + f - 1, w + f * 2, 1, -56);
    for (const a of [x - f + 1, x + w + 2]) for (const b of [y - f + 1, y + h + 2]) peg(p, a, b);
    p.rect(x - 1, y - 1, w + 2, h + 2, INK); p.wash(x, y, w, h, (a, b) => 0.13 + Math.sin(a * 0.05 + b * 0.09) * 0.012 + Math.max(0, 0.03 - Math.abs(b - h * 0.3 - a * 0.2) / 900));
    return wall;
  });
  return still(plan, made, copy(plan, made.p));
}
