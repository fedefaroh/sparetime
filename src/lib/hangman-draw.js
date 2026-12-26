// Hangman's field: a post among the corn, a scarecrow going up on it a piece at a time, and
// the crows, who would rather he didn't.
import { makePen } from "./lastkick-pen.js";

export const FIELD = { width: 240, height: 92 };
const POST = 120;
const PERCH = [84, 156, 62, 178, 40, 200, 18, 222, 73, 167, 51, 189, 29, 211]; // along the fence, nearest places first
const CROW = ["...XXX....", "..X.XXX...", "XXXXXXXX..", "...XXXXXX.", "...XXXXXXX", "....XXXXXX", ".....X.X..", ".....X.X.."];
const PECK = ["..........", "......XX..", "....XXXXX.", "..XXXXXXXX", ".XXXXXX.XX", "XXXX.X.X..", "X.XX.X.X..", "X....X.X.."];
const WING_UP = ["X.........X", "XX.......XX", ".XXX...XXX.", "..XXXXXXX..", "....XXX....", ".....X....."];
const WING_DOWN = ["....XXX....", "..XXXXXXX..", ".XXXXXXXXX.", "XX...X...XX", "X.........X"];
const flip = (rows) => rows.map((row) => [...row].reverse().join(""));
/** A bird with a pale edge, so it reads against the fence and the corn. */
const bird = (p, rows, x, y) => {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.sprite(rows, x + dx, y + dy, p.c.lit);
  p.sprite(rows, x, y);
};
const CROWS = { sit: [flip(CROW), CROW], peck: [flip(PECK), PECK] }; // to the right, and to the left

