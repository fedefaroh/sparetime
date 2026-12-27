// The sill, the window behind it and the eight plants, drawn a pixel at a time. By day the plants
// stand dark against the light; after dark the lamp in the room picks them out. Grays only; no React.
import { PixelBuffer, seeded } from "./pixel-buffer.js";

export const SILL = { width: 240, height: 136, soil: 98, pots: [28, 74, 120, 166, 212] };
const CLEAR = 247;

/** The light outside at an hour from 0 to 24: 0 is night, 1 is noon. */
export function daylight(hour) {
  const rise = Math.max(0, Math.min(1, (hour - 5.5) / 2.5));
  const set = Math.max(0, Math.min(1, (20.5 - hour) / 2.5));
  return Math.min(rise, set);
}
/** The weather on a date, the same all day: "clear", "cloud" or "rain". */
export function weatherOn(date) {
  // The day's number, well shuffled, so one day says nothing about the next.
  let day = Math.imul(date.getFullYear() * 400 + date.getMonth() * 31 + date.getDate(), 2654435761);
  day = Math.imul(day ^ (day >>> 15), 2246822519);
  day = Math.imul(day ^ (day >>> 13), 3266489917);
  const luck = ((day ^ (day >>> 16)) >>> 0) / 4294967296;
  return luck < 0.24 ? "rain" : luck < 0.55 ? "cloud" : "clear";
}

const inks = (dark) => (dark ? { leaf: 204, deep: 122, edge: 30, bright: CLEAR } : { leaf: 52, deep: 30, edge: 13, bright: CLEAR });
const bloom = (p, x, y, radius, ink) => {
  p.disc(Math.round(x), Math.round(y), radius + 1, ink.edge);
  p.disc(Math.round(x), Math.round(y), radius, ink.bright);
};
const between = (from, to, along) => Math.max(0, Math.min(1, (along - from) / (to - from)));

