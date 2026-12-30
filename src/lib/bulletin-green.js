// Bulletin's place: the village noticeboard, out on the green below the mast. A roof with its name cut into the beam, the
// valley on either side of it, papers on the cork, and a shelf under them with everything to press. No React.
import { spell } from "./home-lettering.js";
import { HEAD, beam, brushes, glow, hollow, opaque } from "./joinery.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { drawValley } from "./valley-view.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const NAME = [spell("Bulletin", 3), spell("Bulletin", 1)];
const EAVE = 17, POST = 9, FRAME = 6, GRASS = { morning: 0.3, day: 0.36, evening: 0.12, night: 0.05 };
export const CORK = { morning: 116, day: 128, evening: 96, night: 80 };

/** Where everything is, in drawn pixels. A wide green shows the valley on both sides of the board; a narrow one shows it under the roof. */
export function planGreen(W, H, near = false) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), h = Math.max(150, Math.ceil(H / scale));
  const wide = w >= 470, tall = h >= 270, top = HEAD + (tall ? EAVE : 5);
  const side = wide ? Math.round(Math.min(92, 20 + (w - 470) * 0.34)) : 4;
  const gap = wide ? (tall ? 9 : 2) : tall ? (near ? 3 : 34) : 0, foot = wide && tall ? 15 : tall ? 7 : 2, shelf = 27, rail = 24;
  const frame = { x: side, y: top + gap, w: w - side * 2, h: h - foot - shelf - top - gap };
  const cork = { x: frame.x + FRAME, y: frame.y + rail, w: frame.w - FRAME * 2, h: frame.h - rail - 3 };
  const seat = w >= 290 ? (wide ? { x: w - 114, y: 7, w: 108, h: 16 } : { x: w - 63, y: 7, w: 57, h: 16 }) : null;
  const search = wide ? { x: w - 114 - 138, y: 5, w: 128, h: 20 } : null;
  return {
    kind: wide ? "wide" : "narrow", scale, w, h, wide, tall, top, frame, cork, search, display: seat, ground: h - foot,
    rail: { x: frame.x + FRAME, y: frame.y + 1, w: frame.w - FRAME * 2, h: rail - 3 },
    shelf: { x: Math.max(0, frame.x - 5), y: frame.y + frame.h, w: Math.min(w, frame.w + 10), h: shelf },
    keys: { x: frame.x + (wide ? 4 : 1), y: frame.y + frame.h + 1, w: frame.w - (wide ? 8 : 2), h: 23 },
    lamps: wide && tall && side >= 40 ? [Math.round((side - 4) / 2), w - Math.round((side - 4) / 2) - 1] : [],
    docks: search && search.x - 210 > 150 ? { x: 206, y: 5, w: search.x - 214, h: 20 } : null,
  };
}
/** The same, stood closer: on a phone the sky gives its room to whatever is being made. */
export const planNear = (W, H) => planGreen(W, H, true);

/** Rows of shingles hanging past the beam, each with its foot rounded off, the row above lying over the one below. */
function shingles(p, w, y, tall, base) {
  const row = 7, wide = 11, long = 10, random = seeded(31), rows = Math.max(1, Math.round((tall - 3) / row));
  for (let r = rows - 1; r >= 0; r -= 1) for (let c = -1; c * wide < w; c += 1) {
    const x = c * wide + (r % 2 ? 5 : 0), from = y + r * row - 3, gray = base - r * 8 + Math.floor(random() * 5) * 6 - 12;
    for (let j = 0; j < long; j += 1) for (let i = 0; i < wide; i += 1) {
      const cut = j === long - 1 ? 3 : j === long - 2 ? 1 : 0;
      if (from + j < y || i < cut || i >= wide - cut) continue;
      const rim = i === cut || i === wide - 1 - cut || j === long - 1;
      p.set(x + i, from + j, rim ? 13 : gray + (i === cut + 1 ? 22 : 0) + ((i * 5 + c) % 4 === 0 ? -9 : 0) - (j < 5 ? 14 : 0));
    }
  }
}
function lantern(p, x, y, lit) {
  p.rect(x, y, 1, 9, 13); p.rect(x - 2, y + 9, 5, 1, 13); p.rect(x - 4, y + 10, 9, 2, 13); p.rect(x - 5, y + 12, 11, 1, 13);
  p.rect(x - 4, y + 13, 9, 12, 13); p.rect(x - 3, y + 13, 7, 11, lit ? 247 : 104); p.rect(x, y + 13, 1, 11, lit ? 204 : 60);
  if (lit) p.rect(x - 1, y + 17, 3, 5, 247); else { p.rect(x - 3, y + 14, 1, 6, 163); }
  p.rect(x - 5, y + 25, 11, 2, 13); p.rect(x - 3, y + 27, 7, 1, 13);
}

