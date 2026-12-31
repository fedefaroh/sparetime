// What the air is full of in Night Drive: rain, snow, fog and lightning. All of it hangs in the same metres as the
// road does, so you drive through it, and the headlamps only find what's in front of them. No React.
import { lumpsAt } from "./night-drive-far.js";
import { lightningAt } from "./night-drive-sky.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const speck = (x, y = 0) => {
  let h = Math.imul((x | 0) ^ Math.imul(y | 0, 668265263), 374761393);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const round = (value, size) => ((value % size) + size) % size;
/** Smoothly from 0 to 1 as `value` goes from one to the other. */
const rise = (value, from, to) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** How hard the wind's blowing from the left, in metres a second. A storm comes in gusts. */
export const windAt = (tick, air) => (air.rain > 1 ? (air.rain - 1) * (4.4 + Math.sin(tick * 0.011) * 1.5 + Math.sin(tick * 0.029 + 2) * 0.9) : 0) + air.rain * 0.5 + air.snow * (0.9 + Math.sin(tick * 0.008) * 0.6);

/** How bright the lightning is, from 0 to 1: up at once, then slowly gone. Once a strike, and never a flicker. */
export function flashAt(ticks, air) {
  const bolt = air.flash > 0.5 ? lightningAt(ticks) : null;
  return bolt ? air.flash * (bolt.since < 3 ? (bolt.since + 1) / 3 : (1 - (bolt.since - 2) / 12) ** 1.6) : 0;
}
/** The night with lightning in it: for a moment you see the whole valley. */
export const lightened = (air, flash) => (flash > 0.01 ? { ...air, top: air.top + flash * 0.26, low: air.low + flash * 0.34, dark: air.dark + flash * 0.34, haze: air.haze + flash * 0.2 } : air);

/** How much light from the lamps reaches something `high` metres up: the beams are low, and open out as they go. */
const beamed = (high, z) => Math.exp(-(((high - 0.8) / (0.8 + z * 0.13)) ** 2));

/** What's falling: `ground` is how high the road is under you, and `gone` how far you've driven. */
export function drawFalling(p, eye, { speed, gone, tick, air, lampsAt, ground, inside }) {
  const wind = windAt(tick, air);
  const own = Math.min(0.32, 0.09 + air.low * 0.34 + air.dark * 0.12);
  if (air.rain > 0.05) {
    const [wide, tall, deep] = [15, 8.5, 27];
    const fall = 9.4 + Math.min(1, air.rain - 0.2) * 1.2;
    const shut = 0.036; // seconds: how long each drop smears for
    const many = Math.min(1900, 950 * air.rain);
    for (let i = 0; i < many; i += 1) {
      const z = 1.3 + round(speck(i, 201) * deep - gone, deep);
      const at = speck(i, 202) * tall - (tick / 60) * fall * (0.9 + speck(i, 203) * 0.2);
      const lap = Math.floor(at / tall);
      const high = at - lap * tall;
      const x = round(speck(i, 204 + (lap & 1023)) * wide * 2 + (tall - high) * (wind / fall), wide * 2) - wide;
      const [farX, farUp, farZ] = [x - wind * shut, high + fall * shut, z + speed * shut];
      const [fromX, fromY] = [eye.middle + (x * eye.reach) / z, eye.horizon + ((eye.up - ground - high) * eye.reach) / z];
      if (fromX < -40 || fromX > p.width + 40 || fromY < -40) continue;
      const [toX, toY] = [eye.middle + (farX * eye.reach) / farZ, eye.horizon + ((eye.up - ground - farUp) * eye.reach) / farZ];
      if (Math.max(fromX, toX) + 8 * eye.g < p.left || Math.min(fromX, toX) - 1 > p.right) continue; // in somebody else's strip
      const lamp = Math.min(1.1, lampsAt(z, x)) * beamed(high, z);
      const bright = (own + lamp * (inside ? 0.4 : 0.52)) * rise(z, 1.2, 4) * (1 - rise(z, 18, 28) * 0.7);
      const long = Math.min(70 * eye.g, Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1));
      const thick = z < 4.5 ? Math.ceil(eye.g * 0.9) : 1;
      for (let k = 0; k < long; k += 1) {
        const share = k / long;
        for (let side = 0; side < thick; side += 1) p.add(fromX + (toX - fromX) * share + side, fromY + (toY - fromY) * share, bright * (1 - share * 0.75));
      }
    }
  }
  if (air.snow > 0.05) {
    const [wide, tall, deep] = [14, 8, 30];
    const many = 850 * air.snow;
    for (let i = 0; i < many; i += 1) {
      const z = 1.7 + round(speck(i, 221) * deep - gone * 0.94, deep);
      const at = speck(i, 222) * tall - (tick / 60) * (0.9 + speck(i, 223) * 0.7);
      const lap = Math.floor(at / tall);
      const high = at - lap * tall;
      const swing = Math.sin(tick * (0.018 + speck(i, 225) * 0.02) + i) * 0.35;
      const x = round(speck(i, 224 + (lap & 1023)) * wide * 2 + (tick / 60) * wind * 0.8, wide * 2) - wide + swing;
      const scale = eye.reach / z;
      const [cx, cy] = [eye.middle + x * scale, eye.horizon + (eye.up - ground - high) * scale];
      if (cx < -8 || cx > p.width + 8 || cy < -8 || cy > p.height + 8 || cx + 14 * eye.g < p.left || cx - 14 * eye.g > p.right) continue;
      const lamp = Math.min(1, lampsAt(z, x)) * beamed(high, z);
      const bright = Math.min(1, 0.3 + air.low * 0.45 + air.dark * 0.3 + lamp * 0.75);
      const seen = rise(z, 1.6, 3.6) * (1 - rise(z, 22, 32) * 0.75);
      const size = clamp((0.034 + speck(i, 226) * 0.034) * scale, 0.5, 2.6 * eye.g);
      // The faster you go, the more each one is a short line.
      const smear = Math.min(9 * eye.g, (Math.hypot(cx - eye.middle, cy - eye.horizon) * speed * 0.02) / z);
      const [awayX, awayY] = [(cx - eye.middle) / (Math.hypot(cx - eye.middle, cy - eye.horizon) || 1), (cy - eye.horizon) / (Math.hypot(cx - eye.middle, cy - eye.horizon) || 1)];
      for (let k = 0; k <= smear; k += Math.max(1, size)) flake(p, cx - awayX * k, cy - awayY * k, size, bright, seen * (1 - (k / (smear + 1)) * 0.7));
    }
  }
}