const DRAW = {
  cress(p, x, y, along, lean, ink) {
    const luck = seeded(3);
    for (let n = 0; n < 17; n += 1) {
      const from = x - 10 + n * 1.25;
      const high = between(0.04, 1, along) * (8 + luck() * 7);
      if (high < 1) { if (n % 2) p.set(from, y - 1, ink.leaf); continue; }
      const to = from + lean * high * 0.3;
      p.line(from, y, to, y - high, along < 0.25 ? 163 : ink.deep);
      p.set(to - 1, y - high, ink.leaf);
      p.set(to + 1, y - high, ink.leaf);
      if (high > 7) { p.set(to - 2, y - high - 1, ink.leaf); p.set(to + 2, y - high - 1, ink.leaf); }
    }
  },
  bean(p, x, y, along, lean, ink) {
    p.rect(x + 3, y - 74, 1, 75, 122);
    const high = between(0.05, 0.95, along) * 72;
    for (let j = 0; j < high; j += 0.5) p.set(x + 3 + Math.sin(j * 0.38) * Math.min(3, 1 + j * 0.05), y - j, ink.leaf);
    for (let j = 9; j < high; j += 8) {
      const side = (j / 8) % 2 < 1 ? -1 : 1;
      const size = Math.min(3, 1 + (high - j) / 12);
      for (const [a, b] of [[4, 0], [7, -2], [7, 2]]) p.disc(Math.round(x + 3 + side * a + lean), Math.round(y - j + b), Math.round(size * 0.6), ink.leaf);
    }
    if (along > 0.75) for (const j of [38, 52, 64]) if (j < high) bloom(p, x + 3 + (j % 4 ? 6 : -5), y - j - 3, 1, ink);
    if (along >= 1) for (const [a, j] of [[-6, 30], [9, 36], [-5, 46], [9, 56]]) { p.line(x + a, y - j, x + a + 1, y - j + 10, ink.leaf); p.line(x + a + 1, y - j, x + a + 2, y - j + 9, ink.deep); }
  },
  paperwhite(p, x, y, along, lean, ink) {
    p.disc(x, y - 2, 5, ink.edge);
    p.disc(x, y - 2, 4, 163);
    p.line(x - 2, y - 5, x - 3, y, 122);
    p.line(x + 1, y - 6, x + 2, y, 122);
    const high = between(0.08, 0.7, along) * 38;
    for (const [out, size] of [[-9, 0.8], [-4, 1], [1, 0.9], [5, 1], [10, 0.75]]) for (let j = 0; j < high * size; j += 0.5) { const to = x + (out + lean * 5) * (j / 38) ** 1.4; p.set(to, y - 5 - j, ink.leaf); if (j < high * size * 0.7) p.set(to + 1, y - 5 - j, ink.deep); }
    const stem = between(0.5, 0.88, along) * 50;
    for (let j = 0; j < stem; j += 0.5) p.set(x + lean * 6 * (j / 50) ** 2, y - 5 - j, ink.leaf);
    const top = [x + lean * 6 * (stem / 50) ** 2, y - 5 - stem];
    if (along > 0.62 && along < 0.88) p.disc(Math.round(top[0]), Math.round(top[1]), 2, ink.leaf);
    const open = Math.floor(between(0.86, 1, along) * 5 + 0.001);
    [[0, -4], [-6, -1], [6, -2], [-3, 4], [5, 4]].slice(0, along >= 0.88 ? Math.max(1, open) : 0).forEach(([a, b]) => {
      for (const [c, d] of [[0, -2], [2, 0], [0, 2], [-2, 0]]) bloom(p, top[0] + a + c, top[1] + b + d, 1, ink);
      p.disc(Math.round(top[0] + a), Math.round(top[1] + b), 1, CLEAR);
      p.set(top[0] + a, top[1] + b, 84);
    });
  },
  geranium(p, x, y, along, lean, ink) {
    const luck = seeded(12);
    const size = 0.25 + between(0.05, 0.75, along) * 0.75;
    const leaves = Math.round(2 + between(0.08, 0.8, along) * 24);
    for (const [a, b] of [[-9, 20], [-3, 26], [4, 24], [10, 18]]) p.line(x, y, x + (a + lean * 4) * size, y - b * size, ink.deep);
    for (let n = 0; n < leaves; n += 1) {
      const angle = luck() * Math.PI;
      const far = Math.sqrt(luck());
      const [a, b] = [Math.cos(angle) * 15 * far * size + lean * 4 * size, Math.sin(angle) * 21 * far * size + 5 * size];
      const wide = 1 + Math.round(size * 1.6);
      p.disc(Math.round(x + a), Math.round(y - b), wide, n % 3 ? ink.leaf : ink.deep);
      p.set(x + a, y - b, n % 3 ? ink.deep : ink.leaf);
    }
    const neck = between(0.8, 0.95, along);
    if (neck > 0) for (const [a, b] of [[-10, 36], [1, 45], [11, 38]]) {
      const [tx, ty] = [x + a + lean * 6, y - 20 - (b - 20) * neck];
      p.line(x + a * 0.4 + lean * 3, y - 18, tx, ty, ink.leaf);
      if (along < 1) p.disc(Math.round(tx), Math.round(ty), 1, ink.leaf);
      else for (const [c, d] of [[0, 0], [-3, 1], [3, 1], [-1, -3], [2, -3], [0, 3]]) bloom(p, tx + c, ty + d, 1, ink);
    }
  },
  fern(p, x, y, along, lean, ink) {
    const many = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    many.forEach((n) => {
      const own = between(0.05 + n * 0.075, 0.42 + n * 0.072, along);
      if (own <= 0) return;
      const out = [0.25, -0.7, 0.95, -1.3, 1.45, -0.2, 0.6, -1, 1.2][n];
      const long = own * [34, 32, 31, 28, 27, 38, 36, 24, 23][n];
      let [a, b] = [x, y];
      let turned = -Math.PI / 2 + out * 0.35;
      for (let j = 0; j < long; j += 1) {
        turned += (out * 0.034 + lean * 0.006) * (0.5 + j / 22);
        a += Math.cos(turned);
        b += Math.sin(turned);
        p.set(a, b, ink.deep);
        const leaf = Math.sin(Math.min(1, (j + 2) / long) * Math.PI) * 5 * own;
        if (j % 2 === 0) for (const side of [-1, 1]) for (let k = 1; k < leaf; k += 1) p.set(a + Math.cos(turned + side * 1.25) * k, b + Math.sin(turned + side * 1.25) * k, k > leaf - 1.5 ? ink.deep : ink.leaf);
      }
      if (own < 0.9) for (let k = 0; k < 7; k += 0.4) p.set(a + Math.cos(turned + k * 0.9) * (2.6 - k * 0.3), b + Math.sin(turned + k * 0.9) * (2.6 - k * 0.3), ink.leaf);
    });
  },
  sunflower(p, x, y, along, lean, ink) {
    const high = between(0.04, 0.9, along) * 62;
    const at = (j) => x + lean * 7 * (j / 62) ** 2;
    for (let j = 0; j < high; j += 0.5) { p.set(at(j), y - j, ink.leaf); if (along > 0.3) p.set(at(j) + 1, y - j, ink.deep); }
    for (let j = 8, side = 1; j < high - 5; j += 9, side = -side) {
      const long = Math.min(12, (high - j) * 0.45);
      for (let k = 0; k < long; k += 1) { const w = Math.sin((k / long) * Math.PI) * long * 0.28; p.rect(at(j) + side * k, y - j - k * 0.45 - w, 1, w * 2 + 1, k % 3 ? ink.leaf : ink.deep); }
    }
    const [tx, ty] = [Math.round(at(high)), Math.round(y - high)];
    if (along > 0.04 && along < 0.2) { p.set(tx - 1, ty, ink.leaf); p.set(tx + 1, ty, ink.leaf); }
    const head = between(0.72, 1, along);
    if (head > 0) {
      const core = 2 + Math.round(head * 4);
      if (along >= 0.94) for (let n = 0; n < 16; n += 1) { const turn = (n / 16) * Math.PI * 2; const far = along >= 1 ? 11 : 8; for (let k = core; k < far; k += 0.5) for (const w of [-0.12, 0, 0.12]) p.set(tx + Math.cos(turn + w * (1 - (k - core) / 8)) * k, ty + Math.sin(turn + w) * k, k > far - 1.2 ? ink.edge : CLEAR); }
      p.disc(tx, ty, core, along >= 0.94 ? ink.edge : ink.leaf);
      if (along >= 0.94) for (let n = 0; n < 14; n += 1) p.set(tx + Math.cos(n * 2.4) * Math.sqrt(n) * 1.2, ty + Math.sin(n * 2.4) * Math.sqrt(n) * 1.2, 122);
    }
  },
  moonflower(p, x, y, along, lean, ink, dark) {
    const hoop = (t) => [x + Math.cos(Math.PI * (1 + t)) * 15, y - 26 - Math.sin(Math.PI * t) * 26 + (t < 0.02 || t > 0.98 ? 0 : 0)];
    p.line(x - 9, y, x - 15, y - 26, 122);
    p.line(x + 9, y, x + 15, y - 26, 122);
    for (let t = 0; t <= 1; t += 0.01) p.set(...hoop(t), 122);
    const round = between(0.12, 0.7, along);
    const path = (t) => (t < 0.25 ? [x - 9 - t * 24, y - t * 104] : t > 0.9 ? [x + 15 - (t - 0.9) * 50, y - 26 + (t - 0.9) * 220] : hoop((t - 0.25) / 0.65));
    const notch = (a, b, size) => { p.disc(Math.round(a - size / 2), Math.round(b), size, ink.leaf); p.disc(Math.round(a + size / 2), Math.round(b), size, ink.leaf); p.set(a, b + size + 1, ink.leaf); p.set(a, b, ink.deep); };
    if (along > 0.03 && along < 0.2) { p.line(x, y, x + lean, y - 5, ink.leaf); notch(x - 3, y - 6, 1); notch(x + 3, y - 6, 1); }
    for (let t = 0; t < round; t += 0.006) { const [a, b] = path(t); p.set(a + Math.sin(t * 60) * 1.4, b, ink.leaf); }
    for (let t = 0.07, n = 0; t < round; t += 0.075, n += 1) { const [a, b] = path(t); notch(a + (n % 2 ? 4 : -4) + lean, b + (n % 3) - 1, t > round - 0.12 ? 1 : 2); }
    if (along > 0.82) for (const t of [0.34, 0.58, 0.8]) {
      const [a, b] = path(t);
      if (along >= 1 && dark) { bloom(p, a, b - 3, 5, ink); for (let n = 0; n < 5; n += 1) p.line(a, b - 3, a + Math.cos(n * 1.257 - 1.57) * 5, b - 3 + Math.sin(n * 1.257 - 1.57) * 5, 204); p.set(a, b - 3, 84); }
      else { p.line(a, b - 1, a + 3, b - 9, ink.edge); p.line(a + 1, b - 1, a + 4, b - 9, ink.bright); p.line(a + 2, b - 1, a + 5, b - 8, ink.edge); }
    }
  },
  cactus(p, x, y, along, lean, ink) {
    const size = between(0.06, 0.92, along);
    if (size <= 0) return;
    const [w, h] = [1.5 + size * 9.5, 2 + size * 14];
    for (let j = -h; j <= 0; j += 1) {
      const wide = Math.sqrt(Math.max(0, 1 - ((j + h * 0.45) / (h * 0.62)) ** 2)) * w;
      for (let a = -wide; a <= wide; a += 1) p.set(x + a, y + j, Math.abs(a) > wide - 1.2 ? ink.edge : Math.round(((a / w) * 4.5 + 9)) % 2 ? ink.leaf : ink.deep);
    }
    if (along > 0.28) for (let j = 2; j < h; j += 3) for (let a = -w + 1; a < w; a += 4) { const wide = Math.sqrt(Math.max(0, 1 - ((-j + h * 0.45) / (h * 0.62)) ** 2)) * w; if (Math.abs(a) < wide) p.set(x + a, y - j, CLEAR); else if (Math.abs(a) < wide + 2) p.set(x + a, y - j, ink.leaf); }
    if (along > 0.9 && along < 1) p.disc(x, Math.round(y - h * 1.05), 1, ink.leaf);
    if (along >= 1) { for (const [a, b] of [[-4, 0], [4, 0], [-2, -3], [2, -3], [0, -1]]) bloom(p, x + a, y - h - 2 + b, 2, ink); p.disc(x, Math.round(y - h - 3), 1, 84); }
  },
};
/** One plant, its soil at (x, y). `along` is 0 to 1, `lean` -1 to 1. */
export const drawPlant = (p, kind, x, y, along, lean = 0, dark = false) => DRAW[kind](p, x, y, along, lean, inks(dark), dark);

