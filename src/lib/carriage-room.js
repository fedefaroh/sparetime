// The place of Cards: a table by the window of a train on the valley line. There's felt let into it to play on, and beside
// that what's been said, the keys, and the house of cards. No React.
import { CARD_TALL, NEEDS } from "./cards-layout.js";
import { hollow, opaque, shader } from "./joinery.js";
import { HEAD, lintel, shapeOf } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const INK = 13, KEY = 24, RIM = 5, FELT = 44;
export const NAMES = ["Cards"];
export const TABS = ["klondike", "freecell", "golf", "eights", "rummy", "deck"];
const LEAST = { wide: 300, low: 187, narrow: 284 };
const ACROSS = [7.1, 7.2, 5.4, 5.9, 6.3, 5.5]; // room for each name

const share = (x, w, weights, gap) => { const all = weights.reduce((a, b) => a + b, 0), room = w - gap * (weights.length - 1); let at = x; return weights.map((weight, i) => { const wide = i === weights.length - 1 ? x + w - Math.round(at) : Math.round((room * weight) / all), one = { x: Math.round(at), w: wide }; at += wide + gap; return one; }); };
/** How many CSS pixels wide a card is on felt `w` by `h`, for the game `id`. Bigger ones come in whole steps of the drawing, so every line in them is even. */
export function cardOn({ w, h }, scale, id) {
  const { wide, least } = NEEDS[id], most = Math.min((w * scale) / (wide + 0.4), (h * scale) / (least + 0.3), 154);
  return most >= 66 ? Math.floor(most / 22) * 22 : Math.floor(most);
}

/**
 * Where everything is for `id`: `tabs`, the `view` out of the window, the `felt` and the `card` size on it, `says` for how it stands,
 * and `keys`; wide, a `side` board has those on it with the `house` of cards, and otherwise it's a narrow one under the felt. `lid` is the case the cards came in, open, with the
 * `rules` in it, the `pocket` for a few cards, `choice` for how to play, and two keys. The deck is that same case, all one `page`.
 */
