// What the school's art room and print room have in common: boards, a string to peg things to, and a bench. No React.
import { spell } from "./home-lettering.js";
import { beam, hollow, HEAD } from "./joinery.js";
import { seeded } from "./pixel-buffer.js";
import { lay, tint } from "./wood.js";

const INK = 13;
/** The first of `words` that goes in the beam, set as loosely as it can be. */
export function nameFor(words, w) {
  const space = w - (w < 230 ? 40 : 68) - (w >= 470 ? 124 : 0);
  const ways = words.flatMap((word) => [spell(word, 3), spell(word, 1), spell(word, 1, true)]);
  return ways.find(({ wide }) => wide <= space) ?? ways.at(-1);
}
export const clockAt = (w) => (w >= 470 ? { x: w - 114, y: 7, w: 108, h: 16 } : w >= 330 ? { x: w - 63, y: 7, w: 57, h: 16 } : null);
export function lintel(p, plan, hour, words) {
  const name = nameFor(words, plan.w), made = beam(p, plan.w, hour, plan.kind === "narrow", 0, [name, name]);
  if (plan.display) hollow(p, plan.display.x, plan.display.y, plan.display.w, plan.display.h, 23, hour);
  return made;
}
/** Boards standing side by side. */
export function planks(p, x, y, w, h, gray, seed) {
  for (let a = 0, i = 0; a < w; a += 34, i += 1) {
    lay(p, x + a, y, Math.min(34, w - a), h, gray - ((i * 5) % 9), seed + i, { upright: true, strength: 0.6 });
    tint(p, x + a, y, 1, h, -56); tint(p, x + a + 1, y, 1, h, 22);
  }
}
/** The string, sagging a little between its two nails. */
export function string(p, { x, y, w }) {
  for (let i = -3; i < w + 3; i += 1) { const dy = Math.round(Math.sin(((i + 3) / (w + 6)) * Math.PI) * 2); p.set(x + i, y + 3 + dy, 40); tint(p, x + i, y + 5 + dy, 1, 1, -34); }
  for (const a of [x - 4, x + w + 3]) { p.disc(a, y + 3, 2, INK); p.set(a - 1, y + 2, 220); }
}
/** The bench: its worn top, spotted with ink, and the front edge the names are cut into. */
export function bench(p, { x, y, w, deep, edge, cuts = [] }, hour, seed) {
  p.rect(x, y - deep - 1, w, 1, INK); lay(p, x, y - deep, w, deep, hour.lip - 6, seed, { strength: 0.9, knots: 2 }); tint(p, x, y - deep, w, 1, 30);
  const random = seeded(seed); if (deep > 6) for (let i = 0; i < w / 22; i += 1) tint(p, x + 3 + ((random() * (w - 8)) | 0), y - deep + 2 + ((random() * (deep - 4)) | 0), 1 + ((random() * 3) | 0), 1, -90);
  p.rect(x, y, w, edge, INK); lay(p, x, y + 1, w, edge - 2, hour.wood, seed + 3, { knots: 2 }); tint(p, x, y + 1, w, 1, 52); tint(p, x, y + edge - 4, w, 3, -46);
  for (const cut of cuts) { tint(p, cut, y + 4, 1, edge - 9, -70); tint(p, cut + 1, y + 4, 1, edge - 9, 34); }
}
/** `count` places side by side along `x` to `x + w`. */
export const along = (count, x, w) => Array.from({ length: count }, (_, i) => { const [a, b] = [i, i + 1].map((n) => Math.round(x + (n * w) / count)); return { x: a, w: b - a }; });
/** How big a window is in drawn pixels, and which of the three shapes the room takes. */
export function shapeOf(W, H, least) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), tallest = Math.ceil(H / scale);
  const shape = w >= 470 && tallest >= 300 ? "wide" : w >= 380 && tallest < 300 ? "low" : "narrow";
  return { scale, w, h: Math.max(tallest, least[shape]), shape, kind: shape === "wide" ? "wide" : "narrow", wide: w >= 470, tight: w < 180, display: clockAt(w), docks: w >= 640 ? { x: 256, y: 5, w: w - 114 - 266, h: 20 } : null };
}
export { HEAD };