const SHAPES = [[13, 10], [12, 9], [14, 11], [12, 8], [13, 10]];
export function drawPot(p, index, x, y, { dry = false, dark = false, blank = false } = {}) {
  const [wide, narrow] = SHAPES[index];
  const tone = [0.62, 0.42, 0.78, 0.52, 0.7][index] - (dark ? 0.16 : 0);
  for (let j = 0; j < 20; j += 1) {
    const w = j < 5 ? wide + 1 : wide - ((wide - narrow) * (j - 5)) / 15;
    for (let a = -w; a <= w; a += 1) p.shade(x + a, y + j, tone - ((a + w) / (w * 2)) * -0.18 - (j === 5 ? 0.25 : 0));
    p.set(x - w - 1, y + j, 13);
    p.set(x + w + 1, y + j, 13);
    if (index === 1 && j > 8 && j < 15) for (let a = -w; a <= w; a += 1) if ((a + j + 40) % 6 < 2) p.set(x + a, y + j, 13);
    if (index === 2 && (j === 9 || j === 14)) for (let a = -w; a <= w; a += 1) p.set(x + a, y + j, 84);
    if (index === 4 && j === 11) for (let a = -w + 2; a <= w - 2; a += 4) p.disc(Math.round(x + a), y + j, 1, 30);
  }
  p.rect(x - wide - 2, y - 1, wide * 2 + 5, 1, 13);
  if (!blank) p.rect(x - wide, y, wide * 2 + 1, 2, dry ? 122 : 30);
  if (!blank && dry) for (const a of [-7, -1, 6]) p.set(x + a, y, 52);
  p.rect(x - narrow - 3, y + 20, narrow * 2 + 7, 2, 13);
}