export function drawGreen(plan, part) {
  const { w, h, wide, tall, top, frame, cork, shelf, display, search, ground, lamps } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h);
  // The valley, seen past the board, and the grass it stands in.
  // On a wide green the mast stands clear of the board, to the right.
  const view = new PixelBuffer(wide ? Math.round((w - frame.x * 0.45) / 0.83) : w, wide ? h - top : Math.max(60, frame.y - top + 34)), beacon = drawValley(view, view.width, view.height, part);
  for (let y = 0; y < view.height && y + top < h; y += 1) for (let x = 0; x < w; x += 1) p.pixels[(y + top) * w + x] = view.pixels[y * view.width + x];
  const lawn = wide ? h - Math.round((h - top) * 0.2) : frame.y + 20, random = seeded(58), edge = (x) => lawn + Math.round(Math.sin(x * 0.04) * 3 + Math.sin(x * 0.11) * 1.5);
  for (let x = 0; x < w; x += 1) for (let y = edge(x); y < h; y += 1) p.shade(x, y, GRASS[part] + (y - lawn) * 0.0012);
  for (let i = 0; i < w * 1.6; i += 1) { const x = random() * w, y = edge(x) + random() * (h - lawn), long = 2 + random() * 4; for (let j = 0; j < long; j += 1) p.shade(x + (j > 2 ? 1 : 0), y - j, GRASS[part] + (random() > 0.5 ? 0.2 : -0.14)); }
  const blades = Array.from({ length: Math.round(w / 5) }, () => ({ x: random() * w, tall: 4 + random() * 6, turn: random() * 6.3 })).filter(({ x }) => wide && (x < frame.x - 8 || x > frame.x + frame.w + 8));
  if (dark) for (const x of lamps) glow(p, { x: Math.max(0, x - 46), y: top, w: 92, h: h - top }, x, top + 22, 62, 30);

  // Two posts, sunk in the ground, with the board hung between them.
  if (tall) for (const x of [frame.x - 3, frame.x + frame.w - POST + 3]) { p.rect(x - 1, top, POST + 2, ground - top + 3, 13); lay(p, x, top, POST, ground - top + 2, hour.wood - 16, 41 + (x & 7), { upright: true, strength: 0.9 }); tint(p, x, top, 1, ground - top + 2, 34); tint(p, x + POST - 1, top, 1, ground - top + 2, -40); for (let i = -2; i < POST + 3; i += 2) p.rect(x + i, ground - 2 - (i & 3), 1, 6, dark ? 13 : 52); }
  p.rect(frame.x - 1, frame.y - 1, frame.w + 2, frame.h + 1, 13);
  lay(p, frame.x, frame.y, frame.w, cork.y - frame.y, hour.back - (dark ? 12 : 0), 211, { knots: Math.max(1, Math.round(frame.w / 190)), strength: 0.8 });
  for (const [x, seed] of [[frame.x, 214], [frame.x + frame.w - FRAME, 217]]) lay(p, x, cork.y, FRAME, frame.h - (cork.y - frame.y), hour.back - 10, seed, { upright: true });
  tint(p, frame.x, frame.y, frame.w, 1, 46); tint(p, frame.x, frame.y, 1, frame.h, 26); tint(p, frame.x + frame.w - 1, frame.y, 1, frame.h, -44);
  if (wide) for (const x of [frame.x + 1, frame.x + frame.w - 5]) peg(p, x, frame.y + 9);
  hollow(p, cork.x, cork.y, cork.w, cork.h, CORK[part], hour);

  // The shelf: a thick board on brackets, with the keys let into its face.
  if (tall) for (let i = 0; i < 4; i += 1) tint(p, shelf.x + 2, shelf.y + shelf.h + i, shelf.w - 4, 1, -56 + i * 13);
  p.rect(shelf.x, shelf.y - 1, shelf.w, shelf.h + 1, 13);
  lay(p, shelf.x + 1, shelf.y, shelf.w - 2, shelf.h - 1, hour.lip - (dark ? 14 : 4), 223, { strength: 0.8 });
  tint(p, shelf.x + 1, shelf.y, shelf.w - 2, 1, 44); tint(p, shelf.x + 1, shelf.y + shelf.h - 3, shelf.w - 2, 2, -60);

  // The roof over it all.
  shingles(p, w, HEAD, top - HEAD, dark ? 62 : 92);
  for (let i = 0; i < 6; i += 1) for (let x = 0; x < w; x += 1) { const at = (top + i) * w + x; if (p.pixels[at] > 13) p.pixels[at] = Math.max(13, p.pixels[at] - 54 + i * 9); }
  const { back, title } = beam(p, w, hour, !wide, 0, NAME);
  for (const seat of [display, search]) if (seat) hollow(p, seat.x, seat.y, seat.w, seat.h, 23, hour);
  for (const x of lamps) lantern(p, x, top - 1, dark);

  const base = Uint32Array.from(p.pixels, opaque), light = { x: beacon.x, y: beacon.y + top }, seen = (x) => (wide ? x < frame.x - 6 || x > frame.x + frame.w + 6 : true) && light.y < (wide ? lawn : frame.y - 2) && light.y > top + 2;
  return {
    width: w, height: h, back, title, display, open: p.open, pixels: p,
    /** The mast's light, grass in the wind, and at night a moth at each lantern. */
    frame(target, n) {
      target.set(base);
      const { put } = brushes(target, w, h);
      if (n % 24 < 12 && seen(light.x)) for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) put(light.x + a, light.y + b, 247);
      for (const { x, tall: long, turn } of blades) { const lean = Math.sin(n * 0.09 + turn) * 2; for (let j = 0; j < long; j += 1) put(x + (lean * j) / long, h - 1 - j, dark ? 36 : 60); }
      if (dark) lamps.forEach((x, i) => { const t = n * 0.16 + i * 2.6, a = x + Math.sin(t) * 11 + Math.sin(t * 2.7) * 3, b = top + 19 + Math.cos(t * 1.3) * 9; put(a, b, 232); put(a + (n % 2 ? 1 : 2), b - 1, 204); put(a - (n % 2 ? 1 : 2), b - 1, 204); });
    },
  };
}