/** `misses` pieces of him are up; `crows` have come for the letters found; `status` is how the word stands. */
export function drawField(ctx, { ink, soft, faint, surface }, { misses, crows, status }, t) {
  const p = makePen(ctx, { fg: ink, mid: soft, low: faint, lit: surface, on: surface });
  const { c } = p;
  p.rect(0, 0, 240, 92, c.lit);
  p.fill(0, 0, 240, 16, c.low, 6); // the sky, a little darker at the top
  p.fill(0, 0, 240, 6, c.low, 4);
  p.oval(196, 17, 7, 7, c.low);
  p.oval(196, 17, 6, 6, c.lit);
  p.fill(0, 28, 240, 32, c.low, 2, (x, y) => y > 14 - Math.sin(x / 34 + 0.6) * 7 - Math.sin(x / 13) * 1.5); // far hills
  p.rect(38, 33, 9, 7, c.mid); // a farmhouse on one of them
  for (let i = 0; i < 6; i++) p.rect(37 + i, 33 - i, 11 - i * 2, 1, c.fg);
  p.rect(41, 35, 2, 2, c.lit);
  p.fill(0, 52, 240, 40, c.lit);
  p.rect(0, 52, 240, 1, c.mid);
  p.fill(0, 54, 240, 38, c.low, 5);

  for (const y of [57, 62]) p.rect(0, y, 240, 1, c.fg); // the fence
  for (let x = 6; x < 240; x += 19) { p.rect(x, 54, 2, 13, c.fg); }
  for (let row = 0; row < 3; row++) { // the corn, moving a little
    const y = 78 + row * 7;
    for (let x = (row * 5) % 9; x < 240; x += 9) {
      if (Math.abs(x - POST) < 13) continue;
      const sway = Math.sin(t / 7 + x / 21 + row) > 0.5 ? 1 : 0;
      const shade = row === 0 ? c.mid : c.fg;
      p.line(x, y, x + sway, y - 9, shade);
      p.line(x, y - 4, x - 3, y - 7 + sway, shade);
      p.line(x, y - 5, x + 3, y - 8 + sway, shade);
      p.rect(x + sway - 1, y - 11, 2, 3, shade);
    }
  }

  p.rect(POST - 1, 26, 3, 60, c.fg); // a plain post, and a bale of straw to make him from
  p.rect(POST - 6, 85, 13, 2, c.fg);
  p.fill(POST - 12, 84, 25, 6, c.mid, 2);
  if (misses < 5) {
    const tall = 14 - misses * 2;
    p.rect(POST + 14, 88 - tall, 22, tall, c.fg);
    p.rect(POST + 15, 89 - tall, 20, tall - 2, c.lit);
    p.fill(POST + 15, 89 - tall, 20, tall - 2, c.mid, 3);
    for (const x of [20, 29]) p.rect(POST + x, 88 - tall, 1, tall, c.fg);
  }

  if (misses >= 2) { // his coat, patched, on a broomstick
    p.rect(POST - 21, 30, 43, 2, c.mid);
    p.fill(POST - 8, 29, 17, 25, c.fg, 1, (x, y) => x >= 2 - y / 9 && x <= 14 + y / 9);
    p.rect(POST - 5, 43, 5, 5, c.lit);
    p.rect(POST - 4, 44, 3, 3, c.mid);
    for (const y of [35, 40, 45]) p.rect(POST + 3, y, 1, 1, c.lit);
  }
  [-1, 1].forEach((side, index) => { // his arms, with straw for hands
    if (misses < 3 + index) return;
    const x = side < 0 ? POST - 22 : POST + 7;
    p.rect(x, 28, 16, 6, c.fg);
    p.rect(x + 2, 34, 12, 1, c.fg);
    const hand = side < 0 ? POST - 23 : POST + 23;
    for (const dy of [-3, 0, 3]) p.line(hand, 31, hand + side * 5, 31 + dy, c.fg);
  });
  if (misses >= 5) { // his trousers, which don't reach the ground
    p.rect(POST - 8, 53, 7, 18, c.mid);
    p.rect(POST + 2, 53, 7, 18, c.mid);
    p.rect(POST - 8, 53, 17, 3, c.mid);
    for (const x of [-7, -4, 3, 6]) p.line(POST + x, 71, POST + x - 1, 75, c.fg);
    p.rect(POST - 6, 62, 3, 3, c.lit);
  }
  if (misses >= 1) { // his head, a sack with a face on it
    p.oval(POST, 21, 6, 7, c.fg);
    p.oval(POST, 21, 5, 6, c.lit);
    p.rect(POST - 3, 19, 2, 2, c.fg);
    p.rect(POST + 2, 19, 2, 2, c.fg);
    if (status === "lost") p.sprite(["X...X", ".XXX."], POST - 2, 24);
    else p.rect(POST - 2, 25, 5, 1, c.fg);
    p.rect(POST - 4, 28, 9, 2, c.mid);
  }
  if (misses >= 6) { // and last of all, his hat
    p.rect(POST - 11, 14, 23, 2, c.fg);
    p.fill(POST - 6, 5, 13, 10, c.fg, 1, (x, y) => x >= 2 - y / 4 && x <= 10 + y / 4);
    p.rect(POST - 5, 11, 11, 1, c.lit);
  }

  for (let i = 0; i < Math.min(crows, PERCH.length); i++) {
    const x = PERCH[i];
    const side = x < POST ? 0 : 1; // which way he looks
    if (status === "lost") { // away, over the hills
      const away = 26 + i * 5 + Math.sin(t / 9 + i) * 2;
      bird(p, Math.floor(t / 3 + i) % 2 ? WING_UP : WING_DOWN, x + (side ? 10 : -14) + Math.cos(t / 17 + i) * 3, 46 - away / 1.4);
    } else if (status === "won") { // down in the corn, all of them
      const eating = Math.floor(t / 5 + i * 1.7) % 3 > 0;
      p.oval(x + 5, 74 + (i % 2) * 8, 9, 6, c.lit); // where the corn was
      bird(p, CROWS[eating ? "peck" : "sit"][side], x, 70 + (i % 2) * 8);
    } else {
      const looks = Math.floor(t / 11 + i * 2.3) % 5 === 0 ? 1 - side : side;
      bird(p, CROWS.sit[looks], x, 49);
    }
  }
}