/** One flake: solid in the middle and soft round the edge, and never darker than what it falls past. */
function flake(p, x, y, size, bright, share) {
  if (size < 1) {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    if (column >= p.left && row >= 0 && column < p.right && row < p.height) {
      const at = row * p.width + column;
      p.level[at] = mix(p.level[at], Math.max(p.level[at], bright), share);
    }
    return;
  }
  for (let row = Math.max(0, Math.floor(y - size)); row <= Math.min(p.height - 1, y + size); row += 1) for (let column = Math.max(p.left, Math.floor(x - size)); column <= Math.min(p.right - 1, x + size); column += 1) {
    const away = Math.hypot(column + 0.5 - x, row + 0.5 - y) / size;
    if (away >= 1) continue;
    const at = row * p.width + column;
    p.level[at] = mix(p.level[at], Math.max(p.level[at], bright), share * Math.min(1, (1 - away) * 2.2));
  }
}

/** Where drops land on the road: a small crown, and the ring that opens from it. */
export function drawSplashes(p, posts, eye, { tick, gone, air, lampsAt, wide }) {
  const many = Math.min(330, 150 * air.rain);
  const deep = 26;
  const nearby = posts.filter((one) => one.z > 0 && one.z < 40);
  for (let i = 0; i < many; i += 1) {
    const clock = tick / 13 + speck(i, 241);
    const [turn, age] = [Math.floor(clock), clock % 1];
    const z = 2.2 + round(speck(i, 242 + (turn & 1023)) * deep - (gone % deep), deep);
    const post = nearby.find((one) => one.z > z);
    if (!post) continue;
    const m = (speck(i, 1300 + (turn & 1023)) * 2 - 1) * wide;
    const [x, scale] = [post.x + m, eye.reach / z];
    const [cx, cy] = [eye.middle + x * scale, eye.horizon + (eye.up - post.y) * scale];
    if (cx < 0 || cx >= p.width || cy >= p.height || cy > post.clip) continue;
    if (cx + 0.2 * scale + 2 < p.left || cx - 0.2 * scale - 2 > p.right) continue;
    const bright = (0.06 + air.low * 0.12 + Math.min(1, lampsAt(z, x)) * 0.34) * (1 - age);
    const open = (0.03 + age * 0.13) * scale;
    for (const side of [-1, 1]) for (let k = 0; k < Math.max(1, open * 0.6); k += 1) p.add(cx + side * (open - k * 0.5), cy + k * 0.22, bright);
    if (age < 0.5) for (let k = 0; k < 0.1 * scale * (1 - age); k += 1) p.add(cx, cy - k - 1, bright);
  }
}

/** Fog lying across the road here in low banks, so a lamp or a sign stands clear above them, or powder blowing over it: drawn as you come to each stretch, the furthest first, so
 * what's beyond it is lost and what's this side of it isn't. */
