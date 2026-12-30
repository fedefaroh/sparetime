// The valley Falcon is flown in: a sky that goes from dawn to night and round again, hills, the rocks, and at the start a glove with the falcon on it. No React.
import { BIRD_X, GROUND, HEIGHT, PIPE_WIDTH } from "./falcon-engine.js";
import { fill, flying, glove, perched, speck, toes } from "./falcon-bird.js";
import { wideOf, write } from "./high-street-letters.js";
import { Light } from "./night-drive-light.js";

const { abs, ceil, cos, floor, hypot, max, min, round, sin, PI } = Math;
const clamp = (v) => max(0, min(1, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
export const DOT = 2;
export const NAME = "FALCON";
/** How many gaps go by in a quarter of a day. */
export const QUARTER = 12;
/** What the light's like at dawn, noon, dusk and night: high in the sky, low in it, on the rocks, and how much the stars show. */
const HOURS = [[0.2, 0.74, 0.95, 0.05], [0.58, 0.86, 1.2, 0], [0.24, 0.8, 1, 0.1], [0.045, 0.16, 0.66, 1]];
/** `hour` is 0 at dawn, 1 at noon, 2 at dusk and 3 at night. */
export function lightAt(hour) {
  const at = ((hour % 4) + 4) % 4, i = floor(at), t = ease(at - i), [a, b] = [HOURS[i], HOURS[(i + 1) % 4]];
  const [top, low, rock, stars] = a.map((v, k) => mix(v, b[k], t));
  return { top, low, rock, stars, sun: at < 2.6 ? 0.1 + 0.74 * sin(clamp(at / 2) * PI) - max(0, at - 2) * 0.6 : at > 3.4 ? 0.1 - (4 - at) * 0.6 : -1, across: at > 3 ? 0.66 : 0.66 - at * 0.22, moon: at > 2.4 ? 0.82 * sin(((at - 2.4) / 1.5) * PI) : -1 };
}

/** Where the flight goes in a picture `w` by `h`: `s` pixels to one of the game's units. There's always as much to see ahead as there ever was. */
export function flightPlan(w, h) {
  const s = min(h / HEIGHT, w / 430), birdX = min(w * 0.27, w - 344 * s), off = birdX - BIRD_X * s;
  return { w, h, s, birdX, ground: round(GROUND * s), x: (unit) => off + unit * s, view: { from: -off / s - 20, to: (w - off) / s + 40 } };
}
/** Where you are at the start: the fist, how big the falcon is on it, and its name up in the clouds. */
export function perchPlan(w, h) {
  const tall = w < h * 0.98, big = max(2, min(9, floor((tall ? w - 16 : w * 0.56) / wideOf(NAME, 1)), floor((h * 0.24) / 7)));
  const k = tall ? min(h * 0.0052, w * 0.0088) : h * 0.0061, fist = tall ? { x: round(w * 0.47), y: round(h * 0.865) } : { x: round(w * 0.235), y: round(h * 0.79) };
  const width = wideOf(NAME, big), x = tall ? round((w - width) / 2) : round(w * 0.66 - width / 2);
  return { tall, k, fist, big, name: { x, y: round(tall ? h * 0.1 : h * 0.17), w: width, h: big * 7 } };
}

const wave = (seed, a) => sin(a + seed) * 0.5 + sin(a * 2 + seed * 2.3) * 0.28 + sin(a * 5 + seed * 1.7) * 0.14 + sin(a * 11 + seed * 3.1) * 0.05;
/** A line of hills that comes round again after `length`, in pixels up from the bottom of them. */
function hills(length, seed, low, high, trees = 0) {
  const line = Float32Array.from({ length }, (_, x) => low + (high - low) * (0.5 + wave(seed, (x / length) * PI * 2 * 2) * 0.6));
  const out = Float32Array.from(line);
  if (trees) for (let x = 0; x < length; x += 2 + floor(speck(x, seed) * trees * 2.2)) {
    if (speck(floor(x / (trees * 9)), seed + 4) < 0.42) continue;
    const tall = trees * (0.6 + speck(x, seed + 1) * 0.9), half = max(1, tall * 0.24);
    for (let d = -ceil(half); d <= half; d += 1) { const i = (x + d + length) % length; out[i] = max(out[i], line[x] + tall * (1 - abs(d) / (half + 0.6))); }
  }
  return out;
}

export function createSky(w, h) {
  const plan = flightPlan(w, h), perch = perchPlan(w, h), { s, ground } = plan, p = new Light(w, h), sky = new Float32Array(w * h), foot = ground;
  const clouds = new Float32Array(w * h), long = max(900, w * 2);
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) { const a = x / h, b = y / h, n = sin(a * 3.1 + b * 21 + sin(a * 2.3 + b * 9) * 1.6) * 0.5 + sin(a * 7.3 - b * 47 + 2) * 0.28 + sin(a * 1.4 + b * 71) * 0.24; clouds[i] = clamp((n - 0.28) * 1.7) * clamp(b * 6) * 0.17; }
  const u = (v) => (v * ground) / 352; // sizes are written for the picture on a computer
  const layers = [
    { line: hills(long, 1.2, u(60), u(116)), drift: 0.05, tone: 0.2, haze: 0.62 },
    { line: hills(long, 4.1, u(34), u(76), u(6)), drift: 0.14, tone: 0.16, haze: 0.36, lights: true },
    { line: hills(long, 7.7, u(4), u(40), u(17)), drift: 0.34, tone: 0.09, haze: 0.12 },
  ];
  { // The mast, on the hill where Night Drive and Blackout have it.
    const { line } = layers[1], at = round(long * 0.31), up = line[at] + u(38);
    for (let d = -2; d <= 2; d += 1) line[at + d] = max(line[at + d], up - u(13) * abs(d));
  }
  const grass = Float32Array.from({ length: long }, (_, x) => 1 + wave(3, (x / long) * PI * 12) * u(3) + (speck(x, 9) > 0.55 ? speck(x, 8) * u(6) : 0));
  let row = 0, ready = false;

  function paintSky(hour, all) {
    const { top, low, stars, sun, across, moon } = lightAt(hour), each = all ? 1 : 12;
    const discs = [[across * w, foot * (0.83 - sun * 0.72), sun, 1], [0.7 * w, foot * (0.86 - moon * 0.7), moon, 0.3]].filter(([, , up]) => up > -0.3), r = max(8, u(19));
    for (let y = row % each; y < h; y += each) {
      const down = min(1, y / (foot * 0.84)), base = mix(top, low, down ** 1.7);
      for (let x = 0, i = y * w; x < w; x += 1, i += 1) {
        let v = base + clouds[i] * (0.35 + low);
        if (stars > 0.06 && y < foot * 0.8 && speck(x, y) > 0.9972) v += stars * (0.35 + speck(y, x) * 0.6) * (1 - down * 0.6);
        for (const [cx, cy, , strong] of discs) { const d = hypot(x - cx, y - cy); if (d < r) v = 0.99 - (strong < 1 && hypot(x - cx + r * 0.3, y - cy - r * 0.25) < r * 0.3 ? 0.12 : 0); else v += strong * 0.42 * max(0, 1 - (d - r) / (foot * 0.62)) ** 2.4; }
        sky[i] = v;
      }
    }
    row += 1;
  }

  /** The valley at that hour, `flown` units along. */
  function valley(hour, flown) {
    if (!ready) paintSky(hour, true); else paintSky(hour, false);
    ready = true;
    const { level } = p, { low, rock, stars } = lightAt(hour);
    level.set(sky);
    const tones = layers.map(({ tone, haze }) => mix(tone * rock, low * 0.8, haze)), from = layers.map(({ drift }) => floor(flown * s * drift));
    for (let x = 0; x < w; x += 1) {
      let floorY = foot;
      for (let n = 2; n >= 0; n -= 1) {
        const at = (x + from[n]) % long, top = max(0, round(foot - layers[n].line[at]));
        for (let y = top; y < floorY; y += 1) {
          const deep = y - top;
          let v = tones[n] * (deep === 0 ? 1.4 : 1 - min(0.3, deep / u(150)) + (n && speck(at >> 1, y >> 1) > 0.72 ? 0.12 : 0));
          if (layers[n].lights && stars > 0.35 && deep > 3 && speck(at, y) > 0.9965) v = stars * 0.95;
          level[y * w + x] = v;
        }
        floorY = min(floorY, top);
      }
    }
  }
  function meadow(hour, flown) {
    const { rock } = lightAt(hour), from = floor(flown * s);
    for (let x = 0; x < w; x += 1) {
      const at = (x + from) % long, top = round(foot - grass[at]);
      for (let y = top; y < h; y += 1) { const deep = y - foot, band = (deep + sin(at / u(23)) * u(2)) / u(11); p.level[y * w + x] = rock * (y === top ? 0.5 : deep < 2 ? 0.24 : (band - floor(band) < 0.14 ? 0.2 : 0.1) + (speck(at >> 1, y >> 1) > 0.9 ? 0.09 : 0) - min(0.05, deep / u(700))); }
    }
  }

  // Each rock is cut once, as it comes into view.
  const cut = new WeakMap(), wide = round(PIPE_WIDTH * s), lip = max(1, round(4 * s));
  function rockFor(pipe) {
    const kept = cut.get(pipe);
    if (kept) return kept;
    const a = wide + lip * 2, q = new Float32Array(a * ground).fill(-9), [top, bottom] = [round(pipe.gapTop * s), round(pipe.gapBottom * s)], ledge = max(4, 17 * s), tilt = (speck(pipe.n, 5) - 0.5) * 0.7;
    for (let y = 0; y < ground; y += 1) {
      const above = y < top;
      if (!above && y < bottom) continue;
      const from = above ? top - 1 - y : y - bottom, step = floor((y + speck(pipe.n, 2) * 40) / ledge), cap = from < 8 * s;
      const left = cap ? 0 : lip + round(speck(step, pipe.n) * 10 * s), right = cap ? a : a - lip - round(speck(step, pipe.n + 40) * 10 * s);
      for (let x = left; x < right; x += 1) {
        const across = (x - left) / (right - left), seam = (y + x * tilt + sin(y / (31 * s) + pipe.n) * 5 * s + sin(y / (9 * s)) * 1.6 * s) / (13 * s), crack = abs(across - 0.3 - speck(step, pipe.n + 7) * 0.4) < 0.03;
        let v = 0.33 - across * 0.17 + (seam - floor(seam) < 0.2 ? 0.1 : 0) + (speck(x >> 1, y >> 1) - 0.5) * 0.06 - (crack ? 0.09 : 0);
        if (x === left || x === right - 1) v = x === left ? 0.72 : 0.42;
        if (from === 0) v = above ? 0.5 : 0.92; else if (from === 1 && !above) v = 0.6; else if (cap && from >= 7 * s - 1) v = 0.07;
        q[y * a + x] = v;
      }
    }
    const rock = { a, q, top, bottom };
    cut.set(pipe, rock);
    return rock;
  }
  /** `best` is how far you've ever been: there's a pennant on the rock that stopped you. `slide` holds them all back a while. */
  function rocks(game, hour, best, time, slide = 0) {
    const { rock: lit } = lightAt(hour), { level } = p;
    for (const pipe of game.pipes) {
      const { a, q, bottom } = rockFor(pipe), x0 = round(plan.x(pipe.x)) - lip + round(slide);
      if (x0 >= w || x0 + a <= 0) continue;
      for (let y = 0; y < ground; y += 1) for (let x = max(0, -x0), end = min(a, w - x0); x < end; x += 1) { const v = q[y * a + x]; if (v >= 0) level[y * w + x0 + x] = v * lit; }
      for (let x = 2; x < a - 1; x += 1) if (speck(x, pipe.n) > 0.6) p.rect(x0 + x, bottom - 1 - floor(speck(x, pipe.n + 1) * 3 * s), 1, 3, 0.55 * lit);
      if (best && pipe.n === best) {
        const px = x0 + round(a * 0.72), up = round(26 * s); p.rect(px - 1, bottom - up, 3, up, 0.02); p.rect(px, bottom - up, 1, up, 0.9);
        for (let d = 1; d < 15 * s; d += 1) { const half = 4.4 * s * (1 - d / (15 * s)) + 0.5, cy = bottom - up + 5 * s + sin(d * 0.5 - time * 0.16) * s * 1.4; for (let e = -half - 1; e <= half + 1; e += 1) p.set(px - d, cy + e, abs(e) > half ? 0.02 : 0.98); }
      }
    }
  }
  const birds = new Map();
  function bird(x, y, k, beat, tilt) {
    const at = [round(k * 40) / 40, round(clamp((beat + 1) / 2) * 12) / 6 - 1, round(tilt * 12) / 12], key = at.join();
    if (!birds.has(key)) { if (birds.size > 240) birds.clear(); birds.set(key, flying(...at)); }
    const { light: q, x: ox, y: oy } = birds.get(key), [x0, y0] = [round(x) - ox, round(y) - oy];
    for (let b = max(0, -floor(y0)), bottom = min(q.height, h - floor(y0)); b < bottom; b += 1) for (let a = max(0, -floor(x0)), right = min(q.width, w - floor(x0)); a < right; a += 1) { const v = q.level[b * q.width + a]; if (v >= 0) p.level[(floor(y0) + b) * w + floor(x0) + a] = v; }
  }
  /** Its name, where the light gets through the clouds. */
  function name(shine, gone) {
    const { x, y, w: long2, h: high } = perch.name, { big } = perch, lift = gone * (y + high + 40);
    if (gone >= 1) return;
    const cx = x + long2 / 2, cy = y + high / 2 - lift, rx = long2 / 2 + big * 11, ry = high / 2 + big * 3.4;
    for (let j = max(0, floor(cy - ry * 1.5)); j < min(h, cy + ry * 1.5); j += 1) for (let i = max(0, floor(cx - rx * 1.3)); i < min(w, cx + rx * 1.3); i += 1) {
      // A long bank of it, drawn out by the wind, with the sun on its underside.
      const a = (i - cx) / big, b = (j - cy) / big, wind = sin(a * 0.23 + b * 0.9) * 0.1 + sin(a * 0.51 - b * 1.7 + 2) * 0.07 + sin(a * 0.11 + b * 2.9) * 0.08, dx = abs(i - cx) / rx, dy = (j - cy) / ry;
      const thick = clamp((1.08 + wind - hypot(dx ** 1.7, abs(dy) ** 1.8)) * 2.1);
      if (!thick) continue;
      const under = clamp((dy - 0.42 + wind * 1.4) * 2.4) * (1 - thick * 0.45), k = j * w + i;
      p.level[k] = mix(p.level[k], 0.13 + 0.05 * wind + under * (0.12 + shine * 0.5), thick * 0.93);
    }
    const lit = 0.24 + shine * 0.76, top = round(y - lift);
    for (let d = max(1, big >> 1); d > 0; d -= 1) write(p, x, top + d, NAME, 0.03, big); // the thickness of the cloud, seen through it
    write(p, x, top, NAME, lit, big);
  }

  /**
   * One picture. `scene` is "perch", "launch" or "flight". For the perch: `eye`, `shine` on the name and `light`; for a launch, how far through it is, `out`;
   * for a flight, `beat`, `tilt`, and any loose `feathers`. `dark` is how nearly out it all is.
   */
  function paint(scene, { game, hour, best = 0, time = 0, eye = 1, shine = 1, puff = 0, turn = 0, out = 0, beat = 0, tilt = 0, feathers = [], still = false, dark = 0 }) {
    const flown = still ? 0 : game.flown, fly = [plan.birdX - 15 * s, game.bird.y * s, 1.65 * s], go = ease(out);
    valley(hour, flown);
    if (scene !== "perch") rocks(game, hour, best, time, scene === "launch" ? (1 - go) * w : 0);
    meadow(hour, still ? game.flown : flown);
    if (scene !== "flight") name(shine, scene === "launch" ? clamp(out * 1.5) : 0);
    if (scene === "flight") {
      bird(...fly, beat, tilt);
      feathers.forEach(({ x, y, a }) => { const r = max(1.5, 4.5 * s); fill(p, [[x - cos(a) * r, y - sin(a) * r], [x + sin(a) * r * 0.4, y - cos(a) * r * 0.4], [x + cos(a) * r, y + sin(a) * r], [x - sin(a) * r * 0.4, y + cos(a) * r * 0.4]], 0.96); });
    } else {
      const { k, fist } = perch, { rock } = lightAt(hour), light = min(1, rock * 1.02), drop = scene === "launch" ? ease(clamp(out * 1.7)) : 0, gx = fist.x - drop * w * 0.5, gy = fist.y + drop * h * 0.42 - (scene === "launch" ? sin(clamp(out * 5) * PI) * h * 0.035 : 0);
      if (drop < 1) glove(p, gx, gy, k, light);
      if (scene === "perch") { perched(p, fist.x, fist.y - k, k, { eye, puff, light, turn }); toes(p, fist.x, fist.y - k, k, light); }
      else bird(mix(fist.x, fly[0], go), mix(fist.y - 45 * k, fly[1], go) - sin(out * PI) * h * 0.07, mix(k * 1.15, fly[2], ease(clamp(out * 1.15))), beat, tilt);
    }
    if (dark) for (let i = 0; i < p.level.length; i += 1) p.level[i] *= 1 - dark;
    return p;
  }
  return { plan, perch, paint, picture: p };
}

/** Leather, folded over along its top and stitched, with everything there is to press a tab sewn onto it. Same order as the fuse board's. */
export function drawStrap(w, h, { wells, fuses }) {
  const p = new Light(w, h), grain = (x, y, base) => base + (speck(x >> 1, y >> 1) - 0.5) * 0.045 + (speck(x >> 3, y >> 2) - 0.5) * 0.03 - (speck(x, y >> 1) > 0.965 ? 0.05 : 0);
  p.rect(0, 0, w, h, (x, y) => grain(x, y, 0.2 - (y / h) * 0.05));
  [0.02, 0.5, 0.4, 0.33, 0.31, 0.3, 0.29, 0.25, 0.1, 0.03].forEach((v, y) => p.rect(0, y, w, 1, (x) => (y > 1 && y < 8 ? grain(x, y, v) : v)));
  const stitch = (x0, y0, x1, y1, v) => { const across = y0 === y1, long = across ? x1 - x0 : y1 - y0, n = max(1, round(long / 6)); for (let i = 0; i < n; i += 1) { const a = round((i * long) / n + 1); if (across) p.rect(x0 + a, y0, 4, 1, v); else p.rect(x0, y0 + a, 1, 4, v); } };
  stitch(-3, 4, w + 3, 4, 0.86);
  for (const { x, y, w: a, h: b } of wells) { p.rect(x - 2, y - 2, a + 4, b + 4, 0.03); p.rect(x - 2, y + b + 1, a + 4, 1, 0.36); p.rect(x, y, a, b, (c, d) => 0.045 + ((c + d) % 4 === 0 ? 0.012 : 0)); }
  for (const { x, y, w: a, h: b, on, main, off, down } of fuses) {
    const t = down ? 1 : 0, face = main ? (down ? 0.76 : 0.87) : on ? 0.37 : 0.28, thread = main ? 0.3 : on ? 1 : 0.76;
    p.rect(x - 1, y + 1, a + 2, b, 0.03); p.rect(x + 1, y - 1, a - 2, 1, 0.03);
    for (let d = t; d < b - 1 + t; d += 1) { const cut = d - t === 0 || d - t === b - 2 ? 2 : d - t === 1 || d - t === b - 3 ? 1 : 0; p.rect(x + cut, y + d, a - cut * 2, 1, (c, e) => grain(c, e, face) + (d - t < 2 ? 0.1 : 0) - (d - t > b - 4 ? 0.1 : 0)); }
    stitch(x + 5, y + 3 + t, x + a - 5, y + 3 + t, thread); stitch(x + 5, y + b - 5 + t, x + a - 5, y + b - 5 + t, thread);
    stitch(x + 3, y + 5 + t, x + 3, y + b - 6 + t, thread); stitch(x + a - 4, y + 5 + t, x + a - 4, y + b - 6 + t, thread);
    if (off) for (let d = 0; d < b; d += 1) for (let c = 0; c < a; c += 1) if ((c + d) % 2) p.set(x + c, y + d, 0.12);
  }
  return p;
}