export function planCarriage(W, H, { id = "klondike", lid = false } = {}) {
  const base = shapeOf(W, H, LEAST), { w, h, shape } = base, wide = shape === "wide", low = shape === "low", deck = id === "deck";
  const x = wide ? Math.max(8, Math.round((w - 860) / 2)) : low ? 4 : Math.max(4, Math.round((w - 400) / 2)), long = w - x * 2;
  const tabs = share(x, long, wide ? Array(6).fill(1) : ACROSS, wide ? 6 : 2).map((one) => ({ ...one, y: HEAD + 2, h: KEY })), under = HEAD + KEY + 5, foot = h - (wide ? 8 : 3), made = { ...base, id, tabs, lid: null, felt: null, side: null, house: null, tally: null };
  const sill = 6, viewOf = (tall) => (tall >= 26 ? { x: 0, y: under, w, h: tall } : null), below = (view) => under + (view ? view.h + sill : 0) + (wide ? 9 : 5);
  if (lid || deck) {
    const view = viewOf(wide ? Math.min(92, h - 334) : 0), top = below(view), box = { x, y: top, w: long, h: foot - top }, inner = { x: x + 11, y: top + 11, w: long - 22, h: foot - top - 22 };
    if (deck) return { ...made, view, lid: box, page: inner };
    const across = wide || low, half = across ? Math.round(inner.w * (low ? 0.54 : 0.56)) : inner.w, right = across ? inner.x + half + 12 : inner.x, side = inner.x + inner.w - right;
    const keyY = inner.y + inner.h - KEY - 1, keys = share(right, side, [1.4, 1.1], 4).map((one) => ({ ...one, y: keyY, h: KEY })), choice = { x: right, y: keyY - (wide ? 34 : 27), w: side, h: KEY };
    const spare = (across ? keyY - 34 : choice.y - 4) - inner.y, tall = wide ? Math.min(spare - 8, 124) : low ? 0 : Math.min(62, spare - 184), pocket = tall >= 44 ? { x: right, y: across ? inner.y + 4 : choice.y - tall - 5, w: side, h: tall } : null;
    return { ...made, view, lid: box, rules: { x: inner.x, y: inner.y, w: half, h: across ? inner.h : (pocket ? pocket.y : choice.y) - inner.y - 4 }, pocket, choice, keys };
  }
  const needs = NEEDS[id], side = wide ? Math.min(212, Math.max(158, Math.round(long * 0.27))) : low ? 142 : 0, gap = wide ? 13 : 5, feltW = long - (side ? side + gap : 0) - RIM * 2, sayTall = wide ? 54 : 36;
  const bottom = side ? foot : foot - KEY - sayTall - 8, room = bottom - under - RIM * 2 - (wide ? 9 : 5);
  // The felt takes the height the game can use, and the window has what's left. It's kept back first where the cards stay big without it.
  const kept = wide ? cardOn({ w: feltW, h: room - 50 }, base.scale, id) : 0, card = kept >= 88 ? kept : cardOn({ w: feltW, h: room }, base.scale, id), use = Math.ceil(((needs.most + 0.3) * card) / base.scale), view = viewOf(low ? 0 : Math.min(wide ? 110 : 120, Math.max(room - use, wide ? Math.min(56, room - Math.ceil(((needs.least + 0.3) * card) / base.scale)) : 0) - sill));
  const top = below(view), felt = { x: x + RIM, y: top + RIM, w: feltW, h: bottom - top - RIM * 2 }, frame = { x, y: top, w: feltW + RIM * 2, h: bottom - top };
  if (!side) { const board = { x, y: bottom + 4, w: long, h: foot - bottom - 4 }, says = { x: x + 5, y: bottom + 6, w: long - 10, h: board.h - KEY - 7 }, keys = share(x + 3, long - 6, [1, 1, 1, 1], 2).map((one) => ({ ...one, y: foot - KEY - 4, h: KEY })); return { ...made, view, felt, frame, card, side: board, says, keys }; }
  const board = { x: x + long - side, y: top, w: side, h: foot - top }, pad = wide ? 9 : 4, inX = board.x + pad, inW = side - pad * 2, twos = share(inX, inW, [1, 1], 4), rowAt = (row) => board.y + board.h - pad - KEY * (2 - row) - (1 - row) * 5;
  const keys = [0, 1, 2, 3].map((n) => ({ ...twos[n % 2], y: rowAt(n >> 1), h: KEY })), says = { x: inX, y: board.y + pad, w: inW, h: wide ? sayTall : keys[0].y - board.y - pad - 4 };
  const from = says.y + says.h + 4, left = keys[0].y - from - 8, tally = wide && left >= 24 ? { x: inX, y: from, w: inW, h: 24 } : null, houseTall = Math.min(110, left - 30), house = tally && houseTall >= 40 ? { x: inX, y: keys[0].y - 8 - houseTall, w: inW, h: houseTall } : null;
  return { ...made, view, felt, frame, card, side: board, says, tally, house, keys };
}
/** How much felt there is, in card widths. A little is kept all round. */
export const roomOf = ({ felt, card, scale }) => ({ wide: (felt.w * scale) / card - 0.4, tall: (felt.h * scale) / card - 0.3 });
export { CARD_TALL };

