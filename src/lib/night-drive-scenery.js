// What grows and stands beside Night Drive's roads, drawn leaf by leaf and stone by stone, once, and
// then used at whatever size it's seen. A sprite is brightness from 0 to 1, with -1 where there's nothing. No React.
import { seeded } from "./pixel-buffer.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const NOTHING = -1;

class Plate {
  constructor(width, height) {
    Object.assign(this, { width, height, tones: new Float32Array(width * height).fill(NOTHING) });
  }

  put(x, y, tone) {
    const [column, row] = [Math.round(x), Math.round(y)];
    if (column >= 0 && row >= 0 && column < this.width && row < this.height) this.tones[row * this.width + column] = tone;
  }
}
/** Halves a sprite again and again, so far-off ones don't shimmer. The first is the full size. */
function sizesOf(plate) {
  const sizes = [plate];
  while (sizes.at(-1).height > 7) {
    const from = sizes.at(-1);
    const to = new Plate(Math.max(1, from.width >> 1), from.height >> 1);
    for (let y = 0; y < to.height; y += 1) for (let x = 0; x < to.width; x += 1) {
      let [sum, count] = [0, 0];
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const tone = from.tones[Math.min(from.height - 1, y * 2 + dy) * from.width + Math.min(from.width - 1, x * 2 + dx)];
        if (tone >= 0) {
          sum += tone;
          count += 1;
        }
      }
      if (count > 1) to.tones[y * to.width + x] = sum / count;
    }
    sizes.push(to);
  }
  return sizes;
}

/** A clump of leaves: bright where the light catches its top, dark underneath. */
function clump(plate, random, x, y, wide, tall, tone, bloom = 0) {
  const count = Math.round(wide * tall * 0.34);
  for (let i = 0; i < count; i += 1) {
    const [turn, out] = [random() * Math.PI * 2, Math.sqrt(random())];
    const [across, down] = [Math.cos(turn) * out, Math.sin(turn) * out];
    const [lx, ly] = [x + across * wide, y + down * tall];
    const light = tone * clamp(0.66 - down * 0.42 - across * 0.12 + (random() - 0.5) * 0.36, 0.14, 1.15);
    const flower = random() < bloom && down < 0.35;
    // Each leaf is a few pixels, not one, so it reads as a leaf.
    const leaf = flower ? [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]] : random() > 0.5 ? [[0, 0], [1, 0], [0, 1]] : [[0, 0], [-1, 0], [0, 1], [1, 1]];
    for (const [dx, dy] of leaf) plate.put(lx + dx, ly + dy, flower ? 0.92 + random() * 0.1 : light * (dy ? 0.82 : 1));
  }
}

function broadleaf(seed) {
  const [random, plate] = [seeded(seed), new Plate(128, 136)];
  const lean = (random() - 0.5) * 10;
  for (let y = 135; y > 46; y -= 1) {
    const up = (135 - y) / 89;
    const half = 5.4 - up * 3.2 + (y > 128 ? (y - 128) * 0.7 : 0);
    for (let x = -half; x <= half; x += 1) plate.put(64 + lean * up + x, y, 0.2 + (x < 0 ? 0.16 : 0) + random() * 0.12);
  }
  for (let i = 0; i < 6; i += 1) {
    const [side, from] = [i % 2 ? 1 : -1, 84 - i * 6];
    for (let k = 0; k < 34; k += 1) plate.put(64 + lean * 0.5 + side * k, from - k * (0.5 + random() * 0.2), 0.24);
  }
  const clumps = Array.from({ length: 30 }, () => {
    const [turn, out] = [random() * Math.PI * 2, Math.sqrt(random())];
    return [64 + lean + Math.cos(turn) * out * 47, 47 + Math.sin(turn) * out * 34];
  }).sort((a, b) => a[1] - b[1]);
  // The ones at the back first, and darker.
  for (const [x, y] of clumps) clump(plate, random, x + 3, y + 5, 14, 9, 0.38);
  for (const [x, y] of clumps) clump(plate, random, x, y, 11 + random() * 5, 7 + random() * 3, 0.62 + (1 - y / 90) * 0.3);
  return sizesOf(plate);
}

function conifer(seed) {
  const [random, plate] = [seeded(seed), new Plate(76, 140)];
  for (let y = 118; y < 140; y += 1) for (let x = -2; x <= 2; x += 1) plate.put(38 + x, y, 0.16 + (x < 0 ? 0.1 : 0));
  const tiers = 11;
  for (let tier = 0; tier < tiers; tier += 1) {
    const share = (tier + 1) / tiers;
    const [top, tall, wide] = [2 + tier * 11.4 - share * 4, 15 + share * 5, 4 + share * 29 * (0.86 + random() * 0.24)];
    for (let y = 0; y < tall; y += 1) {
      const down = y / tall;
      for (const side of [-1, 1]) {
        const reach = wide * down ** 0.8 * (0.78 + random() * 0.34);
        for (let x = 0; x < reach; x += 1) {
          // Boughs hang: light along the top of each, dark in under the one above.
          const edge = x / wide;
          const tone = (0.2 + down * 0.42 + edge * 0.16) * (side < 0 ? 1.12 : 0.74) + (random() - 0.5) * 0.2;
          if (random() > 0.04 + edge * down * 0.2) plate.put(38 + side * x, top + y + edge * 3, clamp(tone, 0.06, 0.95));
        }
      }
    }
  }
  return sizesOf(plate);
}

