// The place of Dice: the picnic table at the lookout, up on the hill, with the valley or the sea past its far edge. There's a
// well in it to throw dice into, and what each game is kept on lies beside. No React.
import { hollow, opaque, shader } from "./joinery.js";
import { cutMark } from "./lid-marks.js";
import { HEAD, along, lintel, shapeOf } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { drawValley } from "./valley-view.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const INK = 13, KEY = 24, RIM = 5;
export const NAMES = ["Dice"];
export const TABS = ["roll", "pig", "point", "box", "five"];
const LEAST = { wide: 300, low: 187, narrow: 284 };
const WEIGHTS = { roll: [3, 1], pig: [1.7, 1.3, 1], box: [1.7, 1.2, 1], five: [2, 1], point: [1.5, 1, 1, 1], lid: [1.6, 1] };

const share = (x, w, weights, gap) => { const all = weights.reduce((a, b) => a + b, 0), room = w - gap * (weights.length - 1); let at = x; return weights.map((weight, i) => { const wide = i === weights.length - 1 ? x + w - Math.round(at) : Math.round((room * weight) / all), one = { x: Math.round(at), w: wide }; at += wide + gap; return one; }); };
const evenly = (x, w, count, gap) => share(x, w, Array(count).fill(1), gap);

/**
 * Where everything is, for the game `id`: `tabs` to go from one to another, `view` past the table and `lanes` under it at The Point, `well` for the
 * dice, `tiles` along the back of it, `board` for what the game's kept on, `says` for how it stands, and `keys`.
 * With `lid` it's the lid of the box instead, with the `rules` on it, `who` to play and how hard.
 */