function slab(p, { x, y, w, h }, gray, seed, shade) {
  shade(x + 3, y + 3, w, h); p.rect(x - 1, y - 1, w + 2, h + 2, INK); lay(p, x, y, w, h, gray, seed, { knots: 2, strength: 0.8 });
  tint(p, x, y, w, 1, 44); tint(p, x, y, 1, h, 22); tint(p, x, y + h - 2, w, 2, -50); tint(p, x + w - 1, y, 1, h, -36);
}
/** The case, open: dark leather with stitches round it, corners, and a pale lining. */
function drawCase(p, { x, y, w, h }, hour, shade) {
  shade(x + 3, y + 3, w, h); p.rect(x - 1, y - 1, w + 2, h + 2, INK);
  for (let b = 0; b < h; b += 1) for (let a = 0; a < w; a += 1) p.set(x + a, y + b, 52 + ((a * 7 + b * 13 + ((a * b) % 5)) % 9 === 0 ? 14 : 0));
  tint(p, x, y, w, 1, 40); tint(p, x, y, 1, h, 24); tint(p, x, y + h - 1, w, 1, -26);
  for (let a = 5; a < w - 5; a += 5) for (const b of [3, h - 5]) p.rect(x + a, y + b, 3, 1, 178); for (let b = 5; b < h - 5; b += 5) for (const a of [3, w - 5]) p.rect(x + a, y + b, 1, 3, 178);
  for (const [a, b, sx, sy] of [[0, 0, 1, 1], [w - 1, 0, -1, 1], [0, h - 1, 1, -1], [w - 1, h - 1, -1, -1]]) for (let i = 0; i < 9; i += 1) for (let j = 0; j < 9 - i; j += 1) p.set(x + a + i * sx, y + b + j * sy, i + j === 8 ? INK : i + j === 0 ? 163 : 122);
  const lining = Math.min(238, hour.lip + 8); p.rect(x + 7, y + 7, w - 14, h - 14, INK);
  for (let b = 8; b < h - 8; b += 1) for (let a = 8; a < w - 8; a += 1) p.set(x + a, y + b, lining - ((a + b) % 14 === 0 || (a - b + 1400) % 14 === 0 ? 11 : 0));
  tint(p, x + 8, y + 8, w - 16, 2, -46); tint(p, x + 8, y + 10, 2, h - 18, -28);
}

/** The carriage. What moves in it draws itself. */
export function drawCarriage(plan, part) {
  const { w, h, view, felt, frame, side, lid, tabs, keys } = plan, hour = HOUR[part], p = new PixelBuffer(w, h), shade = shader(p, w, h), dark = part === "night" || part === "evening";
  lay(p, 0, HEAD, w, KEY + 5, hour.wood - 10, 2041, { knots: 3 }); tint(p, 0, HEAD, w, 4, -36); tint(p, 0, HEAD + KEY + 3, w, 1, -60); p.rect(0, HEAD + KEY + 4, w, 1, INK);
  for (const tab of tabs) tint(p, tab.x, tab.y + tab.h, tab.w, 1, -40);
  const top = view ? view.y + view.h : HEAD + KEY + 5;
  // The table comes out from under the window, one wide piece of polished wood with a dark line let in along it.
  lay(p, 0, top, w, h - top, hour.wood - (dark ? 44 : 38), 2051, { knots: Math.max(2, Math.round(w / 200)) });
  if (view) { lay(p, 0, top, w, 6, hour.lip - 4, 2061); tint(p, 0, top, w, 1, 40); tint(p, 0, top + 4, w, 1, -60); p.rect(0, top + 5, w, 1, INK); tint(p, 0, top + 6, w, 4, -34); } else tint(p, 0, top, w, 3, -30);
  if (lid) drawCase(p, lid, hour, shade);
  if (felt) {
    slab(p, frame, hour.lip - 18, 2091, shade); hollow(p, felt.x, felt.y, felt.w, felt.h, FELT, hour);
    for (let y = 2; y < felt.h; y += 1) for (let x = 2; x < felt.w; x += 1) { const n = (x * 73 + y * 151 + ((x * y) % 17) * 7) % 23; if (n < 4) p.set(felt.x + x, felt.y + y, n < 2 ? FELT + 14 : FELT - 10); }
    for (const a of [frame.x + 1, frame.x + frame.w - 4]) for (const b of [frame.y + 1, frame.y + frame.h - 5]) peg(p, a, b);
  }
  if (side) slab(p, side, hour.lip - 4, 2101, shade);
  for (const key of keys ?? []) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  const { back, title } = lintel(p, plan, hour, NAMES), base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); } };
}
