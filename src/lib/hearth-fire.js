// The fire in the grate: flames that lick up over two logs, between firedogs with the knight's head from the cover. No React.
import { drawMan, manBox } from "./chess-men.js";
import { opaque } from "./joinery.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";

const INK = 13;
export const LOG = 7; // seconds a new log burns up for

/** The grate, `w` by `h`. `paint(target, seconds, fresh)`: `fresh` is how newly a log went on, from 1 down to 0. */
export function createFire(w, h) {
  const back = new PixelBuffer(w, h), mid = Math.round(w / 2), floor = h - 5, wide = Math.min(w * 0.36, h * 1.15), random = seeded(41);
  // Sooty bricks, lit from the middle.
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const row = Math.floor(y / 6), joint = y % 6 === 0 || (x + (row % 2) * 7) % 14 === 0, near = Math.exp(-(((x - mid) / (wide * 1.3)) ** 2) - ((y - floor) / (h * 0.9)) ** 2);
    back.shade(x, y, joint ? 0.02 : 0.05 + near * 0.3);
  }
  back.rect(0, floor + 2, w, 3, 52); back.rect(0, floor + 2, w, 1, 122);
  const front = new Uint32Array(w * h), put = (x, y, gray) => { const [a, b] = [Math.round(x), Math.round(y)]; if (a >= 0 && b >= 0 && a < w && b < h) front[b * w + a] = opaque(gray); };
  const log = (cx, cy, long, r, tilt) => { for (let i = -long; i <= long; i += 1) for (let j = -r; j <= r; j += 1) put(cx + i, cy + j + (i * tilt) / long, Math.abs(j) === r || i === -long ? INK : i > long - 3 ? 163 : (i * 5 + j * 11) % 13 < 3 ? 122 : j < 0 ? 84 : 40); };
  const r = Math.max(2, Math.round(h * 0.04)), long = Math.round(wide * 0.86); log(mid, floor - r, long, r, 0); log(mid - long * 0.45, floor - r * 3 - 1, Math.round(long * 0.38), r, r * 0.7); log(mid + long * 0.5, floor - r * 3 - 1, Math.round(long * 0.34), r, -r * 0.7);
  const size = Math.max(16, Math.min(44, Math.round(h * 0.55))), dog = drawMan("n", "b", size), box = manBox(size);
  for (const [at, flip] of [[Math.max(size / 2, mid - wide - size * 0.62), true], [Math.min(w - size / 2, mid + wide + size * 0.62), false]]) for (let y = 0; y < box.h; y += 1) for (let x = 0; x < box.w; x += 1) { const value = dog[y * box.w + (flip ? box.w - 1 - x : x)]; if (value) put(at - box.w / 2 + x, floor + 3 - box.h + y, value & 255); }
  const sparks = Array.from({ length: 14 }, () => ({ x: (random() - 0.5) * 1.5, from: random(), pace: 0.35 + random() * 0.5, sway: random() * 6 }));
  const lit = [opaque(247), opaque(232), opaque(204), opaque(122), opaque(52)];
  return {
    paint(target, seconds, fresh = 0) {
      for (let i = 0; i < target.length; i += 1) target[i] = opaque(back.pixels[i]);
      const t = Math.floor(seconds * 10) / 10, base = floor - r * 2, high = h * (0.62 + fresh * 0.3);
      for (let x = Math.max(0, Math.floor(mid - wide)); x < Math.min(w, mid + wide); x += 1) {
        const u = (x - mid) / wide, lick = 0.66 + 0.2 * Math.sin(x * 0.42 + t * 5.1) + 0.14 * Math.sin(x * 0.17 - t * 7.3) + 0.12 * Math.sin(x * 0.9 + t * 11), top = high * (1 - u * u) ** 0.8 * lick;
        for (let up = 0; up < top; up += 1) {
          const y = base - up; if (y < 0) break;
          const hot = 1 - up / top + 0.12 * Math.sin(up * 0.5 - t * 13 + x * 0.3) - Math.abs(u) * 0.28;
          if (hot < 0.16 && (x + y) % 2) continue;
          target[y * w + x] = lit[hot > 0.68 ? 0 : hot > 0.5 ? 1 : hot > 0.32 ? 2 : hot > 0.16 ? 3 : 4];
        }
      }
      for (const { x, from, pace, sway } of sparks.slice(0, 3 + Math.round(fresh * 11))) { const gone = (from + t * pace) % 1, a = Math.round(mid + x * wide * 0.6 + Math.sin(gone * 7 + sway) * 4), b = Math.round(floor - h * 0.35 - gone * h * 0.75); if (a >= 0 && a < w && b >= 0 && gone < 0.9) target[b * w + a] = lit[gone > 0.6 ? 3 : 0]; }
      for (let i = 0; i < front.length; i += 1) if (front[i]) target[i] = front[i];
    },
  };
}