export function planLookout(W, H, { id = "roll", players = 1, lid = false } = {}) {
  const base = shapeOf(W, H, LEAST), { w, h, shape } = base, wide = shape === "wide", low = shape === "low";
  const x = wide ? Math.max(8, Math.round((w - 780) / 2)) : low ? 4 : Math.max(4, Math.round((w - 380) / 2)), long = w - x * 2, gap = wide ? 6 : 2;
  const tabs = evenly(x, long, TABS.length, gap).map((one) => ({ ...one, y: HEAD + 2, h: KEY })), under = HEAD + KEY + 5, foot = h - (wide ? 8 : 3), point = id === "point" && !lid, laneTall = point ? (low ? 18 : 20) : 0;
  const spare = h - under, wish = lid ? 0 : point ? Math.round(Math.max(38, Math.min(90, spare * (wide ? 0.24 : 0.2)))) : wide ? Math.round(Math.max(18, Math.min(110, h - 330))) : low || id === "five" ? 0 : Math.round(Math.max(0, Math.min(70, h - 270 - (id === "pig" ? 26 * players : id === "box" ? 30 : 0))));
  const seen = !wide && wish < 28 ? 0 : wish; // no view rather than a sliver of one
  const seaW = low && point ? x + long - 186 - 3 : w, view = seen ? { x: 0, y: under, w: seaW, h: seen } : null, lanes = laneTall ? { x: 0, y: under + seen, w: seaW, h: laneTall } : null, top = under + seen + laneTall + (wide ? 11 : 5), beside = low && point; // the sea is only past the well, where there's no height for more
  const made = { ...base, tabs, view, lanes, top: under + seen + laneTall, id, lid: null, tiles: null };
  if (lid) {
    const inner = { x: x + 5, y: top + 3, w: long - 10, h: foot - top - 6 }, across = wide || low, half = across ? Math.round(inner.w * (low ? 0.52 : 0.56)) : inner.w, right = across ? inner.x + half + 10 : inner.x, side = across ? inner.w - half - 10 : inner.w;
    // Wide, the choices are beside the rules and the picture runs the whole way across below them. Narrow, it's between the two if there's room.
    const step = wide ? 36 : 27, all = inner.y + inner.h - KEY - 1, keyY = wide ? inner.y + 6 + step * 2 : all, levelY = keyY - step, whoY = levelY - step, keys = share(right, side, WEIGHTS.lid, 4).map((one) => ({ ...one, y: keyY, h: KEY }));
    const reading = wide ? Math.min(inner.h, 172) : (across ? inner.y + inner.h : whoY - 3) - inner.y, spareTall = wide ? inner.h - reading - 6 : low ? 0 : reading - 176, cut = spareTall >= 44, rulesTall = wide || !cut ? reading : 176;
    const tall = Math.min(spareTall - 6, wide ? 170 : 74), mark = cut ? { x: inner.x + 6, y: inner.y + rulesTall + Math.round((spareTall - tall) / 2), w: inner.w - 12, h: tall } : null, record = wide ? { x: right, y: keyY + KEY + 10, w: side, h: inner.y + reading - keyY - KEY - 12 } : null;
    return { ...made, lid: { x, y: top, w: long, h: foot - top }, mark, rules: { x: inner.x, y: inner.y, w: half, h: rulesTall }, who: { x: right, y: whoY, w: side, h: KEY }, level: { x: right, y: levelY, w: side, h: KEY }, record, keys };
  }
  const side = low ? 186 : wide ? Math.min(330, Math.round(long * 0.4)) : long, left = wide || low ? long - side - (wide ? 12 : 5) : long, cx = low ? x + long - side : x, cw = low ? side : left;
  const keys = share(cx, cw, WEIGHTS[id], wide ? 6 : 2).map((one) => ({ ...one, y: foot - KEY - 1, h: KEY })), sayTall = wide ? 30 : low ? 30 : 35, says = { x: cx + 2, y: keys[0].y - sayTall - 2, w: cw - 4, h: sayTall };
  const sideX = x + long - side, rows = left < 184 ? 2 : 1, tileTall = id === "box" ? (rows === 2 ? 2 * 24 : wide ? 40 : 28) : 0;
  let board, wellY = top, wellEnd;
  if (wide) { board = { x: sideX, y: top, w: side, h: foot - top }; wellEnd = says.y - 5; } else if (low) { const from = beside ? under + 5 : top; board = { x: cx, y: from, w: cw, h: says.y - from - 4 }; wellEnd = foot; } else {
    const between = says.y - 3 - top, wants = { roll: KEY, pig: players * 33, point: KEY + 2, box: KEY, five: Math.min(7 * 23 + 20, between - (h < 330 ? 74 : 95)) }[id];
    board = { x, y: says.y - 3 - wants, w: long, h: wants }; wellEnd = board.y - 5;
  }
  const frame = { x, y: wellY, w: left, h: wellEnd - wellY }, well = { x: x + RIM, y: wellY + RIM + tileTall, w: left - RIM * 2, h: wellEnd - wellY - RIM * 2 - tileTall };
  const tiles = tileTall ? Array.from({ length: 9 }, (_, i) => { const row = rows === 2 ? (i < 5 ? 0 : 1) : 0, many = rows === 2 ? (row ? 4 : 5) : 9, at = along(many, x + 2, left - 4)[rows === 2 ? i % 5 : i]; return { ...at, y: wellY + RIM + row * 24, h: tileTall / rows }; }) : null;
  // Alone, there's half the board to spare: the game's picture is cut into it, over the best that's been done.
  const spares = wide && players === 1 && ["pig", "point", "box"].includes(id), half = Math.round(board.h * 0.52), best = 26, mark = spares ? { x: board.x + 12, y: board.y + half + 8, w: board.w - 24, h: board.h - half - best - 12 } : null;
  const tally = spares ? { ...board, h: half } : board, record = spares ? { x: board.x + 10, y: board.y + board.h - best - 2, w: board.w - 20, h: best } : null;
  return { ...made, frame, well, tiles, board, tally, mark, record, says, keys };
}

/** A piece of wood lying on the table. */
function slab(p, { x, y, w, h }, gray, seed, shade) {
  shade(x + 3, y + 3, w, h); p.rect(x - 1, y - 1, w + 2, h + 2, INK); lay(p, x, y, w, h, gray, seed, { knots: 2, strength: 0.8 });
  tint(p, x, y, w, 1, 44); tint(p, x, y, 1, h, 22); tint(p, x, y + h - 2, w, 2, -50); tint(p, x + w - 1, y, 1, h, -36);
}

