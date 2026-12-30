// The board Pig is kept on: a hundred holes to each player, there and back again, and two pegs. One stands on what's been
// kept, and the other walks ahead with what this turn has made. No React.
import { opaque } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13;
/** Where the holes are, for `players` on a board `w` by `h`: `track(player)` is the place of its name, and `hole(player, n)` of the hole for `n` points, from 0 to 100. */
export function pegPlan(w, h, players) {
  const each = Math.floor(h / players), name = Math.min(22, Math.max(15, Math.floor(each * 0.4))), rows = w >= 220 && each - name >= 84 ? 4 : 2, across = 100 / rows, left = 12, step = (w - left * 2 - 2) / across, lead = rows === 4 ? 16 : 10, gap = Math.min(24, Math.floor((each - name - lead + (rows === 4 ? 6 : 1)) / rows));
  return {
    each, name, rows, across,
    track: (player) => ({ x: 6, y: player * each + 2, w: w - 12, h: name }),
    hole(player, n) {
      const at = Math.max(0, Math.min(100, n)), row = at === 0 ? 0 : Math.floor((at - 1) / across), along = at === 0 ? 0 : ((at - 1) % across) + 1;
      return { x: Math.round(left + (row % 2 ? across - along + (along ? 1 : 0) : along) * step), y: player * each + name + lead + row * gap };
    },
  };
}
export function createPegs(w, h, players, part) {
  const plan = pegPlan(w, h, players), p = new PixelBuffer(w, h), hour = HOUR[part];
  lay(p, 0, 0, w, h, hour.lip - 4, 1031, { knots: 2, strength: 0.8 });
  for (let player = 0; player < players; player += 1) {
    if (player) { tint(p, 4, player * plan.each, w - 8, 1, -80); tint(p, 4, player * plan.each + 1, w - 8, 1, 34); }
    for (let n = 0; n <= 100; n += 1) { const { x, y } = plan.hole(player, n), big = n && n % 10 === 0; p.rect(x, y, 2, 2, INK); tint(p, x, y + 2, 2, 1, 36); if (big) { tint(p, x, y - 3, 2, 1, -90); } }
  }
  const peg = (out, { x, y }, up, light) => {
    const s = w >= 220 ? 2 : 1, tall = 7 + s * 4, head = 3 + s * 2, top = y + 1 - tall - up, body = light ? 247 : 40, set = (a, b, gray) => { if (a >= 0 && b >= 0 && a < w && b < h) out[b * w + a] = opaque(gray); };
    if (up > 0.5) for (let i = -1; i < 3; i += 1) set(x + i, y + 1, Math.max(INK, p.pixels[(y + 1) * w + x + i] - 60));
    for (let b = 0; b < tall; b += 1) { const half = b < head ? s + 1 : 1; for (let a = -half; a <= half + 1; a += 1) set(x + a, Math.round(top + b), a === -half || a === half + 1 || b === 0 || b === head ? INK : light ? (a > 0 ? 204 : body) : a === 0 && b < head ? 122 : body); }
  };
  return {
    plan,
    /** `pegs` is a list of `{ player, at, up }`: how far along each is, and how high off its hole. */
    paint(target, pegs) {
      for (let i = 0; i < w * h; i += 1) target[i] = opaque(p.pixels[i]);
      for (const { player, at, up } of [...pegs].sort((a, b) => a.player - b.player)) { const a = plan.hole(player, Math.floor(at)), b = plan.hole(player, Math.ceil(at)), t = at - Math.floor(at); peg(target, { x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t) }, up, player === 0); }
    },
  };
}