function bush(seed, bloom = 0) {
  const [random, plate] = [seeded(seed), new Plate(120, 72)];
  const clumps = Array.from({ length: 17 }, (_, i) => [10 + (i / 16) * 100 + (random() - 0.5) * 9, 40 + Math.abs(i - 8) * 2 + (random() - 0.5) * 24]);
  for (const [x, y] of clumps) clump(plate, random, x, y + 14, 14, 18, 0.32);
  for (const [x, y] of clumps.sort((a, b) => a[1] - b[1])) clump(plate, random, x, y, 11, 8.5, 0.72, bloom);
  // A ragged foot, where the grass comes up into it.
  for (let x = 6; x < 114; x += 1) for (let y = 71 - random() * 10; y < 72; y += 1) plate.put(x, y, 0.16 + random() * 0.22);
  return sizesOf(plate);
}

function grass(seed) {
  const [random, plate] = [seeded(seed), new Plate(64, 24)];
  for (let i = 0; i < 74; i += 1) {
    const [x, tall, lean] = [3 + random() * 58, 7 + random() * 16, (random() - 0.5) * 0.5];
    const tone = 0.34 + random() * 0.5;
    for (let k = 0; k < tall; k += 1) plate.put(x + lean * k, 23 - k, tone * (0.45 + (k / tall) * 0.65));
  }
  return sizesOf(plate);
}

/** Rocks standing in the sea: boulders, lit on top, with white water round their feet. */
function rocks(seed) {
  const [random, plate] = [seeded(seed), new Plate(150, 80)];
  const boulders = Array.from({ length: 11 }, () => {
    const x = 18 + random() * 114;
    const middle = 1 - Math.abs(x - 72) / 72;
    return [x, 76 - random() * 40 * middle, 11 + random() * 17, 12 + random() * 20 * (0.4 + middle), random() * 6];
  }).sort((a, b) => a[1] - b[1]);
  for (const [x, y, wide, tall, turn] of boulders) for (let row = Math.floor(y - tall); row < 79; row += 1) for (let column = Math.floor(x - wide); column < x + wide; column += 1) {
    const [across, down] = [(column - x) / wide, Math.min(0.5, (row - y) / tall)];
    // Flat faces, broken at an angle.
    const jag = Math.abs(((across * 2.3 + down * 1.4 + turn) % 1) - 0.5) * 0.3;
    if (Math.abs(across) ** 1.5 + Math.abs(down) ** 1.6 + jag > 1) continue;
    const face = Math.floor(across * 2.6 + down * 1.1 + turn);
    plate.put(column, row, clamp(0.34 - down * 0.38 - across * 0.14 + (face % 2 ? 0.1 : -0.04) + (random() - 0.5) * 0.13, 0.05, 0.85));
  }
  for (let x = 4; x < 146; x += 1) for (let y = 79 - random() * 5 * (1 - (Math.abs(x - 75) / 75) ** 2); y < 80; y += 1) if (random() > 0.25) plate.put(x, y, 0.62 + random() * 0.4);
  return sizesOf(plate);
}

const made = {};
const MAKES = { broadleaf, conifer, bush, flowers: (seed) => bush(seed, 0.14), grass, rocks };
const KINDS_OF = 4; // each, so no two together look the same
/** One of a kind of plant, by any whole number. They're made the first time they're wanted. */
export function plant(kind, which) {
  const list = (made[kind] ??= []);
  const n = Math.abs(which) % KINDS_OF;
  return (list[n] ??= MAKES[kind](n * 97 + kind.length * 13 + 5));
}
export const PLANTS = Object.freeze(Object.keys(MAKES));

/**
 * Draws a sprite standing at (x, foot), `tall` pixels high. `light` is how lit it is, and `haze` with `fog`
 * what the air between does to it. Nothing is drawn at or below the row `floor`.
 */
