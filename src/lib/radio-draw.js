// Radio's picture: a small set on a shelf, and past it the place each station comes from,
// drawn in the fixed artwork palette. `t` counts tenths of a second while it plays.
import { makePen } from "./lastkick-pen.js";

export const CANVAS = { width: 216, height: 112 };
const SHELF = 92;
const wobble = (n) => Math.abs((Math.sin(n * 127.1) * 43758.5453) % 1); // the same "random" number for the same n

function frame(p, sky) {
  p.rect(0, 0, 216, SHELF, sky);
}

function stars(p, count, bottom) {
  for (let i = 0; i < count; i++) p.rect(wobble(i + 1) * 214, wobble(i + 50) * bottom, 1, 1, i % 3 ? p.c.mid : p.c.lit);
}

const SCENES = {
  "rain-window"(p, t) {
    const { c } = p;
    frame(p, c.fg);
    p.fill(0, 46, 216, 46, c.mid, 4); // the street below
    [[108, 40, 26], [140, 28, 30], [176, 44, 34]].forEach(([x, y, w], b) => {
      p.rect(x, y, w, SHELF - y, c.fg);
      p.fill(x, y, w, SHELF - y, c.mid, 5);
      for (let i = 0; i < 9; i++) if (wobble(i + b * 9) > 0.62) p.rect(x + 4 + (i % 3) * 8, y + 6 + Math.floor(i / 3) * 11, 3, 4, c.lit);
    });
    for (let i = 0; i < 46; i++) { // drops running down the glass
      const x = Math.floor(wobble(i) * 216);
      const speed = 0.3 + wobble(i + 90) * 1.6;
      const y = (wobble(i + 30) * SHELF + t * speed) % SHELF;
      p.rect(x, y, 1, 2 + Math.round(speed * 2), i % 3 ? c.low : c.lit);
    }
    p.rect(120, 0, 3, SHELF, c.low);
    p.rect(0, 26, 216, 2, c.low);
  },
  "late-sun"(p, t) {
    const { c } = p;
    frame(p, c.lit);
    p.fill(0, 40, 216, 52, c.low, 6);
    const low = Math.min(6, t / 300); // it goes down as you listen
    p.oval(158, 50 + low, 19, 19, c.low, 2);
    p.oval(158, 50 + low, 14, 14, c.bg);
    p.oval(158, 50 + low, 14, 14, c.low, 3);
    p.fill(0, 62, 216, 30, c.mid, 2, (i, j) => j > 8 + Math.sin(i / 22) * 5);
    p.fill(0, 66, 216, 26, c.fg, 1, (i, j) => j > 12 + Math.sin(i / 15 + 2) * 4);
    for (let i = 0; i < 3; i++) { const x = (110 + i * 9 + t * 0.12) % 230; const flap = Math.floor(t / 4 + i) % 2; p.line(x, 20 + i * 4, x + 2, 21 + i * 4 - flap); p.line(x + 2, 21 + i * 4 - flap, x + 4, 20 + i * 4); }
  },
  "after-hours"(p, t) {
    const { c } = p;
    frame(p, c.fg);
    p.fill(0, 0, 216, SHELF, c.mid, 6);
    p.line(150, 0, 150, 22, c.low); // one lamp, over one table
    p.fill(140, 22, 21, 8, c.lit, 1, (i, j) => Math.abs(i - 10) <= 3 + j);
    p.fill(112, 30, 78, 48, c.mid, 3, (i, j) => Math.abs(i - 38) < 9 + j * 0.62);
    p.fill(112, 30, 78, 48, c.low, 4, (i, j) => Math.abs(i - 38) < 5 + j * 0.42);
    p.rect(116, 78, 68, 3, c.lit);
    p.rect(148, 81, 4, 11, c.low);
    p.rect(136, 68, 8, 10, c.lit);
    p.rect(137, 69, 6, 5, c.fg);
    p.rect(138, 73, 5, 4, c.low);
    for (let i = 0; i < 9; i++) p.rect(162 + Math.sin(t / 9 + i / 2) * (1 + i / 3), 74 - i * 3, 1, 2, c.low);
    p.rect(158, 76, 8, 2, c.lit);
  },
  "night-train"(p, t) {
    const { c } = p;
    frame(p, c.fg);
    stars(p, 26, 40);
    p.oval(186, 16, 6, 6, c.lit);
    p.fill(0, 44, 216, 40, c.mid, 2, (i, j) => j > 14 + Math.sin((i + t * 0.6) / 24) * 8);
    p.fill(0, 58, 216, 34, c.mid, 1, (i, j) => j > 12 + Math.sin((i + t * 1.8) / 15) * 4);
    for (let i = 0; i < 4; i++) { // poles, and the wires that dip between them
      const x = 240 - ((t * 5 + i * 72) % 288);
      p.rect(x, 34, 2, 58, c.low);
      p.rect(x - 4, 38, 10, 1, c.low);
      for (let k = 0; k < 72; k += 2) p.rect(x + k, 38 + Math.sin((k / 72) * Math.PI) * 7, 1, 1, c.low);
    }
    const light = 320 - ((t * 2.6) % 520);
    p.rect(light, 74, 3, 3, c.lit);
  },
  "low-tide"(p, t) {
    const { c } = p;
    frame(p, c.bg);
    p.fill(0, 0, 216, 30, c.low, 6);
    p.rect(0, 44, 216, 48, c.mid);
    p.fill(0, 44, 216, 48, c.low, 3);
    p.line(182, 24, 182, 44, c.fg); // the light at the end of the wall
    p.rect(178, 22, 9, 5);
    p.rect(180, 26, 5, 18);
    if (Math.floor(t / 14) % 3 === 0) p.fill(140, 18, 38, 12, c.low, 2, (i, j) => Math.abs(j - 6) < (38 - i) / 6);
    p.rect(168, 44, 48, 3);
    for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) {
      const x = ((i * 27 + row * 11 + Math.sin(t / 16 + row) * 9 + 216) % 230) - 8;
      p.rect(x, 50 + row * 7, 9 - row, 1, c.lit);
    }
    const reach = 80 + Math.sin(t / 13) * 5;
    p.fill(0, 70, 216, 22, c.lit, 1, (i, j) => j + 70 > reach + Math.sin(i / 13) * 2);
    p.fill(0, 72, 216, 20, c.low, 5, (i, j) => j + 70 > reach + 2);
    const bob = Math.sin(t / 8) * 1.4;
    p.rect(122, 41 + bob, 16, 3);
    p.line(130, 28 + bob, 130, 41 + bob);
    p.fill(131, 29 + bob, 7, 11, c.lit, 1, (i, j) => i < j / 1.6);
  },
  "corner-table"(p, t) {
    const { c } = p;
    frame(p, c.bg);
    p.fill(0, 0, 216, SHELF, c.low, 6);
    p.rect(108, 6, 100, 42); // the front window
    p.rect(110, 8, 96, 38, c.lit);
    p.fill(110, 36, 96, 10, c.low, 3);
    p.rect(157, 8, 2, 38);
    const x = 100 + ((t * 0.8) % 130);
    if (x > 112 && x < 198) p.person(x, 45, 21, { pose: "run", stride: t / 3 });
    p.person(134, 94, 38);
    p.person(182, 94, 37, { shirt: "light" });
    p.rect(120, 74, 80, 3);
    p.rect(120, 77, 80, 15, c.mid);
    [[150, 0], [164, 5]].forEach(([cx, off]) => { p.rect(cx, 70, 6, 4, c.lit); p.rect(cx, 73, 6, 1); p.rect(cx + 6, 71, 1, 2); for (let i = 0; i < 4; i++) p.rect(cx + 3 + Math.sin(t / 6 + i + off) * 1.5, 67 - i * 2, 1, 1, c.mid); });
  },
  hearth(p, t) {
    const { c } = p;
    frame(p, c.fg);
    for (let row = 0; row < 12; row++) for (let i = 0; i < 12; i++) p.fill(96 + i * 11 - (row % 2) * 5, row * 8, 10, 7, c.mid, (i + row) % 3 ? 3 : 4);
    p.rect(104, 20, 98, 5, c.lit);
    p.rect(116, 32, 74, 60, c.fg);
    p.fill(112, 28, 82, 64, c.low, 2, (i, j) => i < 4 || i > 77 || j < 4);
    const flame = (x, h, color, w) => p.fill(x - w, 86 - h, w * 2 + 1, h, color, 1, (i, j) => Math.abs(i - w - Math.sin((j + t) / 4 + x) * (1 - j / h) * 3) < (w * j) / h + 0.4);
    for (let i = 0; i < 7; i++) flame(130 + i * 8, 16 + wobble(i + Math.floor(t / 2)) * 22, c.low, 6);
    for (let i = 0; i < 5; i++) flame(136 + i * 8, 10 + wobble(i + 9 + Math.floor(t / 2)) * 15, c.lit, 4);
    p.line(126, 88, 180, 84, c.mid, 4);
    p.line(128, 84, 178, 89, c.low, 3);
    for (let i = 0; i < 5; i++) { const y = 74 - ((t * (0.8 + wobble(i)) + i * 13) % 40); p.rect(140 + wobble(i + 4) * 28 + Math.sin(y / 5) * 2, y, 1, 1, c.lit); }
  },
  "long-grass"(p, t) {
    const { c } = p;
    frame(p, c.fg);
    stars(p, 44, 56);
    p.oval(178, 18, 8, 8, c.lit);
    p.oval(182, 16, 7, 7, c.fg);
    p.fill(0, 54, 216, 20, c.mid, 2, (i, j) => j > 8 + Math.sin(i / 19) * 5);
    p.oval(120, 54, 11, 10, c.mid); // one tree
    p.rect(119, 60, 3, 12, c.mid);
    for (let i = 0; i < 74; i++) {
      const x = i * 3;
      const h = 11 + wobble(i) * 17;
      p.line(x, SHELF, x + Math.sin(t / 14 + i / 9) * 3, SHELF - h, i % 3 ? c.mid : c.low);
    }
    for (let i = 0; i < 6; i++) if (Math.sin(t / 9 + i * 2.1) > 0.3) p.rect(104 + wobble(i) * 104 + Math.sin(t / 20 + i) * 5, 56 + wobble(i + 7) * 22 + Math.cos(t / 17 + i) * 3, 2, 2, c.lit);
  },
  "even-air"(p, t) {
    const { c } = p;
    frame(p, c.lit);
    for (let row = 0; row < 11; row++) {
      const size = 1.5 + row * 0.35;
      for (let x = 0; x < 216; x++) if ((x + row) % 2 === 0) p.rect(x, 8 + row * 8 + Math.sin(x / (18 + row) + t / 26 + row * 0.7) * size, 1, 1, row % 2 ? c.low : c.mid);
    }
  },
  "alder-street"(p, t, moment) {
    const { c } = p;
    frame(p, c.fg);
    p.fill(0, 0, 216, SHELF, c.mid, 5);
    p.fill(96, 40, 120, 52, c.mid, 2, (i, j) => j > 26 && Math.abs(i - 74) < 12 + (j - 26) * 2.2); // the corridor floor
    p.oval(118, 22, 10, 10, c.lit);
    p.oval(118, 22, 8, 8, c.fg);
    const now = t / 10;
    p.line(118, 22, 118 + Math.sin(now / 9.55) * 6, 22 - Math.cos(now / 9.55) * 6, c.lit);
    p.line(118, 22, 121, 19, c.low);
    p.rect(146, 18, 48, 74, c.low);
    p.rect(149, 21, 42, 71, c.fg);
    p.rect(155, 27, 30, 22, moment ? c.lit : c.mid); // a light comes on when someone is there
    p.rect(169, 27, 2, 22, c.fg);
    p.rect(182, 58, 4, 3, c.lit);
    p.rect(150, 8, 40, 7, c.mid);
    if (moment) { p.rect(152, 10, 36, 3, c.lit); p.person(163, 49, 18); }
  },
};

