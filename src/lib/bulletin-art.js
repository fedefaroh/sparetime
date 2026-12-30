// Bulletin's pictures, drawn in the fixed artwork palette. `t` counts tenths of a second
// while one is alive; at 0 every picture is whole and still. No React.
import { makePen } from "./pixel-pen.js";

export const PICTURE = 48;
export const BOARD = { width: 320, height: 88 };
export const TILE = 32;
/** The grays Bulletin draws its older pictures in, now that everything round them is gray. */
export const GRAYS = { ink: "#121212", soft: "#525252", faint: "#8a8a8a", paper: "#efefef", surface: "#fafafa" };
const wobble = (n) => Math.abs((Math.sin(n * 127.1) * 43758.5453) % 1); // the same "random" number for the same n
/** The pen, with ovals in ink unless told otherwise. */
const penFor = (ctx, palette) => {
  const pen = makePen(ctx, inks(palette));
  return { ...pen, oval: (x, y, rx, ry, color = pen.c.fg, gap = 1) => pen.oval(x, y, rx, ry, color, gap) };
};
const inks = ({ ink, soft, faint, paper, surface }) => ({ fg: ink, mid: soft, low: faint, bg: paper, lit: surface, on: surface });

const sky = (p, color) => p.rect(0, 0, 48, 48, color);
const night = (p, stars = 14, bottom = 26) => {
  sky(p, p.c.fg);
  for (let i = 0; i < stars; i++) p.rect(wobble(i + 3) * 47, wobble(i + 60) * bottom, 1, 1, i % 3 ? p.c.mid : p.c.lit);
};
/** Ground whose top edge rolls: `at` is its middle height. */
const hills = (p, at, tall, wide, shift, color, gap = 1) => p.fill(0, 0, 48, 48, color, gap, (i, j) => j > at + Math.sin((i + shift) / wide) * tall);
const poly = (p, points, color, gap = 1) =>
  p.fill(0, 0, 48, 48, color, gap, (x, y) => {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i];
      const [xj, yj] = points[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
const steam = (p, x, y, t, tall = 10) => {
  for (let i = 0; i < tall; i++) if ((i + Math.floor(t / 3)) % 4) p.rect(x + Math.sin((i + t * 0.4) / 2.2) * 1.6, y - i, 1, 1, p.c.low);
};

const SCENES = {
  // ---- By the window ----
  lamp(p) {
    const { c } = p;
    sky(p, c.fg);
    p.fill(0, 0, 48, 36, c.mid, 5);
    poly(p, [[17, 17], [32, 17], [46, 37], [3, 37]], c.mid, 2);
    poly(p, [[19, 17], [30, 17], [38, 37], [11, 37]], c.low, 2);
    poly(p, [[19, 5], [30, 5], [36, 17], [13, 17]], c.lit);
    p.fill(13, 5, 23, 12, c.low, 3, (i, j) => i > 14 && i < 18 + j / 2);
    p.rect(13, 16, 23, 1, c.low);
    p.rect(24, 17, 2, 17, c.lit);
    p.oval(24, 35, 6, 1, c.lit);
    p.rect(0, 37, 48, 11, c.low);
    p.fill(0, 37, 48, 11, c.fg, 4);
    p.rect(0, 37, 48, 1, c.lit);
    p.rect(33, 34, 12, 3, c.lit); // two books
    p.rect(35, 31, 10, 3, c.mid);
    p.rect(35, 31, 1, 3, c.lit);
    p.rect(33, 36, 12, 1, c.fg);
  },
  mug(p, t) {
    const { c } = p;
    sky(p, c.low);
    p.fill(0, 0, 48, 34, c.mid, 2);
    p.rect(5, 0, 38, 28); // a wet night outside
    p.fill(5, 14, 38, 14, c.mid, 3, (i, j) => j > 6 + Math.sin(i / 4) * 2);
    for (let i = 0; i < 5; i++) p.rect(9 + i * 7, 20 + (i % 2) * 3, 2, 2, c.low);
    for (let i = 0; i < 16; i++) p.rect(6 + wobble(i) * 36, (wobble(i + 9) * 26 + t * (0.3 + wobble(i))) % 26, 1, 2, i % 3 ? c.mid : c.low);
    p.rect(23, 0, 2, 28, c.low); p.rect(3, 28, 42, 2, c.lit); p.rect(3, 30, 42, 1);
    p.rect(0, 38, 48, 10, c.mid); p.rect(0, 38, 48, 1); p.fill(0, 40, 48, 8, c.fg, 4);
    p.oval(23, 43, 15, 2);
    p.oval(35, 32, 6, 6); p.oval(35, 32, 4, 4, c.lit); p.oval(35, 32, 2, 2, c.fg);
    poly(p, [[11, 23], [35, 23], [33, 43], [13, 43]], c.fg);
    poly(p, [[12, 24], [34, 24], [32, 42], [14, 42]], c.lit);
    p.fill(12, 24, 22, 18, c.low, 2, (i, j) => i > 14 - j / 9 && i < 21 - j / 9); p.fill(12, 24, 22, 18, c.low, 1, (i, j) => i > 18 - j / 9 && i < 21 - j / 9);
    p.oval(23, 23, 11, 3); p.oval(23, 23, 10, 2, c.low); p.oval(23, 23, 8, 1, c.fg);
    p.sprite(["..X..", ".XXX.", "XXXXX", ".XXX.", "..X.."], 19, 31, c.mid);
    [18, 23, 28].forEach((x, n) => { for (let i = 0; i < 15 + n; i++) if ((i + Math.floor(t / 3) + n) % 5) p.rect(x + Math.sin((i + t * 0.4 + n * 3) / 2.6) * 1.8, 19 - i, 1, 1, i > 9 ? c.low : c.lit); });
  },
  cat(p, t) {
    const { c } = p;
    night(p, 12, 30);
    p.oval(25, 18, 17, 17, c.mid, 2); p.oval(25, 18, 15, 15, c.lit); // sitting in front of the moon
    p.oval(17, 10, 3, 2, c.low, 2); p.oval(35, 22, 3, 3, c.low, 2); p.oval(31, 8, 2, 1, c.low, 2);
    for (let i = 0; i < 6; i++) { p.rect(i * 9 - 2, 33 + (i * 5) % 4, 8, 12, c.mid); p.fill(i * 9 - 2, 33 + (i * 5) % 4, 8, 12, c.fg, 2); if (i % 2) p.rect(i * 9 + 1, 37, 2, 2, c.lit); }
    p.rect(0, 41, 48, 7, c.lit); p.fill(0, 43, 48, 5, c.low, 3); p.rect(0, 41, 48, 1, c.low);
    poly(p, [[19, 19], [28, 19], [33, 30], [33, 42], [15, 42], [15, 31]], c.fg);
    p.oval(24, 35, 9, 7);
    p.oval(23, 16, 6, 5);
    poly(p, [[17, 16], [17, 7], [23, 12]], c.fg); poly(p, [[29, 16], [29, 7], [23, 12]], c.fg);
    p.rect(19, 11, 1, 2, c.mid); p.rect(27, 11, 1, 2, c.mid);
    if (t % 61 < 57) { p.rect(20, 15, 2, 2, c.lit); p.rect(25, 15, 2, 2, c.lit); p.rect(21, 15, 1, 2); p.rect(25, 15, 1, 2); }
    p.rect(23, 18, 1, 1, c.low); p.line(16, 18, 12, 17, c.fg); p.line(30, 18, 34, 17, c.fg);
    p.line(19, 27, 18, 38, c.mid); p.line(29, 29, 30, 38, c.mid); p.rect(22, 33, 1, 8, c.mid);
    const flick = Math.sin(t / 6) * 2;
    p.line(31, 41, 39, 41, c.fg, 3); p.line(39, 41, 43, 36 - flick, c.fg, 3); p.line(43, 36 - flick, 41, 31 - flick, c.fg, 2);
  },
  plant(p) {
    const { c } = p;
    sky(p, c.bg);
    for (let y = 2; y < 38; y += 5) p.rect(0, y, 48, 2, c.lit); // light through a blind
    p.fill(0, 0, 48, 38, c.low, 5);
    p.rect(0, 40, 48, 8, c.mid); p.rect(0, 39, 48, 1);
    p.fill(0, 41, 48, 7, c.fg, 5);
    const leaf = (x, y, dx, dy, shade) => {
      p.line(24, 31, x, y);
      for (let i = 0; i <= 8; i++) {
        const w = Math.sin((i / 8) * Math.PI) * 3.4;
        p.oval(x + (dx * i) / 8, y + (dy * i) / 8, w, w * 0.8, c.fg);
      }
      for (let i = 1; i < 8; i++) {
        const w = Math.sin((i / 8) * Math.PI) * 2.2;
        p.oval(x + (dx * i) / 8, y + (dy * i) / 8, w, w * 0.8, shade, shade === c.low ? 1 : 2);
      }
      p.line(x, y, x + dx, y + dy);
    };
    leaf(20, 24, -14, -4, c.mid); leaf(28, 24, 14, -5, c.low); leaf(22, 18, -11, -11, c.low);
    leaf(26, 18, 10, -12, c.mid); leaf(24, 16, 0, -13, c.low); leaf(21, 27, -13, 5, c.low); leaf(27, 27, 13, 4, c.mid);
    poly(p, [[14, 31], [35, 31], [32, 43], [17, 43]], c.fg);
    poly(p, [[16, 33], [33, 33], [31, 42], [18, 42]], c.lit);
    p.fill(16, 33, 18, 9, c.low, 2, (i) => i > 9);
    p.rect(13, 30, 22, 3); p.rect(14, 31, 20, 1, c.lit);
  },
  radio(p, t) {
    const { c } = p;
    sky(p, c.low);
    p.fill(0, 0, 48, 38, c.bg, 2);
    for (let x = 3; x < 48; x += 8) for (let y = 4; y < 36; y += 8) p.sprite([".X.", "XXX", ".X."], x + ((y / 8) % 2) * 4, y, c.low); // wallpaper
    p.rect(0, 38, 48, 10, c.mid); p.rect(0, 38, 48, 1); p.fill(0, 40, 48, 8, c.fg, 4);
    p.line(33, 16, 41, 4); p.rect(40, 3, 3, 3);
    p.rect(5, 16, 38, 24);
    p.rect(6, 17, 36, 22, c.mid);
    p.rect(6, 17, 36, 2, c.low);
    p.rect(8, 21, 16, 15); // the cloth
    for (let y = 22; y < 36; y += 2) for (let x = 9 + ((y / 2) % 2); x < 24; x += 2) p.rect(x, y, 1, 1, c.low);
    p.rect(27, 21, 13, 7); p.rect(28, 22, 11, 5, c.lit);
    for (let i = 0; i < 5; i++) p.rect(29 + i * 2, 22, 1, i % 2 ? 1 : 2);
    p.rect(33 + Math.sin(t / 14) * 3, 23, 1, 4);
    [30, 37].forEach((x) => { p.oval(x, 33, 3, 3); p.oval(x, 33, 2, 2, c.low); p.rect(x, 31, 1, 2); });
    p.rect(9, 40, 4, 1); p.rect(35, 40, 4, 1);
  },
  fishbowl(p, t) {
    const { c } = p;
    sky(p, c.mid);
    p.fill(0, 0, 48, 40, c.fg, 2);
    p.rect(0, 40, 48, 8, c.low); p.rect(0, 40, 48, 1, c.lit);
    p.fill(0, 42, 48, 6, c.fg, 4);
    p.oval(24, 25, 18, 16, c.lit);
    p.oval(24, 25, 17, 15, c.fg);
    p.fill(7, 10, 35, 31, c.low, 1, (i, j) => ((i - 17) / 16.3) ** 2 + ((j - 15) / 14.3) ** 2 <= 1 && j > 8);
    p.fill(7, 10, 35, 31, c.lit, 2, (i, j) => ((i - 17) / 16.3) ** 2 + ((j - 15) / 14.3) ** 2 <= 1 && j > 8);
    p.rect(9, 18, 31, 1, c.lit);
    p.fill(7, 10, 35, 31, c.mid, 1, (i, j) => ((i - 17) / 16.3) ** 2 + ((j - 15) / 14.3) ** 2 <= 1 && j > 26 + Math.sin(i / 3));
    p.rect(14, 7, 20, 3, c.lit); p.rect(15, 8, 18, 1, c.mid);
    for (let i = 0; i < 9; i++) p.rect(13 + Math.sin(i / 2 + t / 9) * 1.4, 36 - i, 1, 1); // weed
    for (let i = 0; i < 6; i++) p.rect(16 + Math.sin(i / 2 + 1 + t / 9) * 1.2, 36 - i, 1, 1, c.mid);
    const x = 26 + Math.sin(t / 16) * 4;
    const way = Math.cos(t / 16) < 0 ? -1 : 1;
    p.oval(x, 27, 6, 3); p.oval(x, 27, 4, 1, c.mid);
    for (let i = 0; i < 5; i++) p.rect(x - way * (6 + i), 27 - i * 0.9, 1, 1 + i * 1.8);
    p.rect(x + way * 4, 26, 1, 1, c.lit);
    p.rect(x + way * 8, 23 - ((t / 3) % 5), 1, 1); p.rect(x + way * 9, 20 - ((t / 4) % 3), 2, 2, c.mid);
    p.fill(12, 13, 5, 12, c.lit, 1, (i, j) => Math.abs(i - 4 + j / 2.6) < 1);
  },

  // ---- Outside ----
  moon(p, t) {
    const { c } = p;
    night(p, 20, 30);
    p.oval(25, 17, 13, 13, c.mid, 2);
    p.oval(25, 17, 11, 11, c.lit);
    p.oval(21, 13, 3, 2, c.low); p.oval(29, 20, 4, 3, c.low, 2); p.oval(22, 22, 2, 2, c.low); p.oval(30, 11, 2, 1, c.low);
    p.fill(14, 6, 23, 23, c.low, 2, (i, j) => (i - 11) ** 2 + (j - 11) ** 2 < 128 && (i - 7) ** 2 + (j - 8) ** 2 > 110);
    p.rect(0, 34, 48, 14, c.mid); p.fill(0, 34, 48, 14, c.fg, 2);
    p.rect(0, 34, 48, 1, c.low);
    for (let i = 0; i < 6; i++) { const w = 13 - i * 1.6 + Math.sin(t / 4 + i * 2) * 2; p.rect(25 - w / 2, 35 + i * 2, w, 1, c.lit); }
  },
  house(p, t) {
    const { c } = p;
    night(p, 12, 16);
    hills(p, 27, 3, 9, 4, c.mid, 2);
    hills(p, 37, 2, 11, 20, c.low);
    p.fill(0, 38, 48, 10, c.mid, 3);
    p.rect(13, 23, 23, 17, c.lit);
    p.fill(13, 23, 23, 17, c.low, 2, (i) => i > 15);
    poly(p, [[8, 24], [17, 12], [33, 12], [41, 24]], c.fg);
    p.line(8, 24, 17, 12, c.low); p.line(17, 12, 33, 12, c.low); p.line(33, 12, 41, 24, c.low);
    for (let y = 15; y < 23; y += 3) p.fill(10, y, 30, 1, c.mid, 1, (i) => i > (22 - y) * 0.75 + 1 && i < 28 - (22 - y) * 0.7);
    p.rect(28, 7, 5, 7, c.low); p.rect(29, 8, 3, 6);
    for (let i = 0; i < 8; i++) p.oval(31 + i * 0.9 + Math.sin((t + i * 5) / 7) * 1.5, 5 - i * 1.1, i / 5, i / 5, c.mid);
    p.rect(16, 27, 7, 7); p.rect(17, 28, 5, 5, c.bg); p.rect(19, 28, 1, 5); p.rect(17, 30, 5, 1);
    p.rect(27, 28, 6, 12); p.rect(28, 29, 4, 11, c.mid); p.rect(31, 34, 1, 1, c.lit);
    poly(p, [[27, 40], [33, 40], [39, 48], [25, 48]], c.lit);
    p.fill(2, 26, 9, 14, c.fg, 1, (i, j) => Math.abs(i - 4) < j / 3 + 0.6); p.rect(6, 40, 1, 2);
    p.fill(39, 29, 8, 11, c.fg, 1, (i, j) => Math.abs(i - 3.5) < j / 3 + 0.6); p.rect(42, 40, 1, 2);
  },
  umbrella(p, t) {
    const { c } = p;
    sky(p, c.low);
    p.fill(0, 0, 48, 40, c.mid, 2);
    [[2, 12, 9], [36, 8, 11]].forEach(([x, y, w]) => { p.rect(x, y, w, 30, c.mid); p.fill(x, y, w, 30, c.fg, 3); });
    p.rect(0, 40, 48, 8, c.mid); p.fill(0, 41, 48, 7, c.lit, 4);
    for (let i = 0; i < 26; i++) { const y = (wobble(i + 9) * 48 + t * 2.4) % 46; p.line(wobble(i) * 47, y, wobble(i) * 47 - 1, y + 3, i % 3 ? c.lit : c.bg); }
    p.fill(8, 7, 33, 16, c.fg, 1, (i, j) => ((i - 16) / 16.5) ** 2 + ((j - 14) / 14) ** 2 <= 1 && j < 14 + Math.abs(Math.sin((i / 33) * Math.PI * 4)) * -2.4);
    for (let i = -2; i <= 2; i++) p.line(24, 8, 24 + i * 7, 19, c.mid);
    p.rect(24, 4, 1, 4);
    p.rect(24, 19, 1, 14, c.lit);
    p.oval(20, 24, 3, 3); p.rect(18, 24, 3, 2, c.bg);
    poly(p, [[14, 28], [26, 28], [29, 41], [11, 41]], c.fg);
    p.line(20, 29, 20, 40, c.mid); p.line(24, 30, 25, 33, c.fg, 2);
    p.rect(15, 41, 3, 4); p.rect(22, 41, 3, 4); p.rect(14, 45, 4, 1); p.rect(22, 45, 4, 1);
    p.fill(10, 45, 22, 3, c.fg, 2, (i, j) => (i + j) % 5 > 1);
  },
  lighthouse(p, t) {
    const { c } = p;
    night(p, 14, 24);
    const turn = Math.sin(t / 18);
    p.fill(0, 2, 48, 20, c.mid, 2, (i, j) => i > 26 && Math.abs(j - 9 - turn * 3 * ((i - 26) / 22)) < 1 + (i - 26) * 0.26);
    p.fill(0, 2, 48, 20, c.mid, 3, (i, j) => i < 18 && Math.abs(j - 9 + turn * 3 * ((18 - i) / 18)) < 1 + (18 - i) * 0.2);
    p.rect(0, 35, 48, 13, c.mid); p.fill(0, 35, 48, 13, c.fg, 2);
    for (let i = 0; i < 7; i++) p.rect((wobble(i) * 44 + t / 5) % 46, 36 + i * 1.7, 5, 1, c.low);
    poly(p, [[8, 41], [14, 35], [32, 34], [40, 41], [44, 48], [4, 48]], c.low);
    poly(p, [[10, 42], [15, 37], [31, 36], [38, 42], [41, 48], [7, 48]], c.fg);
    p.fill(8, 37, 32, 11, c.mid, 5);
    poly(p, [[18, 14], [27, 14], [30, 38], [15, 38]], c.lit);
    [19, 28].forEach((y) => poly(p, [[17.6 - (y - 14) * 0.1, y], [27.4 + (y - 14) * 0.13, y], [28 + (y - 10) * 0.13, y + 5], [17 - (y - 10) * 0.1, y + 5]], c.fg));
    p.fill(15, 14, 16, 24, c.low, 2, (i, j) => i > 11 + j / 12 && i < 12.6 + j / 8);
    p.rect(16, 13, 13, 1, c.low); p.rect(19, 7, 7, 6, c.lit); p.rect(21, 7, 1, 6); p.rect(23, 7, 1, 6);
    poly(p, [[18, 7], [22.5, 2], [27, 7]], c.low);
  },
  boat(p, t) {
    const { c } = p;
    sky(p, c.lit);
    p.fill(0, 0, 48, 20, c.low, 4);
    p.oval(34, 22, 9, 9, c.low, 2); p.oval(34, 22, 7, 7, c.bg); p.oval(34, 22, 7, 7, c.low, 3);
    hills(p, 25, 2, 7, 8, c.low);
    p.rect(0, 29, 48, 19, c.mid);
    for (let y = 30; y < 48; y += 2) for (let x = 0; x < 48; x += 6) p.rect((x + y * 3 + Math.sin(t / 8 + y) * 2) % 48, y, 3, 1, y < 38 ? c.low : c.fg);
    const bob = Math.sin(t / 9) * 0.8;
    const y = (n) => n + bob;
    p.rect(22, y(6), 1, 28);
    poly(p, [[21, y(7)], [21, y(30)], [7, y(30)]], c.fg); poly(p, [[20, y(12)], [20, y(29)], [10, y(29)]], c.lit);
    p.line(20, y(18), 16, y(18), c.low); p.line(20, y(24), 12, y(24), c.low);
    poly(p, [[24, y(5)], [24, y(30)], [40, y(30)]], c.fg); poly(p, [[25, y(10)], [25, y(29)], [37, y(29)]], c.bg);
    p.line(25, y(20), 31, y(20), c.mid);
    p.rect(22, y(3), 5, 2);
    poly(p, [[5, y(33)], [42, y(33)], [36, y(40)], [11, y(40)]], c.fg);
    p.line(7, y(35), 39, y(35), c.lit);
    p.rect(8, 41, 31, 1, c.lit); p.rect(13, 43, 22, 1, c.low);
  },
  train(p, t) {
    const { c } = p;
    night(p, 12, 14);
    hills(p, 19, 3, 8, 0, c.mid, 2);
    poly(p, [[18, 24], [30, 24], [47, 48], [1, 48]], c.mid);
    p.fill(0, 24, 48, 24, c.fg, 4);
    for (let i = 0; i < 7; i++) { const s = ((i + (t % 10) / 10) / 7) ** 2; p.rect(20 - s * 16, 25 + s * 23, 8 + s * 32, 1 + s * 2, c.low); }
    p.line(21, 25, 9, 47, c.lit); p.line(27, 25, 39, 47, c.lit);
    poly(p, [[14, 13], [18, 8], [30, 8], [34, 13], [34, 36], [14, 36]], c.low);
    poly(p, [[15, 14], [18, 9], [30, 9], [33, 14], [33, 35], [15, 35]], c.fg);
    p.rect(17, 13, 6, 6, c.lit); p.rect(25, 13, 6, 6, c.lit);
    p.fill(17, 13, 6, 6, c.low, 2, (i, j) => i + j > 5); p.fill(25, 13, 6, 6, c.low, 2, (i, j) => i + j > 5);
    p.rect(16, 22, 16, 1, c.low);
    p.oval(24, 27, 6, 6, c.mid, 2); p.oval(24, 27, 4, 4, c.lit); p.oval(24, 27, 2, 2, c.bg);
    p.rect(17, 31, 2, 2, c.lit); p.rect(29, 31, 2, 2, c.lit);
    poly(p, [[13, 36], [35, 36], [38, 41], [10, 41]], c.low); p.fill(10, 36, 28, 5, c.fg, 2);
    p.fill(0, 28, 48, 20, c.low, 3, (i, j) => j > 6 && Math.abs(i - 24) < 4 + j * 0.8);
  },

  // ---- Creatures ----
  moth(p, t) {
    const { c } = p;
    sky(p, c.fg);
    p.oval(24, 24, 22, 22, c.mid, 4); p.oval(24, 24, 16, 16, c.mid, 3);
    const beat = 1 - Math.max(0, Math.sin(t / 2.2)) * 0.28;
    [-1, 1].forEach((s) => {
      const at = (x) => 24 + s * x * beat;
      const wing = (pts, color, gap) => poly(p, pts.map(([x, y]) => [at(x), y]), color, gap);
      wing([[1, 19], [13, 8], [22, 10], [20, 21], [10, 27], [1, 26]], c.lit);
      wing([[2, 20], [13, 10], [20, 12], [18, 20], [10, 25], [2, 25]], c.low);
      wing([[1, 26], [11, 27], [17, 33], [12, 41], [5, 37], [1, 30]], c.lit);
      wing([[2, 27], [10, 28], [15, 33], [11, 39], [5, 35]], c.mid);
      p.oval(at(13), 16, 3, 3, c.fg); p.oval(at(13), 16, 1, 1, c.lit);
      p.oval(at(9), 32, 2, 2, c.fg); p.rect(at(9), 32, 1, 1, c.lit);
      for (let i = 0; i < 4; i++) p.line(at(3 + i * 4), 22 - i, at(5 + i * 4), 24 - i * 1.3, c.fg);
      p.line(at(1), 13, at(7), 4, c.lit); for (let i = 1; i < 5; i++) p.rect(at(1 + i * 1.3) + s, 12 - i * 1.8, 1, 1, c.low);
    });
    p.oval(24, 16, 2, 3, c.lit); p.oval(24, 25, 3, 7, c.lit); p.oval(24, 26, 2, 6, c.low);
    for (let y = 22; y < 33; y += 3) p.rect(22, y, 5, 1, c.fg);
    p.rect(23, 14, 1, 1, c.fg); p.rect(25, 14, 1, 1, c.fg);
  },
  owl(p, t) {
    const { c } = p;
    night(p, 14, 30);
    p.oval(8, 9, 4, 4, c.lit); p.oval(10, 8, 4, 4, c.fg);
    p.oval(24, 27, 12, 15, c.low); p.oval(24, 27, 11, 14, c.mid);
    poly(p, [[12, 19], [11, 7], [20, 13]], c.low); poly(p, [[37, 19], [38, 7], [29, 13]], c.low);
    poly(p, [[13, 18], [13, 10], [19, 14]], c.mid); poly(p, [[36, 18], [36, 10], [30, 14]], c.mid);
    p.oval(24, 31, 7, 9, c.bg);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4 - (y > 2); x++) p.sprite(["X.X", ".X."], 18 + x * 4 - (y % 2 ? 0 : 1) + (y > 2 ? 2 : 0), 25 + y * 3, c.mid);
    p.fill(12, 24, 6, 16, c.fg, 2, (i, j) => i < 5 - j / 5); p.fill(32, 24, 6, 16, c.fg, 2, (i, j) => i > j / 5);
    const shut = t % 47 > 44;
    [18, 30].forEach((x) => {
      p.oval(x, 19, 6, 6, c.fg); p.oval(x, 19, 5, 5, c.lit);
      if (shut) { p.oval(x, 19, 5, 5, c.mid); p.rect(x - 3, 20, 7, 1); } else { p.oval(x, 19, 3, 3, c.fg); p.rect(x + 1, 17, 1, 1, c.lit); }
    });
    poly(p, [[22, 21], [27, 21], [24.5, 27]], c.fg); p.rect(24, 22, 1, 2, c.low);
    p.rect(0, 42, 48, 3, c.low); p.fill(0, 42, 48, 3, c.fg, 3); p.line(38, 42, 46, 36, c.low, 2);
    [18, 21, 27, 30].forEach((x) => p.rect(x, 40, 2, 4, c.lit));
    p.oval(45, 35, 2, 1, c.mid);
  },
  fox(p, t) {
    const { c } = p;
    sky(p, c.low);
    p.fill(0, 0, 48, 48, c.lit, 2);
    for (let i = 0; i < 4; i++) { p.rect(2 + i * 13, 0, 3, 34, c.mid); p.fill(2 + i * 13, 0, 3, 34, c.fg, 3); }
    hills(p, 36, 1, 8, 3, c.lit);
    poly(p, [[8, 26], [7, 6], [20, 16]], c.fg); poly(p, [[41, 26], [42, 6], [29, 16]], c.fg);
    poly(p, [[10, 22], [10, 11], [17, 17]], c.low); poly(p, [[39, 22], [39, 11], [32, 17]], c.low);
    poly(p, [[8, 22], [17, 15], [32, 15], [41, 22], [38, 31], [28, 41], [21, 41], [11, 31]], c.fg);
    poly(p, [[10, 23], [18, 17], [31, 17], [39, 23], [36, 30], [28, 35], [21, 35], [13, 30]], c.mid);
    poly(p, [[10, 25], [19, 28], [22, 39], [13, 31]], c.lit); poly(p, [[39, 25], [30, 28], [27, 39], [36, 31]], c.lit);
    poly(p, [[21, 30], [28, 30], [27, 39], [22, 39]], c.bg);
    p.fill(18, 16, 14, 12, c.fg, 4);
    const shut = t % 53 > 50;
    [16, 33].forEach((x) => (shut ? p.rect(x - 2, 25, 4, 1) : (p.oval(x, 24, 2, 2), p.rect(x, 23, 1, 1, c.lit))));
    p.oval(24, 38, 2, 1); p.rect(24, 40, 1, 2);
    for (let i = 0; i < 14; i++) p.rect((wobble(i) * 48 + Math.sin(t / 12 + i) * 2 + 48) % 48, (wobble(i + 20) * 48 + t * (0.2 + wobble(i) * 0.3)) % 48, 1, 1, i % 2 ? c.bg : c.fg);
  },
  crow(p, t) {
    const { c } = p;
    sky(p, c.bg);
    p.oval(31, 16, 13, 13, c.lit); p.oval(31, 16, 13, 13, c.low, 4);
    p.line(0, 39, 47, 35, c.fg, 2); p.line(9, 38, 3, 27); p.line(3, 27, 0, 25); p.line(5, 31, 9, 26); p.line(38, 36, 45, 27); p.line(42, 31, 47, 31);
    [[10, 25], [1, 23], [46, 25], [44, 31]].forEach(([x, y]) => p.oval(x, y, 1, 1, c.mid));
    poly(p, [[14, 24], [22, 14], [30, 15], [33, 22], [30, 31], [21, 36], [6, 41], [4, 38]], c.fg);
    p.oval(29, 13, 6, 5); poly(p, [[33, 10], [43, 13], [33, 16]], c.fg); p.line(35, 14, 41, 13, c.mid);
    p.rect(30, 11, 2, 2, c.lit); if (t % 41 > 38) p.rect(30, 11, 2, 2, c.fg); else p.rect(31, 12, 1, 1);
    for (let i = 0; i < 5; i++) p.line(13 + i * 2, 27 + i * 0.6, 24 + i, 22 + i * 1.6, c.mid);
    p.line(9, 38, 20, 32, c.mid);
    p.line(23, 34, 23, 38); p.line(27, 32, 27, 37); p.rect(21, 37, 4, 1); p.rect(26, 37, 4, 1);
  },
  hare(p, t) {
    const { c } = p;
    sky(p, c.lit);
    p.oval(15, 17, 11, 11, c.low, 2); p.oval(15, 17, 8, 8, c.bg); p.oval(15, 17, 8, 8, c.low, 4); // early sun
    hills(p, 29, 3, 10, 30, c.low); hills(p, 36, 2, 9, 4, c.mid, 2);
    const ear = Math.sin(t / 9) > 0.93 ? 2 : 0;
    poly(p, [[24, 19], [16 - ear, 4], [20 - ear, 2], [30, 17]], c.fg); poly(p, [[29, 18], [28, 1], [32, 1], [34, 18]], c.fg);
    p.line(19 - ear, 5, 26, 16, c.low); p.line(30, 4, 31, 15, c.low);
    p.oval(31, 21, 7, 5); p.oval(36, 23, 4, 3);
    poly(p, [[26, 22], [34, 25], [33, 43], [24, 43], [12, 41], [8, 34], [14, 27]], c.fg);
    p.oval(15, 35, 9, 8); p.fill(8, 28, 16, 14, c.mid, 1, (i, j) => Math.abs(Math.hypot(i - 9, j - 9) - 7) < 0.6 && j < 9);
    p.oval(5, 36, 3, 3); p.oval(5, 36, 2, 2, c.lit);
    p.rect(32, 19, 3, 3, c.lit); p.rect(33, 20, 1, 1); p.rect(39, 22, 2, 1, c.low);
    p.line(38, 25, 46, 23, c.fg); p.line(38, 26, 46, 27, c.fg);
    p.line(28, 27, 27, 38, c.mid); p.rect(23, 42, 13, 2);
    for (let i = 0; i < 26; i++) { const x = wobble(i + 4) * 47; const h = 3 + wobble(i) * 7; p.line(x, 47, x + Math.sin(t / 10 + i) * 1.2 + 0.5, 47 - h, i % 3 ? c.fg : c.lit); }
  },
  whale(p, t) {
    const { c } = p;
    sky(p, c.mid);
    p.fill(0, 0, 48, 48, c.fg, 2, (i, j) => j > 16); p.fill(0, 0, 48, 48, c.low, 3, (i, j) => j < 14 && Math.abs(i - 30 - j) < 9);
    hills(p, 44, 1, 5, 0, c.fg);
    const d = Math.sin(t / 14);
    const y = (n) => n + d;
    poly(p, [[3, y(24)], [7, y(17)], [18, y(13)], [30, y(15)], [39, y(22)], [30, y(32)], [16, y(35)], [6, y(31)]], c.lit);
    poly(p, [[4, y(24)], [8, y(18)], [18, y(14)], [30, y(16)], [38, y(22)], [31, y(26)], [18, y(27)], [6, y(28)]], c.fg);
    p.fill(4, y(14), 30, 13, c.mid, 5);
    for (let i = 0; i < 6; i++) p.line(7 + i * 3.4, y(29.5 + i * 0.2), 9 + i * 3.6, y(34 - i * 0.4), c.low);
    p.line(5, y(27), 15, y(26), c.lit);
    poly(p, [[36, y(20)], [47, y(11 + d * 2)], [43, y(20)], [47, y(27 + d * 2)], [36, y(25)]], c.fg); p.line(37, y(22), 44, y(20), c.mid);
    poly(p, [[18, y(28)], [25, y(28)], [20, y(39)]], c.fg); p.line(20, y(30), 20, y(36), c.mid);
    p.rect(12, y(24), 3, 2, c.lit); p.rect(13, y(24), 1, 1);
    for (let i = 0; i < 5; i++) p.rect(8 + wobble(i) * 8, (30 + wobble(i + 5) * 12 - t * 0.4 + 480) % 12 + 1, 1 + (i % 2), 1 + (i % 2), c.lit);
  },

  // ---- Things kept ----
  key(p, t) {
    const { c } = p;
    sky(p, c.mid);
    for (let x = 0; x < 48; x += 12) { p.rect(x, 0, 1, 48); p.fill(x + 3, 0, 1, 48, c.fg, 3); } // boards
    p.rect(20, 3, 9, 5); p.rect(21, 4, 7, 3, c.low); p.rect(24, 6, 2, 5, c.lit); p.rect(24, 10, 4, 1, c.lit);
    const s = Math.sin(t / 13) * 1.2;
    const k = (color, o) => {
      p.oval(25 + o, 16 + o, 6, 6, color); p.rect(24 + o + s * 0.4, 22 + o, 3, 20, color);
      p.rect(27 + o + s * 0.4, 33 + o, 5, 3, color); p.rect(27 + o + s * 0.4, 38 + o, 7, 3, color); p.rect(22 + o + s * 0.3, 23 + o, 7, 2, color);
    };
    k(c.fg, 1); k(c.lit, 0);
    p.oval(25, 16, 3, 3, c.fg); p.oval(25, 16, 2, 2, c.mid);
    p.rect(26 + s * 0.4, 23, 1, 18, c.low); p.fill(20, 11, 12, 11, c.low, 2, (i, j) => i > 6 && (i - 5) ** 2 + (j - 5) ** 2 < 40 && (i - 5) ** 2 + (j - 5) ** 2 > 13);
    p.line(21, 19, 13, 25, c.bg); // the tag
    poly(p, [[5, 25], [15, 23], [18, 34], [8, 37]], c.fg); poly(p, [[6, 26], [14, 24.5], [17, 33.5], [9, 35.5]], c.bg);
    p.sprite(["XX.", "X.X", "XX.", "X.X", "XX."], 10, 28);
  },
  cassette(p, t) {
    const { c } = p;
    sky(p, c.low); p.fill(0, 0, 48, 48, c.mid, 4);
    p.rect(4, 11, 42, 28, c.fg); p.rect(3, 10, 42, 28); p.rect(4, 11, 40, 26, c.mid); p.rect(4, 11, 40, 1, c.low);
    p.rect(7, 13, 34, 18, c.lit); p.rect(7, 13, 34, 5, c.fg); p.rect(9, 15, 17, 1, c.lit); p.rect(29, 15, 9, 1, c.low);
    p.rect(12, 20, 24, 9); p.rect(13, 21, 22, 7, c.low);
    [18, 30].forEach((x, i) => {
      p.oval(x, 24, i ? 4 : 5, i ? 3 : 4, c.fg); p.oval(x, 24, 2, 2, c.lit);
      const a = t * 0.12 + 0.4; for (let k = 0; k < 3; k++) p.rect(x + Math.cos(a + k * 2.09) * 2, 24 + Math.sin(a + k * 2.09) * 2, 1, 1);
    });
    p.rect(22, 21, 4, 7, c.bg); p.rect(24, 21, 1, 7, c.low);
    poly(p, [[12, 38], [15, 32], [34, 32], [37, 38]], c.fg); [17, 23, 25, 31].forEach((x) => p.rect(x, 34, 2, 2, c.low));
    [[5, 12], [42, 12], [5, 35], [42, 35]].forEach(([x, y]) => p.rect(x, y, 1, 1, c.lit));
    for (let i = 0; i < 26; i++) p.rect(3 + i * 1.7, 42 + Math.sin(i / 2.6) * 2.4, 2, 1); // a loose loop of tape
  },
  record(p, t) {
    const { c } = p;
    sky(p, c.bg); p.fill(0, 0, 48, 48, c.low, 5);
    p.rect(3, 6, 42, 38); p.rect(4, 7, 40, 36, c.mid); p.rect(4, 7, 40, 1, c.low);
    for (let y = 9; y < 42; y += 3) p.fill(4, y, 40, 1, c.fg, 3);
    p.oval(20, 25, 15, 15); p.oval(20, 25, 14, 14, c.low); p.oval(20, 25, 14, 14, c.fg);
    [12, 10, 8].forEach((r) => p.fill(5, 10, 31, 31, c.mid, 1, (i, j) => Math.abs(Math.hypot(i - 15, j - 15) - r) < 0.45));
    const a = t * 0.09;
    p.fill(5, 10, 31, 31, c.low, 2, (i, j) => { const r = Math.hypot(i - 15, j - 15); const d = Math.abs(Math.sin((Math.atan2(j - 15, i - 15) - 0.7) )); return r > 6 && r < 14 && d < 0.14; });
    p.oval(20, 25, 5, 5, c.lit); p.rect(20 + Math.cos(a) * 3, 25 + Math.sin(a) * 3, 2, 1); p.rect(20, 25, 1, 1);
    p.oval(39, 13, 3, 3); p.oval(39, 13, 2, 2, c.lit); p.line(39, 13, 39, 27, c.lit, 2); p.line(39, 27, 31, 33, c.lit, 2); p.rect(28, 32, 5, 4); p.rect(29, 33, 3, 2, c.low);
    p.oval(39, 38, 2, 2); p.rect(39, 37, 1, 1, c.lit);
  },
  telescope(p, t) {
    const { c } = p;
    night(p, 26, 34);
    p.fill(0, 0, 48, 40, c.mid, 3, (i, j) => Math.abs(j - 30 + i * 0.75) < 4 + Math.sin(i / 5) * 2);
    [[37, 6], [9, 11], [27, 16]].forEach(([x, y], i) => { const on = Math.sin(t / 7 + i * 2) > -0.3; p.rect(x, y, 1, 1, c.lit); if (on) { p.rect(x - 1, y, 3, 1, c.lit); p.rect(x, y - 1, 1, 3, c.lit); } });
    hills(p, 41, 2, 12, 26, c.low); hills(p, 43, 2, 12, 26, c.fg);
    p.line(21, 30, 14, 44, c.low, 2); p.line(21, 30, 28, 44, c.low, 2); p.line(21, 30, 21, 45, c.lit);
    p.line(9, 34, 32, 18, c.lit, 5); p.line(10, 35, 32, 20, c.low, 3); p.line(30, 17, 36, 13, c.lit, 7); p.line(31, 19, 37, 15, c.mid, 4);
    p.line(5, 37, 9, 35, c.lit, 3); p.oval(21, 30, 2, 2, c.lit); p.rect(21, 30, 1, 1);
  },
  typewriter(p, t) {
    const { c } = p;
    sky(p, c.low); p.fill(0, 0, 48, 40, c.mid, 5);
    p.rect(0, 41, 48, 7, c.mid); p.rect(0, 41, 48, 1);
    p.rect(12, 3, 24, 19); p.rect(13, 4, 22, 18, c.lit);
    [[15, 12], [15, 17], [15, 9]].forEach(([x, w], i) => p.rect(x, 7 + i * 3, w, 1, c.mid)); // a letter begun
    p.rect(15, 16, 1 + (Math.floor(t / 2) % 15), 1);
    p.rect(5, 20, 38, 4); p.rect(6, 21, 36, 2, c.low); p.rect(3, 19, 3, 6); p.rect(42, 19, 3, 6); p.line(43, 19, 46, 15);
    poly(p, [[8, 24], [40, 24], [45, 43], [3, 43]], c.fg); poly(p, [[10, 25], [38, 25], [40, 30], [8, 30]], c.mid);
    p.fill(17, 24, 14, 5, c.fg, 1, (i, j) => (i - 7) ** 2 / 40 + (j - 5) ** 2 / 18 < 1); p.fill(18, 25, 12, 4, c.low, 2, (i) => i % 2 === 0);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) p.rect(8 + i * 3.7 - row * 0.8, 32 + row * 3, 2, 2, (i * 7 + row) % 11 === Math.floor(t / 2) % 11 && t ? c.mid : c.lit);
    p.rect(14, 41, 20, 1, c.lit);
  },
  globe(p, t) {
    const { c } = p;
    sky(p, c.fg); p.fill(0, 0, 48, 40, c.mid, 4);
    p.rect(0, 43, 48, 5, c.mid); p.rect(0, 43, 48, 1, c.low);
    p.oval(24, 21, 17, 17, c.lit); p.oval(24, 21, 16, 16, c.mid); p.oval(24, 21, 16, 16, c.fg, 2);
    const within = (x, y) => (x - 24) ** 2 + (y - 21) ** 2 < 238;
    p.fill(8, 5, 33, 33, c.lit, 1, (i, j) => (i - 16) ** 2 + (j - 16) ** 2 < 250 && j > 24 + Math.sin(i / 4));
    p.rect(20, 21, 11, 10); p.rect(21, 23, 9, 8, c.low); poly(p, [[17, 23], [25.5, 14], [34, 23]], c.fg); p.line(18, 21, 25, 14, c.lit, 2); p.line(26, 14, 33, 21, c.lit, 2);
    p.rect(23, 25, 3, 3, c.lit); p.rect(27, 26, 2, 5);
    p.fill(10, 17, 9, 14, c.fg, 1, (i, j) => Math.abs(i - 4) < (j % 5) / 1.8 + j / 7); p.fill(10, 17, 9, 14, c.lit, 3, (i, j) => Math.abs(i - 4) < (j % 5) / 2 + j / 9);
    for (let i = 0; i < 22; i++) { const x = 9 + ((wobble(i) * 31 + Math.sin(t / 8 + i) * 2 + 31) % 31); const y = 5 + ((wobble(i + 30) * 30 + t * (0.15 + wobble(i) * 0.25)) % 30); if (within(x, y)) p.rect(x, y, 1, 1, c.bg); }
    p.fill(12, 8, 8, 10, c.lit, 1, (i, j) => Math.abs(Math.hypot(i - 12, j - 13) - 13) < 0.6 && j < 8);
    poly(p, [[12, 36], [37, 36], [41, 45], [8, 45]], c.low); poly(p, [[13, 37], [36, 37], [39, 44], [10, 44]], c.fg); p.rect(17, 40, 15, 2, c.low);
  },

  // ---- Machines ----
  telephone(p, t) {
    const { c } = p;
    sky(p, c.low); p.fill(0, 0, 48, 38, c.bg, 3);
    for (let x = 4; x < 48; x += 10) p.rect(x, 0, 1, 36, c.mid);
    p.rect(0, 38, 48, 10, c.mid); p.rect(0, 38, 48, 1); p.fill(0, 40, 48, 8, c.fg, 4); p.oval(24, 42, 20, 2);
    const ring = t % 60 > 40 ? Math.round(Math.sin(t * 2)) : 0; // it rings now and then
    poly(p, [[14, 22], [34, 22], [43, 41], [5, 41]], c.fg); poly(p, [[15, 24], [24, 24], [22, 39], [8, 39]], c.mid, 2);
    p.rect(12, 18, 3, 6); p.rect(33, 18, 3, 6);
    p.rect(8 + ring, 13, 32, 5); p.oval(9 + ring, 17, 5, 4); p.oval(39 + ring, 17, 5, 4); p.rect(11 + ring, 14, 26, 1, c.low);
    p.oval(24, 31, 9, 8, c.low); p.oval(24, 31, 8, 7, c.lit); p.oval(24, 31, 3, 2);
    for (let i = 0; i < 10; i++) { const at = i * 0.56 - 1.1; p.rect(24 + Math.cos(at) * 6 - 0.5, 31 + Math.sin(at) * 5 - 0.5, 2, 2); }
    p.rect(2, 41, 44, 2); for (let i = 0; i < 9; i++) p.oval(42 + Math.sin(i * 1.4) * 2, 20 + i * 2.4, 1, 1, i % 2 ? c.fg : c.mid);
  },
  television(p, t) {
    const { c } = p;
    sky(p, c.fg); p.fill(0, 0, 48, 40, c.mid, 5);
    p.fill(0, 10, 48, 32, c.mid, 3, (i, j) => Math.abs(i - 24) < 14 + j * 0.4);
    p.rect(0, 42, 48, 6, c.mid); p.rect(0, 42, 48, 1, c.low);
    p.line(23, 11, 13, 1, c.low); p.line(25, 11, 36, 2, c.low); p.rect(12, 0, 2, 2, c.lit); p.rect(36, 1, 2, 2, c.lit);
    p.rect(5, 11, 38, 27, c.low); p.rect(6, 12, 36, 25, c.mid); p.fill(6, 12, 36, 25, c.fg, 4);
    p.rect(8, 14, 25, 21); p.rect(9, 15, 23, 19, c.lit); p.fill(9, 15, 23, 19, c.low, 2, (i, j) => (j + Math.floor(t / 2)) % 7 < 2);
    p.fill(9, 27, 23, 7, c.mid, 1, (i, j) => j > 3 + Math.sin(i / 3.4) * 2); p.oval(26, 20, 2, 2, c.bg); p.line(14, 27, 14, 20, c.fg); p.line(11, 27, 14, 20, c.fg); p.line(17, 27, 14, 20, c.fg);
    [18, 25].forEach((y) => { p.oval(37, y, 2, 2); p.rect(37, y - 1, 1, 2, c.lit); }); for (let y = 30; y < 35; y += 2) p.rect(35, y, 5, 1);
    p.rect(9, 38, 3, 4, c.low); p.rect(36, 38, 3, 4, c.low);
  },
  computer(p, t) {
    const { c } = p;
    sky(p, c.bg); p.fill(0, 0, 48, 38, c.low, 5);
    p.rect(33, 0, 15, 16); p.rect(34, 0, 13, 15, c.lit); p.rect(40, 0, 1, 15); p.rect(34, 7, 13, 1); p.fill(34, 9, 13, 6, c.mid, 2, (i, j) => j > 2 + Math.sin(i / 2)); // a window
    p.rect(0, 40, 48, 8, c.mid); p.rect(0, 40, 48, 1); p.fill(0, 42, 48, 6, c.fg, 4);
    p.rect(7, 6, 30, 26); p.rect(8, 7, 28, 24, c.low); p.rect(8, 7, 28, 1, c.lit); p.rect(8, 7, 1, 24, c.lit);
    p.rect(11, 10, 22, 16); p.rect(12, 11, 20, 14); p.fill(12, 11, 20, 14, c.mid, 5);
    [[2, 7], [4, 12], [6, 9]].forEach(([y, w]) => p.rect(14, 11 + y, w, 1, c.lit)); if (t % 10 < 5) p.rect(14, 20, 3, 2, c.lit);
    p.rect(27, 28, 6, 1); p.rect(11, 28, 2, 1, c.lit);
    p.rect(16, 32, 12, 3); p.rect(11, 35, 22, 2);
    poly(p, [[8, 38], [37, 38], [41, 45], [4, 45]], c.fg); poly(p, [[9, 39], [36, 39], [39, 44], [6, 44]], c.low);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) p.rect(10 + i * 3 - r, 39 + r * 2, 2, 1, c.lit);
  },
  camera(p) {
    const { c } = p;
    sky(p, c.mid); p.fill(0, 0, 48, 48, c.fg, 3);
    p.rect(0, 38, 48, 10, c.low); p.fill(0, 38, 48, 10, c.mid, 3); p.rect(0, 38, 48, 1, c.lit);
    [[3, 30, -4], [36, 32, 5]].forEach(([x, y, tip]) => { poly(p, [[x, y], [x + 10, y + tip / 2], [x + 11, y + 12], [x + 1, y + 12]], c.lit); }); p.fill(4, 32, 9, 6, c.mid, 2); // two prints
    p.rect(5, 14, 38, 25); p.rect(6, 15, 36, 23, c.low); p.rect(6, 22, 36, 11); p.fill(6, 22, 36, 11, c.mid, 5);
    p.rect(17, 9, 14, 6); p.rect(18, 10, 12, 5, c.low); p.rect(21, 11, 6, 3); p.rect(22, 12, 2, 1, c.lit);
    p.rect(8, 12, 6, 3); p.rect(35, 11, 4, 4, c.lit); p.rect(35, 11, 4, 1);
    p.oval(24, 27, 10, 10); p.oval(24, 27, 9, 9, c.lit); p.oval(24, 27, 8, 8); p.oval(24, 27, 6, 6, c.mid); p.oval(24, 27, 4, 4); p.oval(22, 25, 1, 1, c.lit); p.rect(26, 29, 1, 1, c.low);
    p.rect(35, 17, 5, 3); p.rect(36, 18, 3, 1, c.lit); p.line(5, 15, 1, 4, c.fg, 2); p.line(42, 15, 47, 5, c.fg, 2);
  },
  clock(p, t) {
    const { c } = p;
    sky(p, c.low);
    for (let x = 0; x < 48; x += 8) p.fill(x, 0, 4, 48, c.bg, 2);
    p.oval(12, 9, 6, 5); p.oval(12, 9, 5, 4, c.lit); p.oval(36, 9, 6, 5); p.oval(36, 9, 5, 4, c.lit); p.rect(23, 3, 2, 6); p.oval(24, 3, 2, 1);
    p.line(12, 41, 8, 46, c.fg, 3); p.line(34, 41, 38, 46, c.fg, 3);
    p.oval(24, 26, 18, 18); p.oval(24, 26, 17, 17, c.mid); p.oval(24, 26, 14, 14); p.oval(24, 26, 13, 13, c.lit);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.rect(24 + Math.sin(a) * 11 - 0.5, 26 - Math.cos(a) * 11 - 0.5, i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    p.line(24, 26, 19, 20, c.fg, 2); p.line(24, 26, 30, 18, c.fg, 1); const s = (Math.floor(t / 10) * Math.PI) / 30; p.line(24, 26, 24 + Math.sin(s) * 10, 26 - Math.cos(s) * 10, c.low); p.rect(23, 25, 3, 3);
    p.rect(0, 46, 48, 2);
  },
  microphone(p, t) {
    const { c } = p;
    sky(p, c.fg); p.fill(0, 0, 48, 48, c.mid, 3, (i, j) => Math.abs(i - 24) < 8 + j * 0.42);
    p.rect(3, 4, 14, 7, c.lit); p.rect(4, 5, 12, 5); p.sprite(["XXX.X..X", "X.X.XX.X", "X.X.X.XX", "XXX.X..X"], 6, 6, Math.sin(t / 8) > -0.8 ? c.lit : c.mid);
    p.oval(24, 18, 9, 12, c.lit); p.oval(24, 18, 8, 11, c.mid); p.fill(16, 7, 17, 23, c.fg, 2, (i, j) => ((i - 8) / 8.2) ** 2 + ((j - 11) / 11.2) ** 2 < 1);
    [10, 14, 22, 26].forEach((y) => p.fill(15, y, 19, 1, c.low, 1, (i) => ((i - 9) / 9) ** 2 + ((y - 18) / 12) ** 2 < 0.95)); p.rect(15, 17, 19, 3, c.lit); p.rect(16, 18, 17, 1);
    p.line(19, 9, 18, 14, c.lit); p.rect(13, 16, 2, 10, c.low); p.rect(34, 16, 2, 10, c.low); p.line(13, 26, 22, 33, c.low, 2); p.line(35, 26, 26, 33, c.low, 2);
    p.rect(23, 31, 3, 11, c.low); p.rect(23, 31, 1, 11, c.lit); p.oval(24, 44, 11, 2, c.low); p.oval(24, 43, 10, 1, c.lit);
  },

  // ---- After dark ----
  comet(p, t) {
    const { c } = p;
    night(p, 30, 36);
    const d = Math.sin(t / 20);
    p.fill(0, 0, 48, 36, c.mid, 2, (i, j) => { const along = (i - 15 + (24 - j)) / 1.4; const off = Math.abs(i - 15 - (24 - j)); return along > 0 && along < 42 && off < 1.5 + along * 0.2 + d; });
    p.fill(0, 0, 48, 36, c.low, 2, (i, j) => { const along = (i - 15 + (24 - j)) / 1.4; const off = Math.abs(i - 15 - (24 - j)); return along > 0 && along < 28 && off < 1 + along * 0.1; });
    p.line(15, 24, 33, 6, c.lit); p.oval(14, 25, 4, 4, c.mid); p.oval(14, 25, 3, 3, c.lit);
    hills(p, 38, 2, 8, 10, c.mid, 2); hills(p, 42, 2, 10, 30, c.fg); p.line(31, 41, 31, 36, c.low); p.oval(31, 35, 1, 1, c.low); p.line(34, 41, 34, 37, c.low); p.oval(34, 36, 1, 1, c.low); // two people, looking up
    p.rect(0, 47, 48, 1, c.mid);
  },
  lantern(p, t) {
    const { c } = p;
    sky(p, c.fg);
    const glow = 17 + Math.sin(t / 5) * 1.2;
    p.oval(24, 27, glow + 4, glow + 4, c.mid, 4); p.oval(24, 27, glow, glow, c.mid, 2); p.oval(24, 27, 11, 13, c.low, 2);
    p.line(17, 13, 20, 3, c.lit); p.line(31, 13, 28, 3, c.lit); p.line(20, 3, 28, 3, c.lit);
    poly(p, [[17, 14], [32, 14], [29, 9], [20, 9]], c.lit); p.rect(16, 14, 17, 2, c.low);
    p.rect(17, 16, 15, 20, c.lit); p.rect(18, 16, 13, 20); p.fill(18, 16, 13, 20, c.low, 2); p.rect(17, 36, 15, 2, c.low); p.rect(14, 38, 21, 5, c.lit); p.rect(15, 39, 19, 3, c.mid);
    const f = Math.sin(t / 3) * 0.8; poly(p, [[21, 34], [28, 34], [28, 28], [24.5 + f, 19], [21, 28]], c.lit); poly(p, [[23, 34], [27, 34], [26, 29], [25 + f, 25], [23, 29]], c.bg); p.rect(24, 33, 2, 3);
    p.rect(20, 16, 1, 20, c.lit); p.rect(28, 16, 1, 20, c.lit); p.rect(0, 43, 48, 5, c.mid); p.fill(0, 43, 48, 5, c.fg, 2); p.rect(0, 43, 48, 1, c.low);
  },
  diner(p, t) {
    const { c } = p;
    night(p, 10, 14);
    p.rect(0, 40, 48, 8, c.mid); p.fill(0, 40, 48, 8, c.fg, 2);
    p.rect(2, 17, 44, 23, c.low); p.rect(3, 18, 42, 22); p.rect(1, 15, 46, 3, c.lit); p.rect(1, 17, 46, 1, c.mid);
    p.rect(5, 21, 29, 12, c.lit); p.fill(5, 21, 29, 12, c.bg, 2); [12, 19, 26].forEach((x) => p.rect(x, 21, 1, 12)); p.rect(5, 29, 29, 1, c.mid);
    [[9, 25], [23, 25]].forEach(([x, y]) => { p.oval(x, y, 1, 1); p.rect(x - 1, y + 2, 4, 3); }); [15, 30].forEach((x) => p.rect(x, 21, 2, 2, c.mid));
    p.rect(37, 21, 7, 19, c.lit); p.rect(38, 22, 5, 17, c.mid); p.rect(41, 30, 1, 2, c.lit); p.rect(3, 35, 33, 1, c.low); p.rect(3, 37, 33, 1, c.low);
    const on = t % 34 < 31; p.rect(10, 5, 27, 9, on ? c.lit : c.mid); p.rect(11, 6, 25, 7); p.sprite(["XX..XXX.X..X.XXX.XX.", "X.X..X..XX.X.X...X.X", "X.X..X..X.XX.XX..XX.", "X.X..X..X..X.X...X.X", "XX..XXX.X..X.XXX.X.X"], 14, 7, on ? c.lit : c.mid); p.rect(16, 14, 1, 1, c.low); p.rect(30, 14, 1, 1, c.low);
    p.fill(4, 40, 32, 8, c.low, 2, (i, j) => i > j && i < 31 - j / 2 && j < 6);
  },
  streetlamp(p, t) {
    const { c } = p;
    night(p, 12, 20);
    [[0, 18, 12], [36, 14, 12]].forEach(([x, y, w], b) => { p.rect(x, y, w, 30, c.mid); p.fill(x, y, w, 30, c.fg, 2); for (let i = 0; i < 6; i++) if (wobble(i + b * 8 + 2) > 0.6) p.rect(x + 2 + (i % 2) * 5, y + 3 + Math.floor(i / 2) * 7, 3, 4, c.lit); });
    p.fill(0, 8, 48, 34, c.mid, 2, (i, j) => Math.abs(i - 24) < 3 + j * 0.6); p.fill(0, 8, 48, 34, c.low, 3, (i, j) => Math.abs(i - 24) < 2 + j * 0.36);
    p.rect(0, 41, 48, 7, c.mid); p.oval(24, 42, 19, 3, c.low); p.oval(24, 42, 13, 2, c.lit, 2);
    p.rect(23, 13, 3, 29); p.rect(23, 13, 1, 29, c.mid); p.rect(21, 38, 7, 4); poly(p, [[18, 11], [31, 11], [28, 3], [21, 3]], c.lit); p.rect(17, 11, 15, 2); p.rect(20, 2, 9, 1); p.rect(24, 0, 1, 2);
    for (let i = 0; i < 9; i++) p.rect(24 + Math.sin(t / 6 + i * 2.1) * (5 + i), 14 + ((wobble(i) * 24 + t * 0.35) % 25), 1, 1, c.lit); // snow in the light
  },
  fireflies(p, t) {
    const { c } = p;
    sky(p, c.fg);
    p.rect(0, 40, 48, 8, c.mid); p.fill(0, 40, 48, 8, c.fg, 3); p.rect(0, 40, 48, 1, c.low);
    p.oval(24, 27, 19, 18, c.mid, 4);
    p.rect(15, 5, 19, 5, c.low); p.rect(15, 7, 19, 1, c.lit); p.rect(17, 10, 15, 2, c.lit);
    p.rect(11, 13, 27, 29, c.lit); p.rect(12, 12, 25, 31, c.lit); p.rect(12, 13, 25, 28); p.fill(12, 13, 25, 28, c.mid, 3);
    for (let i = 0; i < 13; i++) { const x = 13 + i * 1.9; p.line(x, 40, x + Math.sin(i * 2) * 2, 34 - wobble(i) * 7, i % 2 ? c.mid : c.low); }
    for (let i = 0; i < 7; i++) { const x = 16 + wobble(i) * 17 + Math.sin(t / 9 + i) * 2; const y = 17 + wobble(i + 7) * 15 + Math.cos(t / 11 + i) * 2; const lit = Math.sin(t / 6 + i * 1.7) > -0.35; if (lit) { p.oval(x, y, 3, 3, c.low, 2); p.oval(x, y, 1, 1, c.lit); } else p.rect(x, y, 1, 1, c.mid); }
    p.rect(14, 15, 1, 16, c.lit); p.rect(16, 15, 1, 5, c.low);
  },
  bat(p, t) {
    const { c } = p;
    night(p, 14, 40);
    p.oval(24, 20, 20, 19, c.mid, 2); p.oval(24, 20, 18, 17, c.lit); p.oval(14, 30, 3, 2, c.low, 2); p.oval(34, 9, 3, 2, c.low, 2); p.oval(33, 31, 2, 1, c.low, 2);
    const f = Math.sin(t / 3) * 2.5;
    [-1, 1].forEach((s) => poly(p, [[24, 18], [24 + s * 6, 14 - f], [24 + s * 15, 15 - f], [24 + s * 13, 20 - f * 0.4], [24 + s * 9, 19], [24 + s * 7, 24], [24 + s * 4, 21], [24, 26]].map(([x, y]) => [x + 0.5, y]), c.fg));
    p.oval(24, 21, 2, 4); p.oval(24, 16, 2, 2); poly(p, [[21, 16], [21, 11], [24, 14]], c.fg); poly(p, [[28, 16], [28, 11], [25, 14]], c.fg); p.rect(23, 16, 1, 1, c.lit); p.rect(25, 16, 1, 1, c.lit);
    p.line(18, 17 - f, 15, 20, c.mid); p.line(30, 17 - f, 33, 20, c.mid);
    poly(p, [[0, 48], [0, 38], [6, 34], [9, 40], [15, 36], [19, 43], [27, 39], [33, 43], [39, 35], [43, 40], [48, 36], [48, 48]], c.fg); p.fill(0, 34, 48, 14, c.mid, 5, (i, j) => j > 6);
  },
};

