// The App Store's shop front, on the High Street in the rain: a lit window with apps standing in
// it, an awning, a door with a bell, a cat who watches the pointer, and its name in lit letters
// standing along the roof, with the valley behind them. Artwork, so it keeps its
// own grays in Light and Dark. No React.
import { PixelBuffer, seeded } from "./pixel-buffer.js";

export const SHOP_HIGH = 88; // drawn pixels from the sky to the pavement
export const SHOP_FRAME_MS = 110;
const LEDGE = 69; // what stands in the window stands here
const ICON = 24;
const DOOR = 30;
const ROOF = 21; // the letters stand on this
const LETTER = { wide: 12, high: 14, apart: 14, space: 8, top: 4 };
const P = [[0, 0, 3, 14], [0, 0, 11, 3], [9, 1, 3, 7], [0, 6, 11, 3]]; // the P, which the R is made from
// The sign's letters, as the bars each is built from: x, y, wide, high.
const LETTERS = {
  A: [[1, 0, 10, 3], [0, 1, 3, 13], [9, 1, 3, 13], [0, 7, 12, 3]],
  P,
  S: [[1, 0, 11, 3], [0, 1, 3, 6], [1, 5, 10, 3], [9, 6, 3, 7], [0, 11, 11, 3]],
  T: [[0, 0, 12, 3], [4, 0, 4, 14]],
  O: [[1, 0, 10, 3], [0, 1, 3, 12], [9, 1, 3, 12], [1, 11, 10, 3]],
  R: [...P, [7, 8, 3, 3], [9, 10, 3, 4]],
  E: [[0, 0, 3, 14], [0, 0, 12, 3], [0, 6, 10, 3], [0, 11, 12, 3]],
};
const gray = (value) => ((255 << 24) | (value << 16) | (value << 8) | value) >>> 0;

// How bright the outside is at each time of day. The inside is always lit.
const OUTSIDE = {
  morning: { sky: 0.56, hill: 0.4, wall: 0.5, sign: 52, trim: 122, ground: 0.62, rain: 247 },
  day: { sky: 0.62, hill: 0.44, wall: 0.58, sign: 52, trim: 122, ground: 0.7, rain: 247 },
  evening: { sky: 0.3, hill: 0.16, wall: 0.24, sign: 30, trim: 84, ground: 0.26, rain: 204 },
  night: { sky: 0.17, hill: 0.06, wall: 0.13, sign: 13, trim: 84, ground: 0.14, rain: 163 },
};

/** How the shop fits a width in CSS pixels: the size of a drawn pixel, the window, the door, and where each app stands. */
export function shopSize(width) {
  const scale = width < 560 ? 2 : 3;
  const wide = Math.max(120, Math.ceil(width / scale));
  const door = wide - DOOR - 9;
  const pane = { x: 9, width: door - 17 };
  const cat = pane.x + 6;
  const from = cat + 22;
  const room = pane.x + pane.width - 4 - from;
  const count = Math.max(1, Math.min(7, Math.floor(room / (ICON + 8))));
  const gap = (room - count * ICON) / count;
  return { scale, width: wide, height: SHOP_HIGH, door, pane, cat, spots: Array.from({ length: count }, (_, i) => ({ x: Math.round(from + gap / 2 + i * (ICON + gap)), y: LEDGE - ICON, size: ICON })) };
}

/** Where each letter of the sign stands, in drawn pixels. */
export function signLetters(wide) {
  const whole = 8 * LETTER.apart - (LETTER.apart - LETTER.wide) + LETTER.space;
  const from = Math.round((wide - whole) / 2);
  return [..."APPSTORE"].map((letter, i) => ({ letter, x: from + i * LETTER.apart + (i > 2 ? LETTER.space : 0) }));
}

/** The apps in the window on a day: ones this person doesn't have first, and a different start each day. */
export function windowApps(programs, isInstalled, date, count) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  const turned = (list) => list.map((_, i) => list[(i + day * count) % list.length]);
  return [...turned(programs.filter(({ id }) => !isInstalled(id))), ...turned(programs.filter(({ id }) => isInstalled(id)))].slice(0, count);
}

