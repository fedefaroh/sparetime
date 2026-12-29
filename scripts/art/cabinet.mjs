// The shelves of the cabinet at home, and what's been left on them. Two screen pixels to one drawn pixel.
import { drawBoards, drawPlank } from "../../src/lib/home-cabinet.js";
import { PixelBuffer } from "./kit.mjs";

export const CLEAR = 1; // a gray that nothing here uses stands for see-through
const ROW = 54; // a shelf and the space over it
const STAND = 40; // where things stand

/** One row: the boards, and the shelf with room on its front for a name. */
export function drawShelf() {
  const p = new PixelBuffer(156, ROW);
  drawBoards(p, 0, 0, 156, STAND - 1, 39, 9);
  drawPlank(p, 0, STAND - 1, 156, ROW - STAND + 1);
  return p;
}
/** The bottom of the cabinet, behind the buttons. */
export function drawBase() {
  const p = new PixelBuffer(156, 60);
  p.wash(0, 0, 156, 60, (x, y) => (y < 3 ? 0.02 : 0.125 + (Math.sin(y * 1.9 + Math.sin(x / 78 * Math.PI) * 1.4) > 0.86 ? -0.06 : 0)));
  return p;
}

const book = (p, x, wide, high, tone, band) => {
  p.rect(x, STAND - high, wide, high, tone);
  p.rect(x + wide - 1, STAND - high, 1, high, 30);
  for (const y of band) p.rect(x, STAND - high + y, wide - 1, 1, tone > 90 ? 52 : 163);
};
/** Each thing: how wide it is, and how to draw it from its left edge. */
export const THINGS = {
  books: [46, (p, x) => {
    book(p, x, 6, 27, 84, [3, 5]);
    book(p, x + 6, 5, 23, 122, [4]);
    book(p, x + 11, 8, 29, 52, [4, 22]);
    book(p, x + 19, 5, 25, 163, [3, 19]);
    book(p, x + 24, 7, 22, 84, [9]);
    for (let y = 0; y < 25; y += 1) p.rect(x + 33 + Math.round((24 - y) * 0.36) - 2, STAND - 25 + y, 6, 1, y === 4 || y === 6 ? 52 : 122); // one leaning
  }],
  cat: [40, (p, x) => {
    for (let y = 0; y < 13; y += 1) {
      const half = Math.sqrt(1 - ((12 - y) / 13) ** 2) * 16;
      p.rect(x + 20 - half, STAND - 13 + y, half * 2, 1, 122);
    }
    p.disc(x + 8, STAND - 6, 6, 13);
    p.disc(x + 8, STAND - 6, 5, 122);
    for (const ear of [4, 10]) { p.rect(x + ear, STAND - 13, 2, 3, 122); }
    p.rect(x + 4, STAND - 6, 3, 1, 13);
    p.rect(x + 9, STAND - 6, 3, 1, 13);
    p.rect(x + 7, STAND - 4, 2, 1, 232);
    for (const back of [20, 25, 30]) p.rect(x + back, STAND - 13 + (back === 30 ? 2 : 0), 2, 6, 52);
    p.rect(x + 14, STAND - 4, 23, 4, 13);
    p.rect(x + 14, STAND - 3, 23, 3, 84); // the tail, round the front
    p.rect(x + 12, STAND - 3, 3, 3, 204);
  }],
  jar: [16, (p, x) => {
    p.line(x + 4, STAND - 13, x + 1, STAND - 30, 163);
    p.line(x + 7, STAND - 13, x + 7, STAND - 27, 204);
    p.line(x + 10, STAND - 13, x + 14, STAND - 29, 122);
    p.rect(x, STAND - 32, 2, 3, 84);
    p.rect(x + 13, STAND - 31, 3, 3, 84);
    p.rect(x + 2, STAND - 14, 11, 14, 84);
    p.rect(x + 2, STAND - 14, 11, 1, 163);
    p.rect(x + 4, STAND - 11, 1, 9, 163);
    p.rect(x + 12, STAND - 13, 1, 13, 30);
  }],
  pile: [36, (p, x) => {
    [[0, 34, 6, 84], [3, 28, 5, 122], [1, 30, 6, 52]].reduce((y, [from, wide, high, tone]) => {
      p.rect(x + from, y - high, wide, high, tone);
      p.rect(x + from, y - high + 1, 2, high - 2, 163);
      p.rect(x + from, y - 1, wide, 1, 13);
      return y - high;
    }, STAND);
    p.rect(x + 11, STAND - 24, 9, 7, 163); // a cup on top
    p.rect(x + 20, STAND - 22, 2, 4, 163);
    p.rect(x + 12, STAND - 24, 7, 1, 30);
  }],
  picture: [28, (p, x) => {
    p.rect(x, STAND - 25, 27, 24, 122);
    p.rect(x + 2, STAND - 23, 23, 20, 30);
    p.wash(x + 3, STAND - 22, 21, 18, (a, b) => (b > 11 + Math.sin(a / 5) * 2 ? 0.12 : 0.55 - b * 0.012));
    for (let y = 0; y < 13; y += 1) for (const side of [-1, 1]) p.set(x + 16 + side * (y / 6), STAND - 20 + y, 13);
    p.disc(x + 8, STAND - 17, 2, 204);
    p.rect(x + 3, STAND - 1, 3, 1, 84);
    p.rect(x + 21, STAND - 1, 3, 1, 84);
  }],
  lantern: [16, (p, x) => {
    p.line(x + 3, STAND - 24, x + 7, STAND - 30, 122);
    p.line(x + 11, STAND - 24, x + 7, STAND - 30, 122);
    p.rect(x + 3, STAND - 24, 9, 3, 122);
    p.rect(x + 2, STAND - 21, 11, 16, 52);
    p.wash(x + 3, STAND - 20, 9, 14, (a, b) => 0.75 - Math.hypot(a - 4, b - 8) / 15);
    p.rect(x + 7, STAND - 13, 1, 4, 247);
    p.rect(x + 1, STAND - 5, 13, 5, 122);
    p.rect(x + 1, STAND - 1, 13, 1, 30);
  }],
  "more-books": [34, (p, x) => {
    book(p, x, 7, 24, 122, [4, 6]);
    book(p, x + 7, 5, 28, 52, [3]);
    book(p, x + 12, 5, 28, 52, [3]);
    book(p, x + 17, 5, 28, 52, [3]);
    book(p, x + 22, 8, 21, 84, [7]);
  }],
};
/** All of them in a line, and where each one starts. */
export function drawThings() {
  const wide = Object.values(THINGS).reduce((sum, [w]) => sum + w, 0);
  const p = new PixelBuffer(wide, ROW);
  p.rect(0, 0, wide, ROW, CLEAR);
  const from = {};
  Object.entries(THINGS).reduce((x, [id, [w, draw]]) => {
    from[id] = x;
    draw(p, x);
    return x + w;
  }, 0);
  return { picture: p, from };
}