export const SCENE_IDS = Object.keys(SCENES);
export function drawPicture(ctx, palette, id, t = 0) {
  SCENES[id](penFor(ctx, palette), t);
}

// ---- The noticeboard, on the hill below the mast. `part` is the part of the day; `papers` how many are pinned. ----
const PINNED = [[104, 27, 20, 15], [130, 24, 16, 20], [152, 29, 24, 14], [182, 25, 17, 18], [204, 28, 15, 16], [108, 46, 17, 13], [131, 48, 22, 11], [160, 47, 14, 14], [180, 47, 20, 12], [205, 48, 14, 11]];

export function drawBoard(ctx, palette, { part = "day", papers = 0 }, t = 0) {
  const p = penFor(ctx, palette);
  const { c } = p;
  const { width: W, height: H } = BOARD;
  const dark = part === "night";
  const dim = part === "evening";
  p.rect(0, 0, W, H, dark ? c.fg : dim ? c.mid : c.lit);
  if (dark) for (let i = 0; i < 46; i++) p.rect(wobble(i + 2) * W, wobble(i + 80) * 48, 1, 1, i % 4 ? c.mid : c.lit);
  if (dim) p.fill(0, 0, W, 60, c.low, 2, (i, j) => j > 14 + Math.sin(i / 40) * 4);
  if (part === "morning") { p.oval(262, 42, 15, 15, c.low, 2); p.oval(262, 42, 11, 11, c.bg); p.fill(0, 0, W, 60, c.low, 6); }
  if (part === "day") [[30, 12, 16], [246, 9, 20], [276, 18, 12]].forEach(([x, y, r]) => { const at = (x + t / 16) % (W + 40) - 20; p.oval(at, y, r, 3, c.low, 2); p.oval(at + 6, y - 3, r / 2, 3, c.low, 2); });
  if (dark) { p.oval(268, 16, 8, 8, c.lit); p.oval(265, 14, 7, 7, c.low, 3); }
  const roll = (at, tall, wide, shift, color, gap = 1) => p.fill(0, 30, W, H - 30, color, gap, (i, j) => j + 30 > at + Math.sin((i + shift) / wide) * tall);
  roll(50, 5, 31, 10, dark ? c.mid : c.low, dark ? 3 : 1);
  const mast = dark ? c.mid : c.fg;
  p.line(48, 14, 40, 54, mast); p.line(48, 14, 56, 54, mast); for (let y = 20; y < 52; y += 6) { const w = (y - 14) * 0.2; p.line(48 - w, y, 48 + w, y + 5, mast); p.line(48 + w, y, 48 - w, y + 5, mast); }
  p.rect(48, 9, 1, 5, mast); if (Math.floor(t / 8) % 2 === 0) p.rect(47, 7, 3, 3, dark || dim ? c.lit : c.fg);
  roll(60, 4, 23, 70, c.mid, dark ? 2 : 1);
  for (let i = 0; i < 9; i++) if (dark || dim) p.rect(228 + wobble(i) * 84, 58 + wobble(i + 9) * 8, 2, 2, c.lit); // the town
  roll(72, 3, 40, 30, c.fg);
  for (let i = 0; i < 80; i++) { const x = wobble(i + 11) * W; const y = 73 + wobble(i + 90) * 14; p.line(x, y, x + Math.sin(t / 11 + i) * 1, y - 2 - wobble(i) * 3, i % 4 ? c.mid : c.low); }
  // A lamp leans over it, and is lit when it needs to be.
  p.rect(238, 14, 2, 64, dark ? c.low : c.fg); p.line(239, 14, 226, 8, dark ? c.low : c.fg, 2); p.fill(217, 8, 13, 5, dark ? c.low : c.fg, 1, (i, j) => Math.abs(i - 6) < 3 + j);
  if (dark || dim) { p.rect(220, 13, 7, 2, c.lit); p.fill(84, 13, 160, 66, c.low, 3, (i, j) => Math.abs(i - 139 + j * 1.35) < 5 + j * 1.05); }
  // The board and its little roof.
  p.rect(100, 60, 4, 22); p.rect(216, 60, 4, 22); p.rect(101, 60, 1, 22, c.mid); p.rect(217, 60, 1, 22, c.mid);
  p.rect(96, 18, 128, 48); p.rect(97, 19, 126, 46, c.mid); p.rect(100, 22, 120, 40, c.low); p.fill(100, 22, 120, 40, c.mid, 4);
  p.fill(90, 9, 140, 11, c.fg, 1, (i, j) => i > 9 - j && i < 130 + j); p.fill(92, 11, 136, 8, c.mid, 1, (i, j) => j % 3 === 1 && i > 8 - j && i < 128 + j);
  PINNED.slice(0, Math.min(papers, PINNED.length)).forEach(([x, y, w, h], i) => {
    const lift = Math.sin(t / 10 + i * 1.7) > 0.8 ? 1 : 0; // a corner in the wind
    p.rect(x + 1, y + 1, w, h, c.fg); p.rect(x, y, w, h - lift, i % 3 === 1 ? c.bg : c.lit);
    for (let row = 0; row < Math.floor((h - 5) / 3); row++) p.rect(x + 2, y + 5 + row * 3, (w - 4) * (0.55 + wobble(i * 7 + row) * 0.45), 1, c.mid);
    if (i % 4 === 2) { p.rect(x + w - 8, y + 5, 6, 5, c.mid); p.fill(x + w - 8, y + 5, 6, 5, c.fg, 2); }
    p.rect(x + w / 2 - 1, y + 1, 2, 2);
  });
}

