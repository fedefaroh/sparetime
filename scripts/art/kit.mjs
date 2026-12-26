// The pens the covers and icons are drawn with.
import zlib from "node:zlib"; import fs from "node:fs";
import { PixelBuffer, seeded, toneOf } from "../../src/lib/pixel-buffer.js";
export { PixelBuffer, seeded, toneOf };
export function poly(p, pts, fill) {
  const ys = pts.map((q) => q[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs = [];
    pts.forEach(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; const c = y + 0.5; if ((ay <= c) !== (by <= c)) xs.push(ax + ((c - ay) * (bx - ax)) / (by - ay)); });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) typeof fill === "function" ? p.shade(x, y, fill(x, y)) : p.set(x, y, fill);
  }
}
export const ring = (p, cx, cy, r, g, thick = 1) => { for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const d = Math.hypot(x, y); if (d <= r + 0.3 && d > r - thick + 0.3) p.set(cx + x, cy + y, g); } };
export function mast(p, x, foot, tall, g, spread = Math.max(2, tall * 0.13), light = 247) {
  const top = foot - tall; p.line(x, top, x - spread, foot, g); p.line(x, top, x + spread, foot, g);
  const s = Math.max(3, tall / 7);
  for (let y = s; y < tall; y += s) { const a = (y / tall) * spread, b = (Math.min(tall, y + s) / tall) * spread; p.line(x - a, top + y, x + b, Math.min(foot, top + y + s), g); p.line(x + a, top + y, x - b, Math.min(foot, top + y + s), g); }
  p.line(x, top - tall * 0.12, x, top, g); p.set(x, top - tall * 0.12 - 1, light);
}
/** A limb: a line that tapers from one half-width to another, with round ends. */
export function limb(p, x0, y0, x1, y1, a, b, g) {
  const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 0; i <= n; i++) { const t = i / n, r = a + (b - a) * t, cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t; for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) if (x * x + y * y <= r * r + 0.4) p.set(Math.round(cx + x), Math.round(cy + y), g); }
}
const FONT = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], "+": [0, 2, 7, 2, 0], "-": [0, 0, 7, 0, 0], "=": [0, 7, 0, 7, 0], x: [0, 5, 2, 5, 0], "/": [1, 1, 2, 4, 4], ".": [0, 0, 0, 0, 2],
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2] };
/** Digits, signs and capitals, three by five, at a scale. */
export const text = (p, x, y, s, g, k = 1) => [...s].forEach((c, i) => FONT[c]?.forEach((row, j) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) p.rect(x + (i * 4 + b) * k, y + j * k, k, k, g); }));
/** A grayscale picture as a small PNG: the kit's nine tones, four bits a pixel, each pixel drawn k by k. */
export function save(file, p, k = 1, clear = -1) {
  const tones = [...new Set(p.pixels)].sort((a, b) => a - b), w = p.width * k, h = p.height * k, at = new Map(tones.map((t, i) => [t, i]));
  if (tones.length > 16) throw new Error(`${file} uses ${tones.length} tones`);
  const table = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = (b) => { let c = ~0; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const chunk = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 4; head[9] = 3;
  const line = Math.ceil(w / 2) + 1, raw = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * line + 1 + (x >> 1)] |= at.get(p.pixels[((y / k) | 0) * p.width + ((x / k) | 0)]) << (x & 1 ? 0 : 4);
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("PLTE", Buffer.from(tones.flatMap((t) => [t, t, t]))), ...(clear < 0 ? [] : [chunk("tRNS", Buffer.from(tones.map((t) => (t === clear ? 0 : 255))))]), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]));
}
