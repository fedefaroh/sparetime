// Everything too far away to drive to: the sky, the moon, the clouds, the hills, the lights of the
// town and the mast. It turns with the way you're facing. No React.
import { lightningAt } from "./night-drive-sky.js";
import { seeded } from "./pixel-buffer.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const ROUND = Math.PI * 2;
const TOWN = 2.5; // which way each is, in radians
const MAST = 5.1;
const VIADUCT = 3.05;
export const MOON = 3.4;

const [WIDE, TALL] = [1024, 64];
/** Soft lumps of light and dark that go round without a seam. `drawn` is how much wider than tall they are. */
function lumps(seed, drawn) {
  const sheet = new Float32Array(WIDE * TALL);
  let total = 0;
  for (const [across, share] of [[8, 0.5], [16, 0.28], [32, 0.14], [64, 0.08]]) {
    const random = seeded(seed + across);
    const down = Math.max(2, Math.round((across / WIDE) * TALL * drawn));
    const knots = Float32Array.from({ length: across * down }, random);
    total += share;
    for (let y = 0; y < TALL; y += 1) for (let x = 0; x < WIDE; x += 1) {
      const [u, v] = [(x / WIDE) * across, (y / TALL) * down];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const ease = (t) => t * t * (3 - 2 * t);
      const [a, b] = [ease(u - i), ease(v - j)];
      const at = (dx, dy) => knots[((j + dy) % down) * across + ((i + dx) % across)];
      sheet[y * WIDE + x] += share * mix(mix(at(0, 0), at(1, 0), a), mix(at(0, 1), at(1, 1), a), b);
    }
  }
  return sheet.map((value) => value / total);
}
let clouds = null;
/** How thick the cloud or the fog is at a place on the sheet, from 0 to 1, running smoothly from one to the next along it. */
export function lumpsAt(x, y) {
  clouds ??= lumps(31, 5);
  const [i, share] = [Math.floor(x), x - Math.floor(x)];
  const line = ((Math.floor(y) % TALL) + TALL) % TALL * WIDE;
  return clouds[line + (i & (WIDE - 1))] * (1 - share) + clouds[line + ((i + 1) & (WIDE - 1))] * share;
}

