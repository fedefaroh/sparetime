// Tic-Tac-Toe's place: the bus shelter on the valley road, in the rain. Its big window has misted over, and the game is drawn on
// it with a finger. The four small panes beside it say who's waiting with you. Drawn pixels. No React.
import { glow, hollow, opaque, shader } from "./joinery.js";
import { HEAD, bench, lintel, planks, shapeOf } from "./making-room.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const INK = 13, KEY = 23;
export const WAITING = ["easy", "medium", "hard", "friend"];
export const NAMES = ["Tic-Tac-Toe", "Tic-Tac"];

/** `glass` is the window and `board` the round on it (in the window's own pixels), `says` whose turn it is, `wipe` the key beside it, `panes` one for each of WAITING (`pic` the little glass, `name` under it), `score` the numbers and `reset` its key, `sign` the bus stop's sign where there's room. */
export function planShelter(W, H) {
  const base = shapeOf(W, H, { wide: 300, low: 187, narrow: 284 }), { w, h, shape } = base;
  if (shape === "narrow") {
    const pic = h >= 370 ? 34 : 0, who = pic + KEY + 2, panesY = h - who - 4, scoreY = panesY - 28, sill = scoreY - 31, long = Math.min(w - 8, 380), x = Math.round((w - long) / 2), glass = { x: x + 3, y: HEAD + 6, w: long - 6, h: sill - HEAD - 10 };
    const size = Math.min(glass.w - 10, glass.h - 10), panes = WAITING.map((_, i) => { const a = Math.round(x + (i * long) / 4), b = Math.round(x + ((i + 1) * long) / 4); return { x: a, y: panesY, w: b - a, h: who, pic: pic ? { x: a + 3, y: panesY + 1, w: b - a - 6, h: pic } : null, name: { x: a, y: panesY + pic + 1, w: b - a, h: KEY + 1 } }; });
    return { ...base, glass, board: { x: Math.round((glass.w - size) / 2), y: Math.round((glass.h - size) * 0.5), size }, sill, edge: 27, says: { x: x + 4, y: sill + 2, w: long - 74, h: KEY }, wipe: { x: x + long - 66, y: sill + 2, w: 64, h: KEY }, score: { x: x + 1, y: scoreY + 1, w: long - 56, h: KEY }, reset: { x: x + long - 51, y: scoreY + 1, w: 50, h: KEY }, panes, sign: null, side: null };
  }
  const low = shape === "low", wide = low ? 176 : Math.min(236, Math.round(w * 0.29)), sill = low ? h - 5 : h - 38, left = w - wide - (low ? 4 : 14);
  const glass = { x: low ? 7 : 17, y: HEAD + (low ? 6 : 12), w: left - (low ? 13 : 32), h: sill - HEAD - (low ? 10 : 27) }, size = Math.min(glass.w - 12, glass.h - (low ? 6 : 14));
  const side = { x: left, y: HEAD + (low ? 4 : 9), w: wide, h: sill - HEAD - (low ? 4 : 9) };
  const tall = low ? 0 : Math.max(26, Math.min(58, Math.floor((side.h - 126) / 2) - 26)), one = tall + (low ? KEY : 25), gap = low ? 3 : 5, top = low ? side.y + KEY + 5 : side.y + 6;
  const panes = WAITING.map((_, i) => { const a = side.x + (low ? 0 : 5) + Math.round(((i % 2) * (wide - (low ? 0 : 10))) / 2), b = Math.round((wide - (low ? 0 : 10)) / 2), y = top + Math.floor(i / 2) * (one + gap); return { x: a + 1, y, w: b - 3, h: one, pic: tall ? { x: a + 4, y: y + 2, w: b - 9, h: tall } : null, name: { x: a + 1, y: y + tall + (low ? 0 : 2), w: b - 3, h: one - tall - (low ? 0 : 2) } }; });
  const under = top + (one + gap) * 2 + (low ? 1 : 6), score = { x: side.x + (low ? 1 : 8), y: under, w: wide - (low ? 2 : 16), h: low ? 28 : 34 };
  const reset = low ? { x: side.x + 90, y: under + 32, w: wide - 90, h: KEY } : { x: side.x + 8, y: under + 41, w: wide - 16, h: KEY };
  const rest = { x: side.x, y: reset.y + KEY + 8, w: wide, h: sill - reset.y - KEY - 12 };
  return { ...base, glass, board: { x: Math.round((glass.w - size) / 2), y: Math.round((glass.h - size) / 2), size }, sill, edge: low ? 0 : 31, side, panes, score, reset,
    says: low ? { x: side.x + 2, y: side.y, w: wide - 2, h: KEY } : { x: glass.x + 2, y: sill + 5, w: glass.w - 146, h: 26 }, wipe: low ? { x: side.x, y: under + 32, w: 86, h: KEY } : { x: glass.x + glass.w - 138, y: sill + 6, w: 138, h: 24 },
    sign: !low && rest.h >= 46 ? { x: rest.x + (wide >> 1) - 24, y: rest.y, w: 48, h: Math.min(rest.h, 62) } : null };
}

