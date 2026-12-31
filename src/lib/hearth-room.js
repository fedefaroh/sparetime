// The place of Chess: a table by the fire in the old inn, with the board let into it. What's been taken stands on the
// mantelpiece, and a slab beside the board holds how it stands, the moves and the keys. No React.
import { manBox } from "./chess-men.js";
import { glow, opaque, shader } from "./joinery.js";
import { HEAD, lintel, shapeOf } from "./making-room.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const INK = 13, KEY = 24, SHELF = 5;
export const NAMES = ["Chess"];
export const SMALL = 18; // how big a square a taken man would stand on
const LEAST = { wide: 300, low: 187, narrow: 284 };
const share = (x, w, many, gap) => Array.from({ length: many }, (_, i) => { const from = Math.round((i * (w + gap)) / many), to = Math.round(((i + 1) * (w + gap)) / many) - gap; return { x: x + from, w: to - from }; });

/** The six men stood in the lining, on a ledge above `under`, as big as there's room for. None if that's too small to press. */
function menIn({ x, y, w }, under, wide) {
  const from = y + (wide ? 30 : 0), size = Math.min(wide ? 48 : 40, Math.floor(w / 6), under - from), foot = under - Math.max(0, Math.round((under - from - size) * 0.45));
  return size < 22 ? null : { size, ledge: { x, y: foot, w }, each: share(x, w, 6, 0).map((one) => ({ ...one, y: foot - size, h: size })) };
}

/**
 * Where everything is: the `board` (its squares, each `sq` across) in its `frame`, the `mantel` with a half for each side and
 * the `beam` under it for their names, the `fire`, and on the `panel`, `says`, the `moves`, the `steps` (wide only) and the `keys`.
 * While `choosing`, the box the men live in is where the board was: `men` on their ledge, `title`, `who`, `level`, `side` and `keys` in it, with
 * `ways` on the panel for how each man goes.
 */
