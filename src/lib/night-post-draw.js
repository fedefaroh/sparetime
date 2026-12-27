// Night Post's sorting room, the shapes seen through an envelope, and the smudges. Grays only; no React.
import { PixelBuffer, seeded } from "./pixel-buffer.js";

export const SORTING = { width: 240, height: 84 };

/** The room, with a card pinned up for each night done and the window paling as they add up. */
export function drawSorting(done, time = 0) {
  const p = new PixelBuffer(240, 84);
  const luck = seeded(19);
  const flick = Math.floor(time / 10) % 9 === 0 ? 0.03 : 0;
  p.wash(0, 0, 240, 84, (x, y) => 0.1 + Math.max(0, 0.4 - flick - Math.hypot(x - 104, (y - 20) * 1.3) / 230));
  // the window and the valley
  p.rect(10, 7, 52, 46, 13);
  p.wash(12, 9, 48, 42, (_, y) => 0.03 + y / 300 + (done / 10) * (y / 90));
  for (let n = 0; n < 24 - done * 2; n += 1) p.set(13 + luck() * 46, 10 + luck() * 22, (n + Math.floor(time / 8)) % 7 ? 163 : 247);
  p.disc(22, 17, 4, 204);
  p.disc(20, 16, 4, 30);
  for (let x = 12; x < 60; x += 1) for (let y = Math.round(42 + Math.sin(x * 0.17) * 2.5); y < 51; y += 1) p.shade(x, y, 0.1);
  p.line(47, 20, 44, 42, 122);
  p.line(47, 20, 50, 42, 122);
  for (let j = 5; j < 22; j += 4) p.line(47 - j * 0.13, 20 + j, 47 + j * 0.13, 20 + j, 122);
  p.set(47, 18, Math.floor(time / 8) % 2 ? 247 : 122);
  for (const [x, y] of [[18, 43], [27, 45], [55, 44]]) { p.rect(x, y, 5, 4, 13); p.set(x + 2, y + 1, 247); }
  p.rect(35, 9, 2, 42, 13);
  p.rect(12, 27, 48, 2, 13);
  p.rect(8, 52, 56, 3, 122);
  // the board, with a card for each night done
  p.rect(70, 26, 58, 30, 13);
  p.wash(71, 27, 56, 28, 0.3);
  for (let n = 0; n < done; n += 1) {
    const [x, y] = [73 + (n % 5) * 11, 29 + Math.floor(n / 5) * 13 + (n % 2)];
    p.rect(x, y, 9, 10, 247);
    p.set(x + 4, y + 1, 13);
    p.rect(x + 2, y + 4, 5, 1, 122);
    p.rect(x + 2, y + 6, 4, 1, 122);
  }
  // the bulb
  p.rect(104, 0, 1, 8, 13);
  for (let j = 0; j < 7; j += 1) p.rect(100 - j * 1.4, 8 + j, 9 + j * 2.8, 1, 13);
  p.rect(92, 15, 25, 1, 204);
  p.disc(104, 17, 2, flick ? 204 : 247);
  // the pigeonholes: thirty of them
  p.rect(137, 4, 99, 60, 13);
  for (let j = 0; j < 5; j += 1) {
    for (let i = 0; i < 6; i += 1) {
      const [x, y] = [140 + i * 16, 7 + j * 11];
      p.wash(x, y, 14, 8, (_, b) => 0.26 - i * 0.03 + b / 60);
      p.rect(x, y + 8, 14, 1, 122);
      const many = Math.floor(luck() * 4);
      for (let k = 0; k < many; k += 1) p.rect(x + 2 + k * 3, y + 3 + (k % 2), 2, 5 - (k % 2), k % 2 ? 163 : 232);
    }
  }
  // the bench, the stack, the stamp, the clock and the cat
  p.rect(0, 68, 240, 3, 204);
  p.wash(0, 71, 240, 13, 0.16);
  p.rect(0, 71, 240, 1, 13);
  for (let n = 0; n < 6; n += 1) { p.rect(16 + ((n * 5) % 3), 66 - n * 2, 24, 1, 247); p.rect(16 + ((n * 5) % 3), 67 - n * 2, 24, 1, 84); }
  p.rect(52, 63, 9, 5, 13);
  p.rect(55, 57, 3, 6, 13);
  p.disc(56, 56, 2, 13);
  p.disc(214, 63, 4, 13);
  p.disc(214, 63, 3, 232);
  p.line(214, 63, 214, 61, 13);
  p.line(214, 63, 216, 63, 13);
  for (let x = -13; x < 14; x += 1) for (let y = 0; y < 8; y += 1) if ((x / 13) ** 2 + (y / 7) ** 2 < 1) p.set(96 + x, 67 - y, 13);
  p.disc(85, 63, 4, 13);
  p.set(82, 58, 13);
  p.set(87, 58, 13);
  p.rect(82, 57, 1, 2, 13);
  p.rect(87, 57, 1, 2, 13);
  p.line(83, 64, 84, 64, 122);
  p.line(109, 66, 114, 67, 13);
  return p;
}

