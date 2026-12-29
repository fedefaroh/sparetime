// The fuse board, drawn to whatever's on it: painted steel, a pipe along the top with a wire down to every switch, and the switches. No React.
import { Light } from "./night-drive-light.js";

const { floor, max, min, round } = Math;
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
export const DOT = 2; // CSS pixels to one of its own

/**
 * `w` by `h` in its own pixels. `wells` are the dark windows words are written in, `keys` a keyboard's, and `fuses` the switches: { x, y, w, h, on, main, off, down }, where
 * `off` can't be pressed, `bare` has a label where its wire would go, and `down` is being pressed now. The pipe's only there with `edge`.
 */
export function drawCabinet(w, h, { wells, fuses, keys = [], edge = true }) {
  const p = new Light(w, h), pipe = edge ? 7 : 0;
  p.rect(0, 0, w, h, (x, y) => {
    const worn = speck(x >> 3, y >> 2) * 0.55 + speck(x >> 1, y >> 1) * 0.3 + speck(x, y) * 0.15;
    return 0.125 + (worn - 0.5) * 0.04 + (worn > 0.86 ? 0.055 : 0) + (y > h - 5 ? -0.05 : 0);
  });
  for (let x = 0; x < w; x += 214) { p.rect(x, pipe, 1, h, 0.05); p.rect(x + 1, pipe, 1, h, 0.21); } // where one sheet stops
  const screw = (x, y) => { p.disc(x, y, 2, 0.04); p.disc(x, y, 1.4, 0.36); p.line(x - 1, y + 1, x + 1, y - 1, 0.08); };
  // Wires first, so everything else covers the ends of them.
  if (edge) for (const { x, y, w: a, main, bare } of fuses) if (!bare && !fuses.some((o) => o.y < y - 4 && o.x < x + 9 && o.x + o.w > x + 9)) {
    const at = x + (main ? 11 : 9); if (wells.some((o) => o.y < y && at > o.x - 2 && at < o.x + o.w + 2) || a < 20) continue;
    p.rect(at - 1, 4, 4, max(0, y - 4), 0.03); p.rect(at, 4, 2, max(0, y - 4), 0.3); p.rect(at, 4, 1, max(0, y - 4), 0.42);
  }
  if (edge) {
    p.rect(0, 0, w, 1, 0.01); [0.2, 0.52, 0.4, 0.27, 0.14, 0.02].forEach((v, y) => p.rect(0, y + 1, w, 1, v)); p.rect(0, 7, w, 2, 0.075);
    for (let x = 26; x < w; x += 107) { p.rect(x - 1, 0, 11, 9, 0.01); p.rect(x, 0, 9, 8, (_, y) => [0.34, 0.66, 0.5, 0.4, 0.3, 0.24, 0.17, 0.1][y] ?? 0.1); p.set(x + 4, 3, 0.05); }
  }
  for (const { x, y, w: a, h: b } of wells) {
    p.rect(x - 2, y - 2, a + 4, b + 4, 0.02); p.rect(x - 2, y + b + 1, a + 4, 1, 0.34); p.rect(x + a + 1, y - 2, 1, b + 4, 0.26);
    p.rect(x, y, a, b, (_, d) => 0.035 + (d % 3 === 0 ? 0.012 : 0)); p.rect(x, y, a, 1, 0.0);
    if (b > 26) for (const [sx, sy] of [[x - 7, y + 3], [x + a + 6, y + 3], [x - 7, y + b - 4], [x + a + 6, y + b - 4]]) if (sx > 2 && sx < w - 3 && !fuses.some((o) => sx > o.x - 4 && sx < o.x + o.w + 4 && sy > o.y - 4 && sy < o.y + o.h + 4)) screw(sx, sy);
  }
  for (const { x, y, w: a, h: b, on, mouse } of keys) { // a key, sat in its hole; the ones that do nothing are worn down flat
    p.rect(x - 1, y - 1, a + 2, b + 2, 0.02); p.rect(x - 1, y + b + 1, a + 2, 1, 0.26); const v = on ? 0.3 : 0.12;
    p.rect(x, y, a, b, (c, d) => v * 0.55 + (speck(c, d) - 0.5) * 0.015); const lip = mouse ? 1 : 3; p.rect(x + 2, y + 1, a - 4, b - 2 - lip, (c, d) => v + (speck(c, d) - 0.5) * 0.02);
    p.rect(x + 2, y + 1, a - 4, 1, on ? 0.66 : 0.2); p.rect(x + 2, y + 1, 1, b - 2 - lip, on ? 0.45 : 0.16);
  }
  for (const { x, y, w: a, h: b, on, main, off, down } of fuses) {
    const face = main ? 0.86 : on ? 0.27 : 0.17, t = down ? 1 : 0;
    p.rect(x - 1, y - 1, a + 2, b + 2, 0.0); p.rect(x - 1, y + b + 1, a + 2, 1, 0.3);
    p.rect(x, y + t, a, b - t, (c, d) => face + (speck(c, d) - 0.5) * (main ? 0.05 : 0.018)); p.rect(x, y + t, a, 1, main ? 1 : on ? 0.62 : 0.42); p.rect(x, y + t, 1, b - t, main ? 0.95 : 0.3); p.rect(x + a - 1, y + t, 1, b - t, main ? 0.55 : 0.09); p.rect(x, y + b - 2, a, 2, main ? 0.5 : 0.07);
    // The lever in its slot, with a lamp under it.
    const sw = main ? 9 : 7, sh = min(main ? 17 : 14, b - 7), sx = x + 5, sy = y + t + round((b - 1 - sh) / 2), half = round(sh * 0.54);
    p.rect(sx - 1, sy - 1, sw + 2, sh + 2, 0.02); p.rect(sx, sy, sw, sh, 0.06); const ly = on ? sy : sy + sh - half;
    p.rect(sx + 1, ly, sw - 2, half, on ? 0.95 : 0.42); p.rect(sx + 1, on ? ly + half - 2 : ly, sw - 2, 2, on ? 0.6 : 0.66); for (let k = 2; k < half - 2; k += 2) p.rect(sx + 2, ly + k, sw - 4, 1, on ? 0.7 : 0.26);
    if (on && !main) p.glow(sx + sw / 2, sy + 3, 13, 0.2);
    if (off) for (let d = 0; d < b; d += 1) for (let c = 0; c < a; c += 1) if ((c + d) % 2) p.set(x + c, y + d, 0.1);
  }
  return p;
}