// ---- The exchange: a jack and a lamp for each resident, and a cord from you to everyone you follow. ----
const NUMBERS = [["XXX", "X.X", "X.X", "X.X", "XXX"], [".X.", "XX.", ".X.", ".X.", "XXX"], ["XX.", "..X", ".X.", "X..", "XXX"], ["XX.", "..X", ".X.", "..X", "XX."], ["X.X", "X.X", "XXX", "..X", "..X"], ["XXX", "X..", "XX.", "..X", "XX."], [".XX", "X..", "XXX", "X.X", "XXX"], ["XXX", "..X", ".X.", ".X.", ".X."], ["XXX", "X.X", "XXX", "X.X", "XXX"]];
/** `lines` is [{ on, tied }], one for each resident in order: whether they are here now, and whether you follow them. */
export function drawExchange(ctx, palette, { lines }, t = 0) {
  const p = penFor(ctx, palette);
  const { c } = p;
  const { width: W, height: H } = BOARD;
  p.rect(0, 0, W, H, c.mid);
  for (let y = 0; y < 56; y += 7) p.fill(0, y, W, 1, c.fg, 3); // the grain of the wood
  p.rect(6, 5, W - 12, 47); p.rect(7, 6, W - 14, 45, c.mid); p.fill(7, 6, W - 14, 45, c.fg, 2);
  p.rect(0, 58, W, H - 58, c.fg); p.rect(0, 58, W, 2, c.low); p.fill(0, 62, W, H - 62, c.mid, 4);
  const at = (i) => 26 + i * ((W - 52) / Math.max(1, lines.length - 1));
  lines.forEach(({ on }, i) => {
    const x = at(i);
    p.rect(x - 12, 10, 25, 37); p.rect(x - 11, 11, 23, 35, c.low); p.fill(x - 11, 11, 23, 35, c.mid, 4);
    p.rect(x - 4, 13, 9, 7, c.bg); p.sprite(NUMBERS[i + 1], x - 1, 14);
    p.oval(x, 26, 4, 4); p.oval(x, 26, 3, 3, on ? c.lit : c.mid);
    if (on && Math.sin(t / 9 + i * 1.9) > -0.85) p.oval(x, 26, 5, 5, c.lit, 3); // a lamp breathes a little
    if (on) p.oval(x, 26, 3, 3, c.lit);
    p.oval(x, 39, 5, 5); p.oval(x, 39, 4, 4, c.low); p.oval(x, 39, 2, 2);
  });
  const you = W / 2;
  p.rect(you - 19, 66, 39, 18, c.low); p.rect(you - 18, 67, 37, 16); p.sprite(["X.X.XXX.X.X", "X.X.X.X.X.X", ".X..X.X.X.X", ".X..X.X.X.X", ".X..XXX.XXX"], you - 5, 76, c.lit);
  lines.forEach(({ tied }, i) => {
    if (!tied) return;
    const from = [you + (i - 3.5) * 4, 70];
    const to = [at(i), 39];
    const sag = 13 + Math.abs(i - 3.5) * 2 + Math.sin(t / 14 + i) * 0.7;
    const cord = (dy, color) => {
      for (let k = 0; k <= 90; k++) {
        const u = k / 90;
        p.rect(from[0] + (to[0] - from[0]) * u, Math.min(H - 3, from[1] + (to[1] - from[1]) * u + Math.sin(u * Math.PI) * sag) + dy, 2, 1, color);
      }
    };
    cord(1, c.fg); cord(0, i % 2 ? c.bg : c.lit);
    p.oval(to[0], to[1], 3, 3, c.lit); p.oval(to[0], to[1], 1, 1, c.mid); p.rect(from[0], from[1] - 1, 2, 3, c.lit);
  });
}