/** The set itself. `position` is where the needle is, from 0 to 1. */
function radio(p, { on, position, level }) {
  const { c } = p;
  p.rect(0, SHELF, 216, 20, c.bg);
  p.rect(0, SHELF, 216, 2, c.fg);
  p.fill(0, SHELF + 2, 216, 18, c.low, 4, (i, j) => j > 11 || (i > 10 && i < 92 && j < 4));
  p.line(76, 46, 88, 20, c.fg); // aerial, light-edged so it shows at night
  p.line(77, 46, 89, 20, c.lit);
  p.rect(87, 17, 5, 5, c.fg);
  p.rect(88, 18, 3, 3, c.lit);
  p.rect(8, 44, 80, 48, c.lit);
  p.rect(9, 45, 78, 47, c.fg);
  p.rect(11, 47, 74, 43, c.low);
  p.fill(11, 47, 74, 43, c.mid, 2);
  p.rect(15, 51, 32, 34, c.fg); // speaker
  for (let y = 0; y < 8; y++) for (let x = 0; x < 7; x++) {
    const near = Math.hypot(x - 3, y - 3.5) / 4.6;
    p.rect(17 + x * 4, 53 + y * 4, 2, 2, on && near < level * 1.5 ? c.lit : c.mid);
  }
  p.rect(51, 51, 31, 15, c.fg); // dial
  p.rect(52, 52, 29, 13, on ? c.lit : c.low);
  for (let i = 0; i < 10; i++) p.rect(54 + i * 2.8, 54, 1, i % 3 ? 2 : 4, c.fg);
  p.rect(54 + position * 25, 53, 1, 11, on ? c.fg : c.mid);
  [[58, 77], [75, 77]].forEach(([x, y], i) => {
    p.oval(x, y, 6, 6, c.fg);
    p.oval(x, y, 4, 4, c.lit);
    const turn = i ? position * 4 - 2 : -0.7;
    p.line(x, y, x + Math.sin(turn) * 3, y - Math.cos(turn) * 3, c.fg);
  });
}

export function drawRadio(ctx, { ink, soft, faint, paper, surface }, { station, on, between, position, level, moment }, t) {
  const p = makePen(ctx, { fg: ink, mid: soft, low: faint, bg: paper, lit: surface, on: surface });
  SCENES[station](p, t, moment);
  if (between) p.fill(0, 0, 216, SHELF, soft, 1, (i, j) => wobble(i * 3.7 + j * 9.1 + t) > 0.55); // the picture is lost with the station
  radio(p, { on, position, level });
}
