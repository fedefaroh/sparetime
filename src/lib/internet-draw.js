// The picture at the top of each site, and the map in the directory, in the artwork palette.
import { makePen } from "./lastkick-pen.js";

export const PICTURE = { width: 240, height: 64 };
const wobble = (n) => Math.abs((Math.sin(n * 127.1) * 43758.5453) % 1);

function sky(p, dark, bottom) {
  const { c } = p;
  p.rect(0, 0, 240, 64, dark ? c.fg : c.lit);
  if (dark) for (let i = 0; i < 44; i++) p.rect(wobble(i + 1) * 238, wobble(i + 60) * bottom, 1, 1, i % 4 ? c.mid : c.lit);
  else [[30, 12, 26], [96, 20, 18], [160, 9, 30]].forEach(([x, y, w]) => p.fill(x, y, w, 4, c.mid, 5));
}

function mast(p, x, foot, tall, color, light) {
  p.line(x, foot - tall, x - 6, foot, color);
  p.line(x, foot - tall, x + 6, foot, color);
  for (let y = 6; y < tall - 4; y += 7) {
    const a = (y / tall) * 6;
    p.line(x - a, foot - tall + y, x + a + 1, foot - tall + y + 6, color);
    p.line(x + a, foot - tall + y, x - a - 1, foot - tall + y + 6, color);
  }
  p.rect(x, foot - tall - 5, 1, 5, color);
  if (light) p.rect(x - 1, foot - tall - 7, 3, 3, light);
}