/** The lookout. What moves on it draws itself. */
export function drawLookout(plan, part) {
  const { w, h, view, top, frame, well, board, lid, id, tabs, keys, says, lanes } = plan, hour = HOUR[part], p = new PixelBuffer(w, h), shade = shader(p, w, h), dark = part === "night" || part === "evening";
  lay(p, 0, HEAD, w, KEY + 5, hour.wood - 10, 1041, { knots: 3 }); tint(p, 0, HEAD, w, 4, -36); tint(p, 0, HEAD + KEY + 3, w, 1, -60); p.rect(0, HEAD + KEY + 4, w, 1, INK);
  for (const tab of tabs) tint(p, tab.x, tab.y + tab.h, tab.w, 1, -40);
  let beacon = null;
  if (view && id !== "point") {
    const tall = Math.max(view.h + 6, Math.round(Math.min(150, w * 0.17))), scene = new PixelBuffer(w, tall), from = Math.max(0, Math.round((tall - view.h) * 0.72));
    beacon = drawValley(scene, w, tall, part); beacon = { x: beacon.x, y: view.y + beacon.y - from };
    for (let y = 0; y < view.h; y += 1) for (let x = 0; x < w; x += 1) p.set(x, view.y + y, scene.pixels[(y + from) * w + x]);
  }
  // The table: long boards laid side by side, with the dark between them, and never a gap under what's written on them.
  const stops = says && plan.shape !== "low" ? [says.y - 1, says.y + says.h + 1] : [];
  for (let y = view && view.w < w ? view.y : top, i = 0; y < h; i += 1) {
    const next = stops.find((stop) => stop > y + 6), full = 38 + (i % 2) * 5, deep = Math.min(h - y, next && next - y < full + 14 ? next - y : full);
    lay(p, 0, y, w, deep, hour.wood - (dark ? 30 : 22) - (i % 3) * 4, 1051 + i, { knots: Math.max(1, Math.round(w / 300)) });
    p.rect(0, y, w, 1, INK); tint(p, 0, y + 1, w, 1, i ? 26 : 60); tint(p, 0, y + deep - 1, w, 1, -40); y += deep;
  }
  if (lanes) { const { y, w: lw, h: lh } = lanes; lay(p, 0, y, lw, lh, hour.lip - 8, 1071, { knots: 2 }); p.rect(0, y, lw, 1, INK); tint(p, 0, y + 1, lw, 1, 44); tint(p, 0, y + lh - 2, lw, 1, -44); p.rect(0, y + lh - 1, lw, 1, INK); tint(p, 0, y + lh, lw, 3, -40); if (lw < w) p.rect(lw, view.y, 1, view.h + lh, INK); }
  if (lid) { slab(p, lid, hour.lip, 1081, shade); for (const a of [lid.x + 3, lid.x + lid.w - 6]) for (const b of [lid.y + 3, lid.y + lid.h - 7]) peg(p, a, b); if (plan.mark) cutMark(p, id, plan.mark); } else {
    slab(p, frame, hour.lip - 14, 1091, shade); hollow(p, well.x, frame.y + RIM, well.w, frame.y + frame.h - RIM * 2 - frame.y, 40, hour);
    for (const a of [frame.x + 1, frame.x + frame.w - 4]) for (const b of [frame.y + 1, frame.y + frame.h - 5]) peg(p, a, b);
    if (id !== "roll" || plan.shape === "wide") slab(p, board, hour.lip - 4, 1101, shade);
    if (plan.mark) { cutMark(p, id, plan.mark); tint(p, board.x + 4, plan.tally.y + plan.tally.h, board.w - 8, 1, -80); tint(p, board.x + 4, plan.tally.y + plan.tally.h + 1, board.w - 8, 1, 34); }
    if (plan.shape === "low") slab(p, says, hour.lip - 4, 1111, shade);
  }
  for (const key of keys) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  const { back, title } = lintel(p, plan, hour, NAMES), base = Uint32Array.from(p.pixels, opaque);
  return {
    width: w, height: h, back, title, display: plan.display, pixels: p, steady: !beacon,
    frame(target, n, { still }) { target.set(base); if (beacon && !still && n % 24 < 12) for (let a = -1; a <= 1; a += 1) for (let b = 0; b <= 1; b += 1) if (beacon.y + b >= view.y) target[(beacon.y + b) * w + beacon.x + a] = opaque(247); },
  };
}
