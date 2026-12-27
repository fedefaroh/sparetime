// The valley at night, with every one of Lamplight's thirty houses in it. A house's windows are
// dark until its rooms are lit. Grays only; no React.
import { PixelBuffer, seeded } from "./pixel-buffer.js";

export const VALLEY = { width: 240, height: 104 };
const [INK, LOW, DIM, MID, SOFT, PAPER] = [13, 30, 52, 122, 163, 247];

/** Where each house stands: its left, its foot, its width and its height, and what is on top. */
const SPOTS = {
  cottages: [[8, 98], [38, 101], [68, 98], [98, 101], [128, 98], [156, 101]].map(([x, foot]) => [x, foot, 17, 8, "roof"]),
  street: [0, 1, 2, 3, 4, 5].map((n) => [14 + n * 17, 80, 14, [14, 18, 13, 16, 14, 19][n], n % 2 ? "flat" : "gable"]),
  farm: [[126, 60, 13, 7, "roof"], [146, 63, 9, 8, "chimney"], [165, 58, 8, 14, "sails"], [128, 79, 14, 7, "roof"], [148, 80, 21, 8, "roof"], [167, 74, 10, 9, "chimney"]],
  hill: [[12, 47, 14, 8, "flat"], [35, 43, 7, 9, "spire"], [52, 42, 10, 7, "roof"], [72, 43, 11, 6, "dome"], [92, 46, 14, 9, "gable"], [112, 48, 7, 6, "mast"]],
  hotel: [0, 1, 2, 3, 4, 5].map((n) => [190, 92 - n * 10, 40, 10, "floor"]),
};

function top(p, kind, x, y, w) {
  if (kind === "roof" || kind === "chimney" || kind === "spire" || kind === "gable") {
    const steep = kind === "spire" ? 2.6 : kind === "gable" ? 1 : 0.7;
    for (let i = 0; i <= (w / 2 + 1) * steep; i += 1) p.rect(x - 1 + i / steep, y - 1 - i, w + 2 - (i / steep) * 2, 1, INK);
    if (kind === "chimney") p.rect(x + w - 3, y - 8, 2, 6, INK);
  }
  if (kind === "flat") p.rect(x - 1, y - 2, w + 2, 2, INK);
  if (kind === "dome") {
    for (let j = 0; j < 6; j += 1) p.rect(x + 5.5 - Math.sqrt(36 - (5 - j) ** 2 - 0.1), y - 6 + j, 2 * Math.sqrt(36 - (5 - j) ** 2), 1, INK);
    p.line(x + 6, y - 5, x + 10, y - 9, SOFT);
  }
  if (kind === "sails") {
    p.rect(x, y - 3, w, 3, INK);
    for (const [dx, dy] of [[7, 5], [-7, -5], [5, -7], [-5, 7]]) p.line(x + 4, y + 1, x + 4 + dx, y + 1 + dy, MID);
  }
  if (kind === "mast") {
    p.rect(x - 1, y - 2, w + 2, 2, INK);
    p.line(x + 12, y - 28, x + 8, y + 6, MID);
    p.line(x + 12, y - 28, x + 16, y + 6, MID);
    for (let j = 6; j < 34; j += 6) p.line(x + 12 - j * 0.12, y - 28 + j, x + 12 + j * 0.12, y - 28 + j, MID);
    p.set(x + 12, y - 30, PAPER);
  }
}

function windowsOf(x, foot, w, h) {
  if (h === 10) return Array.from({ length: 7 }, (_, n) => [x + 3 + n * 5, foot - 7, 3, 4]);
  const across = w > 12 ? [x + 2, x + w - 5] : [x + 2];
  return h > 12 ? across.flatMap((left) => [[left, foot - h + 3, 3, 3], [left, foot - 7, 3, 4]]) : across.map((left) => [left, foot - h + 2, 3, 3]);
}

/** Draws the valley. `isLit(place, n)` says whose windows are lit; `twinkle` moves the stars. */
export function drawValley(isLit, twinkle = 0) {
  const p = new PixelBuffer(VALLEY.width, VALLEY.height);
  const luck = seeded(31);
  p.wash(0, 0, 240, 104, (_, y) => 0.03 + (y / 60) * 0.2);
  for (let n = 0; n < 70; n += 1) {
    const [x, y] = [luck() * 240, luck() * 34];
    if ((n + twinkle) % 9) p.set(x, y, n % 4 ? SOFT : PAPER);
  }
  p.disc(214, 14, 6, SOFT);
  p.disc(211, 12, 6, LOW);
  const ground = (height, light) => {
    for (let x = 0; x < 240; x += 1) for (let y = Math.round(height(x)); y < 104; y += 1) p.shade(x, y, light);
  };
  ground((x) => 45 + Math.sin(x * 0.03 + 0.6) * 4, 0.2);
  const stands = (place) => SPOTS[place].forEach(([x, foot, w, h, kind], n) => {
    const lit = isLit(place, n);
    // Light falls on the wall and spills on the ground in front.
    p.wash(x, foot - h, w, h, lit ? 0.42 : 0.1);
    top(p, kind, x, foot - h, w);
    for (const [left, y, wide, tall] of windowsOf(x, foot, w, h)) p.rect(left, y, wide, tall, lit ? PAPER : INK);
    if (kind === "floor") return;
    if (lit) p.wash(x - 2, foot, w + 4, 2, (i, j) => (j ? 0.45 : 0.7) - Math.abs(i - w / 2) / 40);
    p.rect(x + w - 4, foot - 4, 2, 4, lit ? DIM : INK);
  });
  stands("hill");
  ground((x) => (x > 104 ? 60 + Math.sin(x * 0.05) * 2 : 66), 0.15);
  stands("farm");
  ground((x) => (x < 122 ? 79 : 80 + Math.sin(x * 0.06) * 1.5), 0.12);
  stands("street");
  p.rect(0, 80, 122, 1, DIM);
  stands("hotel");
  p.rect(187, 30, 46, 2, INK);
  p.rect(204, 26, 12, 4, INK);
  p.rect(189, 92, 42, 2, INK);
  ground((x) => 96 + Math.sin(x * 0.08) * 1.5, 0.08);
  for (let n = 0; n < 9; n += 1) { // a few trees between the cottages
    const x = [2, 31, 61, 92, 121, 149, 178, 184, 236][n];
    for (let j = 0; j < 9; j += 1) p.rect(x - j * 0.35, 89 + j, 1 + Math.floor(j * 0.7), 1, INK);
  }
  stands("cottages");
  return p;
}

/** Puts the valley on a canvas the same size. */
export function paintValley(ctx, isLit, time) {
  const { pixels, width, height } = drawValley(isLit, Math.floor(time / 12));
  const image = ctx.createImageData(width, height);
  pixels.forEach((gray, at) => image.data.set([gray, gray, gray, 255], at * 4));
  ctx.putImageData(image, 0, 0);
}