// ---- Wallpapers: one 32 by 32 tile each. They cover a whole page, with paper laid over them. ----
const rose = ["....XXXX....", "..XX....XX..", ".X..XXXX..X.", "X..X....X..X", "X.X..XX..X.X", "X.X.X..X.X.X", "X.X.X.XX.X.X", "X..X.....X.X", ".X..XXXXX.X.", "..XX....XX..", "....XXXX...."];
const small = (p, draw) => [[0, 0], [16, 0], [0, 16], [16, 16]].forEach(([x, y]) => draw(x, y));
const TILES = {
  dots: (p) => small(p, (x, y) => { p.rect(x + 3, y + 3, 2, 2, p.c.mid); p.rect(x + 11, y + 11, 2, 2, p.c.mid); p.rect(x + 11, y + 3, 1, 1, p.c.low); p.rect(x + 3, y + 11, 1, 1, p.c.low); }),
  stars: (p) => small(p, (x, y) => { p.sprite(["..X..", "..X..", "XXXXX", "..X..", "..X.."], x + 2, y + 1, p.c.mid); p.rect(x + 12, y + 5, 1, 1, p.c.mid); p.sprite([".X.", "XXX", ".X."], x + 10, y + 10, p.c.low); p.rect(x + 4, y + 12, 1, 1, p.c.low); }),
  waves: (p) => { for (let x = 0; x < 32; x++) for (let i = 0; i < 4; i++) p.rect(x, 3 + i * 8 + Math.round(Math.sin((x / 16) * Math.PI * 2 + i * 2 * (i % 2)) * 2), 1, 1, i % 2 ? p.c.low : p.c.mid); },
  bricks: (p) => small(p, (x, y) => { [0, 8].forEach((row) => p.rect(x, y + row, 16, 1, p.c.low)); p.rect(x + 4, y, 1, 8, p.c.low); p.rect(x + 12, y + 8, 1, 8, p.c.low); p.fill(x + 5, y + 1, 7, 7, p.c.low, 6); }),
  leaves: (p) => small(p, (x, y) => { p.sprite(["....X", "..XXX", ".XXXX", ".XXX.", "XXX..", "X...."], x + 1, y + 1, p.c.mid); p.sprite(["X....", "XXX..", "XXXX.", ".XXX.", "..XXX", "....X"], x + 9, y + 8, p.c.low); }),
  plaid: (p) => small(p, (x, y) => { p.fill(x, y, 16, 5, p.c.low, 2); p.fill(x, y, 5, 16, p.c.low, 2); p.rect(x, y + 10, 16, 1, p.c.low); p.rect(x + 10, y, 1, 16, p.c.low); p.rect(x, y, 5, 5, p.c.low); }),
  diamonds: (p) => small(p, (x, y) => { for (let i = 0; i < 8; i++) { p.rect(x + i, y + 7 - i, 1, 1, p.c.mid); p.rect(x + 15 - i, y + 7 - i, 1, 1, p.c.mid); p.rect(x + i, y + 8 + i, 1, 1, p.c.mid); p.rect(x + 15 - i, y + 8 + i, 1, 1, p.c.mid); } p.rect(x + 7, y + 7, 2, 2, p.c.low); }),
  roses: (p) => { p.sprite(rose, 2, 2, p.c.mid); p.sprite(rose, 18, 18, p.c.low); p.sprite(["XX...", "XXXX.", ".XXXX", "...XX"], 14, 8, p.c.low); p.sprite([".XX", "XXX", "XX."], 5, 14, p.c.low); p.sprite(["XX...", "XXXX.", ".XXXX", "...XX"], 28, 24, p.c.mid); p.sprite(["...XX", ".XXXX", "XXXX."], 12, 24, p.c.mid); },
  teacups: (p) => [[2, 4, p.c.mid], [18, 20, p.c.low]].forEach(([x, y, color]) => { p.sprite(["XXXXXXXX..", "X......XXX", "X......X.X", "X......XXX", ".X....X...", "..XXXX....", "XXXXXXXXX."], x, y + 3, color); p.rect(x + 2, y, 1, 2, color); p.rect(x + 5, y - 1, 1, 2, color); }),
  letters: (p) => [[2, 3, p.c.mid], [18, 19, p.c.low]].forEach(([x, y, color]) => { p.rect(x, y, 12, 9, color); p.rect(x + 1, y + 1, 10, 7, p.c.bg); p.line(x + 1, y + 1, x + 5, y + 5, color); p.line(x + 10, y + 1, x + 6, y + 5, color); }),
  clouds: (p) => [[1, 4, p.c.mid], [17, 20, p.c.low]].forEach(([x, y, color]) => p.sprite(["....XXX......", "...X...XX....", ".XX......X...", "X.........XX.", "X...........X", ".XXXXXXXXXXX."], x, y, color)),
  // The black ones.
  midnight: (p) => { for (let i = 0; i < 16; i++) p.rect(wobble(i + 5) * 31, wobble(i + 40) * 31, 1, 1, i % 4 ? p.c.mid : p.c.lit); p.sprite([".X.", "XXX", ".X."], 6, 20, p.c.lit); p.oval(23, 8, 3, 3, p.c.lit); p.oval(25, 7, 3, 3, p.c.fg); },
  rainfall: (p) => { for (let i = 0; i < 14; i++) { const x = Math.floor(wobble(i + 3) * 32); const y = Math.floor(wobble(i + 33) * 32); for (let k = 0; k < 4; k++) p.rect((x - Math.floor(k / 2) + 32) % 32, (y + k) % 32, 1, 1, i % 3 ? p.c.mid : p.c.low); } },
  rooftops: (p) => { [[0, 14, 9], [9, 8, 7], [16, 17, 8], [24, 11, 8]].forEach(([x, y, w], b) => { p.rect(x, y, w, 32 - y, p.c.mid); p.fill(x, y, w, 32 - y, p.c.fg, 2); p.rect(x, y, w, 1, p.c.low); for (let i = 0; i < 6; i++) if (wobble(i + b * 7) > 0.5) p.rect(x + 2 + (i % 2) * 3, y + 3 + Math.floor(i / 2) * 5, 2, 2, p.c.lit); }); p.rect(4, 4, 1, 1, p.c.low); p.rect(28, 3, 1, 1, p.c.lit); },
  piano: (p) => { p.rect(0, 0, 32, 32, p.c.lit); for (let i = 0; i < 4; i++) p.rect(i * 8 + 7, 0, 1, 32); [6, 14, 30].forEach((x) => p.rect(x - 1, 0, 5, 20)); p.rect(0, 0, 1, 20); p.rect(0, 30, 32, 2); p.rect(0, 29, 32, 1, p.c.low); },
  mothwing: (p) => [[3, 3, p.c.low], [19, 19, p.c.mid]].forEach(([x, y, color]) => p.sprite(["X..X...X..X", "XX..X.X..XX", "XXX..X..XXX", ".XXXXXXXXX.", "..XXXXXXX..", ".XXX.X.XXX.", "..X..X..X.."], x, y, color)),
  cords: (p) => { for (let x = 0; x < 32; x++) { p.rect(x, 9 + Math.round(Math.sin((x / 32) * Math.PI * 2) * 5), 1, 1, p.c.low); p.rect(x, 24 + Math.round(Math.cos((x / 32) * Math.PI * 2) * 5), 1, 1, p.c.mid); } [[8, 14], [24, 24]].forEach(([x, y]) => { p.oval(x, y, 2, 2, p.c.lit); p.rect(x, y, 1, 1); }); },
  tide: (p) => { for (let x = 0; x < 32; x++) for (let i = 0; i < 4; i++) { const y = 4 + i * 8 + Math.round(Math.abs(Math.sin((x / 16 + (i % 2) / 2) * Math.PI)) * -4); p.rect(x, y, 1, 1, i % 2 ? p.c.mid : p.c.low); p.rect(x, y + 2, 1, 1, p.c.mid); } },
  tartan: (p) => { p.fill(0, 0, 32, 10, p.c.mid, 2); p.fill(0, 0, 10, 32, p.c.mid, 2); p.rect(0, 0, 10, 10, p.c.mid); p.rect(0, 21, 32, 1, p.c.low); p.rect(21, 0, 1, 32, p.c.low); p.rect(0, 4, 32, 1, p.c.low); p.rect(4, 0, 1, 32, p.c.low); },
  static: (p) => { for (let i = 0; i < 170; i++) p.rect(wobble(i + 1) * 31.4, wobble(i + 400) * 31.4, 1, 1, i % 5 === 0 ? p.c.lit : i % 2 ? p.c.mid : p.c.low); },
};
export const DARK_TILES = ["midnight", "rainfall", "rooftops", "piano", "mothwing", "cords", "tide", "tartan", "static"];
export const TILE_IDS = Object.keys(TILES);
export function drawTile(ctx, palette, id) {
  const p = penFor(ctx, palette);
  p.rect(0, 0, TILE, TILE, DARK_TILES.includes(id) ? p.c.fg : p.c.bg);
  TILES[id](p);
}
