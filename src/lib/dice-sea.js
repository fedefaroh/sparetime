// The sea off the Point, seen from the lookout: a lighthouse in the middle where the 7 is, three buoys to each side of it,
// and the boats that are waiting, coming home, or gone in the fog. No React.
import { whatHappens } from "./dice-point.js";
import { opaque } from "./joinery.js";
import { PixelBuffer, seeded, toneOf } from "./pixel-buffer.js";
import { LIGHT } from "./valley-view.js";

export const LANES = [4, 5, 6, 7, 8, 9, 10];
export const PASSING = 1700; // ms the last throw takes to play out
const WATER = { morning: 0.6, day: 0.55, evening: 0.3, night: 0.13 };

/** A picture of the sea `w` by `h`. `paint(target, { out, dice, last }, since, t)`: `since` is the ms since the last throw landed, or null when it's all over, and `t` the tenths of a second gone by. */
export function createSea(w, h, part) {
  const { top, horizon, hills } = LIGHT[part], shore = Math.round(h * (h < 60 ? 0.5 : 0.46)), base = new PixelBuffer(w, h), p = new PixelBuffer(w, h), random = seeded(41), dark = part === "night" || part === "evening";
  const k = Math.max(0.45, Math.min(1.25, (shore - 13) / 25)), laneX = (number) => Math.round(((LANES.indexOf(number) + 0.5) * w) / LANES.length), cx = laneX(7), lane = shore + Math.round((h - shore) * 0.6), lampY = shore - Math.round(25 * k);
  base.wash(0, 0, w, shore, (x, y) => top + (horizon - top) * (y / shore) ** 1.2);
  if (part === "night") for (let i = 0; i < w / 9; i += 1) base.set(random() * w, random() * shore * 0.7, i % 3 ? 163 : 247);
  for (let x = 0; x < w; x += 1) { const up = Math.round(Math.abs(Math.sin(x / 47 + 1)) * 6 * k + 1); for (let y = shore - up; y < shore; y += 1) base.shade(x, y, hills[0] * 0.8); }
  base.wash(0, shore, w, h - shore, (x, y) => WATER[part] - (y / (h - shore)) * 0.12); base.rect(0, shore, w, 1, toneOf(hills[1]));
  // The headland, and its light.
  for (let y = 0; y < h * 0.28; y += 1) { const half = Math.round(10 * k + y * 1.3 + Math.sin(y * 1.7) * 1.5); for (let x = -half; x <= half; x += 1) base.shade(cx + x, shore - 3 + y, hills[2] + (y < 2 ? 0.2 : 0) + ((x * 7 + y * 3) % 5 === 0 ? 0.08 : 0)); }
  const tall = shore - 3 - lampY;
  for (let y = 0; y < tall; y += 1) { const half = Math.round((3.2 + (y / tall) * 1.8) * k), band = Math.floor((y / tall) * 5) % 2 === 1; for (let x = -half; x <= half; x += 1) base.set(cx + x, lampY + y, x === -half || x === half ? 13 : band ? 52 : x > half * 0.4 ? 163 : 232); }
  base.rect(cx - Math.round(5 * k), lampY - 1, Math.round(10 * k) + 1, 1, 13); base.rect(cx - Math.round(3 * k), lampY - 8, Math.round(6 * k) + 1, 2, 13); base.rect(cx, lampY - 10, 1, 2, 13);

  const boat = (x, y, t, lit = true) => {
    const at = Math.round(y + Math.sin(t / 5 + x)), s = (n) => Math.round(n * k), hull = dark ? 163 : 13;
    for (let i = 0; i < s(5); i += 1) p.rect(x - s(10) + i, at + i, s(20) - i * 2 + 1, 1, i === 1 ? (dark ? 247 : 204) : hull);
    p.rect(x + s(2), at - s(5), s(6), s(5), 13); p.rect(x + s(3), at - s(4), s(3), s(2), lit ? 247 : 84);
    p.line(x - s(3), at - s(15), x - s(3), at, 13); for (let i = 0; i < s(11); i += 1) p.rect(x - s(4) - Math.round(i * 0.55), at - s(13) + i, Math.round(i * 0.55) + 1, 1, i === s(11) - 1 ? 13 : 232);
    p.rect(x - s(9), at + s(5) + 1, s(16), 1, dark ? 84 : 232);
  };
  const buoy = (x, y, t) => { const at = Math.round(y + Math.sin(t / 6 + x)); p.rect(x - 2, at, 5, 2, 13); p.rect(x, at - 6, 1, 6, 13); p.rect(x - 1, at - 8, 3, 3, dark ? 204 : 30); };
  const veil = (y, tall, much) => p.wash(0, y, w, tall, (a, b) => { const was = p.pixels[(y + b) * w + a] / 255; return was + (0.86 - was) * Math.max(0, Math.min(1, much + Math.sin(a * 0.06 + b * 0.4) * 0.12)); });
  return {
    lane, laneX,
    paint(target, { out, dice, last }, since, t) {
      const playing = Boolean(last && dice && since !== null && since < PASSING), told = playing ? whatHappens(last, dice) : null, share = playing ? since / PASSING : 1, lamp = out.length > 0 || Boolean(playing && last.out.length);
      p.pixels.set(base.pixels);
      for (let i = 0; i < w / 7; i += 1) { const row = i % 6, x = (((i * 61 + Math.floor(t / 4) * (row % 2 ? 1 : -1)) % w) + w) % w; p.rect(x, shore + 3 + Math.round((row * (h - shore - 4)) / 6), 4 + (i % 4) * 2, 1, toneOf(WATER[part] + (i % 3 ? 0.18 : -0.14))); }
      if (lamp) { // the beam, turning from one side to the other
        const turn = Math.sin(t / 14), reach = Math.round(Math.abs(turn) * w * 0.4);
        for (let d = 4; d < reach; d += 1) for (let j = -Math.round(d / 11); j <= Math.round(d / 11); j += 1) { const x = cx + d * Math.sign(turn), y = lampY - 4 + j; if ((x + y * 2) % (dark ? 2 : 3) === 0) p.set(x, y, 247); }
      }
      p.rect(cx - Math.round(2 * k), lampY - 6, Math.round(4 * k) + 1, 5, lamp ? 247 : 84);
      for (const number of LANES) if (number !== 7) buoy(laneX(number) + Math.round(15 * k), lane - 1, t);
      const arriving = told?.fate === "waits" ? told.sum : null;
      for (const number of out) if (number !== arriving) boat(laneX(number), lane, t);
      if (!told) { for (let i = 0; i < w * h; i += 1) target[i] = opaque(p.pixels[i]); return; }
      const low = Math.min(h - 9, lane + 9);
      if (arriving) boat(Math.round(cx + (laneX(arriving) - cx) * Math.min(1, share * 1.4)), low + (lane - low) * share, t);
      if (told.home) boat(Math.round(laneX(told.home) + (cx - laneX(told.home)) * share), lane + (low - lane) * share, t);
      if (told.fate === "straight") boat(Math.round(cx + w * 0.22 * (1 - share)), low, t);
      if (told.fate === "lost") boat(Math.round(cx + 14 + w * 0.2 * share), low + share * 14, t, false);
      if (told.fog) {
        for (const number of last.out) if (told.saved || share < 0.6) boat(Math.round(laneX(number) + (told.saved ? (cx - laneX(number)) * share : 0)), lane, t);
        if (told.saved) p.disc(cx + 16, Math.max(4, Math.round(lampY - 4 - share * 6)), 2 + Math.round(share * 2), 247);
        veil(shore - 5, h - shore + 5, Math.sin(Math.min(1, share * 1.05) * Math.PI) * (told.saved ? 0.55 : 0.9));
      }
      for (let i = 0; i < w * h; i += 1) target[i] = opaque(p.pixels[i]);
    },
  };
}