function drawShop({ width: w, height: h, door, pane }, part) {
  const p = new PixelBuffer(w, h);
  const { wall, sign, trim, ground } = OUTSIDE[part];
  p.wash(0, 0, w, h, (x, y) => wall - (y % 5 === 4 || (x + (Math.floor(y / 5) % 2) * 6) % 12 === 0 ? 0.09 : 0));
  // the sky, the hill and its mast, and the roof the sign stands on
  const hill = (x) => 15 - Math.sin(x / 47 + 1) * 4 - Math.sin(x / 19) * 1.5;
  const letters = signLetters(w);
  const glow = part === "evening" || part === "night" ? 0.16 : 0;
  p.wash(0, 0, w, ROOF, (x, y) => {
    const far = Math.max(letters[0].x - x, x - letters[7].x - LETTER.wide, 0) + Math.abs(y - 11) * 0.8;
    return (y > hill(x) ? OUTSIDE[part].hill : OUTSIDE[part].sky + y * 0.006) + Math.max(0, glow - far * 0.012);
  });
  const mast = w - 13;
  for (let y = 2; y < 20; y += 1) for (const side of [-1, 1]) p.set(mast + side * Math.round((y - 2) / 6), y, 13);
  for (const y of [8, 13]) p.rect(mast - 1, y, 3, 1, 13);
  p.rect(0, ROOF, w, 5, sign);
  p.rect(0, ROOF, w, 1, trim);
  p.rect(0, ROOF + 4, w, 1, 13);
  // each letter's legs, and its dark body, a little deeper than its face
  for (const { letter, x } of letters) {
    for (const leg of [2, 9]) p.rect(x + leg, LETTER.top + LETTER.high, 1, ROOF - LETTER.top - LETTER.high, 13);
    for (const [a, c, wide, high] of LETTERS[letter]) p.rect(x + a - 1, LETTER.top + c - 1, wide + 3, high + 3, 13);
  }
  // the window and what's behind it: a warm room, brightest under its lamps
  p.rect(pane.x - 3, 34, pane.width + 6, 42, 13);
  const lamps = [0.2, 0.5, 0.8].map((at) => pane.x + pane.width * at);
  p.wash(pane.x, 36, pane.width, LEDGE - 36, (x, y) => 0.8 + Math.max(0, ...lamps.map((lamp) => 0.24 - Math.hypot((x + pane.x - lamp) * 0.5, y - 4) / 95)) - (y / 33) * 0.08);
  p.rect(pane.x, LEDGE, pane.width, 1, 247);
  p.rect(pane.x, LEDGE + 1, pane.width, 3, 84);
  p.rect(pane.x - 3, LEDGE + 4, pane.width + 6, 1, trim);
  for (let x = pane.x; x < pane.x + pane.width - 8; x += 24) p.rect(x, LEDGE + 7, 20, 3, 30);
  // the door, with its own light, a step and a card on a string
  p.rect(door - 3, 32, DOOR + 6, 47, 13);
  p.rect(door, 34, DOOR, 44, 52);
  p.wash(door + 4, 38, DOOR - 8, 23, (x, y) => 0.9 - y * 0.008);
  p.rect(door + 4, 65, DOOR - 8, 9, 30);
  p.rect(door + 3, 62, 3, 2, 232);
  p.line(door + 15, 42, door + 9, 48, 84);
  p.line(door + 15, 42, door + 21, 48, 84);
  p.rect(door + 7, 48, 17, 8, 30);
  p.rect(door + 8, 49, 15, 6, 247);
  for (const x of [10, 13, 16, 19]) p.rect(door + x, 51, 2, 2, 52);
  // the awning, over the lot
  for (let x = 0; x < w; x += 1) {
    const light = Math.floor(x / 9) % 2 === 0;
    for (let y = 26; y < 33; y += 1) p.shade(x, y, (light ? 0.94 : 0.3) - (part === "night" ? 0.2 : 0) - (y - 26) * 0.03);
    const drop = [0, 2, 3, 3, 3, 3, 3, 2, 0][x % 9];
    for (let y = 33; y < 33 + drop; y += 1) p.shade(x, y, (light ? 0.76 : 0.16) - (part === "night" ? 0.16 : 0));
  }
  p.rect(0, 26, w, 1, 13);
  // the pavement
  p.wash(0, 79, w, h - 79, (x, y) => ground - y * 0.012);
  p.rect(0, 78, w, 1, 13);
  p.rect(door - 5, 77, DOOR + 10, 3, trim);
  p.outdoors(0, 0, w, h, true);
  p.outdoors(0, 26, w, 53, false);
  return p;
}