function drawWindow(p, date, time) {
  const hour = date.getHours() + date.getMinutes() / 60;
  // The lamp goes on well before dark, and next to it the evening outside looks darker than it is.
  const lamp = daylight(hour) < 0.6;
  const light = daylight(hour) * (lamp ? 0.4 : 1);
  const weather = weatherOn(date);
  const dull = weather === "clear" ? 0 : weather === "cloud" ? 0.1 : 0.2;
  p.wash(0, 0, 240, 136, (_, y) => 0.03 + (y / 100) * 0.12 + light * (0.8 - dull - (y / 100) * 0.06));
  const luck = seeded(77);
  if (light <= 0.1 && weather !== "rain") for (let n = 0; n < (weather === "clear" ? 80 : 24); n += 1) { const [x, y] = [luck() * 240, luck() * 60]; if ((n + Math.floor(time / 9)) % 11) p.set(x, y, n % 4 ? 122 : CLEAR); }
  if (weather === "clear") {
    // the sun goes over from left to right, and the moon after it
    const across = light > 0.1 ? (hour - 5.5) / 15 : ((hour + 24 - 20.5) % 24) / 9;
    const [x, y] = [Math.round(20 + across * 200), Math.round(46 - Math.sin(across * Math.PI) * 32)];
    p.disc(x, y, 6, light > 0.1 ? CLEAR : 204);
    if (light <= 0.1) p.disc(x - 3, y - 2, 5, 30);
  } else for (let n = 0; n < 6; n += 1) { const [x, y] = [((n * 47 + time * 0.05) % 280) - 20, 8 + (n * 13) % 34]; for (const [a, b, r] of [[0, 0, 5], [7, -3, 6], [14, 0, 5], [20, 1, 3]]) for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) if (i * i + j * j < r * r && b + j < 3) p.shade(x + a + i, y + b + j, 0.1 + light * (weather === "rain" ? 0.42 : 0.85)); }
  for (let x = 0; x < 240; x += 1) for (let y = Math.round(70 + Math.sin(x * 0.03 + 1) * 6); y < 114; y += 1) p.shade(x, y, 0.09 + light * 0.62);
  for (let j = 0; j < 40; j += 1) { p.set(188 - j * 0.12, 32 + j, light > 0.4 ? 52 : 122); p.set(188 + j * 0.12, 32 + j, light > 0.4 ? 52 : 122); if (j % 6 === 5) p.line(188 - j * 0.12, 32 + j, 188 + j * 0.12, 32 + j, light > 0.4 ? 52 : 122); }
  p.set(188, 30, Math.floor(time / 8) % 2 ? CLEAR : 84);
  for (let x = 0; x < 240; x += 1) for (let y = Math.round(84 + Math.sin(x * 0.045) * 4); y < 114; y += 1) p.shade(x, y, 0.05 + light * 0.56);
  for (const [x, y, w] of [[12, 80, 8], [50, 84, 10], [96, 82, 7], [140, 80, 9], [196, 84, 8], [225, 82, 7]]) { p.rect(x, y, w, 6, 13); for (let j = 0; j < 4; j += 1) p.rect(x - 1 + j, y - 1 - j, w + 2 - j * 2, 1, 13); p.rect(x + 2, y + 2, 2, 2, light < 0.3 ? CLEAR : 84); }
  if (weather === "rain") for (let n = 0; n < 70; n += 1) { const x = (luck() * 260 - time * 1.2) % 240; const y = (luck() * 114 + time * 9) % 114; p.line(x, y, x - 1, y + 4, light > 0.4 ? CLEAR : 84); }
  return lamp;
}