/** A square of cork, to repeat. */
export function drawCork(part, size = 96) {
  const p = new PixelBuffer(size, size), random = seeded(19), base = CORK[part];
  p.pixels.fill(base);
  for (let i = 0; i < size * size * 0.2; i += 1) {
    const x = Math.floor(random() * size), y = Math.floor(random() * size), long = 1 + Math.floor(random() * 3), by = [-22, -12, -8, 10, 16][Math.floor(random() * 5)];
    for (let j = 0; j < long; j += 1) { const at = ((y + (j > 1 ? 1 : 0)) % size) * size + ((x + j) % size); p.pixels[at] = base + by; }
  }
  for (let i = 0; i < 16; i += 1) { const x = Math.floor(random() * size), y = Math.floor(random() * size); p.pixels[y * size + x] = 22; p.pixels[((y + 1) % size) * size + x] = base + 30; } // holes other pins have left
  return p;
}

/** Where each paper hangs: always in the shortest column, so the newest stay nearest the top and the order still reads. */
export function hang(heights, columns, gap) {
  const ends = Array(columns).fill(0);
  const spots = heights.map((height) => {
    let column = 0;
    ends.forEach((end, i) => { if (end < ends[column] - 24) column = i; });
    const spot = { column, top: ends[column] };
    ends[column] += height + gap;
    return spot;
  });
  return { spots, height: Math.max(0, ...ends) - (heights.length ? gap : 0) };
}
