// The valley outside Sparetime's window: sky, hills, the town, and the Alder Street
// mast that also stands outside the Signal Room. Drawn from a fixed seed, so it is
// always the same place in a different light. No React.
import { seeded, toneOf } from "./pixel-buffer.js";

export const LIGHT = {
  morning: { top: 0.52, horizon: 0.95, hills: [0.74, 0.5, 0.26], lit: 0.12, rain: 107, cloud: 0.86, town: 0.36, mast: 30, tree: 13 },
  day: { top: 0.74, horizon: 0.97, hills: [0.66, 0.4, 0.18], lit: 0, rain: 102, cloud: 0.99, town: 0.26, mast: 30, tree: 30 },
  evening: { top: 0.2, horizon: 0.8, hills: [0.36, 0.2, 0.07], lit: 0.55, rain: 230, cloud: 0.5, town: 0.11, mast: 13, tree: 13 },
  night: { top: 0.02, horizon: 0.24, hills: [0.15, 0.08, 0.02], lit: 0.4, rain: 158, cloud: 0.13, town: 0.05, mast: 84, tree: 13 },
};
const SUN = { morning: { x: 0.24, y: 0.4, r: 10 }, evening: { x: 0.3, y: 0.53, r: 17 } };

function drawSky(p, w, h, part, k, random) {
  const { top, horizon, cloud } = LIGHT[part];
  const fade = (y) => top + (horizon - top) * Math.min(1, y / (h * 0.66)) ** 1.25;
  const sun = SUN[part];
  if (sun) {
    const sx = Math.round(w * sun.x);
    const sy = Math.round(h * sun.y);
    const r = Math.round(sun.r * k);
    p.wash(0, 0, w, h, (x, y) => fade(y) + Math.max(0, 0.3 - (Math.hypot(x - sx, y - sy) / (r * 6)) * 0.3));
    p.disc(sx, sy, r, 247);
  } else {
    p.wash(0, 0, w, h, (x, y) => fade(y));
  }
  if (part === "night") {
    for (let i = 0; i < (w * h) / 520; i += 1) p.set(random() * w, random() * h * 0.5, random() > 0.7 ? 247 : 163);
  }
  for (let i = 0; i < 7; i += 1) {
    const reach = (26 + random() * 58) * k;
    const cx = random() * w;
    const cy = h * (0.08 + random() * 0.36);
    for (let y = 0; y < Math.max(2, 5 * k); y += 1) {
      for (let x = -reach; x < reach; x += 1) {
        const edge = Math.abs(x) / reach + (Math.abs(y - 2 * k) * 0.17) / k;
        if (edge < 0.85 + Math.sin(x * 0.4 + i) * 0.1 && cy + y < h) p.shade(cx + x, cy + y, cloud);
      }
    }
  }
  if (part === "night") {
    const mx = Math.round(w * 0.72);
    const my = Math.round(h * 0.19);
    const r = Math.round(10 * k);
    for (let y = -r; y <= r; y += 1) {
      for (let x = -r; x <= r; x += 1) {
        if (x * x + y * y <= r * r && (x + r * 0.55) ** 2 + (y + r * 0.2) ** 2 > r * r * 0.8) p.set(mx + x, my + y, 247);
      }
    }
  }
}

// The three ridges, far to near: the height of the land at x.
const ridges = (w, h) => [
  (u) => 0.62 + Math.sin(u * 1.1 + 0.6) * 0.045 + Math.sin(u * 2.7 + 2) * 0.015,
  (u) => 0.7 + Math.sin(u * 0.9 + 2.4) * 0.05 + Math.sin(u * 3.1) * 0.012,
  (u) => 0.83 + Math.sin(u * 0.8 + 4.4) * 0.04 + Math.sin(u * 4 + 1) * 0.008,
].map((shape) => (x) => h * shape((x / w) * 6.28));

/** Returns where the light on top of the mast blinks. */
function drawMast(p, w, h, k, gray, ground) {
  const x = Math.round(w * 0.83);
  const foot = Math.round(ground(x));
  const tall = Math.round(h * 0.4);
  const top = foot - tall;
  const spread = Math.max(3, 8 * k);
  p.line(x, top, x - spread, foot + 2, gray);
  p.line(x, top, x + spread, foot + 2, gray);
  for (let y = 6; y < tall; y += Math.max(4, 8 * k)) {
    const here = (y / tall) * spread;
    const below = Math.min(1, (y + 6 * k) / tall) * spread;
    p.line(x - here, top + y, x + below, top + y + 6 * k, gray);
    p.line(x + here, top + y, x - below, top + y + 6 * k, gray);
  }
  p.line(x, top - 6 * k, x, top, gray);
  return { x, y: Math.round(top - 6 * k), size: k > 0.7 ? 1 : 0 };
}

function drawTown(p, w, k, part, ground, random) {
  const { town, lit } = LIGHT[part];
  const pane = Math.max(2, Math.round(4 * k));
  for (let x = w * 0.07; x < w * 0.68; ) {
    const wide = Math.round((7 + random() * 11) * k);
    const tall = Math.round((9 + random() * 20) * k);
    const foot = Math.round(ground(Math.min(w - 1, x + wide / 2)) + 3 * k);
    const light = town + random() * 0.08;
    p.wash(x, foot - tall, wide, tall + 4 * k, light);
    if (random() > 0.45) for (let q = 0; q < wide / 2; q += 1) p.wash(x + q, foot - tall - Math.round(q * 0.7), wide - q * 2, 1, light);
    else p.rect(x + 2, foot - tall - 3 * k, Math.max(1, 2 * k), 3 * k, toneOf(light));
    for (let y = foot - tall + pane; y < foot - pane / 2; y += pane + 1) {
      for (let a = x + pane / 2; a < x + wide - pane / 2; a += pane) {
        const on = random() < lit;
        const dark = { morning: 84, day: 163 }[part];
        if (on || dark) p.rect(a, y, Math.max(1, Math.round(1.6 * k)), Math.max(1, Math.round(2 * k)), on ? 247 : dark);
      }
    }
    x += Math.max(2, wide) + (random() > 0.72 ? 9 * k : random() * 2);
  }
}

function drawTrees(p, w, k, gray, ground, random) {
  for (let i = 0; i < w / 13; i += 1) {
    const x = random() * w;
    const foot = ground(x) + 2;
    const tall = (8 + random() * 15) * k;
    for (let j = 0; j < tall; j += 1) {
      const half = Math.round(j * 0.3 * (1 - (j % 4) * 0.09));
      for (let c = -half; c <= half; c += 1) p.set(x + c, foot - tall + j, gray);
    }
    p.rect(x, foot, 1, 3, gray);
  }
}

/** Draws the valley over the top `w` by `h` of the picture. Returns the mast light. */
export function drawValley(p, w, h, part) {
  const random = seeded(77);
  const k = Math.max(0.45, h / 190);
  const { hills, mast, tree } = LIGHT[part];
  const [far, middle, near] = ridges(w, h);
  const land = (ground, light, haze) => {
    for (let x = 0; x < w; x += 1) {
      const top = ground(x);
      for (let y = Math.round(top); y < h; y += 1) p.shade(x, y, light + Math.max(0, (y - top) / h) * haze);
    }
  };
  drawSky(p, w, h, part, k, random);
  land(far, hills[0], 0.22);
  const beacon = drawMast(p, w, h, k, mast, far);
  land(middle, hills[1], 0.22);
  drawTown(p, w, k, part, middle, random);
  land(near, hills[2], 0);
  drawTrees(p, w, k, tree, near, random);
  p.outdoors(0, 0, w, h, true);
  return beacon;
}