export function planHearth(W, H, { choosing = false } = {}) {
  const base = shapeOf(W, H, LEAST), { w, h, shape } = base, wide = shape === "wide", low = shape === "low", rim = wide ? 12 : 3, small = manBox(SMALL).h, tight = shape === "narrow" && h < 340, shelfTall = small + SHELF + (tight ? 0 : wide ? 18 : 14); // too short a phone has no beam
  const top = HEAD + (wide ? 8 : 3), foot = h - (wide ? 8 : 2), tall = foot - top, saysTall = wide ? 42 : low ? 34 : tight ? 20 : 32;
  let sq, frame, col, panelTop;
  if (wide || low) {
    sq = Math.min(48, Math.floor((tall - rim * 2) / 8), Math.floor((w * (wide ? 0.58 : 0.5) - rim * 2) / 8));
    const long = sq * 8 + rim * 2, gap = wide ? 13 : 5, side = Math.min(320, w - long - gap - (wide ? 16 : 6)), x = Math.round((w - long - gap - side) / 2);
    frame = { x, y: top + Math.round((tall - long) / 2), w: long, h: long }; col = { x: x + long + gap, w: side };
  } else {
    const under = saysTall + KEY * 2 + 17;
    sq = Math.min(48, Math.floor((w - 2 - rim * 2) / 8), Math.floor((tall - under - shelfTall - 4) / 8));
    const long = sq * 8 + rim * 2; col = { x: Math.round((w - Math.min(w - 6, Math.max(long, 180))) / 2), w: Math.min(w - 6, Math.max(long, 180)) };
    panelTop = foot - under; frame = { x: Math.round((w - long) / 2), y: panelTop - long - 4, w: long, h: long };
  }
  const board = { x: frame.x + rim, y: frame.y + rim, w: sq * 8, h: sq * 8 }, needs = wide ? saysTall + 60 + KEY * 3 + 34 : saysTall + KEY * 2 + 14;
  const spare = (wide || low ? tall - needs - 4 : frame.y - 4 - top) - shelfTall, fireTall = wide ? Math.min(124, Math.round(spare * 0.86)) : Math.min(110, spare), lit = fireTall >= 26;
  const mantel = { x: col.x, y: top, w: col.w, h: small }, beam = tight ? null : { x: col.x, y: top + small + SHELF, w: col.w, h: shelfTall - small - SHELF }, halves = share(col.x + 3, col.w - 6, 2, 6);
  const surround = lit ? { x: col.x + 4, y: top + shelfTall, w: col.w - 8, h: fireTall } : null, jamb = wide ? 24 : 14, fire = lit ? { x: surround.x + jamb, y: surround.y + (wide ? 9 : 4), w: surround.w - jamb * 2, h: surround.h - (wide ? 9 : 4) } : null;
  const from = panelTop ?? top + shelfTall + (lit ? fireTall + 4 : 4), panel = { x: col.x, y: from, w: col.w, h: foot - from }, pad = wide ? 9 : 4, inX = col.x + pad, inW = col.w - pad * 2;
  const made = { ...base, sq, frame, mantel, beam, surround, fire, panel, small, taken: { w: { ...halves[0], y: mantel.y, h: small }, b: { ...halves[1], y: mantel.y, h: small } }, names: beam ? halves.map((one) => ({ ...one, y: beam.y, h: beam.h })) : null };
  if (choosing) {
    const inner = { x: frame.x + (wide ? 34 : 10), w: frame.w - (wide ? 68 : 20), y: frame.y + 12, h: frame.h - 24 }, rows = 4, gap = Math.min(wide ? 18 : 12, Math.max(4, Math.floor((inner.h - 20 - rows * KEY) / rows))), start = inner.y + inner.h - rows * KEY - (rows - 1) * gap - (wide ? Math.min(14, gap) : 0), row = (i) => ({ x: inner.x, y: start + i * (KEY + gap), w: inner.w, h: KEY });
    const lid = menIn(inner, start - 5, wide), low = { x: inX, y: panel.y + pad, w: inW, h: panel.h - pad * 2 }, men = lid ?? menIn({ ...low, y: low.y + low.h - 50 }, low.y + low.h - 4, false); // with no room in the lid, they stand on the panel
    const says = { ...low, h: wide ? saysTall : lid ? low.h : men.each[0].y - low.y - 7 };
    return { ...made, choosing, board: null, box: frame, men, title: wide ? { x: inner.x, y: inner.y, w: inner.w, h: 24 } : null, who: row(0), level: row(1), side: row(2), keys: share(inner.x, inner.w, 2, 4).map((one) => ({ ...one, y: row(3).y, h: KEY })), says, ways: wide ? { x: inX, y: says.y + says.h + 4, w: inW, h: panel.y + panel.h - pad - says.y - says.h - 4 } : null, moves: null, steps: [] };
  }
  const says = { x: inX, y: panel.y + pad, w: inW, h: saysTall }, last = panel.y + panel.h - pad - KEY;
  if (!wide) { const y = last - KEY - 4; return { ...made, board, says: { ...says, h: y - says.y - 3 }, moves: { x: inX, y, w: inW, h: KEY }, steps: [], keys: share(inX, inW, 4, 2).map((one) => ({ ...one, y: last, h: KEY })) }; }
  const twos = share(inX, inW, 2, 4), keys = [0, 1, 2, 3].map((n) => ({ ...twos[n % 2], y: last - (n < 2 ? KEY + 5 : 0), h: KEY })), stepsY = last - KEY * 2 - 13, movesY = says.y + says.h + 4;
  return { ...made, board, says, moves: { x: inX, y: movesY, w: inW, h: stepsY - 5 - movesY }, steps: share(inX, inW, 4, 3).map((one) => ({ ...one, y: stepsY, h: KEY })), keys };
}

export function slab(p, { x, y, w, h }, gray, seed, shade) {
  shade(x + 3, y + 3, w, h); p.rect(x - 1, y - 1, w + 2, h + 2, INK); lay(p, x, y, w, h, gray, seed, { knots: 2, strength: 0.8 });
  tint(p, x, y, w, 1, 44); tint(p, x, y, 1, h, 22); tint(p, x, y + h - 2, w, 2, -50); tint(p, x + w - 1, y, 1, h, -36);
}
/** Rough stones, laid in rows. */
function stones(p, { x, y, w, h }, gray, seed) {
  const random = seeded(seed), row = 11; p.rect(x, y, w, h, gray - 62);
  for (let j = 0, n = 0; j < h; j += row, n += 1) for (let i = n % 2 ? -8 : 0; i < w;) {
    const long = 15 + Math.floor(random() * 12), tone = gray + Math.round((random() - 0.5) * 26), a = Math.max(0, i), b = Math.min(w, i + long - 1), deep = Math.min(row - 1, h - j);
    for (let v = 0; v < deep; v += 1) for (let u = a; u < b; u += 1) p.set(x + u, y + j + v, tone + (v === 0 ? 22 : v === deep - 1 ? -24 : u === b - 1 ? -16 : random() < 0.07 ? -16 : 0));
    i += long;
  }
}