/** The whole sill. `views` holds { kind, along, lean, dry } or null for each pot. */
export function drawSill(views, date, time = 0, chosen = -1) {
  const p = new PixelBuffer(SILL.width, SILL.height);
  const dark = drawWindow(p, date, time);
  // the frame, and the sill
  const wood = dark ? 0.24 : 0.94;
  for (const x of [0, 95, 141, 235]) { p.wash(x, 0, 5, 118, (i) => wood - i * 0.04); p.rect(x - 1, 0, 1, 118, 13); p.rect(x + 5, 0, 1, 118, 13); }
  p.wash(0, 0, 240, 4, wood);
  p.rect(0, 4, 240, 1, 13);
  p.wash(0, 118, 240, 18, (_, y) => (y < 9 ? wood : wood - 0.22));
  p.rect(0, 117, 240, 1, 13);
  p.rect(0, 127, 240, 1, dark ? 13 : 122);
  views.forEach((view, index) => {
    const x = SILL.pots[index];
    // a shadow on the sill, falling into the room
    for (let j = 0; j < 7; j += 1) for (let a = -13; a < 13; a += 1) if ((a + j) % 2 === 0) p.set(x + a - j, 120 + j, dark ? 13 : 122);
    if (view) drawPlant(p, view.kind, x, SILL.soil, view.along, view.lean, dark);
    drawPot(p, index, x, SILL.soil, { dry: view?.dry, dark, blank: !view });
    if (index === chosen) { p.rect(x - 13, 131, 27, 3, 13); p.rect(x - 12, 132, 25, 1, CLEAR); }
  });
  return p;
}
export function paintSill(ctx, views, date, time, chosen) {
  const { pixels, width, height } = drawSill(views, date, time, chosen);
  const image = ctx.createImageData(width, height);
  pixels.forEach((gray, at) => image.data.set([gray, gray, gray, 255], at * 4));
  ctx.putImageData(image, 0, 0);
}
/** One plant, full grown, on paper: 60 by 84. `faint` leaves only its outline in pale gray. */
export function paintSprig(ctx, kind, faint = false) {
  const plant = new PixelBuffer(60, 84);
  plant.rect(0, 0, 60, 84, 1); // 1 is no ink the plants use, so it marks the paper
  drawPlant(plant, kind, 30, 82, 1, 0);
  const image = ctx.createImageData(60, 84);
  const at = (x, y) => (x < 0 || y < 0 || x > 59 || y > 83 ? 1 : plant.pixels[y * 60 + x]);
  for (let y = 0; y < 84; y += 1) for (let x = 0; x < 60; x += 1) {
    const edge = at(x, y) !== 1 && [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes(1);
    const gray = at(x, y) === 1 || (faint && !edge) ? 243 : faint ? 204 : at(x, y);
    image.data.set([gray, gray, gray, 255], (y * 60 + x) * 4);
  }
  ctx.putImageData(image, 0, 0);
}