export function drawBank(p, eye, post, floor, { air, tick, lampsAt, lamplit }) {
  const fog = clamp((95 - air.clear) / 55);
  const powder = air.snow;
  if (post.z < 3.2 || post.z > 92 || post.i % 2 || (fog < 0.05 && (powder < 0.05 || post.z > 46))) return;
  const scale = eye.reach / post.z;
  const foot = Math.min(floor, eye.horizon + (eye.up - post.y) * scale);
  const tall = (fog > 0.05 ? 1.1 + speck(post.i, 251) * 1.9 : 0.55) * scale;
  const thick = (fog > 0.05 ? fog * (0.14 + speck(post.i >> 2, 252) * 0.42) : powder * 0.34) * rise(post.z, 3, 13);
  if (thick < 0.02) return;
  const drift = tick * (fog > 0.05 ? 0.0055 : 0.055) + post.i * 7.3;
  const [top, last] = [Math.max(0, Math.floor(foot - tall)), Math.min(p.height, Math.ceil(foot))];
  const own = fog > 0.05 ? Math.min(0.74, air.haze * 1.06) : Math.min(0.8, 0.3 + air.dark);
  for (let column = p.left; column < p.right; column += 1) {
    const x = (column - eye.middle) / scale;
    const lamp = Math.min(1, lampsAt(post.z, x)) * (fog > 0.05 ? 0.38 * (1 - own) : 0.5) + lamplit * 0.1;
    const place = (x + drift) * (fog > 0.05 ? 9 : 14);
    // How it lies changes slowly up it, so every other row takes after the one above.
    let share = 0;
    for (let row = top; row < last; row += 1) {
      const up = (foot - row) / tall;
      if (!((row - top) & 1)) {
        const lump = lumpsAt(place, up * 15 + post.i * 5) - 0.36 - up * 0.2;
        share = lump <= 0 ? 0 : Math.min(1, lump * 5) * thick * Math.min(1, (1 - up) * 2.4) * Math.min(1, up * 3.4);
      }
      if (!share) continue;
      const at = row * p.width + column;
      p.level[at] = mix(p.level[at], own + lamp * beamed(up * tall / scale, post.z), share);
    }
  }
}

/** Rain a long way off, hanging from the clouds in curtains that cross the valley with the wind. */
export function drawCurtains(p, horizon, bearings, { air, tick, g }) {
  const wind = windAt(tick, air);
  const lean = wind * 0.05;
  const [strong, foot] = [Math.min(0.5, 0.17 * air.rain), Math.min(p.height, Math.ceil(horizon + 3 * g))];
  // Far off and soft, so worked out for four pixels at a time.
  for (let row = 0; row < foot; row += 2) {
    const down = row / Math.max(1, horizon);
    for (let column = p.left; column < p.right; column += 2) {
      const place = bearings[column] * 163 + (down * horizon * lean) / g * 0.4 + tick * 0.018 * wind;
      const share = clamp((lumpsAt(place, 21) - 0.47) * 4.5) * strong * rise(down, 0.12, 0.7);
      if (share <= 0) continue;
      const line = lumpsAt(place * 9, 40 + down * 3) - 0.5; // and the lines of it
      const tone = air.haze * 1.08 + air.low * 0.26 + line * 0.12;
      for (let y = row; y < Math.min(foot, row + 2); y += 1) for (let x = column; x < Math.min(p.right, column + 2); x += 1) p.level[y * p.width + x] = mix(p.level[y * p.width + x], tone, share);
    }
  }
}

/** What stands along a wet road, upside down in it: every light and every bright wall, broken up by the ripples.
 * `film` holds how much water lies on each pixel of road, and `was` how bright it was before anything stood in front of it. */
export function drawMirror(p, { horizon, g }, { film, was, tick, wet }) {
  const { width, height, level, left, right } = p;
  const top = Math.max(1, Math.ceil(horizon));
  for (let row = top; row < height; row += 1) {
    const deep = row - horizon;
    const shake = (speck(row, tick >> 3) - 0.5) * Math.min(9 * g, deep * 0.12);
    const from = Math.round(horizon - deep * 0.82 + shake);
    if (from < 0) break;
    const aside = Math.round((speck(row, (tick >> 2) + 77) - 0.5) * 3 * g);
    const strong = wet * 0.6 * Math.exp(-deep / (120 * g));
    for (let column = left, at = row * width + left; column < right; column += 1, at += 1) {
      if (!film[at] || level[at] !== was[at]) continue;
      const above = level[from * width + clamp(column + aside, 0, width - 1)];
      // Never up to white, or the lines on the road would be lost in it.
      if (above > 0.3 && level[at] < 0.84) level[at] = Math.min(0.84, level[at] + Math.min(0.6, above - 0.3) * strong * film[at]);
    }
  }
}