/** The room. The fire and the men draw themselves. */
export function drawHearth(plan, part) {
  const { w, h, sq, frame, board, box, mantel, beam, surround, fire, panel, moves, steps, keys } = plan, hour = HOUR[part], p = new PixelBuffer(w, h), shade = shader(p, w, h), dark = part === "night" || part === "evening", stone = dark ? 92 : 142;
  // The chimney goes up behind the table, which comes forward from it.
  if (plan.shape === "narrow") { stones(p, { x: 0, y: HEAD, w, h: frame.y - HEAD - 2 }, stone, 311); lay(p, 0, frame.y - 2, w, h - frame.y + 2, hour.wood - (dark ? 56 : 46), 3051, { knots: 3 }); p.rect(0, frame.y - 3, w, 1, INK); tint(p, 0, frame.y - 2, w, 1, 44); }
  else { stones(p, { x: 0, y: HEAD, w, h: h - HEAD }, stone, 311); lay(p, 0, HEAD, panel.x - 6, h - HEAD, hour.wood - (dark ? 56 : 46), 3051, { knots: 3 }); p.rect(panel.x - 6, HEAD, 1, h - HEAD, INK); tint(p, panel.x - 7, HEAD, 1, h - HEAD, 40); tint(p, panel.x - 5, HEAD, 3, h - HEAD, -40); }
  tint(p, 0, HEAD, w, 3, -36);
  // The mantelpiece: a shelf with a thick old beam under it.
  const niche = { x: mantel.x, y: mantel.y - 1, w: mantel.w, h: mantel.h + 1 }; tint(p, niche.x, niche.y, niche.w, niche.h, dark ? 26 : 12);
  if (beam) slab(p, { ...beam, x: beam.x + 2, w: beam.w - 4 }, hour.wood - 4, 3061, shade); slab(p, { x: mantel.x - 1, y: mantel.y + mantel.h, w: mantel.w + 2, h: SHELF - 1 }, hour.lip, 3071, shade);
  if (surround) { stones(p, surround, stone + 26, 331); p.rect(surround.x - 1, surround.y, 1, surround.h, INK); p.rect(surround.x + surround.w, surround.y, 1, surround.h, INK); p.rect(fire.x - 1, fire.y - 1, fire.w + 2, fire.h + 1, INK); p.rect(surround.x - 3, surround.y + surround.h - 1, surround.w + 6, 3, dark ? 163 : 204); p.rect(surround.x - 3, surround.y + surround.h + 2, surround.w + 6, 1, INK); glow(p, { x: surround.x, y: surround.y, w: surround.w, h: surround.h }, fire.x + fire.w / 2, fire.y + fire.h, 60, fire.w * 0.6); }
  slab(p, panel, hour.lip - 4, 3081, shade);
  slab(p, frame, dark ? 74 : 86, 3091, shade);
  if (board) {
    p.rect(board.x - 1, board.y - 1, board.w + 2, board.h + 2, INK);
    for (let row = 0; row < 8; row += 1) for (let col = 0; col < 8; col += 1) { const pale = (row + col) % 2 === 0, x = board.x + col * sq, y = board.y + row * sq; lay(p, x, y, sq, sq, pale ? 218 : 136, 3100 + row * 8 + col, { upright: !pale, strength: 0.55 }); tint(p, x, y, sq, 1, pale ? 12 : 16); tint(p, x, y + sq - 1, sq, 1, -18); }
    if (plan.shape === "wide") for (const a of [frame.x + 3, frame.x + frame.w - 6]) for (const b of [frame.y + 3, frame.y + frame.h - 7]) peg(p, a, b);
  }
  if (box) {
    // The box the men live in, open: dark wood, a brass catch, and a pale lining.
    const lining = hour.lip - (dark ? 22 : 14), a = box.x + 6, b = box.y + 6, wide = box.w - 12, tall = box.h - 12; p.rect(a - 1, b - 1, wide + 2, tall + 2, INK);
    for (let y = 0; y < tall; y += 1) for (let x = 0; x < wide; x += 1) p.set(a + x, b + y, Math.min(240, lining) - ((x * 5 + y * 9 + ((x * y) % 7)) % 17 < 3 ? 12 : 0));
    tint(p, a, b, wide, 2, -50); tint(p, a, b + 2, 2, tall - 2, -30); p.rect(box.x + box.w / 2 - 6, box.y + box.h - 5, 12, 5, INK); p.rect(box.x + box.w / 2 - 5, box.y + box.h - 4, 10, 3, 204);
    if (plan.men) { const { x, y, w: long } = plan.men.ledge; tint(p, x, y - 2, long, 2, -34); p.rect(x, y, long, 1, INK); tint(p, x, y + 1, long, 2, 40); }
  }
  if (moves) { p.rect(moves.x - 1, moves.y - 1, moves.w + 2, moves.h + 2, INK); p.rect(moves.x, moves.y, moves.w, moves.h, dark ? 214 : 236); tint(p, moves.x, moves.y, moves.w, 2, -30); }
  for (const key of [...keys, ...steps]) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  const { back, title } = lintel(p, plan, hour, NAMES), base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); } };
}
