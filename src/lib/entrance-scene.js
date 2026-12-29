// The entrance: Sparetime's window from the outside, misted over, with the name written in the mist
// in it. What it's set in, and what stands before it, is entrance-machine.js. No React.
import { LETTERING_SHAPE, isWritten } from "./entrance-lettering.js";
import { createGlass } from "./misted-glass.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { LIGHT, drawValley } from "./valley-view.js";
import { barOf } from "./entrance-machine.js";
import { CLOSE, WORDMARK } from "./home-lettering.js";
import { HOUR, lay, peg, tint } from "./wood.js";

export const WEATHER_MS = 110;
const MIST = { morning: 226, day: 236, evening: 170, night: 138 };

/** The bars of the window, in the same wood as what it's set in: one wide pane above for the name, and two below. */
function drawBars(p, w, h, small, part) {
  const hour = HOUR[part];
  const bar = barOf(small);
  const cy = Math.round(h * (small ? 0.47 : 0.55));
  const cx = Math.round((w - bar) / 2);
  p.rect(0, cy - 1, w, bar + 3, 13);
  p.rect(cx - 1, cy, bar + 2, h - cy, 13);
  lay(p, cx, cy + bar, bar, h - cy - bar, hour.wood - 10, 35, { upright: true });
  tint(p, cx, cy + bar, 1, h, 44); tint(p, cx + bar - 1, cy + bar, 1, h, -56);
  lay(p, 0, cy, w, bar, hour.wood - 4, 33);
  tint(p, 0, cy, w, 1, 48); tint(p, 0, cy + bar - 1, w, 1, -60);
  tint(p, cx, cy + bar, bar, 2, -44); // where one bar meets the other
  if (!small) { peg(p, cx + 2, cy + 2); }
  p.outdoors(0, cy - 1, w, bar + 3, false);
  p.outdoors(cx - 1, cy, bar + 2, h - cy, false);
  // The pane sits back from the wood: shade along its top and its left.
  for (const [x, y, a, b] of [[0, 0, w, cy - 1], [0, cy + bar + 2, cx - 1, h], [cx + bar + 1, cy + bar + 2, w - cx - bar - 1, h]]) { p.rect(x, y, a, 1, 30); p.rect(x, y, 1, Math.min(b, h - y), 30); }
  return { edge: 0, cy };
}

/** Where the name goes in the upper pane, and which pixels it covers. */
function writeName(w, h, edge, cy, small) {
  // A narrow window has the letters cut into home's beam, drawn for that size, so each keeps its shape.
  const drawn = small && w < 230 ? [WORDMARK, CLOSE].find(({ wide }) => wide + 8 <= w) : null;
  if (drawn) {
    const mark = new Uint8Array(w * h);
    const [left, top] = [Math.round((w - drawn.wide) / 2), Math.round((cy - drawn.base) / 2)];
    for (const [x, y] of drawn.pixels) mark[(top + y) * w + left + x] = 1;
    return { mark, left, wide: drawn.wide, bottom: top + drawn.base };
  }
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
 * The living window. `glass` can be wiped; `weather(n)` sets out moment n of the rain and the
 * mast light (without n they stand still); `underline(from, to)` is a stretch, from 0 to 1, of the
 * line that shows the glass can be drawn on.
 */
export function createEntranceWindow({ width: w, height: h, small }, part) {
  const p = new PixelBuffer(w, h);
  const beacon = drawValley(p, w, h, part);
  const { edge, cy } = drawBars(p, w, h, small, part);

  const glass = createGlass({ width: w, height: h, gray: p.pixels, open: p.open, mist: MIST[part], reach: small ? 10 : 16 });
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
  };
  weather();

  const place = (t) => {
    const eased = t * t * (3 - 2 * t);
    return [name.left + name.wide * (0.04 + eased * 0.92), name.bottom + 14 + Math.sin(eased * 6.28) * 3];
  };
  return { glass, weather, underline: (from, to) => glass.wipe(...place(from), ...place(to), { size: small ? 5 : 7 }) };
}
