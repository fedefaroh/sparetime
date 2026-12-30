// The things in the school's art room and its print room: what's stood on the benches, and a sheet pegged to the line.
// Each is drawn at two sizes, small for a narrow window. 0 is clear, 1 is shadow. No React.
import { patternPixels } from "./pattern-math.js";
import { PixelBuffer } from "./pixel-buffer.js";

const INK = 13, PAPER = 244;
export const HUNG = { w: 36, h: 44 }; // a sheet on the line, with its peg

/** A straight thing `wide` across, from one end to the other. `tone(along, across)` gives its grays (across runs from -1 to 1), or nothing. */
function bar(p, x0, y0, x1, y1, wide, tone) {
  const [dx, dy] = [x1 - x0, y1 - y0], long = Math.hypot(dx, dy);
  for (let y = 0; y < p.height; y += 1) for (let x = 0; x < p.width; x += 1) {
    const t = ((x - x0) * dx + (y - y0) * dy) / (long * long), s = ((x - x0) * dy - (y - y0) * dx) / long / (wide / 2);
    const gray = t >= 0 && t <= 1 && Math.abs(s) <= 1 ? tone(t, s) : null;
    if (gray != null) p.set(x, y, gray);
  }
}
/** A shadow down and to the right of whatever's there. */
function cast(p, by) {
  const from = Uint8Array.from(p.pixels), { width: w, height: h } = p;
  for (let y = by; y < h; y += 1) for (let x = by; x < w; x += 1) if (!from[y * w + x] && from[(y - by) * w + x - by] > 1) p.pixels[y * w + x] = 1;
  return p;
}
const isLarge = (w) => w > 26;

export function drawPencil(w, h) {
  const p = new PixelBuffer(w, h), big = isLarge(w), wide = big ? 11 : 6, edge = 1 - 2.4 / wide, tip = big ? 0.24 : 0.3;
  bar(p, big ? 7 : 2, h - (big ? 6 : 3), w - (big ? 9 : 4), big ? 6 : 3, wide, (t, s) => {
    const a = Math.abs(s);
    if (t < tip) { const room = t / tip; return a > room ? null : a > room - 0.3 || t < tip * 0.42 ? INK : 224; } // sharpened, with the lead showing
    if (a > edge) return INK;
    if (t > 0.9) return 204; // the rubber on its end
    if (t > 0.82) return big && Math.floor(t * 90) % 2 ? 84 : 232;
    return s < -0.28 ? 146 : s < 0.3 ? 104 : 72;
  });
  return cast(p, big ? 3 : 1);
}
export function drawEraser(w, h) {
  const p = new PixelBuffer(w, h), big = isLarge(w), a = big ? 40 : 15, b = big ? 19 : 9, top = big ? 7 : 3, x = (w - a - (big ? 4 : 1)) >> 1, y = h - b - (big ? 6 : 4), lean = big ? 6 : 2;
  for (let j = 0; j < top; j += 1) { const off = Math.round(lean * (1 - j / top)); p.rect(x + off, y - top + j, a, 1, INK); p.rect(x + off + 1, y - top + j, a - 2, 1, j ? 247 : INK); }
  p.rect(x, y, a, b, INK); p.rect(x + 1, y + 1, a - 2, b - 2, 226);
  const sleeve = Math.round(a * 0.36); p.rect(x + sleeve, y, a - sleeve, b, INK); p.rect(x + sleeve + 1, y + 1, a - sleeve - 2, b - 2, 84); p.rect(x + sleeve + 1, y + 1, a - sleeve - 2, big ? 2 : 1, 146);
  if (big) { p.rect(x + sleeve + 6, y + 7, 13, 2, 232); p.rect(x + sleeve + 6, y + 11, 8, 2, 232); p.rect(x + 1, y + b - 5, 5, 4, 163); }
  return cast(p, big ? 3 : 1);
}
/** A pot of ink, for filling a shape. */
export function drawInk(w, h) {
  const p = new PixelBuffer(w, h), big = isLarge(w), a = big ? 34 : 14, b = big ? 28 : 11, x = (w - a - 2) >> 1, y = h - b - (big ? 5 : 2), neck = big ? 18 : 8, nx = x + ((a - neck) >> 1), up = big ? 9 : 4;
  p.rect(nx, y - up, neck, up + 1, INK); p.rect(nx + 1, y - up + 1, neck - 2, up - 1, 186); p.rect(nx - 1, y - up, neck + 2, big ? 4 : 2, INK); if (big) p.rect(nx, y - up + 1, neck, 2, 220);
  p.rect(x + 1, y, a - 2, b, INK); p.rect(x, y + 1, a, b - 2, INK); p.rect(x + 1, y + 1, a - 2, b - 2, 204); p.rect(x + 1, y + (big ? 5 : 2), a - 2, b - (big ? 6 : 3), 30);
  p.rect(x + 2, y + 2, big ? 3 : 1, b - 5, 247);
  if (big) { p.rect(x + 9, y + 11, 18, 11, INK); p.rect(x + 10, y + 12, 16, 9, PAPER); p.rect(x + 13, y + 14, 10, 1, 84); p.rect(x + 13, y + 17, 7, 1, 84); }
  return cast(p, big ? 3 : 1);
}
/** A sheet folded down the middle, with the same mark on both halves. */
export function drawFold(w, h) {
  const p = new PixelBuffer(w, h), big = isLarge(w), half = big ? 20 : 7, tall = big ? Math.min(36, h - 13) : 13, cx = (w >> 1) - 1, y = h - tall - (big ? 7 : 3), slope = big ? 5 : 2;
  for (const side of [-1, 1]) for (let i = 0; i < half; i += 1) {
    const x = side < 0 ? cx - 1 - i : cx + i, dy = -Math.round((i / half) * slope);
    p.rect(x, y + dy, 1, tall, side < 0 ? 247 : 204); p.set(x, y + dy, INK); p.set(x, y + dy + tall - 1, INK);
    if (i === half - 1) p.rect(x, y + dy, 1, tall, INK);
    const [u, v] = [i / half, big ? 9 : 4]; // a wing
    if (u > 0.14 && u < 0.78) p.rect(x, y + dy + v + Math.round((1 - u) * (big ? 7 : 1)), 1, Math.max(2, Math.round((big ? tall * 0.47 : 6) * (0.45 + u * 0.55) - (1 - u) * 3)), INK);
  }
  p.rect(cx, y, 1, tall, 122);
  return cast(p, big ? 3 : 1);
}