const arc = (cx, cy, rx, ry, from = 0, to = 6.3) => Array.from({ length: 33 }, (_, i) => { const a = from + ((to - from) * i) / 32; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const spiral = Array.from({ length: 60 }, (_, i) => { const a = i * 0.21, r = 2 + i * 0.105; return [-5 + Math.cos(a) * r, -3 + Math.sin(a) * r]; });
const face = (x, y) => [arc(x, y, 7, 7), arc(x, y + 1, 3.6, 3, 0.3, 2.85), [[x - 2.6, y - 2.4], [x - 2.6, y - 1.6]], [[x + 2.6, y - 2.4], [x + 2.6, y - 1.6]]];
/** Who's waiting, as somebody drew them: a snail for easy, a cat, an owl for hard, and two faces for a friend. */
const DOODLES = {
  easy: [spiral, [[-16, 6], [10, 6], [13, 2], [12, -5]], [[12, -4], [9, -10]], [[13, -4], [16, -10]]],
  medium: [arc(0, 1, 10, 9), [[-9, -4], [-9, -13], [-3, -8]], [[9, -4], [9, -13], [3, -8]], [[-4, -1], [-4, 1]], [[4, -1], [4, 1]], [[-1, 4], [1, 4]], [[-6, 4], [-16, 2]], [[-6, 6], [-15, 8]], [[6, 4], [16, 2]], [[6, 6], [15, 8]]],
  hard: [arc(0, 1, 11, 12), arc(-4.6, -3, 4, 4), arc(4.6, -3, 4, 4), [[-5, -3], [-4, -3]], [[4, -3], [5, -3]], [[-1.4, 1], [0, 4], [1.4, 1]], [[-10, -6], [-10, -14], [-4, -11]], [[10, -6], [10, -14], [4, -11]], [[-4, 8], [-2, 10]], [[1, 8], [3, 10]]],
  friend: [...face(-9, 0), ...face(9, 1)],
};
/** One small misted pane. The one that's chosen has the lamp behind it. */
function littlePane(p, { x, y, w, h }, id, chosen, dark) {
  const random = seeded(id.length * 7), mist = chosen ? 244 : dark ? 104 : 163, clear = chosen ? INK : 52, k = Math.min(1.7, h / 32, w / 42);
  p.rect(x - 2, y - 2, w + 4, h + 4, INK); tint(p, x - 2, y + h + 2, w + 5, 1, 50);
  p.rect(x, y, w, h, mist); for (let i = 0; i < (w * h) / 26; i += 1) p.set(x + random() * w, y + random() * h, mist + (random() > 0.5 ? 3 : -14));
  for (const points of DOODLES[id]) for (let i = 1; i < points.length; i += 1) { const [a, b] = [points[i - 1], points[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * k * 2); for (let t = 0; t <= n; t += 1) { const [cx, cy] = [0, 1].map((j) => (a[j] + ((b[j] - a[j]) * t) / Math.max(1, n)) * k); p.rect(Math.round(x + w / 2 + cx), Math.round(y + h / 2 + cy + 1), k > 1.2 ? 2 : 1, k > 1.2 ? 2 : 1, clear); } }
  if (chosen) { p.rect(x, y, w, 1, 247); p.rect(x, y, 1, h, 247); }
}

function drawStill(plan, part) {
  const { w, h, shape, glass, side, sill, edge, score, sign } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h), low = shape === "low", narrow = shape === "narrow";
  planks(p, 0, HEAD, w, h - HEAD, hour.back - (dark ? 34 : 12), 811);
  tint(p, 0, HEAD, w, 6, -34); const shade = shader(p, w, h);
  // The window's own frame: two posts, a head and a foot, pegged.
  const f = low ? 4 : narrow ? 5 : 9, box = { x: glass.x - f, y: glass.y - f, w: glass.w + f * 2, h: glass.h + f * 2 };
  shade(box.x + 3, box.y + 3, box.w + 1, box.h + 1); p.rect(box.x - 1, box.y - 1, box.w + 2, box.h + 2, INK);
  lay(p, box.x, box.y, box.w, f, hour.lip, 821); lay(p, box.x, box.y + box.h - f, box.w, f, hour.lip - 6, 823); lay(p, box.x, box.y, f, box.h, hour.lip - 2, 825, { upright: true }); lay(p, box.x + box.w - f, box.y, f, box.h, hour.lip - 8, 827, { upright: true });
  tint(p, box.x, box.y, box.w, 1, 44); tint(p, box.x, box.y + 1, 1, box.h - 1, 30); tint(p, box.x, box.y + box.h - 1, box.w, 1, -56); tint(p, box.x + box.w - 1, box.y, 1, box.h, -44);
  if (f > 7) for (const a of [box.x + 3, box.x + box.w - 6]) for (const b of [box.y + 3, box.y + box.h - 6]) peg(p, a, b);
  p.rect(glass.x - 1, glass.y - 1, glass.w + 2, glass.h + 2, INK); tint(p, glass.x - 1, glass.y + glass.h + 1, glass.w + 2, 1, 44);
  if (edge && !narrow) bench(p, { x: 0, y: sill, w, deep: 5, edge: h - sill }, hour, 831);
  if (narrow) { p.rect(0, sill - 1, w, 1, INK); lay(p, 0, sill, w, 27, hour.wood, 833, { knots: 2 }); tint(p, 0, sill, w, 1, 50); tint(p, 0, sill + 25, w, 2, -56); p.rect(0, sill + 27, w, 1, INK); tint(p, 0, sill + 28, w, 3, -40); }
  if (side && !low) { p.rect(side.x - 1, side.y - 1, side.w + 2, plan.reset.y + KEY + 7 - side.y + 2, INK); lay(p, side.x, side.y, side.w, plan.reset.y + KEY + 7 - side.y, hour.lip - 4, 841, { knots: 3, strength: 0.8 }); tint(p, side.x, side.y, side.w, 1, 44); tint(p, side.x, side.y, 1, plan.reset.y + KEY + 7 - side.y, 26); tint(p, side.x, plan.reset.y + KEY + 5 , side.w, 2, -50); for (const a of [side.x + 3, side.x + side.w - 6]) for (const b of [side.y + 2, plan.reset.y + KEY + 1]) peg(p, a, b); }
  hollow(p, score.x, score.y, score.w, score.h, 23, hour); for (const i of [1, 2]) { const x = score.x + Math.round((i * score.w) / 3); p.rect(x - 1, score.y + 3, 1, score.h - 6, INK); p.rect(x, score.y + 3, 1, score.h - 6, 60); }
  if (sign) { // the stop's own sign, on its bracket
    const cx = sign.x + 24, r = Math.min(20, (sign.h - 6) >> 1), cy = sign.y + r + 3;
    for (let i = 0; i < 3; i += 1) tint(p, cx - r + 3 + i, cy + r - 2 + i, r * 2, 1, -36);
    p.disc(cx, cy, r + 1, INK); p.disc(cx, cy, r, 240); p.disc(cx, cy, r - 3, 40); p.disc(cx, cy, r - 5, 240);
    p.rect(cx + 1, cy - 9, 4, 18, INK); for (let i = 0; i < 11; i += 1) p.rect(cx + 1 - i, cy - 9 + i, 4, 2, INK); p.rect(cx - 10, cy + 2, 19, 4, INK);
    for (const a of [-1, 1]) { p.disc(cx + a * (r - 1), cy, 1, INK); }
  }
  if (dark) glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, side ? side.x + side.w / 2 : w / 2, HEAD + 20, 34, w * 0.4);
  const { back, title } = lintel(p, plan, hour, NAMES);
  return { p, back, title };
}

let kept = null;
/** The shelter keeps still; the glass is drawn by itself. `against` is whose pane is lit. */
export function drawShelter(plan, part, against) {
  if (kept?.plan !== plan || kept.part !== part) kept = { plan, part, ...drawStill(plan, part) };
  const own = new PixelBuffer(plan.w, plan.h), dark = part === "night" || part === "evening";
  own.pixels.set(kept.p.pixels);
  plan.panes.forEach(({ pic }, i) => pic && littlePane(own, pic, WAITING[i], WAITING[i] === against, dark));
  const base = Uint32Array.from(own.pixels, opaque);
  return { width: plan.w, height: plan.h, back: kept.back, title: kept.title, display: plan.display, pixels: own, steady: true, frame(target) { target.set(base); } };
}
