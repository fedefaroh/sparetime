// The things you'd know a road by: a chapel, a phone box, a lighthouse, a hangar, the mast, the sheep. Each stands on [x, y] at `s` pixels to a metre. No React.
import { drawMast } from "./night-drive-mountain.js";
import { drawSprite, plant } from "./night-drive-scenery.js";

const speck = (x, y = 0) => {
  const h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263, 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** A wall of rough stone from [x, y], lit from the left. Close to, you can see each one. */
const stonework = (x, y, s, tone) => (cx, cy) => {
  if (s < 6) return tone;
  const [u, v] = [(cx - x) / s, (y - cy) / s];
  const row = Math.floor(v / 0.34);
  const block = u / 0.62 + (row % 2) * 0.5 + 40;
  return tone * (v / 0.34 - row < 0.14 || block - Math.floor(block) < 0.09 ? 0.66 : 0.82 + speck(Math.floor(block), row) * 0.4);
};
const tiles = (y, s, tone) => (cx, cy) => (s < 5 ? tone : tone * ((((y - cy) / s) % 0.32) < 0.09 ? 0.6 : 0.85 + speck((cx / s) * 3, (cy - y) / s / 0.32) * 0.35));
const planks = (x, s, tone) => (cx) => (s < 5 ? tone : tone * ((((cx - x) / s + 40) % 0.42) < 0.07 ? 0.55 : 0.85 + speck(((cx - x) / s + 40) / 0.42, 7) * 0.3));
/** A window with four panes and somebody up. */
const lit = (p, x, y, w, h, s, floor, tone = 0.95) => {
  p.rect(x - 0.09 * s, y - 0.09 * s, w + 0.18 * s, h + 0.18 * s, 0.4, floor);
  p.rect(x, y, w, h, tone, floor);
  if (s < 5) return;
  p.rect(x + w / 2 - 0.03 * s, y, Math.max(1, 0.06 * s), h, 0.2, floor);
  p.rect(x, y + h * 0.45, w, Math.max(1, 0.06 * s), 0.2, floor);
};
/** A stone that has stood in the rain for four thousand years: lit along one side, cracked, with lichen on it. */
const weathered = (x, y, s, tone) => (cx, cy) => {
  const [u, v] = [(cx - x) / s, (y - cy) / s];
  const side = u < -0.45 ? 1.9 : u < 0.2 ? 1.25 : 0.75;
  if (s < 6) return tone * side;
  const crack = Math.abs(u - 0.15 - Math.sin(v * 2.3) * 0.16) < 0.03 ? 0.5 : 1;
  return tone * side * crack * (0.86 + speck(u * 18 + 90, v * 18) * 0.28) * (1 + 0.22 * Math.sin(u * 5 + Math.sin(v * 3) * 2) * Math.sin(v * 4.1));
};
/** Whatever grows round it. */
const grown = (p, kind, n, x, y, tall, tone, floor) => drawSprite(p, plant(kind, n), x, y, tall, Math.min(1, tone * 1.7), 0, 0, floor, n % 2 === 1);

const DRAWN = {
  chapel(p, x, y, s, tone, floor) {
    grown(p, "conifer", 3, x - 6.4 * s, y, 7 * s, tone * 0.7, floor);
    const roof = tiles(y, s, tone * 0.45);
    p.shape([[x - 1 * s, y - 3.6 * s], [x + 0.4 * s, y - 7 * s], [x + 9 * s, y - 7 * s], [x + 10.2 * s, y - 3.6 * s]], roof, floor);
    p.rect(x - 0.6 * s, y - 3.7 * s, 10.2 * s, 3.7 * s, stonework(x, y, s, tone), floor);
    p.glow(x + 5 * s, y - 2 * s, Math.min(80, 5 * s), 0.12, floor);
    for (const at of [1.6, 4, 6.4, 8.4]) {
      // Pointed windows, with the light through coloured glass.
      const [wx, top] = [x + at * s, y - 2.9 * s];
      p.shape([[wx - 0.5 * s, y - 0.9 * s], [wx - 0.5 * s, top + 0.3 * s], [wx, top - 0.45 * s], [wx + 0.5 * s, top + 0.3 * s], [wx + 0.5 * s, y - 0.9 * s]], tone * 1.5, floor);
      p.shape([[wx - 0.36 * s, y - s], [wx - 0.36 * s, top + 0.35 * s], [wx, top - 0.22 * s], [wx + 0.36 * s, top + 0.35 * s], [wx + 0.36 * s, y - s]], (cx, cy) => (s > 5 && (Math.abs(cx - wx) < 0.05 * s || (((y - cy) / s) % 0.5) < 0.07) ? 0.15 : 0.72 + speck(((cx - x) / s) * 3.5, ((y - cy) / s) * 2) * 0.28), floor);
    }
    p.rect(x - 3.6 * s, y - 8.4 * s, 3.4 * s, 8.4 * s, stonework(x, y, s, tone * 1.2), floor);
    p.shape([[x - 3.9 * s, y - 8.4 * s], [x - 1.9 * s, y - 14 * s], [x + 0.1 * s, y - 8.4 * s]], roof, floor);
    p.rect(x - 1.96 * s, y - 15.4 * s, Math.max(1, 0.13 * s), 1.5 * s, tone, floor);
    p.rect(x - 2.3 * s, y - 15 * s, Math.max(1, 0.8 * s), Math.max(1, 0.13 * s), tone, floor);
    p.rect(x - 2.5 * s, y - 7.6 * s, 1.2 * s, 1.5 * s, 0.04, floor);
    p.shape([[x - 2.7 * s, y], [x - 2.7 * s, y - 2 * s], [x - 1.9 * s, y - 2.8 * s], [x - 1.1 * s, y - 2 * s], [x - 1.1 * s, y]], planks(x, s, 0.1 + tone * 0.2), floor);
    p.glow(x - 1.9 * s, y - 3.2 * s, Math.min(50, 1.8 * s), 0.4, floor);
    p.rect(x - 2 * s, y - 3.3 * s, Math.max(1, 0.2 * s), Math.max(1, 0.26 * s), 1, floor);
    for (const [at, high] of [[-7.4, 0.9], [-5, 1.1], [2.6, 0.8], [5.2, 1.05], [7.6, 0.85], [11.6, 1]]) {
      p.rect(x + at * s, y + 0.5 * s - high * s, 0.6 * s, high * s, tone * 1.35, floor);
      p.disc(x + (at + 0.3) * s, Math.min(floor - 1, y + 0.5 * s - high * s), 0.3 * s, tone * 1.35);
    }
    grown(p, "broadleaf", 5, x + 13 * s, y, 7.5 * s, tone * 0.8, floor);
  },
  phone(p, x, y, s, tone, floor) {
    p.glow(x, y - 1.4 * s, Math.min(46, 2.6 * s), 0.34, floor);
    p.rect(x - 0.52 * s, y - 2.5 * s, 1.04 * s, 2.5 * s, 0.12 + tone * 0.4, floor);
    p.rect(x - 0.38 * s, y - 2.1 * s, 0.76 * s, 1.7 * s, 0.94, floor);
    for (let bar = 0; bar < 4; bar += 1) p.rect(x - 0.38 * s, y - (2.1 - bar * 0.44) * s, 0.76 * s, Math.max(1, 0.05 * s), 0.12, floor);
    p.rect(x - 0.03 * s, y - 2.1 * s, Math.max(1, 0.06 * s), 1.7 * s, 0.12, floor);
    p.rect(x - 0.44 * s, y - 2.36 * s, 0.88 * s, Math.max(1, 0.16 * s), 0.8, floor);
  },
  shelter(p, x, y, s, tone, floor) {
    p.rect(x - 1.7 * s, y - 2.2 * s, 3.4 * s, 2.2 * s, tone * 0.5 + 0.08, floor);
    p.glow(x, y - 1.9 * s, Math.min(50, 2.4 * s), 0.4, floor);
    p.rect(x - 1.9 * s, y - 2.45 * s, 3.8 * s, 0.26 * s, tone * 1.2, floor);
    p.rect(x + 0.6 * s, y - 1.9 * s, 0.8 * s, 1.2 * s, 0.9, floor);
    p.rect(x + 0.7 * s, y - 1.6 * s, 0.6 * s, Math.max(1, 0.1 * s), 0.2, floor);
    p.rect(x - 1.4 * s, y - 0.55 * s, 1.8 * s, Math.max(1, 0.14 * s), 0.04, floor);
    for (const post of [-1.7, 1.6]) p.rect(x + post * s, y - 2.2 * s, Math.max(1, 0.12 * s), 2.2 * s, 0.05, floor);
  },
  barn(p, x, y, s, tone, floor) {
    // Boards on a stone foot, a tiled roof with a bend in it, and the doors left open a little.
    p.shape([[x - 5.6 * s, y - 3.7 * s], [x - 4.3 * s, y - 6 * s], [x, y - 7.6 * s], [x + 4.3 * s, y - 6 * s], [x + 5.6 * s, y - 3.7 * s]], tiles(y, s, tone * 0.62), floor);
    p.shape([[x - 4.7 * s, y - 3.7 * s], [x - 3.7 * s, y - 5.7 * s], [x, y - 7.1 * s], [x + 3.7 * s, y - 5.7 * s], [x + 4.7 * s, y - 3.7 * s]], planks(x, s, tone * 0.9), floor);
    p.rect(x - 4.7 * s, y - 3.7 * s, 9.4 * s, 3.7 * s, planks(x, s, tone), floor);
    p.rect(x - 4.7 * s, y - 0.8 * s, 9.4 * s, 0.8 * s, stonework(x, y, s, tone * 1.1), floor);
    p.glow(x, y - 1.6 * s, Math.min(60, 3.4 * s), 0.22, floor);
    p.rect(x - 1.7 * s, y - 3.2 * s, 3.4 * s, 3.2 * s, (cx, cy) => 0.62 + 0.3 * Math.exp(-(((cx - x) / s) ** 2) - ((y - cy) / s - 2.4) ** 2) - (cy > y - 1.1 * s && speck(((cx - x) / s) * 4, ((y - cy) / s) * 4) > 0.4 ? 0.34 : 0), floor);
    for (const side of [-1, 1]) {
      const from = side < 0 ? x - 2.9 * s : x + 0.9 * s;
      p.rect(from, y - 3.2 * s, 2 * s, 3.2 * s, planks(x, s, tone * 0.7), floor);
      for (let k = 0; k < 12; k += 1) p.rect(from + (k / 12) * 1.9 * s, y - (3 - (k / 12) * 2.7) * s, Math.max(1, 0.18 * s), Math.max(1, 0.24 * s), tone * 1.4, floor);
      p.rect(from, y - 3.2 * s, 2 * s, Math.max(1, 0.12 * s), tone * 1.4, floor);
    }
    p.rect(x - 0.6 * s, y - 5.7 * s, 1.2 * s, 1.1 * s, 0.05, floor);
    p.rect(x - 0.05 * s, y - 6.4 * s, Math.max(1, 0.1 * s), 0.8 * s, tone * 1.4, floor);
    grown(p, "bush", 4, x - 6 * s, y, 1.8 * s, tone, floor);
  },
  farmhouse(p, x, y, s, tone, floor) {
    grown(p, "broadleaf", 2, x - 7.6 * s, y, 8.4 * s, tone * 0.75, floor);
    for (const at of [-4, 3]) {
      p.rect(x + at * s, y - 8.6 * s, 1.1 * s, 2.4 * s, stonework(x, y, s, tone * 0.8), floor);
      p.rect(x + (at - 0.1) * s, y - 8.7 * s, 1.3 * s, Math.max(1, 0.2 * s), tone * 1.3, floor);
    }
    p.shape([[x - 5.6 * s, y - 4.8 * s], [x - 4.4 * s, y - 7.5 * s], [x + 4.4 * s, y - 7.5 * s], [x + 5.6 * s, y - 4.8 * s]], tiles(y, s, tone * 0.5), floor);
    p.rect(x - 5 * s, y - 4.9 * s, 10 * s, 4.9 * s, stonework(x, y, s, tone * 1.1), floor);
    for (const [at, up, on] of [[-3.9, 4.3, 0], [-0.6, 4.3, 1], [2.7, 4.3, 0], [-3.9, 2.2, 1], [2.7, 2.2, 1]]) lit(p, x + at * s, y - up * s, 1.2 * s, 1.2 * s, s, floor, on ? 0.95 : 0.07);
    p.rect(x - 0.75 * s, y - 2.4 * s, 1.5 * s, 2.4 * s, tone * 1.6, floor);
    p.rect(x - 0.58 * s, y - 2.25 * s, 1.16 * s, 2.25 * s, planks(x, s, 0.08 + tone * 0.25), floor);
    p.glow(x, y - 2.7 * s, Math.min(60, 2.6 * s), 0.4, floor);
    p.rect(x - 0.12 * s, y - 2.85 * s, Math.max(1, 0.24 * s), Math.max(1, 0.28 * s), 1, floor);
    for (const at of [-3.3, 3.3]) grown(p, "flowers", 1, x + at * s, y, 0.8 * s, tone * 1.3, floor);
    grown(p, "bush", 6, x + 6.6 * s, y, 2.3 * s, tone, floor);
  },
  gate(p, x, y, s, tone, floor) {
    const wood = Math.min(0.9, tone * 1.7);
    for (const at of [-1.9, 1.75]) p.rect(x + at * s, y - 1.45 * s, Math.max(1, 0.2 * s), 1.45 * s, wood, floor);
    for (const up of [0.3, 0.6, 0.88, 1.16]) p.rect(x - 1.75 * s, y - up * s, 3.5 * s, Math.max(1, 0.1 * s), wood * 0.85, floor);
    for (let k = 0; k < 14; k += 1) p.rect(x + (-1.7 + k * 0.25) * s, y - (0.3 + k * 0.066) * s, Math.max(1, 0.26 * s), Math.max(1, 0.1 * s), wood * 0.7, floor);
    // Two churns left out for the morning.
    for (const at of [2.4, 2.95]) {
      p.rect(x + at * s, y - 0.72 * s, 0.42 * s, 0.72 * s, (cx) => tone * (cx < x + (at + 0.16) * s ? 2 : 1.1), floor);
      p.rect(x + (at + 0.09) * s, y - 0.92 * s, 0.24 * s, 0.22 * s, tone * 1.7, floor);
    }
  },
  bales(p, x, y, s, tone, floor) {
    for (const [at, up] of [[-1.3, 0.75], [0.35, 0.75], [2.1, 0.75], [-0.45, 2.05]]) {
      const [cx, cy] = [x + at * s, y - up * s];
      if (cy > floor) continue;
      p.disc(cx, cy, 0.78 * s, tone * 1.15);
      for (const [r, dim] of [[0.62, 1.6], [0.46, 1.05], [0.3, 1.6], [0.13, 0.9]]) if (s > 4) p.disc(cx, cy, r * s, tone * dim);
    }
  },
  tractor(p, x, y, s, tone, floor) {
    p.rect(x - 0.5 * s, y - 1.6 * s, 2.3 * s, 0.75 * s, tone * 1.5, floor);
    p.rect(x + 1.2 * s, y - 2.4 * s, Math.max(1, 0.12 * s), 0.85 * s, tone, floor);
    p.rect(x - 1.5 * s, y - 2.7 * s, 1.3 * s, Math.max(1, 0.14 * s), tone * 1.5, floor);
    for (const at of [-1.45, -0.35]) p.rect(x + at * s, y - 2.7 * s, Math.max(1, 0.1 * s), 1.7 * s, tone * 1.2, floor);
    p.rect(x - 1.5 * s, y - 1.5 * s, 1.2 * s, 0.5 * s, tone * 1.1, floor);
    for (const [at, r] of [[-1, 0.95], [1.5, 0.55]]) if (y - r * s < floor) {
      p.disc(x + at * s, y - r * s, r * s, 0.04);
      p.disc(x + at * s, y - r * s, r * 0.55 * s, tone * 1.3);
      p.disc(x + at * s, y - r * s, r * 0.2 * s, 0.05);
    }
  },
  deer(p, x, y, s, tone, floor, eyes, turn) {
    // Standing quite still, looking at you.
    if (s < 1.6) return;
    const coat = Math.min(0.9, tone * 1.35);
    for (const at of [-0.55, -0.42, 0.34, 0.47]) p.rect(x + at * s, y - 0.85 * s, Math.max(1, 0.07 * s), 0.85 * s, coat * 0.6, floor);
    p.shape([[x - 0.66 * s, y - 1.2 * s], [x - 0.5 * s, y - 1.36 * s], [x + 0.55 * s, y - 1.32 * s], [x + 0.62 * s, y - 1 * s], [x + 0.4 * s, y - 0.78 * s], [x - 0.5 * s, y - 0.78 * s]], (cx, cy) => coat * (cy > y - 0.9 * s ? 1.4 : 0.9 + (s > 8 && speck(((cx - x) / s) * 9, ((y - cy) / s) * 9) > 0.8 ? 0.5 : 0)), floor);
    const head = x + turn * 0.74 * s;
    p.shape([[x + turn * 0.4 * s, y - 1.25 * s], [x + turn * 0.62 * s, y - 1 * s], [head + turn * 0.1 * s, y - 1.75 * s], [head - turn * 0.14 * s, y - 1.75 * s]], coat, floor);
    p.rect(head - 0.13 * s, y - 1.98 * s, 0.28 * s, 0.4 * s, coat * 1.15, floor);
    for (const ear of [-0.3, 0.17]) p.rect(head + ear * s, y - 2.02 * s, Math.max(1, 0.15 * s), Math.max(1, 0.1 * s), coat, floor);
    for (const side of [-1, 1]) for (const [out, up, wide, tall] of [[0.1, 2.3, 0.05, 0.34], [0.2, 2.5, 0.05, 0.3], [0.28, 2.36, 0.12, 0.05], [0.06, 2.62, 0.05, 0.22]]) p.rect(head + side * out * s, y - up * s, Math.max(1, wide * s), Math.max(1, tall * s), coat * 1.3, floor);
    p.rect(head - 0.03 * s, y - 1.66 * s, Math.max(1, 0.09 * s), Math.max(1, 0.07 * s), 0.03, floor);
    if (eyes > 0.15) for (const eye of [-0.09, 0.08]) p.rect(head + eye * s, y - 1.86 * s, Math.max(1, 0.06 * s), Math.max(1, 0.06 * s), Math.min(1, eyes * 1.5), floor);
  },
  slab(p, x, y, size, tone, floor) {
    const s = size * 1.5;
    p.shape([[x - 1.1 * s, y], [x - 1.2 * s, y - 1.3 * s], [x - 0.3 * s, y - 2.1 * s], [x + 0.95 * s, y - 1.7 * s], [x + 1.25 * s, y]], weathered(x, y, s, tone), floor);
    grown(p, "grass", 1, x - 0.9 * s, y, 0.6 * s, tone, floor);
  },
  lintel(p, x, y, size, tone, floor) {
    const s = size * 1.5;
    for (const [at, wide] of [[-2.3, 1.3], [1.1, 1.2]]) p.shape([[x + at * s, y], [x + (at + 0.1) * s, y - 3.9 * s], [x + (at + wide) * s, y - 3.9 * s], [x + (at + wide + 0.15) * s, y]], weathered(x + (at + 0.6) * s, y, s, tone), floor);
    p.shape([[x - 2.7 * s, y - 3.8 * s], [x - 2.6 * s, y - 4.8 * s], [x + 2.6 * s, y - 4.9 * s], [x + 2.8 * s, y - 3.8 * s]], weathered(x - 1 * s, y, s, tone * 1.15), floor);
    grown(p, "grass", 2, x + 2 * s, y, 0.7 * s, tone, floor);
  },
  cairn(p, x, y, s, tone, floor) {
    for (let row = 0; row < 7; row += 1) {
      const wide = 1.7 - row * 0.22;
      for (let k = 0; k < 5; k += 1) p.rect(x + (-wide + (k / 5) * wide * 2 + (row % 2) * 0.12) * s, y - (row + 1) * 0.42 * s, (wide * 2) / 5.4 * s, 0.38 * s, tone * (1 + speck(k, row) * 0.7) * (k < 2 ? 1.2 : 0.8), floor);
    }
  },
  lookout(p, x, y, s, tone, floor) {
    // Somewhere to sit and look at it all: a bench, a telescope that takes a coin, and a lamp.
    const wood = Math.min(0.9, tone * 1.6);
    for (const up of [0.5, 0.82, 1.04]) p.rect(x - 1.3 * s, y - up * s, 2.2 * s, Math.max(1, 0.13 * s), wood, floor);
    for (const at of [-1.2, 0.7]) p.rect(x + at * s, y - 1.05 * s, Math.max(1, 0.12 * s), 1.05 * s, tone * 0.6, floor);
    p.rect(x + 1.7 * s, y - 1.3 * s, Math.max(1, 0.16 * s), 1.3 * s, tone, floor);
    p.shape([[x + 1.35 * s, y - 1.35 * s], [x + 1.4 * s, y - 1.68 * s], [x + 2.4 * s, y - 1.85 * s], [x + 2.4 * s, y - 1.45 * s]], tone * 1.7, floor);
    DRAWN.lantern(p, x - 2.2 * s, y, s * 0.8, tone, floor);
  },
  // A work lamp on three legs, set down for you: brighter than anything else by the road.
  call(p, x, y, s, tone, floor) {
    const top = y - 2.5 * s;
    const behind = p.behind ?? p.level[Math.max(0, Math.min(p.height - 1, Math.round(top - 2 * s))) * p.width + Math.max(0, Math.min(p.width - 1, Math.round(x)))]; // how bright it is already
    p.glow(x, top, Math.max(16, Math.min(190, 9 * s)), 0.9, floor);
    p.glow(x, y, Math.min(120, 3 * s), 0.3, floor);
    for (const leg of [-0.7, 0, 0.65]) p.shape([[x - 0.06 * s, top], [x + 0.06 * s, top], [x + (leg + 0.06) * s, y], [x + (leg - 0.06) * s, y]], s > 14 ? 0.55 : 0.12, floor);
    const size = Math.max(2.6, 0.62 * s);
    const rim = Math.max(1.5, size * 0.3); // dark all round where it would be white on white: in morning fog, and close up in its own light
    if (behind > 0.45 || s > 6) p.rect(x - size - rim, top - size * 1.6 - rim, (size + rim) * 2, (size + rim) * 2, 0.03, floor);
    p.rect(x - size, top - size * 1.6, size * 2, size * 2, 1.2, floor);
  },
  lantern(p, x, y, s, tone, floor) {
    p.rect(x - 0.06 * s, y - 3.1 * s, Math.max(1, 0.12 * s), 3.1 * s, 0.08 + tone * 0.4, floor);
    p.glow(x, y - 3.5 * s, Math.min(110, 3.2 * s), 0.55, floor);
    p.shape([[x - 0.27 * s, y - 3.8 * s], [x + 0.27 * s, y - 3.8 * s], [x + 0.17 * s, y - 3.1 * s], [x - 0.17 * s, y - 3.1 * s]], 1.05, floor);
    p.shape([[x - 0.36 * s, y - 3.78 * s], [x, y - 4.15 * s], [x + 0.36 * s, y - 3.78 * s]], 0.12 + tone * 0.3, floor);
    if (s > 9) p.rect(x - 0.02 * s, y - 3.8 * s, Math.max(1, 0.05 * s), 0.7 * s, 0.1, floor);
  },
  watermill(p, x, y, s, tone, floor, eyes, turn, tick) {
    grown(p, "broadleaf", 7, x + 7.5 * s, y, 9 * s, tone * 0.75, floor);
    p.shape([[x - 4.2 * s, y - 6 * s], [x, y - 9.4 * s], [x + 4.2 * s, y - 6 * s]], tiles(y, s, tone * 0.5), floor);
    p.rect(x - 3.7 * s, y - 6.1 * s, 7.4 * s, 6.1 * s, stonework(x, y, s, tone * 1.05), floor);
    p.shape([[x - 3.7 * s, y - 6 * s], [x, y - 8.9 * s], [x + 3.7 * s, y - 6 * s]], planks(x, s, tone * 0.85), floor);
    for (const [at, up] of [[-0.6, 7.6], [0.2, 5], [2, 5], [2, 2.4]]) lit(p, x + at * s, y - up * s, 1.1 * s, 1.2 * s, s, floor);
    p.rect(x - 0.3 * s, y - 2.4 * s, 1.3 * s, 2.4 * s, planks(x, s, 0.1 + tone * 0.2), floor);
    // The wheel goes round all night.
    const [wx, wy, r] = [x - 4.3 * s, y - 2.1 * s, 2.6 * s];
    if (wy + r < floor + 3 * s) for (let k = 0; k < 12; k += 1) {
      const [a, b] = [((k + tick * 0.012) * Math.PI) / 6, ((k + 1 + tick * 0.012) * Math.PI) / 6];
      const at = (angle, share) => [wx + Math.cos(angle) * r * share, wy + Math.sin(angle) * r * share];
      const line = (from, to, bright) => { if (Math.max(from[1], to[1]) < floor) for (let t = 0; t < Math.max(1, 0.14 * s); t += 1) p.line(from[0] + t, from[1], to[0] + t, to[1], bright); };
      line(at(a, 1), at(b, 1), tone * 1.7);
      line(at(a, 0.8), at(b, 0.8), tone * 1.2);
      line(at(a, 0), at(a, 1.1), tone * 1.4);
    }
    for (let k = 0; k < 16; k += 1) p.rect(wx - (1.4 + speck(k, 1) * 1.3) * s, wy + (((tick * 0.03 + k * 0.37) % 2.1) - 0.2) * s, Math.max(1, 0.08 * s), Math.max(1, 0.4 * s), 0.75, floor);
  },
  stone(p, x, y, size, tone, floor) {
    const s = size * 1.5;
    p.shape([[x - 0.95 * s, y], [x - 0.85 * s, y - 2.9 * s], [x - 0.3 * s, y - 4 * s], [x + 0.5 * s, y - 3.6 * s], [x + 0.95 * s, y]], weathered(x, y, s, tone), floor);
    grown(p, "grass", 0, x + 0.6 * s, y, 0.6 * s, tone, floor);
  },
  signpost(p, x, y, s, tone, floor) {
    p.rect(x - 0.06 * s, y - 2.7 * s, Math.max(1, 0.13 * s), 2.7 * s, tone, floor);
    for (const [turn, up, words] of [[1, 2.65, "MAST"], [-1, 2.2, "TOWN"]]) {
      const tip = x + turn * 1.6 * s;
      p.shape([[x, y - up * s], [tip - turn * 0.25 * s, y - up * s], [tip, y - (up - 0.17) * s], [tip - turn * 0.25 * s, y - (up - 0.34) * s], [x, y - (up - 0.34) * s]], Math.min(0.95, tone * 1.9), floor);
      if (s > 17) p.text(Math.min(x, tip) + 0.35 * s, y - up * s + 0.17 * s - 2, words, 0.05);
    }
  },
  lighthouse(p, x, y, size, tone, floor, eyes, turn, tick) {
    const s = size * 1.5;
    const night = Math.min(1, 0.4 + tone * 0.9); // it lights its own walls
    // The rock it's on, with the sea breaking round it, and the keeper's cottage.
    drawSprite(p, plant("rocks", 1), x + 2 * s, y + 0.6 * s, 7 * s, 0.35 + tone, 0, 0, floor);
    const ground = y - 3.6 * s;
    p.shape([[x + 2.4 * s, ground - 2.6 * s], [x + 3.6 * s, ground - 4.4 * s], [x + 8 * s, ground - 4.4 * s], [x + 9.2 * s, ground - 2.6 * s]], (at, row) => tone * (Math.floor(row / Math.max(2, 0.4 * s)) % 2 ? 0.5 : 0.38), floor);
    p.rect(x + 2.8 * s, ground - 2.6 * s, 6 * s, 2.8 * s, night * 0.82, floor);
    p.rect(x + 7 * s, ground - 5.4 * s, 0.8 * s, 1.5 * s, night * 0.6, floor);
    for (const at of [3.5, 7]) {
      p.rect(x + at * s, ground - 1.9 * s, 1.1 * s, 1.1 * s, 0.95, floor);
      p.rect(x + (at + 0.5) * s, ground - 1.9 * s, Math.max(1, 0.1 * s), 1.1 * s, 0.2, floor);
    }
    p.rect(x + 5.3 * s, ground - 1.9 * s, 0.9 * s, 2 * s, 0.08, floor);
    // The tower is round: lit down one side.
    p.shape([[x - 2 * s, ground + 0.4 * s], [x - 1.25 * s, ground - 13 * s], [x + 1.25 * s, ground - 13 * s], [x + 2 * s, ground + 0.4 * s]], (at, row) => {
      const up = (ground - row) / s;
      const round = (at - x) / (s * (2 - up * 0.058));
      return (up > 4 && up < 7 ? 0.3 : 1) * night * (0.95 - Math.max(0, round + 0.2) * 0.6 - Math.max(0, -round - 0.6) * 0.5);
    }, floor);
    for (const up of [2.6, 8.6, 11]) p.rect(x - 0.35 * s, ground - up * s, Math.max(1, 0.5 * s), Math.max(1, 0.8 * s), 0.1, floor);
    p.rect(x - 1.9 * s, ground - 13.4 * s, 3.8 * s, Math.max(1, 0.45 * s), night * 0.7, floor);
    for (let k = -4; k < 5; k += 1) p.rect(x + k * 0.44 * s, ground - 14.2 * s, Math.max(1, 0.07 * s), 0.8 * s, night * 0.8, floor);
    p.rect(x - 0.95 * s, ground - 15.4 * s, 1.9 * s, 2 * s, 0.97, floor);
    p.rect(x - 0.05 * s, ground - 15.4 * s, Math.max(1, 0.1 * s), 2 * s, 0.4, floor);
    p.shape([[x - 1.25 * s, ground - 15.4 * s], [x - 0.5 * s, ground - 16.5 * s], [x + 0.5 * s, ground - 16.5 * s], [x + 1.25 * s, ground - 15.4 * s]], 0.14 + tone * 0.3, floor);
    // Its beam comes round, and for a moment it's looking at you.
    const swing = Math.cos(tick * 0.02);
    const round = Math.max(0, Math.sin(tick * 0.02)) ** 6;
    const lamp = ground - 14.4 * s;
    for (const way of [-1, 1]) {
      const long = Math.abs(swing) * p.width * 0.4;
      for (let k = 1; k < long; k += 1) for (let half = Math.min(9, 1 + k * 0.035), j = -half; j <= half; j += 1) if (lamp + j < floor) p.add(x + way * k, lamp + j, 0.16 * (1 - k / long) * (1 - Math.abs(j) / (half + 1)));
    }
    p.glow(x, lamp, Math.max(6, Math.min(150, (5 + round * 9) * s)), 0.4 + round * 0.55, floor);
  },
  rocks(p, x, y, s, tone, floor) {
    drawSprite(p, plant("rocks", 2), x, y + 0.4 * s, 4 * s, 0.3 + tone * 0.9, 0, 0, floor);
  },
  stack(p, x, y, s, tone, floor) {
    drawSprite(p, plant("rocks", 3), x, y + 0.6 * s, 9 * s, 0.28 + tone * 0.8, 0, 0, floor);
  },
  boat(p, x, y, s, tone, floor) {
    p.shape([[x - 3 * s, y - 1.5 * s], [x - 2.2 * s, y], [x + 2.2 * s, y], [x + 3.4 * s, y - 1.8 * s]], tone * 1.5, floor);
    p.rect(x - 1.6 * s, y - 2.6 * s, 1.8 * s, 1.2 * s, tone, floor);
    p.rect(x - 1.2 * s, y - 2.3 * s, 0.6 * s, 0.5 * s, 0.85, floor);
    p.rect(x + 0.7 * s, y - 5.4 * s, Math.max(1, 0.12 * s), 4 * s, tone, floor);
  },
  cabin(p, x, y, s, tone, floor, eyes, turn, tick) {
    const logs = (cx, cy) => (s < 5 ? tone : tone * (0.65 + 0.7 * Math.sin((((y - cy) / s / 0.42) % 1) * Math.PI)) * (0.9 + speck(((cx - x) / s) * 1.6, (y - cy) / s / 0.42) * 0.25));
    // Smoke, going straight up.
    for (let k = 0; k < 9; k += 1) p.glow(x + 2.6 * s + Math.sin(k * 0.9 + tick * 0.012) * k * 0.12 * s, y - (7 + k * 0.75) * s, (0.5 + k * 0.13) * s, 0.12 * (1 - k / 9), floor);
    p.rect(x + 2.1 * s, y - 6.6 * s, 0.95 * s, 3.4 * s, stonework(x, y, s, tone), floor);
    p.shape([[x - 4.5 * s, y - 2.7 * s], [x - 3.4 * s, y - 5.4 * s], [x + 3.4 * s, y - 5.4 * s], [x + 4.5 * s, y - 2.7 * s]], tiles(y, s, tone * 0.55), floor);
    p.rect(x - 3.6 * s, y - 2.8 * s, 7.2 * s, 2.8 * s, logs, floor);
    for (const at of [-3.8, 3.4]) p.rect(x + at * s, y - 2.9 * s, 0.4 * s, 2.9 * s, tone * 1.2, floor);
    p.glow(x - 1.7 * s, y - 1.6 * s, Math.min(70, 3 * s), 0.28, floor);
    lit(p, x - 2.6 * s, y - 2.2 * s, 1.6 * s, 1.2 * s, s, floor);
    lit(p, x + 2 * s, y - 2.2 * s, 1 * s, 1 * s, s, floor);
    p.rect(x + 0.2 * s, y - 2.1 * s, 1.1 * s, 2.1 * s, planks(x, s, 0.08 + tone * 0.25), floor);
    // A porch, with a lamp and a chair on it.
    p.rect(x - 4 * s, y - 0.28 * s, 8 * s, 0.28 * s, tone * 1.3, floor);
    for (const at of [-3.9, 3.7]) p.rect(x + at * s, y - 2.7 * s, Math.max(1, 0.14 * s), 2.7 * s, tone * 1.5, floor);
    p.rect(x + 1.5 * s, y - 2.35 * s, Math.max(1, 0.18 * s), Math.max(1, 0.24 * s), 1, floor);
    for (let k = 0; k < 8; k += 1) p.disc(x + (-4.9 + (k % 4) * 0.34 - (k > 3 ? 0.17 : 0)) * s, Math.min(floor - 1, y - (0.18 + (k > 3 ? 0.3 : 0)) * s), 0.16 * s, tone * 1.5);
  },
  logs(p, x, y, s, tone, floor) {
    // Cut ends, with rings and bark, and the long sides going off behind.
    for (const [row, count] of [[0, 5], [1, 4], [2, 3]]) for (let k = 0; k < count; k += 1) {
      const [lx, ly, r] = [x + (k - (count - 1) / 2) * 0.86 * s, y - (0.42 + row * 0.73) * s, (0.36 + speck(k, row) * 0.07) * s];
      if (ly + r > floor) continue;
      p.shape([[lx, ly - r], [lx + 1.7 * s, ly - r - 0.5 * s], [lx + 1.7 * s, ly - 0.1 * s], [lx, ly + r]], tone * 0.5, floor);
      p.disc(lx, ly, r, tone * 0.55);
      p.disc(lx, ly, r * 0.86, tone * (1.35 + speck(k, row + 5) * 0.4));
      if (s > 6) {
        p.disc(lx, ly, r * 0.55, tone * 1.15);
        p.disc(lx, ly, r * 0.42, tone * 1.6);
        p.disc(lx + r * 0.05, ly, r * 0.12, tone * 0.7);
      }
    }
    for (const at of [-2.35, 2.15]) p.rect(x + at * s, y - 1.6 * s, Math.max(1, 0.14 * s), 1.6 * s, tone * 1.2, floor);
  },
  gatepost(p, x, y, s, tone, floor) {
    p.rect(x - 0.55 * s, y - 2.5 * s, 1.1 * s, 2.5 * s, stonework(x, y, s, tone * 1.3), floor);
    p.rect(x - 0.7 * s, y - 2.7 * s, 1.4 * s, Math.max(1, 0.24 * s), tone * 1.9, floor);
    p.glow(x, y - 3.2 * s, Math.min(70, 2.6 * s), 0.45, floor);
    p.rect(x - 0.24 * s, y - 3.45 * s, 0.48 * s, 0.75 * s, 0.1, floor);
    p.rect(x - 0.17 * s, y - 3.36 * s, Math.max(1, 0.34 * s), Math.max(1, 0.58 * s), 1, floor);
    p.shape([[x - 0.34 * s, y - 3.42 * s], [x, y - 3.75 * s], [x + 0.34 * s, y - 3.42 * s]], tone, floor);
    grown(p, "fern", 1, x + 0.5 * s, y, 0.7 * s, tone * 1.3, floor);
  },
  stump(p, x, y, s, tone, floor) {
    p.shape([[x - 0.75 * s, y], [x - 0.5 * s, y - 0.75 * s], [x + 0.5 * s, y - 0.75 * s], [x + 0.8 * s, y]], (cx) => tone * (Math.floor(((cx - x) / s) * 7 + 40) % 2 ? 0.95 : 0.6), floor);
    p.shape([[x - 0.52 * s, y - 0.72 * s], [x - 0.35 * s, y - 0.92 * s], [x + 0.35 * s, y - 0.92 * s], [x + 0.52 * s, y - 0.72 * s]], tone * 1.9, floor);
    p.line(x + 0.1 * s, Math.min(floor, y - 0.85 * s), x + 0.62 * s, Math.min(floor, y - 1.6 * s), tone * 1.6);
    p.shape([[x - 0.12 * s, y - 0.86 * s], [x - 0.02 * s, y - 1.15 * s], [x + 0.26 * s, y - 1.05 * s], [x + 0.14 * s, y - 0.82 * s]], tone * 2.3, floor);
    grown(p, "fern", 2, x - 0.9 * s, y, 0.6 * s, tone * 1.3, floor);
  },
  hide(p, x, y, s, tone, floor) {
    // Somewhere to sit very quietly and watch for deer.
    for (const [from, to] of [[-1.3, -0.95], [1.3, 0.95]]) p.shape([[x + (from - 0.09) * s, y], [x + (to - 0.09) * s, y - 3.6 * s], [x + (to + 0.09) * s, y - 3.6 * s], [x + (from + 0.09) * s, y]], tone * 1.1, floor);
    for (let k = 1; k < 7; k += 1) p.rect(x - 0.3 * s, y - k * 0.52 * s, 0.6 * s, Math.max(1, 0.09 * s), tone * 1.4, floor);
    for (const at of [-0.36, 0.28]) p.rect(x + at * s, y - 3.6 * s, Math.max(1, 0.09 * s), 3.6 * s, tone * 1.2, floor);
    p.rect(x - 1.25 * s, y - 5.5 * s, 2.5 * s, 2 * s, planks(x, s, tone), floor);
    p.rect(x - 0.95 * s, y - 5 * s, 1.9 * s, 0.55 * s, 0.04, floor);
    p.shape([[x - 1.6 * s, y - 5.4 * s], [x - 1.2 * s, y - 6.3 * s], [x + 1.4 * s, y - 6 * s], [x + 1.6 * s, y - 5.4 * s]], tiles(y, s, tone * 0.6), floor);
  },
  hollow(p, x, y, s, tone, floor, eyes, turn, tick) {
    // The oldest oak there is, with room inside, and somebody in it.
    grown(p, "oak", 1, x, y, 15 * s, tone * 1.1, floor);
    p.shape([[x - 0.62 * s, y], [x - 0.5 * s, y - 1.5 * s], [x - 0.05 * s, y - 2.3 * s], [x + 0.42 * s, y - 1.4 * s], [x + 0.6 * s, y]], 0.03, floor);
    if (s > 5 && tick % 300 > 8) for (const at of [-0.16, 0.06]) p.rect(x + at * s, y - 1.5 * s, Math.max(1, 0.11 * s), Math.max(1, 0.11 * s), 0.9, floor);
  },
  mushrooms(p, x, y, s, tone, floor) {
    for (let k = 0; k < 9; k += 1) {
      const [at, tall] = [(k - 4) * 0.36 + (speck(k, 3) - 0.5) * 0.2, 0.22 + speck(k, 4) * 0.3];
      const foot = y - Math.sin((k / 8) * Math.PI) * 0.2 * s;
      p.rect(x + (at - 0.04) * s, foot - tall * s, Math.max(1, 0.08 * s), tall * s, tone * 1.7, floor);
      p.shape([[x + (at - 0.2) * s, foot - tall * s], [x + (at - 0.11) * s, foot - (tall + 0.15) * s], [x + (at + 0.11) * s, foot - (tall + 0.15) * s], [x + (at + 0.2) * s, foot - tall * s]], Math.min(0.95, tone * 2.6), floor);
    }
  },
  tent(p, x, y, s, tone, floor, eyes, turn, tick) {
    const flame = 0.8 + Math.sin(tick * 0.21) * 0.1 + Math.sin(tick * 0.13 + 2) * 0.1;
    p.glow(x - 2.8 * s, y - 0.5 * s, Math.min(130, 5.5 * s), 0.42 * flame, floor);
    p.shape([[x - 1.7 * s, y], [x + 0.1 * s, y - 2.1 * s], [x + 2.6 * s, y - 1.9 * s], [x + 3.3 * s, y]], tone * 1.1, floor);
    p.shape([[x - 1.7 * s, y], [x + 0.1 * s, y - 2.1 * s], [x + 1.6 * s, y]], 0.62, floor);
    p.shape([[x - 0.4 * s, y], [x + 0.1 * s, y - 1.7 * s], [x + 0.5 * s, y]], 0.95, floor);
    for (const [at, tall] of [[-3.1, 0.6], [-2.8, 1.05], [-2.5, 0.7]]) p.shape([[x + (at - 0.17) * s, y - 0.1 * s], [x + at * s, y - tall * flame * s], [x + (at + 0.17) * s, y - 0.1 * s]], 1.05, floor);
    p.rect(x - 3.4 * s, y - 0.16 * s, 1.2 * s, Math.max(1, 0.16 * s), 0.08, floor);
    p.rect(x - 5.2 * s, y - 0.5 * s, 1.2 * s, 0.4 * s, tone * 1.3, floor);
  },
  fox(p, x, y, s, tone, floor, eyes, turn) {
    if (s < 2) return;
    const coat = Math.min(0.9, tone * 1.7);
    // Sitting, with its tail round its feet, waiting for you to go.
    p.shape([[x - 0.3 * s, y], [x - 0.24 * s, y - 0.45 * s], [x - 0.02 * s, y - 0.66 * s], [x + 0.2 * s, y - 0.5 * s], [x + 0.24 * s, y]], coat, floor);
    p.shape([[x + 0.1 * s, y], [x + 0.2 * s, y - 0.22 * s], [x + 0.62 * s, y - 0.2 * s], [x + 0.74 * s, y - 0.06 * s], [x + 0.6 * s, y]], (cx) => (cx > x + 0.56 * s ? 0.95 : coat * 0.8), floor);
    p.rect(x - 0.12 * s, y - 0.42 * s, 0.2 * s, 0.34 * s, 0.85, floor);
    const top = y - 0.98 * s;
    p.shape([[x - 0.25 * s, top + 0.12 * s], [x - 0.22 * s, top - 0.14 * s], [x - 0.1 * s, top], [x + 0.1 * s, top], [x + 0.2 * s, top - 0.14 * s], [x + 0.24 * s, top + 0.12 * s], [x, top + 0.42 * s]], coat * 1.15, floor);
    for (const side of [-1, 1]) p.shape([[x + side * 0.24 * s, top + 0.1 * s], [x + side * 0.21 * s, top - 0.2 * s], [x + side * 0.07 * s, top + 0.02 * s]], coat, floor);
    p.rect(x - 0.03 * s, top + 0.34 * s, Math.max(1, 0.07 * s), Math.max(1, 0.06 * s), 0.02, floor);
    for (const at of [-0.13, 0.07]) p.rect(x + at * s, top + 0.12 * s, Math.max(1, 0.06 * s), Math.max(1, 0.06 * s), eyes > 0.12 ? 1 : 0.03, floor);
  },
  hangar(p, x, y, s, tone, floor) {
    // A round iron roof, big doors half open, and a light left on over what's inside.
    const curve = (wide, high, foot) => Array.from({ length: 15 }, (_, i) => [x - Math.cos((i / 14) * Math.PI) * wide * s, y - (foot + Math.sin((i / 14) * Math.PI) * high) * s]);
    const iron = (cx, cy) => {
      const [u, v] = [(cx - x) / s, (y - cy) / s];
      const rust = 0.82 + speck(u * 0.9 + 60, v * 0.7) * 0.36;
      return tone * rust * (s > 5 && (((u + 40) % 0.55) < 0.12) ? 0.7 : 1) * (u < -8 ? 1.25 : 1);
    };
    p.shape([[x - 12 * s, y], ...curve(12, 5.6, 3.4), [x + 12 * s, y]], iron, floor);
    p.rect(x - 8.4 * s, y - 6 * s, 16.8 * s, 6 * s, (cx, cy) => {
      // The back wall, lit from above, and brighter in the middle.
      const [u, v] = [(cx - x - s) / s, (y - cy) / s];
      return 0.07 + 0.34 * Math.exp(-((u / 4.2) ** 2)) * (0.45 + v / 9) * ((u + 40) % 2.1 < 0.16 ? 0.6 : 1);
    }, floor);
    // Somebody's plane, nose out, under a lamp.
    p.rect(x - 4.4 * s, y - 2.6 * s, 10.8 * s, Math.max(1, 0.3 * s), 0.6, floor);
    p.shape([[x + 0.1 * s, y - 1.4 * s], [x + 0.35 * s, y - 2.9 * s], [x + 1.65 * s, y - 2.9 * s], [x + 1.9 * s, y - 1.4 * s], [x + 1 * s, y - 0.9 * s]], 0.5, floor);
    p.rect(x + 0.5 * s, y - 2.75 * s, s, 0.5 * s, 0.1, floor);
    p.rect(x + 0.94 * s, y - 3.1 * s, Math.max(1, 0.12 * s), 2.4 * s, 0.1, floor);
    for (const at of [-0.1, 1.9]) p.rect(x + at * s, y - 1 * s, Math.max(1, 0.2 * s), s, 0.06, floor);
    p.glow(x + s, y - 5.4 * s, Math.min(80, 4 * s), 0.5, floor);
    p.rect(x + 0.6 * s, y - 5.5 * s, Math.max(1, 0.8 * s), Math.max(1, 0.2 * s), 1, floor);
    for (const at of [-8.8, 6.2]) p.rect(x + at * s, y - 6.1 * s, 2.7 * s, 6.1 * s, (cx, cy) => iron(cx, cy) * (((cx - x) / s + 40) % 1.35 < 0.12 || Math.abs((y - cy) / s - 3) < 0.09 ? 0.6 : 1.15), floor);
    if (s > 2) p.text(x - 3 * Math.max(1, Math.round(s / 5)), y - 8.2 * s, "2", tone * 2.6, Math.max(1, Math.round(s / 5)));
    for (const at of [-9.6, 9.6]) {
      p.glow(x + at * s, y - 5.4 * s, Math.min(60, 2.6 * s), 0.4, floor);
      p.rect(x + (at - 0.2) * s, y - 5.7 * s, Math.max(1, 0.4 * s), Math.max(1, 0.25 * s), 1, floor);
    }
    for (const [at, n] of [[-11.6, 1], [10.6, 2]]) grown(p, "bush", n, x + at * s, y, 1.3 * s, tone * 0.9, floor);
  },
  biplane(p, x, y, s, tone, floor) {
    // Two wings, wires and a wooden propeller, tied down against the wind.
    const [body, wing] = [Math.min(0.9, tone * 1.5), Math.min(0.95, tone * 1.9)];
    p.shape([[x - 4 * s, y - 1.5 * s], [x - 1 * s, y - 2.1 * s], [x + 2.2 * s, y - 2.2 * s], [x + 2.6 * s, y - 1.7 * s], [x + 2.2 * s, y - 1.1 * s], [x - 1 * s, y - 1 * s]], (cx, cy) => body * (cy > y - 1.4 * s ? 0.55 : 1), floor);
    p.shape([[x - 4.2 * s, y - 1.6 * s], [x - 4.5 * s, y - 2.8 * s], [x - 3.8 * s, y - 3 * s], [x - 3.1 * s, y - 1.7 * s]], (cx) => (Math.floor(((cx - x) / s) * 2.4 + 40) % 2 ? wing : tone * 0.4), floor);
    p.rect(x - 0.9 * s, y - 2.5 * s, 0.7 * s, 0.4 * s, 0.05, floor);
    for (const at of [-0.4, 1.5]) p.rect(x + at * s, y - 3.4 * s, Math.max(1, 0.09 * s), 2.2 * s, tone * 1.2, floor);
    if (s > 4) for (const [a, b] of [[-0.4, 1.5], [1.5, -0.4]]) if (y - 1.2 * s < floor) p.line(x + a * s, y - 3.3 * s, x + b * s, y - 1.2 * s, tone * 0.9);
    p.shape([[x - 1.1 * s, y - 3.3 * s], [x - 0.7 * s, y - 3.62 * s], [x + 2.1 * s, y - 3.62 * s], [x + 1.8 * s, y - 3.3 * s]], wing, floor);
    p.shape([[x - 1.2 * s, y - 1 * s], [x - 0.8 * s, y - 1.3 * s], [x + 2 * s, y - 1.3 * s], [x + 1.7 * s, y - 1 * s]], wing * 0.85, floor);
    p.rect(x + 2.62 * s, y - 2.8 * s, Math.max(1, 0.12 * s), 2.1 * s, tone * 1.3, floor);
    for (const at of [0.9, 1.5]) p.disc(x + at * s, Math.min(floor - 1, y - 0.38 * s), 0.38 * s, 0.06);
    p.rect(x - 4 * s, y - 0.6 * s, Math.max(1, 0.1 * s), 0.6 * s, tone, floor);
    grown(p, "grass", 1, x - 3 * s, y, 0.6 * s, tone * 1.2, floor);
  },
  plane(p, ...rest) {
    DRAWN.biplane(p, ...rest);
  },
  airliner(p, x, y, s, tone, floor) {
    // One of the old silver ones that sit back on their tails.
    const skin = (cx, cy) => {
      const [u, v] = [(cx - x) / s, (y - cy) / s];
      const middle = 3.1 + u * 0.13;
      return Math.min(0.95, tone * (v > middle + 0.5 ? 2 : v > middle - 0.3 ? 1.5 : 0.75) * (s > 5 && ((u + 40) % 1.9) < 0.07 ? 0.7 : 1));
    };
    p.shape([[x - 9.6 * s, y - 3.5 * s], [x - 10.6 * s, y - 6.6 * s], [x - 9.2 * s, y - 6.8 * s], [x - 6.4 * s, y - 3.6 * s]], (cx, cy) => Math.min(0.95, tone * (cy < y - 5.6 * s ? 2.2 : 1.3)), floor);
    p.shape([[x - 10 * s, y - 2.2 * s], [x - 6 * s, y - 3.7 * s], [x + 5.6 * s, y - 5.2 * s], [x + 8 * s, y - 4.7 * s], [x + 9 * s, y - 3.7 * s], [x + 8 * s, y - 2.9 * s], [x + 4 * s, y - 2.3 * s], [x - 5 * s, y - 1.6 * s]], skin, floor);
    for (let k = 0; k < 8; k += 1) p.rect(x + (-3.6 + k * 1.15) * s, y - (3.45 + k * 0.15) * s, Math.max(1, 0.46 * s), Math.max(1, 0.4 * s), k === 5 ? 0.95 : 0.05, floor);
    p.shape([[x + 6.5 * s, y - 4.5 * s], [x + 7.1 * s, y - 4.95 * s], [x + 8 * s, y - 4.6 * s], [x + 8.1 * s, y - 4.2 * s]], 0.06, floor);
    p.shape([[x - 2.6 * s, y - 2.2 * s], [x + 3.6 * s, y - 2.9 * s], [x + 5 * s, y - 2.5 * s], [x - 1 * s, y - 1.6 * s]], tone * 2, floor);
    p.shape([[x + 1.6 * s, y - 2.9 * s], [x + 2.2 * s, y - 3.4 * s], [x + 5 * s, y - 3.4 * s], [x + 5.4 * s, y - 2.7 * s], [x + 4.8 * s, y - 2 * s], [x + 2.4 * s, y - 2 * s]], skin, floor);
    p.rect(x + 5.5 * s, y - 4.4 * s, Math.max(1, 0.14 * s), 3.4 * s, tone * 1.2, floor);
    p.rect(x + 3 * s, y - 2 * s, Math.max(1, 0.24 * s), 1.5 * s, tone * 0.8, floor);
    p.disc(x + 3.1 * s, Math.min(floor - 1, y - 0.62 * s), 0.62 * s, 0.05);
    p.disc(x - 8.4 * s, Math.min(floor - 1, y - 0.28 * s), 0.26 * s, 0.05);
    p.rect(x - 8.5 * s, y - 2 * s, Math.max(1, 0.14 * s), 1.6 * s, tone * 0.8, floor);
    // Steps up to the door, still there.
    for (let k = 0; k < 6; k += 1) p.rect(x + (-5.2 - k * 0.34) * s, y - (2.5 - k * 0.42) * s, 0.36 * s, (2.5 - k * 0.42) * s, tone * (k % 2 ? 0.9 : 1.2), floor);
    for (const [at, n] of [[-9, 0], [1.6, 3], [5.6, 2]]) grown(p, "grass", n, x + at * s, y, 0.8 * s, tone * 1.2, floor);
  },
  bomber(p, x, y, s, tone, floor) {
    // Seen from in front: four engines, a glass nose, and one wing down on the ground.
    const metal = (cx, cy) => Math.min(0.9, (0.05 + tone * 2.3) * (1 - ((cy - (y - 5 * s)) / s) * 0.14) * (s > 5 && (((cx - x) / s + 60) % 1.7) < 0.07 ? 0.7 : 1));
    p.shape([[x - 15 * s, y - 0.5 * s], [x - 15 * s, y - 0.85 * s], [x, y - 4.4 * s], [x, y - 3 * s]], metal, floor);
    p.shape([[x, y - 3 * s], [x, y - 4.4 * s], [x + 15 * s, y - 4.9 * s], [x + 15 * s, y - 4.6 * s]], metal, floor);
    p.shape([[x - 0.35 * s, y - 4.6 * s], [x - 0.12 * s, y - 8.4 * s], [x + 0.12 * s, y - 8.4 * s], [x + 0.35 * s, y - 4.6 * s]], tone * 1.9, floor);
    p.rect(x - 4 * s, y - 6 * s, 8 * s, Math.max(1, 0.22 * s), tone * 1.9, floor);
    p.shape([[x - 1.2 * s, y - 1.9 * s], [x - 1.5 * s, y - 3.4 * s], [x - 1 * s, y - 4.8 * s], [x, y - 5.3 * s], [x + 1 * s, y - 4.8 * s], [x + 1.5 * s, y - 3.4 * s], [x + 1.2 * s, y - 1.9 * s], [x, y - 1.4 * s]], metal, floor);
    const nose = y - 2.75 * s;
    p.disc(x, Math.min(floor - 1, nose), 0.95 * s, 0.05);
    for (const turn of [0, 1, 2, 3]) p.line(x - Math.cos(turn * 0.785) * 0.9 * s, Math.min(floor, nose - Math.sin(turn * 0.785) * 0.9 * s), x + Math.cos(turn * 0.785) * 0.9 * s, Math.min(floor, nose + Math.sin(turn * 0.785) * 0.9 * s), tone * 1.5);
    p.rect(x - 0.8 * s, y - 4.75 * s, 1.6 * s, 0.5 * s, 0.06, floor);
    for (const at of [-9.4, -5, 5, 9.4]) {
      const ey = y - (3.7 + (at < 0 ? at * 0.22 : at * 0.05)) * s;
      p.disc(x + at * s, Math.min(floor - 1, ey), 0.95 * s, tone * 2.4);
      p.disc(x + at * s, Math.min(floor - 1, ey), 0.7 * s, 0.07);
      const bent = at < 0 ? 0.5 : 0;
      for (const turn of [0.4, 2.5, 4.6]) p.line(x + at * s, Math.min(floor, ey), x + (at + Math.cos(turn) * 1.9 + bent) * s, Math.min(floor, ey + Math.sin(turn) * 1.9 * s), tone * 1.9);
    }
    p.rect(x + 4.7 * s, y - 3 * s, 0.5 * s, 3 * s, tone * 0.7, floor);
    p.disc(x + 5 * s, Math.min(floor - 1, y - 0.85 * s), 0.85 * s, 0.05);
    for (const [at, n] of [[-12, 1], [-6, 3], [2, 0]]) grown(p, "grass", n, x + at * s, y, 1 * s, tone * 1.2, floor);
  },
  tail(p, x, y, s, tone, floor) {
    // The back half of something. Nobody knows about the front.
    p.shape([[x - 4.6 * s, y - 0.5 * s], [x - 4.2 * s, y - 2.8 * s], [x + 3 * s, y - 1.9 * s], [x + 3.2 * s, y - 1 * s], [x + 2 * s, y]], (cx, cy) => tone * (((cx - x) / s + 40) % 1.3 < 0.08 ? 0.6 : cy < y - 1.7 * s ? 1.6 : 1), floor);
    p.shape([[x - 4.7 * s, y - 0.3 * s], [x - 4.9 * s, y - 1.6 * s], [x - 4.3 * s, y - 2.8 * s], [x - 3.8 * s, y - 1.6 * s], [x - 4.1 * s, y - 0.3 * s]], 0.04, floor);
    p.shape([[x + 1 * s, y - 2 * s], [x + 2.5 * s, y - 5.4 * s], [x + 3.9 * s, y - 5.4 * s], [x + 3.3 * s, y - 1.6 * s]], (cx, cy) => (cy < y - 4.2 * s ? 0.85 : 1.4) * Math.min(0.7, tone * 1.3), floor);
    p.shape([[x + 0.8 * s, y - 1.7 * s], [x + 0.2 * s, y - 1.2 * s], [x + 3 * s, y - 1.2 * s], [x + 3.4 * s, y - 1.6 * s]], tone * 1.7, floor);
    if (s > 5) p.text(x - 1.8 * s, y - 1.8 * s, "K7", tone * 2.3, Math.max(1, Math.round(s / 6)));
    for (const [at, n] of [[-4, 1], [-1, 2], [2.4, 3]]) grown(p, "grass", n, x + at * s, y, 0.9 * s, tone * 1.3, floor);
  },
  engine(p, x, y, s, tone, floor) {
    // A fire engine from the days when there was something to put out.
    p.rect(x - 3.4 * s, y - 2.1 * s, 4.7 * s, 1.6 * s, (cx, cy) => tone * (cy > y - 1 * s ? 0.7 : (((cx - x) / s + 40) % 1.1) < 0.08 ? 0.5 : 1.1), floor);
    p.shape([[x + 1.2 * s, y - 0.5 * s], [x + 1.2 * s, y - 2.9 * s], [x + 2.8 * s, y - 2.9 * s], [x + 3.4 * s, y - 1.8 * s], [x + 3.4 * s, y - 0.5 * s]], tone * 1.25, floor);
    p.shape([[x + 2 * s, y - 1.8 * s], [x + 2 * s, y - 2.65 * s], [x + 2.75 * s, y - 2.65 * s], [x + 3.15 * s, y - 1.8 * s]], 0.06, floor);
    p.rect(x - 3.4 * s, y - 1.35 * s, 6.8 * s, Math.max(1, 0.16 * s), 0.85, floor);
    for (const up of [2.35, 2.75]) p.rect(x - 3.9 * s, y - up * s, 5.4 * s, Math.max(1, 0.09 * s), tone * 2, floor);
    if (s > 4) for (let k = 0; k < 11; k += 1) p.rect(x + (-3.8 + k * 0.5) * s, y - 2.75 * s, Math.max(1, 0.07 * s), 0.45 * s, tone * 1.7, floor);
    p.rect(x + 1.8 * s, y - 3.15 * s, Math.max(1, 0.4 * s), Math.max(1, 0.26 * s), 0.6, floor);
    for (const at of [-2.3, 2.3]) {
      p.disc(x + at * s, Math.min(floor - 1, y - 0.5 * s), 0.52 * s, 0.05);
      p.disc(x + at * s, Math.min(floor - 1, y - 0.5 * s), 0.2 * s, tone * 1.5);
    }
  },
  bowser(p, x, y, s, tone, floor) {
    p.shape([[x - 3 * s, y - 1.6 * s], [x - 2.7 * s, y - 2.4 * s], [x + 1 * s, y - 2.4 * s], [x + 1.3 * s, y - 1.6 * s], [x + 1 * s, y - 0.8 * s], [x - 2.7 * s, y - 0.8 * s]], (cx, cy) => tone * (cy < y - 2 * s ? 1.9 : cy < y - 1.3 * s ? 1.2 : 0.7), floor);
    if (s > 5) p.text(x - 2.2 * s, y - 1.85 * s, "FUEL", 0.06, Math.max(1, Math.round(s / 8)));
    p.shape([[x + 1.4 * s, y - 0.5 * s], [x + 1.4 * s, y - 2.3 * s], [x + 2.4 * s, y - 2.3 * s], [x + 2.7 * s, y - 1.4 * s], [x + 3.3 * s, y - 1.3 * s], [x + 3.3 * s, y - 0.5 * s]], tone * 1.2, floor);
    p.rect(x + 1.7 * s, y - 2.1 * s, 0.7 * s, 0.6 * s, 0.06, floor);
    p.rect(x - 3 * s, y - 0.8 * s, 6.2 * s, 0.3 * s, tone * 0.6, floor);
    for (const at of [-2.2, -1.2, 2.4]) p.disc(x + at * s, Math.min(floor - 1, y - 0.42 * s), 0.43 * s, 0.05);
  },
  caravan(p, x, y, s, tone, floor) {
    // Chequered, so that pilots could see it. Somebody's still in it.
    const check = (cx, cy) => ((Math.floor((cx - x) / s / 0.5 + 40) + Math.floor((y - cy) / s / 0.5)) % 2 ? Math.min(0.9, tone * 2) : 0.08 + tone * 0.2);
    p.rect(x - 2 * s, y - 2.5 * s, 4 * s, 2 * s, check, floor);
    p.shape([[x - 0.9 * s, y - 2.5 * s], [x - 0.7 * s, y - 3.3 * s], [x + 0.7 * s, y - 3.3 * s], [x + 0.9 * s, y - 2.5 * s]], 0.9, floor);
    p.glow(x, y - 2.9 * s, Math.min(70, 3 * s), 0.3, floor);
    p.rect(x - 0.05 * s, y - 3.3 * s, Math.max(1, 0.1 * s), 0.8 * s, 0.1, floor);
    p.rect(x - 0.15 * s, y - 2.95 * s, 0.3 * s, 0.45 * s, 0.05, floor);
    p.rect(x + 0.7 * s, y - 2.1 * s, 0.7 * s, 1.6 * s, 0.05, floor);
    for (const at of [-1.2, 0.2]) p.disc(x + at * s, Math.min(floor - 1, y - 0.36 * s), 0.38 * s, 0.05);
    p.rect(x + 2 * s, y - 0.6 * s, 0.9 * s, Math.max(1, 0.1 * s), tone, floor);
  },
  radar(p, x, y, s, tone, floor, eyes, turn, tick) {
    // It's been listening all this time. It goes round once in fourteen seconds.
    const face = Math.cos(tick * 0.0075);
    p.rect(x - 1.7 * s, y - 2.3 * s, 3.4 * s, 2.3 * s, stonework(x, y, s, tone), floor);
    p.rect(x - 0.4 * s, y - 1.8 * s, 0.8 * s, 1.8 * s, 0.05, floor);
    for (const [at, to] of [[-1.2, -0.25], [1.2, 0.25]]) p.shape([[x + at * s, y - 2.3 * s], [x + to * s, y - 6 * s], [x + (to + 0.14) * s, y - 6 * s], [x + (at + 0.18) * s, y - 2.3 * s]], tone * 1.2, floor);
    if (s > 3) for (let k = 0; k < 4; k += 1) p.rect(x - (1.1 - k * 0.24) * s, y - (2.8 + k * 0.85) * s, (2.2 - k * 0.48) * s, Math.max(1, 0.09 * s), tone, floor);
    const wide = Math.max(0.35, Math.abs(face)) * 3.6;
    const dish = Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * Math.PI * 2) * wide * s, y - (7.6 + Math.sin((i / 12) * Math.PI * 2) * 1.7) * s]);
    p.shape(dish, (cx, cy) => tone * (face > 0 ? 1.7 : 1) * (s > 4 && ((((cx - x) / s + 40) % 0.6) < 0.12 || (((y - cy) / s) % 0.6) < 0.12) ? 0.5 : 1), floor);
    if (face > 0) p.line(x, Math.min(floor, y - 7.6 * s), x + Math.sin(tick * 0.0075) * 1.6 * s, Math.min(floor, y - 7.6 * s), 0.9);
    if (tick % 90 < 45) p.glow(x, y - 9.7 * s, Math.max(3, Math.min(24, 1.1 * s)), 0.7, floor);
  },
  huts(p, x, y, s, tone, floor) {
    for (const [at, awake] of [[-7, false], [0, true], [7, false]]) {
      const arch = Array.from({ length: 9 }, (_, i) => [x + (at - Math.cos((i / 8) * Math.PI) * 2.7) * s, y - Math.sin((i / 8) * Math.PI) * 2.9 * s]);
      p.shape(arch, (cx) => tone * ((((cx - x) / s + 40) % 0.5) < 0.12 ? 0.65 : 1), floor);
      p.rect(x + (at - 0.4) * s, y - 1.8 * s, 0.8 * s, 1.8 * s, 0.05, floor);
      if (awake) p.glow(x + at * s, y - 1.6 * s, Math.min(70, 3 * s), 0.25, floor);
      for (const w of [-1.7, 0.9]) awake ? lit(p, x + (at + w) * s, y - 1.7 * s, 0.8 * s, 0.7 * s, s, floor) : p.rect(x + (at + w) * s, y - 1.7 * s, 0.8 * s, 0.7 * s, 0.05, floor);
    }
  },
  lights(p, x, y, s, tone, floor, eyes, turn, tick) {
    // The lights a pilot follows in, one after another, on their poles.
    p.rect(x - 0.08 * s, y - 2.8 * s, Math.max(1, 0.16 * s), 2.8 * s, tone, floor);
    p.rect(x - 2.6 * s, y - 2.9 * s, 5.2 * s, Math.max(1, 0.14 * s), tone * 1.3, floor);
    for (let k = 0; k < 5; k += 1) {
      const on = Math.floor(tick / 12) % 8 === k;
      const lx = x + (-2.4 + k * 1.2) * s;
      p.glow(lx, y - 3.1 * s, Math.min(40, (on ? 1.8 : 0.8) * s), on ? 0.7 : 0.25, floor);
      p.rect(lx - 0.14 * s, y - 3.24 * s, Math.max(1, 0.28 * s), Math.max(1, 0.28 * s), on ? 1.1 : 0.55, floor);
    }
  },
  searchlight(p, x, y, s, tone, floor, eyes, turn, tick) {
    // Left on, and still looking.
    const [aim, foot] = [Math.sin(tick * 0.004) * 0.5, y - 1.9 * s];
    for (let row = Math.max(0, Math.floor(Math.min(foot, floor))); row >= 0; row -= 1) {
      const up = foot - row;
      const [middle, half] = [x + aim * up, 0.7 * s + up * 0.05];
      for (let cx = Math.max(p.left, Math.ceil(middle - half)); cx < Math.min(p.right, middle + half); cx += 1) p.level[row * p.width + cx] += 0.13 * Math.exp(-up / (46 * s));
    }
    p.shape([[x - 0.9 * s, y], [x - 0.5 * s, y - 1.2 * s], [x + 0.5 * s, y - 1.2 * s], [x + 0.9 * s, y]], tone, floor);
    p.shape([[x - 0.8 * s, y - 1 * s], [x + (aim - 0.85) * s, y - 2.2 * s], [x + (aim + 0.85) * s, y - 2.2 * s], [x + 0.8 * s, y - 1 * s]], tone * 1.5, floor);
    p.rect(x + (aim - 0.8) * s, y - 2.3 * s, 1.6 * s, Math.max(1, 0.2 * s), 1.1, floor);
    p.glow(x + aim * s, y - 2.3 * s, Math.min(60, 2.4 * s), 0.5, floor);
  },
  tank(p, x, y, s, tone, floor) {
    // Water, a long way up.
    for (const [from, to] of [[-2.4, -1.7], [2.4, 1.7], [-0.8, -0.6], [0.8, 0.6]]) p.shape([[x + (from - 0.1) * s, y], [x + (to - 0.1) * s, y - 10 * s], [x + (to + 0.1) * s, y - 10 * s], [x + (from + 0.1) * s, y]], tone * 0.9, floor);
    if (s > 2) for (let k = 0; k < 3; k += 1) for (const way of [-1, 1]) if (y - k * 3.2 * s < floor) p.line(x - way * (2.3 - k * 0.22) * s, y - k * 3.2 * s, x + way * (2.1 - k * 0.22) * s, y - (k + 1) * 3.2 * s, tone * 0.8);
    p.rect(x - 2.7 * s, y - 13.4 * s, 5.4 * s, 3.6 * s, (cx, cy) => tone * (cx < x - 1.4 * s ? 1.6 : cx > x + 1.3 * s ? 0.6 : 1.1) * ((((y - cy) / s) % 0.9) < 0.1 ? 0.65 : 1), floor);
    p.shape([[x - 3 * s, y - 13.4 * s], [x, y - 14.9 * s], [x + 3 * s, y - 13.4 * s]], tone * 0.7, floor);
    p.glow(x, y - 15.2 * s, Math.max(3, Math.min(24, 1.2 * s)), 0.6, floor);
  },
  hare(p, x, y, s, tone, floor, eyes, turn) {
    if (s < 3) return;
    const coat = Math.min(0.9, tone * 1.6);
    // Up on its back legs, both ears listening.
    p.shape([[x - 0.2 * s, y], [x - 0.17 * s, y - 0.34 * s], [x - 0.04 * s, y - 0.52 * s], [x + 0.13 * s, y - 0.4 * s], [x + 0.2 * s, y]], coat, floor);
    p.rect(x - 0.06 * s, y - 0.36 * s, Math.max(1, 0.13 * s), 0.3 * s, Math.min(0.95, coat * 1.4), floor);
    p.rect(x - 0.13 * s, y - 0.72 * s, 0.24 * s, 0.22 * s, coat * 1.1, floor);
    for (const at of [-0.12, 0.03]) p.rect(x + at * s, y - 1.12 * s, Math.max(1, 0.07 * s), 0.42 * s, coat, floor);
    for (const at of [-0.1, 0.04]) p.rect(x + at * s, y - 0.65 * s, Math.max(1, 0.05 * s), Math.max(1, 0.05 * s), 0.98, floor);
  },
  sock(p, x, y, s, tone, floor, eyes, turn, tick) {
    // Striped, on a tall pole, with a lamp above it, filling and falling.
    const lift = Math.sin(tick * 0.05) * 0.25 + Math.sin(tick * 0.031) * 0.12;
    p.rect(x - 0.08 * s, y - 7 * s, Math.max(1, 0.16 * s), 7 * s, tone * 1.2, floor);
    p.glow(x, y - 7.2 * s, Math.min(50, 3 * s), 0.35, floor);
    p.rect(x - 0.14 * s, y - 7.3 * s, Math.max(1, 0.28 * s), Math.max(1, 0.24 * s), 1, floor);
    const hang = (k) => (6.5 - k * (0.12 + lift * 0.3) - k * k * 0.035) * s;
    for (let k = 0; k < 5; k += 1) p.shape([[x + k * 0.75 * s, y - hang(k)], [x + (k + 1) * 0.75 * s, y - hang(k + 1) + 0.04 * s], [x + (k + 1) * 0.75 * s, y - hang(k + 1) + (0.98 - (k + 1) * 0.12) * s], [x + k * 0.75 * s, y - hang(k) + (0.98 - k * 0.12) * s]], k % 2 ? 0.12 + tone * 0.3 : Math.min(0.95, 0.35 + tone * 1.6), floor);
  },
  tower(p, x, y, s, tone, floor, eyes, turn, tick) {
    // Two floors of concrete and a glass room on top, with somebody in it.
    const wall = (cx, cy) => {
      const [u, v] = [(cx - x) / s, (y - cy) / s];
      return tone * (u < -2.6 ? 1.3 : 0.95) * (0.88 + speck(u * 1.3 + 40, v * 0.8) * 0.24) * (Math.abs(v - 3.4) < 0.1 ? 1.5 : 1);
    };
    p.rect(x - 7 * s, y - 3.6 * s, 14 * s, 3.6 * s, wall, floor);
    p.rect(x - 7.2 * s, y - 3.9 * s, 14.4 * s, Math.max(1, 0.34 * s), tone * 1.5, floor);
    p.rect(x - 3 * s, y - 8.4 * s, 6 * s, 4.6 * s, wall, floor);
    for (const at of [-6, -3.9, 3.1, 5.2]) p.rect(x + at * s, y - 2.6 * s, 1.1 * s, 1.1 * s, at === 3.1 ? 0.9 : 0.05, floor);
    for (const at of [-2.2, 1.2]) p.rect(x + at * s, y - 6.9 * s, s, 1.1 * s, at < 0 ? 0.05 : 0.85, floor);
    p.rect(x - 0.7 * s, y - 2.3 * s, 1.4 * s, 2.3 * s, 0.05, floor);
    p.rect(x - 4 * s, y - 8.7 * s, 8 * s, Math.max(1, 0.34 * s), tone * 1.6, floor);
    // A walkway round it with a rail.
    p.rect(x - 4 * s, y - 9.6 * s, 8 * s, Math.max(1, 0.08 * s), tone * 1.3, floor);
    p.glow(x, y - 10 * s, Math.min(130, 8 * s), 0.26, floor);
    p.shape([[x - 2.5 * s, y - 8.7 * s], [x - 3.2 * s, y - 11.3 * s], [x + 3.2 * s, y - 11.3 * s], [x + 2.5 * s, y - 8.7 * s]], (cx, cy) => (cy > y - 9.5 * s ? tone : 0.78 + speck(((cx - x) / s) * 2, 1) * 0.14), floor);
    for (let k = -2; k < 3; k += 1) p.shape([[x + (k * 1.05 - 0.06) * s, y - 8.7 * s], [x + (k * 1.32 - 0.06) * s, y - 11.3 * s], [x + (k * 1.32 + 0.09) * s, y - 11.3 * s], [x + (k * 1.05 + 0.09) * s, y - 8.7 * s]], 0.06, floor);
    p.disc(x + 0.8 * s, Math.min(floor - 1, y - 10.4 * s), 0.27 * s, 0.05);
    p.rect(x + 0.45 * s, y - 10.2 * s, 0.75 * s, 0.7 * s, 0.05, floor);
    p.rect(x - 3.6 * s, y - 11.7 * s, 7.2 * s, 0.45 * s, tone * 1.3, floor);
    for (const [at, tall] of [[-2.4, 2.4], [-1.9, 1.5], [2.2, 3]]) p.rect(x + at * s, y - (11.7 + tall) * s, Math.max(1, 0.08 * s), tall * s, tone * 1.1, floor);
    // The light on the roof comes round every four seconds.
    const facing = Math.cos(tick * 0.026) ** 8;
    p.glow(x, y - 12.4 * s, Math.max(4, Math.min(90, (1.2 + facing * 4) * s)), 0.3 + facing * 0.7, floor);
    p.rect(x - 0.35 * s, y - 12.6 * s, Math.max(1, 0.7 * s), Math.max(1, 0.9 * s), 0.5 + facing * 0.6, floor);
  },
  mast(p, x, y, s, tone, floor, eyes, turn, tick) {
    drawMast(p, x, y, s, tone, floor, tick);
    // At its foot: a block for each wire, a fence, and a hut that hums, with a light on.
    p.rect(x - 1.8 * s, y - 0.8 * s, 3.6 * s, 0.8 * s, tone * 1.1, floor);
    p.rect(x - 9 * s, y - 3 * s, 6 * s, 3 * s, stonework(x, y, s, tone), floor);
    p.rect(x - 9.4 * s, y - 3.3 * s, 6.8 * s, Math.max(1, 0.36 * s), tone * 1.6, floor);
    p.rect(x - 5 * s, y - 2.2 * s, 1.1 * s, 2.2 * s, 0.05, floor);
    lit(p, x - 8.2 * s, y - 2.2 * s, 1.7 * s, 1 * s, s, floor);
    p.glow(x - 4.4 * s, y - 2.6 * s, Math.min(60, 3 * s), 0.4, floor);
    p.rect(x - 4.6 * s, y - 2.65 * s, Math.max(1, 0.4 * s), Math.max(1, 0.2 * s), 1, floor);
    for (let k = -11; k <= 8; k += 1) p.rect(x + k * s, y - 1.9 * s, Math.max(1, 0.09 * s), 1.9 * s, tone * 0.9, floor);
    for (const up of [0.6, 1.2, 1.8]) p.rect(x - 11 * s, y - up * s, 19 * s, Math.max(1, 0.04 * s), tone * 0.7, floor);
    if (s > 4) p.rect(x + 2.6 * s, y - 1.6 * s, 0.9 * s, 0.6 * s, 0.85, floor);
  },
  observatory(p, x, y, s, tone, floor, eyes, turn, tick) {
    // A white dome with its shutter open, looking at something a very long way off.
    p.rect(x - 4.2 * s, y - 3 * s, 8.4 * s, 3 * s, (cx) => tone * (cx < x - 2.4 * s ? 1.5 : cx > x + 2.6 * s ? 0.7 : 1.15), floor);
    p.rect(x - 4.5 * s, y - 3.3 * s, 9 * s, Math.max(1, 0.34 * s), tone * 1.8, floor);
    const dome = Array.from({ length: 17 }, (_, i) => [x - Math.cos((i / 16) * Math.PI) * 4.2 * s, y - (3.3 + Math.sin((i / 16) * Math.PI) * 4.1) * s]);
    p.shape(dome, (cx, cy) => Math.min(0.95, tone * (cx < x - 1.6 * s ? 2.2 : cx > x + 2.4 * s ? 1.1 : 1.7) * (s > 5 && Math.abs(((cx - x) / Math.sqrt(Math.max(1, (4.2 * s) ** 2 - (y - 3.3 * s - cy) ** 2))) * 6 % 1) < 0.07 ? 0.75 : 1)), floor);
    p.shape([[x - 0.2 * s, y - 7.4 * s], [x + 0.9 * s, y - 7.3 * s], [x + 1.7 * s, y - 4 * s], [x + 0.5 * s, y - 4 * s]], 0.62, floor);
    p.shape([[x + 0.5 * s, y - 4.4 * s], [x + 1.1 * s, y - 4.4 * s], [x + 0.75 * s, y - 7.9 * s], [x + 0.2 * s, y - 7.9 * s]], 0.06, floor);
    p.glow(x + 0.7 * s, y - 5.6 * s, Math.min(60, 3 * s), 0.22 + Math.sin(tick * 0.02) * 0.03, floor);
    p.rect(x - 2.4 * s, y - 2.1 * s, 1 * s, 2.1 * s, 0.05, floor);
    lit(p, x + 1.4 * s, y - 2.1 * s, 1 * s, 0.9 * s, s, floor, 0.7);
  },
  refuge(p, x, y, s, tone, floor, eyes, turn, tick) {
    // Somewhere to get out of the weather: thick walls, a stove, and the door never locked.
    for (let k = 0; k < 9; k += 1) p.glow(x + 2 * s + Math.sin(k * 0.8 + tick * 0.014) * k * 0.14 * s, y - (5.4 + k * 0.7) * s, (0.45 + k * 0.13) * s, 0.12 * (1 - k / 9), floor);
    p.rect(x + 1.6 * s, y - 5.1 * s, 0.8 * s, 2 * s, stonework(x, y, s, tone), floor);
    p.shape([[x - 3.6 * s, y - 2.4 * s], [x - 2.7 * s, y - 4.4 * s], [x + 2.7 * s, y - 4.4 * s], [x + 3.6 * s, y - 2.4 * s]], tiles(y, s, tone * 0.6), floor);
    p.rect(x - 3.2 * s, y - 2.5 * s, 6.4 * s, 2.5 * s, stonework(x, y, s, tone * 1.15), floor);
    p.glow(x - 1.6 * s, y - 1.4 * s, Math.min(70, 3 * s), 0.3, floor);
    lit(p, x - 2.2 * s, y - 1.8 * s, 1.1 * s, 0.9 * s, s, floor);
    p.rect(x + 0.4 * s, y - 2 * s, 1 * s, 2 * s, planks(x, s, 0.1 + tone * 0.3), floor);
    p.rect(x - 0.4 * s, y - 0.5 * s, 0.7 * s, Math.max(1, 0.12 * s), tone * 1.5, floor);
    p.rect(x - 4.3 * s, y - 3.6 * s, Math.max(1, 0.1 * s), 3.6 * s, tone, floor);
    p.rect(x - 4.9 * s, y - 3.6 * s, 1.3 * s, 0.7 * s, 0.85, floor);
    if (s > 7) p.text(x - 4.75 * s, y - 3.5 * s, "HUT", 0.06, Math.max(1, Math.round(s / 11)));
  },
  weather(p, x, y, s, tone, floor, eyes, turn, tick) {
    // A white box on legs that's read every morning, and cups going round.
    for (const at of [-0.6, 0.5]) p.rect(x + at * s, y - 1.2 * s, Math.max(1, 0.1 * s), 1.2 * s, tone * 1.6, floor);
    p.rect(x - 0.75 * s, y - 2.2 * s, 1.5 * s, 1.1 * s, (cx, cy) => (s > 4 && (((y - cy) / s) % 0.18) < 0.07 ? tone : Math.min(0.95, tone * 2.3)), floor);
    p.shape([[x - 0.95 * s, y - 2.2 * s], [x, y - 2.6 * s], [x + 0.95 * s, y - 2.2 * s]], tone * 1.3, floor);
    p.rect(x + 2.2 * s, y - 5 * s, Math.max(1, 0.1 * s), 5 * s, tone * 1.3, floor);
    const spin = Math.cos(tick * 0.12) * 0.7;
    p.rect(x + (2.24 - Math.abs(spin)) * s, y - 5 * s, Math.max(1, Math.abs(spin) * 2 * s), Math.max(1, 0.06 * s), tone * 1.4, floor);
    for (const side of [-1, 1]) p.rect(x + (2.17 + side * spin) * s, y - 5.1 * s, Math.max(1, 0.24 * s), Math.max(1, 0.24 * s), Math.min(0.95, tone * 2.3), floor);
  },
  van(p, x, y, s, tone, floor) {
    // Somebody has come up to see to the mast. The back's open.
    p.shape([[x - 2.2 * s, y - 0.4 * s], [x - 2.2 * s, y - 2.3 * s], [x + 1.1 * s, y - 2.3 * s], [x + 1.8 * s, y - 1.4 * s], [x + 2.4 * s, y - 1.2 * s], [x + 2.4 * s, y - 0.4 * s]], (cx, cy) => tone * (cy < y - 1.3 * s ? 1.7 : 1.1), floor);
    p.shape([[x + 0.5 * s, y - 1.4 * s], [x + 0.5 * s, y - 2.1 * s], [x + 1 * s, y - 2.1 * s], [x + 1.55 * s, y - 1.4 * s]], 0.06, floor);
    p.rect(x - 2.3 * s, y - 2.1 * s, 0.6 * s, 1.5 * s, 0.95, floor);
    p.glow(x - 2.4 * s, y - 1.3 * s, Math.min(70, 3 * s), 0.4, floor);
    p.rect(x - 1.8 * s, y - 2.6 * s, 2.6 * s, Math.max(1, 0.1 * s), tone * 1.3, floor);
    if (s > 7) p.text(x - 1.5 * s, y - 1.9 * s, "RADIO", 0.08, Math.max(1, Math.round(s / 14)));
    for (const at of [-1.3, 1.5]) {
      p.disc(x + at * s, Math.min(floor - 1, y - 0.36 * s), 0.38 * s, 0.05);
      p.disc(x + at * s, Math.min(floor - 1, y - 0.36 * s), 0.15 * s, tone * 1.4);
    }
  },
  barrier(p, x, y, s, tone, floor) {
    // Up, for once. They put it down when the snow comes.
    p.rect(x - 0.3 * s, y - 1.3 * s, 0.6 * s, 1.3 * s, tone * 1.3, floor);
    for (let k = 0; k < 9; k += 1) p.shape([[x + (k * 0.16 - 0.1) * s, y - (1.1 + k * 0.62) * s], [x + (k * 0.16 + 0.14) * s, y - (1.06 + k * 0.62) * s], [x + (k * 0.16 + 0.3) * s, y - (1.68 + k * 0.62) * s], [x + (k * 0.16 + 0.06) * s, y - (1.72 + k * 0.62) * s]], k % 2 ? 0.1 : 0.88, floor);
    p.rect(x - 1.5 * s, y - 2.2 * s, 1 * s, 1.3 * s, 0.85, floor);
    p.rect(x - 1.05 * s, y - 0.9 * s, Math.max(1, 0.1 * s), 0.9 * s, tone, floor);
    if (s > 5) p.shape([[x - 1.35 * s, y - 1.2 * s], [x - 1 * s, y - 2 * s], [x - 0.65 * s, y - 1.2 * s]], 0.1, floor);
  },
  boulder(p, x, y, s, tone, floor) {
    const rock = weathered(x, y, s, tone * 0.85);
    p.shape([[x - 2 * s, y], [x - 1.7 * s, y - 1.2 * s], [x - 0.6 * s, y - 2 * s], [x + 0.8 * s, y - 1.7 * s], [x + 1.8 * s, y - 0.7 * s], [x + 1.9 * s, y]], rock, floor);
    p.shape([[x + 1.7 * s, y], [x + 1.9 * s, y - 0.7 * s], [x + 2.6 * s, y - 0.8 * s], [x + 3 * s, y]], rock, floor);
    for (const [at, n] of [[-1.9, 1], [1.4, 3]]) grown(p, "grass", n, x + at * s, y, 0.6 * s, tone * 1.2, floor);
  },
  goat(p, x, y, s, tone, floor, eyes, turn) {
    if (s < 2) return;
    const coat = Math.min(0.9, tone * 1.7);
    for (const at of [-0.42, -0.28, 0.24, 0.38]) p.rect(x + at * s, y - 0.5 * s, Math.max(1, 0.08 * s), 0.5 * s, tone * 0.6, floor);
    p.shape([[x - 0.52 * s, y - 0.4 * s], [x - 0.55 * s, y - 0.85 * s], [x + 0.4 * s, y - 0.95 * s], [x + 0.5 * s, y - 0.45 * s]], coat, floor);
    p.shape([[x + 0.26 * s, y - 0.8 * s], [x + 0.42 * s, y - 1.35 * s], [x + 0.74 * s, y - 1.2 * s], [x + 0.52 * s, y - 0.7 * s]], coat * 1.1, floor);
    p.rect(x + 0.62 * s, y - 1.12 * s, Math.max(1, 0.08 * s), 0.24 * s, coat * 1.3, floor); // its beard
    for (const [from, to] of [[0.42, 0.2], [0.52, 0.32]]) p.shape([[x + from * s, y - 1.3 * s], [x + (from + 0.08) * s, y - 1.32 * s], [x + (to + 0.06) * s, y - 1.75 * s], [x + to * s, y - 1.72 * s]], 0.75, floor);
    p.rect(x + 0.56 * s, y - 1.24 * s, Math.max(1, 0.06 * s), Math.max(1, 0.06 * s), 0.98, floor);
  },
  owl(p, x, y, s, tone, floor, eyes, turn, tick) {
    // On a fence post. It turns its head to watch you go by.
    if (s < 2.5) return;
    const [top, coat] = [y - 1.16 * s, Math.min(0.92, tone * 1.8)];
    p.shape([[x - 0.17 * s, top], [x - 0.2 * s, top - 0.3 * s], [x + 0.2 * s, top - 0.3 * s], [x + 0.17 * s, top]], coat, floor);
    p.rect(x - 0.18 * s, top - 0.54 * s, 0.36 * s, 0.28 * s, coat * 1.15, floor);
    for (const at of [-0.18, 0.1]) p.rect(x + at * s, top - 0.6 * s, Math.max(1, 0.08 * s), 0.08 * s, coat, floor);
    if (tick % 240 > 7) for (const at of [-0.12, 0.05]) p.rect(x + at * s, top - 0.44 * s, Math.max(1, 0.08 * s), Math.max(1, 0.08 * s), 1, floor);
    p.rect(x - 0.02 * s, top - 0.36 * s, Math.max(1, 0.05 * s), Math.max(1, 0.07 * s), 0.05, floor);
  },
  fountain(p, x, y, s, tone, floor, eyes, turn, tick) {
    const light = 0.3 + tone * 0.9;
    p.glow(x, y - 1.6 * s, Math.min(90, 4.5 * s), 0.22, floor);
    // Water coming down all round, a basin, and a wide pool with a stone rim.
    p.rect(x - 0.28 * s, y - 3 * s, 0.56 * s, 2.6 * s, (cx) => light * (cx < x ? 0.8 : 0.5), floor);
    p.shape([[x - 1.5 * s, y - 2.3 * s], [x - 0.5 * s, y - 1.75 * s], [x + 0.5 * s, y - 1.75 * s], [x + 1.5 * s, y - 2.3 * s]], light * 0.8, floor);
    p.rect(x - 1.6 * s, y - 2.42 * s, 3.2 * s, Math.max(1, 0.16 * s), light * 1.3, floor);
    p.shape([[x - 0.6 * s, y - 3 * s], [x, y - 3.5 * s], [x + 0.6 * s, y - 3 * s]], light, floor);
    for (let k = 0; k < 26; k += 1) {
      const [fall, out] = [(tick * 0.022 + k * 0.618) % 1, ((k % 7) - 3) / 3];
      p.rect(x + out * (1.45 + fall * 0.5) * s, y - (2.3 - fall * fall * 1.6) * s, Math.max(1, 0.07 * s), Math.max(1, 0.34 * s), 0.55 + (k % 3) * 0.2, floor);
    }
    p.shape([[x - 3.3 * s, y - 0.75 * s], [x - 3 * s, y], [x + 3 * s, y], [x + 3.3 * s, y - 0.75 * s]], (cx, cy) => light * (Math.floor((cx - x) / s / 0.8 + 90) % 2 ? 0.72 : 0.62) * (cy > y - 0.12 * s ? 0.6 : 1), floor);
    p.rect(x - 3.45 * s, y - 0.92 * s, 6.9 * s, Math.max(1, 0.2 * s), light * 1.35, floor);
  },
  chimney(p, x, y, s, tone, floor) {
    p.shape([[x - 1.5 * s, y], [x - 0.95 * s, y - 25 * s], [x + 0.95 * s, y - 25 * s], [x + 1.5 * s, y]], (cx) => tone * (cx < x - 0.4 * s ? 0.9 : 0.55), floor);
    for (const up of [25, 23.6]) p.rect(x - 1.15 * s, y - up * s, 2.3 * s, Math.max(1, 0.4 * s), tone * 1.2, floor);
  },
  clocktower(p, x, y, s, tone, floor) {
    const wall = (cx, cy) => {
      const [u, v] = [(cx - x) / s, (y - cy) / s];
      const row = Math.floor(v / 0.6);
      const block = u / 1.1 + (row % 2) * 0.5 + 9;
      return tone * (u < -1.2 ? 1.35 : u > 1.3 ? 0.65 : 1) * (s > 7 && (v / 0.6 - row < 0.1 || block - Math.floor(block) < 0.06) ? 0.7 : 1);
    };
    p.rect(x - 2.1 * s, y - 17 * s, 4.2 * s, 17 * s, wall, floor);
    for (const up of [17.3, 13, 9]) p.rect(x - 2.4 * s, y - up * s, 4.8 * s, Math.max(1, 0.35 * s), tone * 1.6, floor);
    // Where the bell hangs, a pointed roof, and a weathercock.
    for (const out of [-1.1, 0.35]) p.rect(x + out * s, y - 16.4 * s, 0.75 * s, 2.7 * s, (cx, cy) => (Math.floor((cy - y) / s / 0.3 + 99) % 2 ? 0.05 : tone * 0.5), floor);
    p.shape([[x - 2.5 * s, y - 17.2 * s], [x, y - 23 * s], [x + 2.5 * s, y - 17.2 * s]], (cx) => tone * (cx < x ? 0.75 : 0.4), floor);
    p.rect(x - 0.05 * s, y - 24.4 * s, Math.max(1, 0.1 * s), 1.6 * s, tone, floor);
    p.rect(x - 0.5 * s, y - 24.2 * s, Math.max(1, s), Math.max(1, 0.12 * s), tone, floor);
    p.glow(x, y - 11 * s, Math.min(60, 4 * s), 0.35, floor);
    if (y - 9.4 * s < floor) {
      p.disc(x, y - 11 * s, 1.6 * s, tone * 1.5);
      p.disc(x, y - 11 * s, 1.38 * s, 0.96);
      if (s > 2) {
        p.line(x, y - 11 * s, x, y - 12.1 * s, 0.03);
        p.line(x, y - 11 * s, x + 0.7 * s, y - 10.6 * s, 0.03);
      }
    }
  },
  sheep(p, x, y, s, tone, floor, eyes, turn) {
    if (s < 1.4) return;
    const wool = Math.min(0.95, tone * 2);
    for (const leg of [-0.32, -0.18, 0.2, 0.34]) p.rect(x + leg * s, y - 0.35 * s, Math.max(1, 0.07 * s), 0.35 * s, 0.03, floor);
    p.rect(x - 0.52 * s, y - 0.82 * s, 1.04 * s, 0.5 * s, wool, floor);
    p.rect(x - 0.42 * s, y - 0.92 * s, 0.84 * s, 0.68 * s, wool, floor);
    const face = x + turn * 0.6 * s;
    p.rect(face - 0.13 * s, y - 0.95 * s, 0.26 * s, 0.38 * s, 0.04, floor);
    // They look at the headlamps, and their eyes give them away.
    if (eyes > 0.2) for (const eye of [-0.09, 0.06]) p.rect(face + eye * s, y - 0.84 * s, Math.max(1, 0.05 * s), Math.max(1, 0.05 * s), eyes, floor);
  },
};

export const KINDS = Object.keys(DRAWN);
/** `eyes` is how much of the lamps an animal's eyes send back; `turn`, which way it faces. */
export const drawPlace = (p, kind, [x, y, s], tone, floor, eyes = 0, turn = 1, tick = 0) => {
  if (s > 0.6 && x > -15 * s && x < p.width + 15 * s) DRAWN[kind](p, x, y, s, tone, floor, eyes, turn, tick);
};