const FLAG = Uint8Array.from("0000000001111100011111000110000001111000011000000110000000000000", Number); // an F, so a turn can be seen
/** A card showing what an arrangement does with four of the same letter. */
export const drawWay = (mode) => (w, h) => {
  const p = new PixelBuffer(w, h), k = Math.max(1, Math.min(3, Math.floor((Math.min(w, h) - 4) / 16))), side = 16 * k, x = (w - side - 2) >> 1, y = h - side - (k > 1 ? 5 : 2), pixels = patternPixels(FLAG, mode);
  p.rect(x - 1, y - 1, side + 2, side + 2, INK); p.rect(x, y, side, side, PAPER);
  if (k > 1) { p.rect(x + side / 2, y, 1, side, 186); p.rect(x, y + side / 2, side, 1, 186); }
  for (let j = 0; j < 16; j += 1) for (let i = 0; i < 16; i += 1) if (pixels[j * 32 + i]) p.rect(x + i * k, y + j * k, k, k, INK);
  return cast(p, k > 1 ? 3 : 1);
};
/** A drawing with a square marked out on it. */
export function drawPiece(w, h) {
  const p = new PixelBuffer(w, h), big = isLarge(w), a = big ? 40 : 15, b = big ? 44 : 16, x = (w - a - 2) >> 1, y = h - b - (big ? 5 : 2);
  p.rect(x, y, a, b, INK); p.rect(x + 1, y + 1, a - 2, b - 2, PAPER);
  for (let i = 2; i < a - 2; i += 1) { const hill = y + b - (big ? 13 : 5) + Math.round(Math.sin(i * (big ? 0.2 : 0.55)) * (big ? 4 : 1)); p.rect(x + i, hill, 1, y + b - 2 - hill, 84); }
  p.disc(x + a - (big ? 11 : 5), y + (big ? 11 : 4), big ? 5 : 1, 122);
  const s = big ? 19 : 8, [sx, sy] = big ? [x + 7, y + 17] : [x + 2, y + 5];
  for (let i = 0; i < s; i += 1) if (i % (big ? 4 : 2) < (big ? 3 : 1)) { const t = big ? 2 : 1; p.rect(sx + i, sy, 1, t, INK); p.rect(sx + i, sy + s - t, 1, t, INK); p.rect(sx, sy + i, t, 1, INK); p.rect(sx + s - t, sy + i, t, 1, INK); }
  return cast(p, big ? 3 : 1);
}

/** A finished sheet pegged to the line, its 32 by 32 cells a pixel each. */
export function drawHung(cells) {
  const p = new PixelBuffer(HUNG.w, HUNG.h);
  p.rect(0, 7, 34, 34, INK); p.rect(1, 8, 32, 32, PAPER);
  cells.forEach((on, i) => { if (on) p.set(1 + (i % 32), 8 + Math.floor(i / 32), INK); });
  peg(p);
  return cast(p, 2);
}
function peg(p) { p.rect(15, 0, 5, 13, INK); p.rect(16, 1, 3, 11, 204); p.rect(16, 5, 3, 1, 84); p.rect(17, 7, 1, 5, 146); }
/** A peg with nothing in it yet. */
export function drawPeg() {
  const p = new PixelBuffer(HUNG.w, HUNG.h);
  peg(p);
  return cast(p, 1);
}
