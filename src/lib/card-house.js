// The house of cards from the cover: a card more for every game won, up to fifteen, and then it stands. No React.
import { opaque } from "./joinery.js";

export const WHOLE = 15;
const INK = 13;
/** Which cards make it, in the order they go up: three pairs along the bottom, two laid flat, two pairs, one flat, and one pair. */
const PIECES = [3, 2, 1].flatMap((pairs, storey) => [
  ...Array.from({ length: pairs * 2 }, (_, i) => ({ storey, at: storey * 0.5 + (i >> 1), lean: i % 2 ? -1 : 1 })),
  ...Array.from({ length: pairs - 1 }, (_, i) => ({ storey, at: storey * 0.5 + i + 0.5, flat: true })),
]);

/** Draws `won` cards of it, `w` by `h`, standing on the bottom. What's still to come is only a mark on the wood. */
export function paintHouse(target, w, h, won) {
  target.fill(0);
  const unit = Math.min((w - 10) / 3, (h - 7) / 3 / 0.86), tall = Math.round(unit * 0.8), left = (w - unit * 3) / 2;
  const set = (x, y, value) => { const a = Math.round(x), b = Math.round(y); if (a >= 0 && b >= 0 && a < w && b < h) target[b * w + a] = value; }, faint = (0x4a << 24) >>> 0;
  PIECES.forEach(({ storey, at, lean, flat }, index) => {
    const there = index < won, foot = h - 3 - storey * (tall + 3), x = left + at * unit;
    if (flat) { for (let i = 0; i <= unit * 0.96; i += 1) { if (there) { set(x + i, foot - tall - 1, opaque(247)); set(x + i, foot - tall, opaque(INK)); set(x + i, foot - tall - 2, opaque(INK)); } else if (i % 3 === 0) set(x + i, foot - tall - 1, faint); } return; }
    const from = lean > 0 ? x : x + unit * 0.98, to = x + unit * 0.49, thick = Math.max(4, Math.round(unit * 0.26));
    for (let i = 0; i <= tall; i += 1) {
      const edge = from + ((to - from) * i) / tall, y = foot - i;
      if (!there) { if (i % 3 === 0) set(edge, y, faint); continue; }
      // The near side shows a face, and the far one a back.
      for (let j = 0; j <= thick; j += 1) { const a = lean > 0 ? edge - j * 0.1 + j * 0.62 : edge - j * 0.62, border = j === 0 || j === thick || i === 0 || i === tall; set(a, y - (lean > 0 ? 0 : 0), opaque(border ? INK : lean > 0 ? 247 : (i + j) % 3 ? 84 : 163)); }
    }
    if (there && lean > 0) { const a = (from + to) / 2 + thick * 0.3, b = foot - tall / 2; for (const [i, j] of [[0, -2], [-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [0, 1]]) set(a + i, b + j, opaque(INK)); }
  });
  for (let x = 2; x < w - 2; x += 1) { set(x, h - 2, opaque(INK)); set(x, h - 1, (0x50 << 24) >>> 0); }
}