export function paintSorting(ctx, done, time) {
  const { pixels, width, height } = drawSorting(done, time);
  const image = ctx.createImageData(width, height);
  pixels.forEach((gray, at) => image.data.set([gray, gray, gray, 255], at * 4));
  ctx.putImageData(image, 0, 0);
}

/** The shapes inside, on a grid 28 by 16, as "x y width height" blocks. */
export const SHAPES = {
  sheet: "5 2 18 12",
  key: "4 5 6 1,3 6 2 4,9 6 2 4,4 10 6 1,11 7 13 2,20 9 2 3,23 9 2 4",
  boots: "4 2 5 6,4 8 9 5,16 3 5 6,16 9 9 5",
  cog: "11 3 6 10,9 5 10 6,13 1 2 2,13 13 2 2,7 7 2 2,19 7 2 2,9 3 2 2,17 3 2 2,9 11 2 2,17 11 2 2",
  note: "3 3 22 1,3 6 22 1,3 9 22 1,3 12 22 1,7 9 4 3,10 2 1 8,16 6 4 3,19 1 1 7,19 1 4 2",
  coin: "7 4 6 8,6 5 8 6,17 6 5 6,16 7 7 4",
  feather: "3 12 4 1,6 10 4 2,8 7 6 4,11 5 7 4,15 3 7 4,19 2 6 3",
  type: "9 2 10 1,8 3 12 7,9 10 10 1,13 11 2 4",
  nail: "4 3 6 1,6 4 2 9,12 3 6 1,14 4 2 9,20 3 6 1,22 4 2 9",
  photo: "4 1 20 14",
  medal: "10 1 3 5,15 1 3 5,12 5 4 2,10 7 8 7,9 8 10 5",
  glasses: "2 5 10 7,16 5 10 7,12 7 4 1,1 4 2 2,25 4 2 2",
  button: "9 3 10 10,8 5 12 6",
  seeds: "5 5 2 1,9 9 2 1,12 4 2 1,15 8 2 1,19 5 2 1,22 10 2 1,7 11 2 1,17 12 2 1,11 7 2 1,21 7 2 1,13 11 2 1,24 6 2 1",
  rosette: "10 1 8 8,8 3 12 4,10 9 3 6,15 9 3 6",
  hook: "17 2 2 7,16 9 2 2,9 11 8 2,7 8 2 4,15 1 6 1",
  comb: "3 4 22 3,3 7 1 6,6 7 1 6,9 7 1 6,12 7 1 6,15 7 1 6,18 7 1 6,21 7 1 6,24 7 1 6",
  leaf: "8 6 12 4,10 4 8 8,13 2 3 12,5 8 18 1,3 8 3 1",
  hat: "12 1 4 2,9 3 10 3,7 6 14 4,6 10 16 3",
  thread: "8 4 12 2,7 6 14 4,8 10 12 2,20 11 5 1,24 9 1 3",
  reel: "9 1 10 14,7 3 14 10",
  ticket: "4 4 20 8",
  ring: "11 3 6 1,9 4 2 2,17 4 2 2,8 6 2 5,18 6 2 5,9 11 2 2,17 11 2 2,11 13 6 1",
};
/** What is cut out of a shape again, so it doesn't look like a block. */
export const HOLLOWS = {
  sheet: "5 6 18 1,5 10 18 1", cog: "12 6 4 4", photo: "6 3 16 1,6 12 16 1,6 3 1 10,21 3 1 10", button: "12 6 1 1,15 6 1 1,12 9 1 1,15 9 1 1",
  glasses: "4 7 6 3,18 7 6 3", reel: "12 6 4 4", ticket: "9 4 1 2,9 7 1 2,9 10 1 2", type: "11 5 6 3", medal: "12 9 4 3", rosette: "12 3 4 4", thread: "8 7 12 1", coin: "8 6 1 3", leaf: "7 8 13 1",
};
export const pathOf = (blocks) => (blocks ?? "").split(",").filter(Boolean).map((block) => block.split(" ")).map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join("");

/** A smudge `length` letters wide, as a path on a grid 4 wide a letter and 9 high. The same one each time. */
export function smudgePath(length, seed) {
  const luck = seeded(seed * 97 + length);
  let path = "";
  for (let x = 0; x < length * 4; x += 1) {
    const edge = Math.min(x, length * 4 - 1 - x) < 2 ? 2 : 0;
    const top = Math.floor(luck() * 3) + edge;
    path += `M${x} ${top}h1v${9 - top - Math.floor(luck() * 3) - edge}h-1z`;
  }
  return path;
}