/** How high a line of hills is all the way round, with the trees along the top of it. */
function ridge(seed, tall, trees) {
  const random = seeded(seed);
  const waves = Array.from({ length: 6 }, (_, i) => [2 + i * 2 + Math.floor(random() * 2), random() * ROUND, 1 / (1 + i * 0.7)]);
  const all = waves.reduce((sum, [, , share]) => sum + share, 0);
  let tip = 0;
  return Float32Array.from({ length: 4096 }, (_, i) => {
    const turn = (i / 4096) * ROUND;
    const hill = waves.reduce((sum, [slow, from, share]) => sum + Math.sin(turn * slow + from) * share, 0) / all;
    if (i % 4 === 0) tip = random();
    return tall * (0.62 + hill * 0.75) + trees * tip * (1 - Math.abs((i % 4) - 1.5) * 0.4);
  });
}
// [the line, brightness against the haze]. The furthest first.
const RIDGES = [[ridge(4, 30, 0.4), 0.62], [ridge(11, 19, 1.4), 0.36], [ridge(23, 9, 3), 0.17]];
// The same hills from the road: higher, and wooded to the top.
export const WOODED = [[ridge(4, 38, 0.5), 0.62], [ridge(11, 26, 2.6), 0.4], [ridge(23, 15, 6), 0.2]];
const speckle = (x, y) => {
  const h = Math.imul(Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263), 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const random = seeded(19);
// Windows across the valley: [bearing, up, how big, whether it's a house]
export const LIGHTS = Array.from({ length: 84 }, (_, i) => {
  const [middle, spread] = i < 54 ? [TOWN, 0.5] : i < 70 ? [0.7, 0.24] : [4.5, 0.2];
  return [middle + (random() + random() - 1) * spread, 1 + random() * (i < 54 ? 10 : 6), 0.5 + random() * 0.5, i % 6 === 0];
});
export const STARS = Array.from({ length: 420 }, () => [random() * ROUND, random(), random()]);

/** `eye` has `g`, how many times finer than 320 by 180 the picture is. `sunAt` is where the sun is from this road, and `onRoad` whether it's drawn for driving, with the hills wooded, or for a cover. */
export function drawFar(p, { middle, horizon, reach, g }, facing, drive, still, air, sunAt, onRoad = false) {
  const { width, height, level, left, right } = p;
  const foot = Math.min(height, Math.ceil(horizon + 3 * g));
  clouds ??= lumps(31, 5);
  const thin = air.clear < 90; // and nothing far off can be seen at all
  for (let y = 0; y < height; y += 1) {
    const up = clamp(y / (horizon + 4));
    const tone = y < foot ? mix(mix(air.top, air.low, up ** 1.6), air.haze, thin ? up : 0) : thin ? air.haze : air.dark * (0.26 + 0.6 * Math.exp((foot - y) / (14 * g))) + air.snow * 0.16;
    level.fill(tone, y * width + left, y * width + right);
  }
  const bearings = Float32Array.from({ length: width }, (_, x) => (((facing + Math.atan((x - middle) / reach)) % ROUND) + ROUND) % ROUND);
  // Where the tops of the hills come in each column. Whatever's behind them is never drawn.
  const hills = thin ? [] : (onRoad ? WOODED : RIDGES).map(([line]) => bearings.map((bearing) => horizon + 2 * g - line[Math.floor((bearing / ROUND) * 4096) & 4095] * g));
  const skyline = Float32Array.from({ length: width }, (_, x) => hills.reduce((top, hill) => Math.min(top, hill[x]), Infinity));
  const across = (bearing) => {
    const turn = ((((bearing - facing + Math.PI) % ROUND) + ROUND) % ROUND) - Math.PI;
    return Math.abs(turn) < 1.2 ? middle + Math.tan(turn) * reach : null;
  };
  if (air.stars > 0.1) for (const [bearing, up, bright] of STARS) {
    const x = across(bearing);
    if (x === null) continue;
    const twinkle = still || bright < 0.8 ? 1 : 0.6 + 0.4 * Math.sin(drive.ticks * 0.05 + bearing * 90);
    const [y, shine] = [horizon * (0.01 + up * 0.84), air.stars * (onRoad ? 0.34 + bright ** 3 * 0.75 : 0.22 + bright ** 3 * 0.8) * twinkle];
    const size = onRoad && bright > 0.45 ? Math.max(1, Math.round(g * 0.6)) : 1;
    for (let dx = 0; dx < size; dx += 1) for (let dy = 0; dy < size; dy += 1) p.add(x + dx, y + dy, shine);
    // The few brightest are a little bigger than a point.
    if (onRoad && bright > 0.93) for (const [dx, dy] of [[-1, 0], [size, 0], [0, -1], [0, size]]) p.add(x + dx, y + dy, shine * 0.34);
  }
  // On a clear night the band of the galaxy, right over the valley.
  const milky = air.stars > 0.3 && onRoad ? bearings.map((turn) => 0.16 + 0.62 * Math.sin((turn - 0.6) * 0.5) ** 2) : null;
  if (milky) for (let y = 0; y < horizon * 0.86; y += 1) for (let x = left; x < right; x += 1) {
    const [up, turn] = [1 - y / horizon, bearings[x]];
    const off = up - milky[x];
    if (off > 0.295 || off < -0.295 || y > skyline[x]) continue;
    const band = Math.exp(-((off / 0.17) ** 2));
    if (band < 0.05) continue;
    const dust = lumpsAt((turn / ROUND) * WIDE * 5, up * 90);
    level[y * width + x] += air.stars * band * (Math.max(0, dust - 0.36) * 0.62 + (speckle(Math.floor(turn * 700), Math.floor((y / g) * 1.4)) > 0.982 ? 0.3 : 0)) * (1 - air.moon * 0.35);
  }
  const sun = air.sun > 0.01 ? across(sunAt) : null;
  if (sun !== null) p.glow(sun, horizon + 2 * g, reach * 0.8, air.sun);
  const moon = air.moon > 0.05 ? across(MOON) : null;
  if (moon !== null) {
    const [y, r] = onRoad ? [horizon * 0.24, 9.5 * g] : [horizon * 0.34, 8.5 * g];
    p.glow(moon, y, 62 * g, 0.3 * air.moon);
    const behind = mix(air.top, air.low, (y / (horizon + 4)) ** 1.6); // so a moon that's only half there is never darker than the sky
    p.disc(moon, y, r, mix(behind, 0.93, air.moon));
    for (const [dx, dy, size, tone] of [[-0.35, -0.2, 0.26, 0.74], [0.25, 0.3, 0.2, 0.78], [0.35, -0.35, 0.15, 0.8], [-0.15, 0.5, 0.14, 0.76]]) p.disc(moon + dx * r, y + dy * r, size * r, mix(behind, tone, air.moon));
  }
  // It goes down behind the hills, and comes up from behind them.
  if (sun !== null && air.sunUp > 0.05 && air.sun > 0.2 * air.sunUp && sunAt !== null) p.disc(sun, horizon + (13 * (1 - air.sunUp) - 1.5) * g, 5.5 * g, 0.98);

  // Clouds in long streaks: lit from below by a low sun, or along their edges by the moon.
  const drift = still ? 0 : drive.ticks * 0.012;
  const moonlit = bearings.map((_, x) => (moon === null ? 0 : air.moon * (onRoad ? 0.3 : 0.22) * Math.exp(-(((x - moon) / ((onRoad ? 95 : 70) * g)) ** 2))));
  const sunlit = bearings.map((_, x) => (sun === null ? 0 : air.sun * 0.9 * Math.exp(-(((x - sun) / (120 * g)) ** 2))));
  const thick = 0.52 + (onRoad ? air.stars * 0.05 : 0) - (1 - air.moon) * 0.02 - (air.rain + air.snow > 0.1 ? 0.12 : 0);
  if (air.clear > 60) for (let y = 0; y < Math.min(foot, horizon); y += 1) {
    const up = y / horizon;
    const deep = up ** 1.4 * 120;
    const [line, share] = [Math.floor(deep), deep % 1];
    const [here, below] = [(line % TALL) * WIDE, ((line + 1) % TALL) * WIDE];
    const strong = Math.min(1, (1 - up) * 5) * Math.min(1, 0.5 + up);
    for (let x = left; x < right; x += 1) {
      if (y > skyline[x]) continue;
      const turn = Math.floor((bearings[x] / ROUND) * WIDE * 2 + drift) & (WIDE - 1);
      const lump = mix(clouds[here + turn], clouds[below + turn], share) - thick;
      if (lump <= 0) continue;
      const bright = mix(air.top, air.low, 0.42 + up * 0.5) + moonlit[x] + sunlit[x] * up;
      const at = y * width + x;
      level[at] = mix(level[at], bright * (1.18 - Math.min(0.42, lump * 2.6)), strong * Math.min(1, lump * 14));
    }
  }
  // Under rain, low cloud: torn, dark underneath, and going somewhere.
  if (onRoad && air.rain > 0.1 && air.clear > 60) {
    const [deepest, by] = [Math.min(0.85, 0.36 + air.rain * 0.2), still ? 0 : drive.ticks * 0.05];
    for (let y = 0; y < Math.min(foot, horizon); y += 2) {
      const up = 1 - y / horizon;
      const line = 60 * up ** 0.7;
      const strong = deepest * Math.min(1, up * 4);
      for (let x = left; x < right; x += 2) {
        if (y > skyline[x] && y > skyline[x + 1]) continue;
        const place = (bearings[x] / ROUND) * WIDE * 3 + by;
        const lump = lumpsAt(place, line) * 0.7 + lumpsAt(place * 2 + 300, line * 2 + 9) * 0.3 - 0.4;
        if (lump <= 0) continue;
        // Its edge catches what light there is; the middle of it has none.
        const [tone, share] = [(air.top * 0.35 + air.low * 0.45) * (1.55 - Math.min(1.15, lump * 9)), strong * Math.min(1, lump * 9)];
        for (let row = y; row < Math.min(height, y + 2); row += 1) for (let at = row * width + x; at < row * width + Math.min(right, x + 2); at += 1) level[at] = mix(level[at], tone, share);
      }
    }
  }
  if (air.flash > 0.5 && !still) {
    // Lightning, now and then: the whole sky, and the fork itself.
    const bolt = lightningAt(drive.ticks);
    if (bolt) {
      const { since, place } = bolt;
      const from = across(facing + (place - 0.5) * 1.3); // somewhere in front of you
      if (from !== null && since < 9) {
        // The cloud it comes out of, then the bolt itself, with branches that don't reach the ground.
        const fade = since < 3 ? 1 : 1 - (since - 2) / 8;
        p.glow(from, horizon * 0.12, 90 * g, 0.5 * fade);
        const fork = (x, y, to, lean, thick) => {
          let [left, turn] = [x, 0];
          for (let row = Math.floor(y); row < to; row += 1) {
            if (row % Math.max(2, Math.round(3 * g)) === 0) turn = (speckle(row, Math.floor(place * 9999)) - 0.5) * 3.4 + lean;
            left += turn;
            p.rect(left - thick / 2, row, Math.max(1, thick), 1, fade);
            p.add(left - thick, row, 0.3 * fade);
            p.add(left + thick, row, 0.3 * fade);
            if (thick > g && row > horizon * 0.2 && speckle(row, Math.floor(place * 777)) > 1 - 0.05 / g) fork(left, row, Math.min(to * 0.92, row + horizon * 0.3), lean + (speckle(row, 5) > 0.5 ? 1.1 : -1.1), g * 0.6);
          }
        };
        fork(from, 0, horizon, 0, 1.7 * g);
      }
    }
  }

  if (!thin) (onRoad ? WOODED : RIDGES).forEach(([, against], which) => {
    for (let x = left; x < right; x += 1) {
      const place = (bearings[x] / ROUND) * 4096;
      const top = hills[which][x];
      const until = Math.min(foot, Math.ceil(hills[which + 1]?.[x] ?? Infinity), Math.ceil(hills[which + 2]?.[x] ?? Infinity)); // the next line of hills is in front of it
      const tone = mix(against * (0.12 + air.dark * 0.5 + air.low * 0.62), air.haze, 0.1 + Math.min(0.5, air.rain * 0.16) * onRoad) + air.snow * 0.08;
      for (let y = Math.max(0, Math.floor(top)); y < until; y += 1) {
        // Woods and fields on them, a little lighter and darker.
        const rough = clouds[((Math.floor((y - horizon) / g) + 640) % TALL) * WIDE + (Math.floor(place * (1.5 + which)) & (WIDE - 1))];
        if (!onRoad) {
          level[y * width + x] = tone * (0.72 + rough * 0.56) * (y - top < g ? 1.16 : 1);
          continue;
        }
        // Rows of treetops, each lit on one side.
        const [rowTall, treeWide, depth] = [(5 - which) * 0.5 * (0.8 + rough * 0.6), 5 + which * 4, (y - top) / g];
        const row = Math.floor(depth / rowTall);
        const tree = place / treeWide + clouds[(Math.abs(row) * 7919 + 77) % clouds.length] * 37 + rough * 1.6;
        const [near, low] = [Math.abs((tree % 1) * 2 - 1), (depth / rowTall) % 1];
        const leaf = near < 0.25 + low * 0.85 ? 1.05 + (0.5 - (tree % 1)) * 0.5 - low * 0.32 : 0.66;
        level[y * width + x] = tone * (0.62 + rough * 0.7) * leaf * (depth < 1 ? 1.15 : 1) * (1 - Math.min(0.3, depth * 0.012));
      }
    }
  });
  if (thin) return;
  for (const [bearing, up, size, house] of LIGHTS) {
    const x = across(bearing);
    if (x === null) continue;
    const y = horizon - up * g;
    if (house) {
      p.rect(x - 3 * g, y - 2 * g, 7 * g, 4 * g, 0.16 + air.dark * 0.5);
      p.shape([[x - 4 * g, y - 2 * g], [x - 2 * g, y - 4 * g], [x + 3 * g, y - 4 * g], [x + 5 * g, y - 2 * g]], 0.07 + air.dark * 0.3);
      p.rect(x + 1.6 * g, y - 1 * g, g * 1.2, g * 1.5, 0.85);
    }
    p.rect(x - g * 0.6, y - 1 * g, Math.max(1, g * size), Math.max(1, g * size * 1.2), 0.38 + size * 0.5);
  }
  const bridge = across(VIADUCT);
  if (bridge !== null) {
    const stone = 0.2 + air.dark * 0.7;
    p.rect(bridge, horizon - 7 * g, 46 * g, 2 * g, stone * 1.2);
    for (let k = 0; k < 7; k += 1) {
      p.rect(bridge + k * 7.2 * g, horizon - 5 * g, 1.8 * g, 6 * g, stone);
      p.rect(bridge + (k * 7.2 + 1.8) * g, horizon - 5 * g, 1.2 * g, g, stone);
      p.rect(bridge + (k * 7.2 + 6) * g, horizon - 5 * g, 1.2 * g, g, stone);
    }
  }
  const x = across(MAST);
  if (x === null || drive.road.startsWith("mast")) return;
  for (let j = 0; j < 34 * g; j += 1) for (const side of [-1, 1]) p.set(x + side * j * 0.11, horizon - 46 * g + j, air.top + 0.14);
  if (still || drive.ticks % 100 < 60) {
    p.glow(x, horizon - 47 * g, 6 * g, 0.5);
    p.rect(x, horizon - 47 * g, g, g, 1);
  }
}