const SCENES = {
  /** The hill, the mast with its light, and the station with somebody in. */
  alder(p, t, { dark }) {
    const { c } = p;
    sky(p, dark, 34);
    p.fill(0, 20, 240, 44, dark ? c.mid : c.low, dark ? 4 : 3, (i, j) => j > 20 + Math.sin(i / 27 + 1) * 6);
    const land = (i) => 40 - 16 * Math.exp(-(((i - 176) / 44) ** 2));
    p.fill(0, 16, 240, 48, dark ? c.mid : c.fg, 1, (i, j) => j > land(i));
    if (dark) p.fill(0, 16, 240, 48, c.fg, 2, (i, j) => j > land(i) + 1);
    const ink = dark ? c.lit : c.fg;
    mast(p, 190, 43, 32, ink, Math.floor(t / 10) % 2 ? null : ink);
    p.rect(148, 34, 26, 11, dark ? c.low : c.on); // the station
    p.rect(146, 32, 30, 2, ink);
    for (let i = 0; i < 4; i++) p.rect(151 + i * 6, 37, 3, 4, dark ? c.on : c.fg);
    for (let i = 0; i < 7; i++) if (dark ? wobble(i + 8) > 0.3 : true) p.rect(20 + i * 13 + wobble(i) * 6, 53 + wobble(i + 3) * 7, 2, 2, dark ? c.on : c.mid); // the town
  },
  /** The reading room from across the street. The corner lamp is always on. */
  tern(p, t, { open }) {
    const { c } = p;
    p.rect(0, 0, 240, 64, c.fg);
    p.fill(0, 0, 240, 56, c.mid, 3);
    p.rect(0, 5, 240, 2, c.low);
    p.rect(0, 57, 240, 2, c.low);
    for (let w = 0; w < 5; w++) {
      const x = 10 + w * 46;
      const lit = open || w === 4;
      p.fill(x, 12, 36, 44, lit ? c.lit : c.fg, 1, (i, j) => j > 8 - Math.sqrt(Math.max(0, 1 - ((i - 17.5) / 18) ** 2)) * 8);
      if (lit) for (let s = 0; s < 3; s++) { // shelves
        const y = 23 + s * 9;
        p.rect(x + 2, y + 7, 32, 1, c.fg);
        for (let b = 0; b < 15; b++) {
          const tall = 4 + Math.round(wobble(w * 50 + s * 17 + b) * 3);
          if (wobble(b + s * 5 + w) > 0.14) p.rect(x + 3 + b * 2, y + 7 - tall, 1, tall, wobble(b + w * 9 + s) > 0.5 ? c.fg : c.mid);
        }
      }
      p.rect(x + 17, 12, 1, 44, lit ? c.mid : c.low);
      if (w === 4) { p.fill(x + 22, 38, 9, 5, c.fg, 1, (i, j) => Math.abs(i - 4) <= 1 + j); p.rect(x + 26, 43, 1, 9, c.fg); p.rect(x + 21, 52, 12, 1, c.fg); }
    }
    if (open && Math.floor(t / 90) % 3 === 1) { const x = 56 + ((t % 90) / 90) * 36; p.oval(x + 4, 41, 2, 2, c.fg); p.rect(x + 1, 44, 7, 12, c.fg); } // someone goes along the shelf
  },
  /** The shop window: clocks that don't agree, a birdcage, an umbrella, a globe. */
  wren(p, t, { open }) {
    const { c } = p;
    p.rect(0, 0, 240, 64, open ? c.lit : c.fg);
    if (!open) p.fill(0, 12, 240, 44, c.mid, 3);
    const ink = open ? c.fg : c.low;
    const pale = open ? c.on : c.mid;
    for (let i = 0; i < 20; i++) p.fill(i * 12, 0, 12, 11, i % 2 ? c.on : c.fg, 1, (a, j) => j < 8 || Math.abs(a - 5.5) < 5.5 - (j - 8) * 1.7);
    [[26, 28, 9, 0.7], [52, 24, 6, 2.2], [74, 31, 8, 4.1], [98, 25, 5, 5.4]].forEach(([x, y, r, at], i) => {
      p.oval(x, y, r, r, ink);
      p.oval(x, y, r - 1, r - 1, pale);
      const turn = at + Math.floor(t / 10) * [0.05, 0.1, 0.02, 0][i];
      p.line(x, y, x + Math.sin(turn) * (r - 3), y - Math.cos(turn) * (r - 3), ink);
      p.line(x, y, x + Math.sin(at * 2) * (r - 5), y - Math.cos(at * 2) * (r - 5), ink);
    });
    p.rect(120, 12, 1, 6, ink); // the birdcage, its door open
    p.fill(110, 18, 21, 26, ink, 1, (i, j) => (j < 9 ? Math.abs(Math.hypot(i - 10, j - 10) - 9.5) < 0.8 : false) || (i % 5 === 0 && j > 9 - Math.sqrt(Math.max(0, 81 - (i - 10) ** 2))) || j === 25 || j === 15);
    p.line(130, 34, 137, 31, ink);
    p.line(137, 31, 137, 42, ink);
    p.line(154, 18, 154, 49, ink); // the umbrella
    p.fill(150, 20, 9, 20, ink, 1, (i, j) => Math.abs(i - 4) < 0.6 + j / 6);
    p.rect(151, 49, 3, 1, ink);
    p.oval(186, 34, 11, 11, ink); // the globe
    p.oval(186, 34, 10, 10, pale);
    p.fill(177, 25, 19, 19, ink, 2, (i, j) => Math.hypot(i - 9, j - 9) < 9 && Math.sin(i / 2.6 + Math.floor(t / 6) * 0.35) + Math.cos(j / 2.2) > 0.7);
    p.rect(185, 45, 3, 5, ink);
    p.rect(180, 50, 13, 1, ink);
    p.rect(206, 38, 24, 12, ink); // the typewriter
    p.rect(211, 28, 14, 10, pale);
    p.line(211, 28, 211, 38, ink); p.line(224, 28, 224, 38, ink); p.line(211, 28, 224, 28, ink);
    for (let i = 0; i < 8; i++) p.rect(209 + (i % 4) * 5, 42 + Math.floor(i / 4) * 4, 2, 2, pale);
    p.rect(0, 51, 240, 2, ink);
    p.rect(0, 53, 240, 11, c.fg);
  },
  /** The valley from above: the hill, the lane, the street, and the river between. */
  directory(p, t) {
    const { c } = p;
    p.rect(0, 0, 240, 64, c.lit);
    const river = (x) => 23 + x * 0.11 + Math.sin(x / 22) * 5;
    const clear = (x, y) => Math.abs(y - river(x)) > 8 && Math.hypot((x - 200) / 36, (y - 20) / 20) > 1 && !(x > 94 && x < 144 && y < 24) && !(x > 18 && x < 54 && y > 34);
    for (let i = 0; i < 40; i++) { // trees
      const x = 3 + wobble(i + 2) * 232;
      const y = 5 + wobble(i + 40) * 54;
      if (clear(x, y)) { p.rect(x, y, 1, 3, c.mid); p.rect(x - 1, y - 1, 3, 2, c.mid); }
    }
    for (let x = 0; x < 240; x++) {
      p.rect(x, river(x) - 3, 1, 1, c.mid);
      p.rect(x, river(x) + 3, 1, 1, c.mid);
      if ((x + Math.floor(t / 3)) % 17 < 5) p.rect(x, river(x), 1, 1, c.low);
    }
    [[32, 16], [22, 11], [13, 6]].forEach(([w, h]) => { for (let i = 0; i < 260; i++) p.rect(200 + Math.cos(i / 41.4) * w, 20 + Math.sin(i / 41.4) * h, 1, 1, c.low); });
    const path = [[45, 48], [68, 46], [84, 36], [96, 20], [104, 17], [136, 16], [152, 10], [172, 14], [192, 22]]; // the way between them
    path.slice(1).forEach(([x, y], i) => { const [a, b] = path[i]; const n = Math.hypot(x - a, y - b) / 4; for (let q = 0; q < n; q++) p.rect(a + ((x - a) * q) / n, b + ((y - b) * q) / n, 2, 1, c.fg); });
    p.rect(78, 26, 14, 11, c.lit); // the bridge
    for (let i = 0; i < 6; i++) { p.line(78 + i * 2, 36 - i * 2, 81 + i * 2, 38 - i * 2, c.fg); }
    mast(p, 200, 23, 15, c.fg, Math.floor(t / 10) % 2 ? null : c.fg);
    p.rect(104, 7, 32, 12, c.fg); // the reading room
    p.rect(102, 5, 36, 2, c.fg);
    for (let i = 0; i < 6; i++) p.rect(107 + i * 5, 10, 2, 6, c.on);
    p.rect(26, 42, 19, 14, c.fg); // the shop
    for (let i = 0; i < 3; i++) p.rect(29 + i * 6, 43, 2, 3, c.on);
    p.rect(29, 48, 6, 5, c.on);
    p.rect(38, 48, 4, 8, c.on);
    [[60, 6], [78, 8], [10, 8], [30, 14], [70, 54], [104, 50], [122, 54], [150, 52], [58, 56], [166, 56], [150, 24]].forEach(([x, y]) => { p.rect(x, y, 7, 4, c.low); p.line(x - 1, y, x + 3, y - 3, c.fg); p.line(x + 3, y - 3, x + 7, y, c.fg); });
  },
};
export const ABOUT_PICTURE = {
  alder: "A radio mast on a hill, with a small station beside it and the town below.",
  tern: "The reading room from the street. Five tall windows full of books, and a lamp in the corner one.",
  wren: "A shop window with clocks, a birdcage, an umbrella, a globe and a typewriter.",
  directory: "A map of the valley. The shop, the reading room and the station, with a path between them and a river.",
};
export const drawPicture = (ctx, { ink, soft, faint, surface }, id, t, moment) => SCENES[id](makePen(ctx, { fg: ink, mid: soft, low: faint, lit: surface, on: surface }), t, moment);
