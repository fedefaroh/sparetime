// The wood round Plot, drawn to fit whatever's standing on it: pockets cut into it (`wells`) and keys set in it (`fuses`). No React.
import { PixelBuffer } from "./pixel-buffer.js";
import { lay, peg, tint } from "./wood.js";

const { min, round } = Math;
const kept = new Map(); // bare wood by its size, because growing it takes a while
function bare(w, h) {
  const key = `${w},${h}`;
  if (!kept.has(key)) {
    const p = new PixelBuffer(w, h), high = 58;
    for (let y = 0, i = 0; y < h; y += high, i += 1) {
      const tall = min(high, h - y), cut = 90 + ((i * 137) % 260); // boards of different lengths, no two joints together
      for (let x = i % 2 ? -cut : 0, k = 0; x < w; x += 420, k += 1) {
        lay(p, x, y, min(420, w - x), tall, 152 + ((i * 7 + k * 5) % 3) * 6, 11 + i * 3 + k, { knots: (i + k) % 3 === 0 ? 2 : 1 });
        if (x > 0) { tint(p, x, y, 1, tall, -46); tint(p, x + 1, y, 1, tall, 22); for (const [a, b] of [[-6, 6], [4, 6], [-6, tall - 9], [4, tall - 9]]) if (tall > 20) peg(p, x + a, y + b); }
      }
      tint(p, 0, y, w, 1, i ? 14 : 44); tint(p, 0, y + tall - 1, w, 1, -46);
    }
    if (kept.size > 14) kept.delete(kept.keys().next().value);
    kept.set(key, p.pixels);
  }
  return kept.get(key);
}

/** `w` by `h` in its own pixels, two CSS pixels each. */
export function drawWood(w, h, { wells, fuses }) {
  const p = new PixelBuffer(w, h);
  p.pixels.set(bare(w, h));
  p.rect(0, 0, w, 1, 13);
  for (const { x, y, w: a, h: b, on, near } of wells) { // cut into it, darkest under the upper edge
    tint(p, x - 1, y - 1, a + 2, 1, -80); tint(p, x - 1, y + b, a + 2, 1, 46); tint(p, x + a, y, 1, b, 26); tint(p, x - 1, y, 1, b, -60);
    for (let j = 0; j < b; j += 1) for (let i = 0; i < a; i += 1) { const at = (y + j) * w + x + i; if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) p.pixels[at] = (on ? 70 : near ? 52 : 30) + round((p.pixels[at] - 150) * 0.16) - (j < 2 ? 14 : i < 1 ? 8 : 0); }
    if (on) { p.rect(x, y, a, 1, 240); p.rect(x, y + b - 1, a, 1, 240); p.rect(x, y, 1, b, 240); p.rect(x + a - 1, y, 1, b, 240); }
  }
  for (const { x, y, w: a, h: b, on, chosen, off, down } of fuses) { // a key of the same wood, standing a little proud, or pressed
    const low = down || chosen, t = low ? 1 : 0, foot = low ? 1 : 3;
    p.rect(x - 1, y - 1, a + 2, b + 2, 13); tint(p, x - 1, y + b + 1, a + 2, 1, 40);
    lay(p, x, y + t, a, b - foot - t, off ? 132 : chosen ? 214 : on ? 206 : 184, 3 + ((x * 7 + y * 3) % 50), { strength: 0.8 });
    if (!low) { p.rect(x, y, a, 1, 232); p.rect(x, y + b - foot, a, foot, 74); tint(p, x + a - 1, y, 1, b - foot, -34); } else { p.rect(x, y, a, 1, 34); tint(p, x, y + 1, 1, b - 2, -44); }
  }
  return { show(ctx) { const d = ctx.createImageData(w, h); for (let i = 0; i < p.pixels.length; i += 1) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = p.pixels[i]; d.data[i * 4 + 3] = 255; } ctx.putImageData(d, 0, 0); } };
}

// --- how you are, in small pictures
const HEART = [".##.##.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."];
const LOAF = [".......", ".#####.", "#######", "#######", "#######", ".#####.", "......."];
const DROP = ["...#...", "..###..", "..###..", ".#####.", ".#####.", ".#####.", "..###.."];
const PLATE = ["##...##", "#######", ".#####.", ".#####.", ".#####.", ".#####.", "..###.."];
export const GAUGES = { hp: HEART, food: LOAF, breath: DROP, guard: PLATE };
/** Ten of something in a row, `much` of them out of 20 filled, a half at a time. `last` is how it was a moment ago. */
export function drawGauge(ctx, kind, much, back) {
  const art = GAUGES[kind]; ctx.clearRect(0, 0, 92, 9);
  for (let n = 0; n < 10; n += 1) {
    const at = back ? 82 - n * 9 : 1 + n * 9, full = much - n * 2; if (kind === "guard" && full <= 0) continue;
    art.forEach((row, y) => [...row].forEach((dot, x) => { if (dot !== "#") return; ctx.fillStyle = "#0b0b0b"; ctx.fillRect(at + x - 1, y, 3, 3); }));
    art.forEach((row, y) => [...row].forEach((dot, x) => { if (dot !== "#") return; const lit = full >= 2 || (full >= 1 && (back ? x > 2 : x < 4)); ctx.fillStyle = lit ? (y < 3 && x < 3 ? "#ffffff" : y > 4 ? "#b9b9b9" : "#dedede") : "#3a3a3a"; ctx.fillRect(at + x, y + 1, 1, 1); }));
  }
}