export function drawSprite(p, sizes, x, foot, tall, light, haze, fog, floor = Infinity, flip = false) {
  if (tall < 1.5) return;
  const { height: whole, width: broad } = sizes[0];
  const wide = (tall * broad) / whole;
  const [left, top] = [x - wide / 2, foot - tall];
  if (left > p.width || left + wide < 0 || top > p.height) return;
  let size = 0;
  while (size < sizes.length - 1 && sizes[size].height > tall * 1.5) size += 1;
  const { width, height, tones } = sizes[size];
  const [stepX, stepY] = [width / wide, height / tall];
  const [firstX, lastX] = [Math.max(0, Math.ceil(left)), Math.min(p.width, Math.floor(left + wide))];
  const last = Math.min(p.height, floor, Math.ceil(foot));
  const [kept, air] = [light * (1 - fog), haze * fog];
  for (let row = Math.max(0, Math.ceil(top)); row < last; row += 1) {
    const from = Math.min(height - 1, Math.floor((row - top) * stepY)) * width;
    let to = row * p.width + firstX;
    for (let column = firstX; column < lastX; column += 1, to += 1) {
      const at = Math.min(width - 1, Math.floor((column - left) * stepX));
      const tone = tones[from + (flip ? width - 1 - at : at)];
      if (tone >= 0) p.level[to] = tone * kept + air;
    }
  }
}

// Stone. Both sheets repeat in every direction: SHEET pixels wide and half as many high.
const SHEET = 256;
/** `across` and `down` are how many stones fit; `rough` is how uneven they are. */
function stones(seed, across, down, rough) {
  const random = seeded(seed);
  const [width, height] = [SHEET, SHEET / 2];
  const cells = Array.from({ length: across * down }, (_, n) => {
    const row = Math.floor(n / across);
    return { x: ((n % across) + 0.5 + (row % 2) * 0.5 + (random() - 0.5) * rough) * (width / across), y: (row + 0.5 + (random() - 0.5) * rough) * (height / down), tone: 0.44 + random() * 0.34, squash: 0.8 + random() * 0.5 };
  });
  const sheet = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    let [first, second, stone, dx, dy] = [Infinity, Infinity, null, 0, 0];
    for (const cell of cells) {
      let [ax, ay] = [x - cell.x, y - cell.y];
      if (ax > width / 2) ax -= width; else if (ax < -width / 2) ax += width;
      if (ay > height / 2) ay -= height; else if (ay < -height / 2) ay += height;
      const away = Math.max(Math.abs(ax) * (down / across) * 2 * cell.squash, Math.abs(ay)) * 0.6 + Math.hypot(ax * (down / across) * 2, ay) * 0.4;
      if (away < first) [first, second, stone, dx, dy] = [away, first, cell, ax, ay];
      else if (away < second) second = away;
    }
    const gap = second - first;
    const size = height / down;
    const face = stone.tone * (1 - (dy / size) * 0.5 - (dx / size) * 0.18) + (random() - 0.5) * 0.13;
    sheet[y * width + x] = gap < size * 0.07 ? 0.09 : gap < size * 0.17 ? face * 0.62 : clamp(face, 0.1, 1);
  }
  return sheet;
}
let sheets = null;
/** The two kinds of stone: `rock`, where a hill has been cut, and `wall`, where somebody has built one. */
const stoneSheets = () => (sheets ??= { rock: { tones: stones(3, 9, 5, 0.75), scale: 34 }, wall: { tones: stones(8, 14, 9, 0.5), scale: 74 } });

/**
 * A stretch of stone standing beside the road. `near` and `far` are its two ends as [column, foot row,
 * pixels to a metre], `tall` and `nextTall` how high it is there, `metres` where along the road it starts and `long` how long it is.
 */
export function drawStone(p, kind, near, far, tall, nextTall, metres, long, [shade, other], [haze, fog], floor) {
  const { tones, scale } = stoneSheets()[kind];
  const [[x, y, size], [nx, ny, ns]] = [near, far];
  const wide = nx - x;
  if (Math.abs(wide) < 0.01) return;
  const [first, last] = [Math.max(0, Math.ceil(Math.min(x, nx))), Math.min(p.width - 1, Math.floor(Math.max(x, nx)))];
  const { level, width } = p;
  for (let column = first; column <= last; column += 1) {
    const share = clamp((column - x) / wide);
    const here = size + (ns - size) * share;
    const along = (share * ns) / here; // how far along it really is, seen at a slant
    const foot = y + (ny - y) * share;
    const high = tall + (nextTall - tall) * along;
    const top = foot - high * here;
    const light = (shade + (other - shade) * share) * (1 - fog);
    const across = Math.floor((metres + along * long) * scale) & (SHEET - 1);
    const until = Math.min(p.height, floor, Math.ceil(foot));
    for (let row = Math.max(0, Math.ceil(top)); row < until; row += 1) {
      const up = (foot - row) / here;
      const tone = high - up < 0.09 ? 0.85 : tones[((Math.floor(up * scale) * SHEET) & ((SHEET * SHEET) / 2 - 1)) + across];
      level[row * width + column] = tone * light * (0.72 + 0.3 * Math.min(1, up)) + haze * fog;
    }
  }
}