/** The living picture: `frame(target, n, …)` fills a Uint32Array with frame n. `look` is where the pointer is, in drawn pixels, or null; `bell` counts down after something is downloaded. */
export function createShop(size, part) {
  const { width: w, height: h, door, pane, cat } = size;
  const { pixels, open } = drawShop(size, part);
  const letters = signLetters(w);
  const base = Uint32Array.from(pixels, gray);
  const random = seeded(31);
  const drops = Array.from({ length: Math.round(w / 3.4) }, () => ({ x: Math.floor(random() * w), y: random() * h, speed: 2.6 + random() * 2, long: 2 + Math.floor(random() * 3) }));
  const drips = Array.from({ length: Math.round(w / 26) }, () => ({ x: Math.floor(random() * (w / 9)) * 9 + 4, at: random() * 46 }));
  const rain = gray(OUTSIDE[part].rain);
  return {
    width: w,
    height: h,
    frame(target, n, { still = false, look = null, bell = 0 } = {}) {
      target.set(base);
      const time = still ? 0 : n;
      const put = (x, y, value) => {
        const a = Math.round(x);
        const b = Math.round(y);
        if (a >= 0 && b >= 0 && a < w && b < h) target[b * w + a] = gray(value);
      };
      const box = (x, y, wide, tall, value) => {
        for (let j = 0; j < tall; j += 1) for (let i = 0; i < wide; i += 1) put(x + i, y + j, value);
      };
      // The light from the window and the door, lying on the wet pavement.
      for (let y = 81; y < h; y += 2) for (let x = pane.x - 2; x < door + DOOR; x += 1) {
        const under = x < pane.x + pane.width || x > door;
        if (under && (x + y * 7 + Math.floor(Math.sin(y * 1.7 + time * 0.12) * 2)) % 17 < 11 - (y - 81) * 1.2) put(x, y, y < 83 ? 163 : 122);
      }
      // The sign. Its letters come on one after another as the shop is reached, one has a loose wire,
      // the one under the pointer lifts, and a light runs along them when something is downloaded.
      letters.forEach(({ letter, x }, i) => {
        const on = still || (time > 5 + i * 2 && time !== 7 + i * 2 && !(i === 5 && [0, 1, 4].includes(time % 151)));
        const passing = !still && bell > 0 && Math.abs((26 - bell) / 2 - i) < 1;
        const lift = passing || (look && look.y < ROOF && Math.abs(look.x - x - LETTER.wide / 2) < LETTER.apart / 2) ? 1 : 0;
        for (const [a, c, wide, high] of LETTERS[letter]) box(x + a, LETTER.top + c - lift, wide, high, on ? 247 : 84);
      });
      if (still || time % 22 < 11) box(w - 13, 1, 1, 1, 247); // the mast's light
      // The lamps over the window, one of them swinging slightly.
      [0.2, 0.5, 0.8].forEach((at, index) => {
        const x = pane.x + pane.width * at + (still ? 0 : Math.sin(time * 0.06 + index * 2) * 0.8);
        box(x, 36, 1, 3, 84);
        box(x - 2, 39, 5, 1, 52);
        box(x - 3, 40, 7, 1, 52);
        box(x - 1, 41, 3, 1, 247);
      });
      // The bell over the door, and the card, which both move when something's bought in.
      const swing = bell > 0 && !still ? Math.sin(bell * 1.5) * Math.min(3, bell / 5) : 0;
      box(door + 15, 38, 1, 2, 30);
      box(door + 13 + swing, 40, 5, 2, 30);
      box(door + 12 + swing, 42, 7, 1, 30);
      put(door + 15 + swing * 1.4, 43, 30);
      // The cat. Its head follows the pointer, it blinks, and its tail keeps its own time.
      const [cx, cy] = [cat + 7, LEDGE - 14];
      const turn = look ? Math.max(-1, Math.min(1, (look.x - cx) / 34)) : still ? 0 : Math.sin(time * 0.035) * 0.9;
      const nod = look ? Math.max(-1, Math.min(1, (look.y - cy) / 26)) : 0;
      for (let j = 0; j < 11; j += 1) { const half = 3 + j * 0.32; box(cx - half, LEDGE - 11 + j, half * 2, 1, 30); }
      const flick = still ? 0 : Math.max(0, Math.sin(time * 0.11)) * 2.4;
      for (let i = 0; i < 9; i += 1) box(cx + 5 + i, LEDGE - 2 - (i > 5 ? (i - 5) * flick * 0.5 : 0), 2, 2, 30);
      const hx = Math.round(cx + turn * 1.6);
      const hy = Math.round(cy + nod);
      box(hx - 4, hy - 3, 9, 7, 30);
      box(hx - 3, hy - 4, 7, 9, 30);
      for (const side of [-1, 1]) { box(hx + side * 3 - (side < 0 ? 1 : 0), hy - 6, 2, 3, 30); put(hx + side * 4, hy - 7, 30); }
      const shut = !still && time % 47 < 2;
      for (const side of [-2, 2]) {
        const x = hx + side + Math.round(turn);
        if (shut) box(x - 1, hy, 2, 1, 122);
        else { box(x - 1, hy - 1, 2, 2, 247); put(x - (turn < 0 ? 1 : 0), hy + (nod > 0 ? 0 : -1), 13); }
      }
      put(hx + Math.round(turn), hy + 2, 163);
      // The weather: rain in front of the sign and the pavement, and drips off the awning.
      for (const { x, y, speed, long } of drops) {
        const top = Math.floor((y + time * speed) % h);
        for (let j = top; j < top + long && j < h; j += 1) if (open[j * w + x]) target[j * w + x] = rain;
      }
      if (still) return;
      for (const { x, at } of drips) {
        const fall = ((time * 1.4 + at * 3) % 138) - 90;
        if (fall < 0) continue;
        if (fall < 42) box(x, 36 + fall, 1, 2, 204);
        else for (const side of [-1, 1]) put(x + side * (fall - 41), 79 - (fall < 45 ? 1 : 0), 204);
      }
    },
  };
}
