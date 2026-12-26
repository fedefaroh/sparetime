// The entrance: Sparetime's window from the outside, misted over, with the name written in the mist
// and the things on the sill standing in front of the glass. No React.
import { LETTERING_SHAPE, isWritten } from "./entrance-lettering.js";
import { drawMug, drawPlant, drawRadio } from "./home-scene.js";
import { createGlass } from "./misted-glass.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { LIGHT, drawValley } from "./valley-view.js";

export const WEATHER_MS = 110;
const MIST = { morning: 226, day: 236, evening: 170, night: 138 };
const SILL = 4;

/** How the window fits a space, in CSS pixels: `scale` is the size of one drawn pixel. */
export function entranceSize(width, height) {
  const small = width < 620;
  const scale = small || height < 420 ? 2 : width >= 1700 ? 4 : 3;
  return { small, scale, width: Math.max(120, Math.ceil(width / scale)), height: Math.max(80, Math.ceil(height / scale)) };
}

function drawWindow(p, w, sill, small, part) {
  const wood = part === "day" || part === "morning" ? 52 : 30;
  const shine = { night: 52, evening: 84 }[part] ?? 122;
  const edge = small ? 4 : 6;
  const bar = small ? 3 : 5;
  // One wide pane above for the name, and two below.
  const cy = Math.round(sill * (small ? 0.47 : 0.55));
  const cx = Math.round(w / 2 - bar / 2);
  for (const [x, y, a, b] of [[0, 0, w, edge], [0, 0, edge, sill], [w - edge, 0, edge, sill], [0, cy, w, bar], [cx, cy, bar, sill - cy]]) {
    p.rect(x, y, a, b, wood);
    p.outdoors(x, y, a, b, false);
  }
  const low = sill - cy - bar;
  for (const [x, y, a, b] of [[edge, edge, w - 2 * edge, cy - edge], [edge, cy + bar, cx - edge, low], [cx + bar, cy + bar, w - edge - cx - bar, low]]) {
    p.rect(x, y, a, 1, 13);
    p.rect(x, y, 1, b, 13);
    p.rect(x + a - 1, y, 1, b, shine);
    p.rect(x, y + b - 1, a, 1, shine);
  }
  p.rect(0, sill, w, SILL, 84);
  p.rect(0, sill, w, 1, 163);
  p.outdoors(0, sill, w, SILL, false);
  return { edge, cy };
}

/** Where the name goes in the upper pane, and which pixels it covers. */
function writeName(w, h, edge, cy, small) {
  const wide = Math.min(w * (small ? 0.88 : 0.8), (cy - edge) * 4.6);
  const tall = wide * LETTERING_SHAPE;
  const left = Math.round((w - wide) / 2);
  const top = Math.round(edge + (cy - edge) / 2 - tall * 0.42);
  const mark = new Uint8Array(w * h);
  for (let y = 0; y < tall; y += 1) {
    for (let x = 0; x < wide; x += 1) if (isWritten(Math.min(0.9999, (x + 0.5) / wide), Math.min(0.9999, (y + 0.5) / tall))) mark[(top + y) * w + left + x] = 1;
  }
  return { mark, left, wide, bottom: top + Math.round(tall) };
}

/**
 * The living window. `glass` can be wiped; `weather(n)` sets out moment n of the rain, the mast light
 * and the steam (without n they stand still); `underline(from, to)` is a stretch, from 0 to 1, of the
 * line that shows the glass can be drawn on.
 */
export function createEntranceWindow({ width: w, height: h, small }, part) {
  const p = new PixelBuffer(w, h);
  const sill = h - SILL;
  const night = part === "night";
  const bright = part === "day" || part === "morning";
  const beacon = drawValley(p, w, sill, part);
  const { edge, cy } = drawWindow(p, w, sill, small, part);
  const behind = p.pixels.slice();
  let steam;
  if (small) steam = drawMug(p, w - 30, sill, 204);
  else {
    drawPlant(p, w - 66, sill, night ? 84 : 30, night ? 52 : 13);
    steam = drawMug(p, w - 98, sill, bright ? 247 : 163);
    drawRadio(p, 34, sill, night ? 84 : 13, night ? 30 : 84, night ? 122 : 204);
  }
  behind.forEach((gray, i) => {
    if (gray !== p.pixels[i]) p.open[i] = 0;
  });

  const glass = createGlass({ width: w, height: h, gray: p.pixels, open: p.open, mist: MIST[part], reach: small ? 10 : 12 });
  const name = writeName(w, h, edge, cy, small);
  glass.write(name.mark);

  const random = seeded(9);
  const drops = Array.from({ length: Math.round((w * h) / 420) }, () => ({ x: (random() * w) | 0, y: random() * h, speed: 2.4 + random() * 2.2, long: 2 + ((random() * 3) | 0) }));

  const weather = (n = null) => {
    const { live } = glass;
    const time = n ?? 0;
    live.set(p.pixels);
    for (const { x, y, speed, long } of drops) {
      const top = (y + time * speed) % h | 0;
      for (let j = top; j < top + long && j < h; j += 1) if (p.open[j * w + x]) live[j * w + x] = LIGHT[part].rain;
    }
    if (n === null || n % 24 < 12) {
      for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) if (p.open[(beacon.y + b) * w + beacon.x + a]) live[(beacon.y + b) * w + beacon.x + a] = 247;
    }
    for (let j = 0; j < 9; j += 1) {
      if ((j + (time >> 2)) % 3) live[(steam.y - j) * w + Math.round(steam.x + Math.sin((j + time * 0.35) * 0.8) * 1.6)] = bright ? 232 : 122;
    }
  };
  weather();

  const place = (t) => {
    const eased = t * t * (3 - 2 * t);
    return [name.left + name.wide * (0.04 + eased * 0.92), name.bottom + 14 + Math.sin(eased * 6.28) * 3];
  };
  return { glass, weather, underline: (from, to) => glass.wipe(...place(from), ...place(to), { size: 5 }) };
}
