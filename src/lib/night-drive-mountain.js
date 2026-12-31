// What makes a mountain road one: cliffs it's cut into, water coming down them, and the mast on the summit, which
// you can see from a long way off in the direction it really is. No React.
import { outBy } from "./night-drive-roads.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const speck = (x, y = 0) => {
  let h = Math.imul((x | 0) ^ Math.imul(y | 0, 668265263), 374761393);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** The same, but running smoothly from one whole number to the next. */
const drift = (x, y) => {
  const on = x - Math.floor(x);
  return mix(speck(Math.floor(x), y), speck(Math.floor(x) + 1, y), on * on * (3 - 2 * on));
};
const SEG = 4; // metres between readings, as in the roads
export const TALL = 72; // metres, the mast

// A face of rock, worked out once: [WIDE, HIGH] pixels, GRAIN to a metre, and the same again when it runs out.
const [WIDE, HIGH, GRAIN] = [512, 192, 16];
let face = null;
function rockFace() {
  if (face) return face;
  // Flat planes that meet at edges: how far out the rock stands at each place, from corners joined by straight lines.
  const out = new Float32Array(WIDE * HIGH);
  for (const [across, down, deep, seed] of [[64, 48, 1.5, 1], [32, 32, 0.8, 2], [16, 12, 0.4, 3], [8, 6, 0.16, 4]]) for (let y = 0; y < HIGH; y += 1) for (let x = 0; x < WIDE; x += 1) {
    // Leaning, the way the beds of rock lie.
    const [a, b] = [(((x + Math.floor(y / 3)) % WIDE) + 0) / across, y / down];
    const [m, n] = [Math.floor(a), Math.floor(b)];
    const [u, v] = [a - m, b - n];
    const at = (i, j) => speck(((m + i) % (WIDE / across)) + seed * 97, ((n + j) % (HIGH / down)) + seed * 31);
    out[y * WIDE + x] += deep * (u + v < 1 ? at(0, 0) + (at(1, 0) - at(0, 0)) * u + (at(0, 1) - at(0, 0)) * v : at(1, 1) + (at(0, 1) - at(1, 1)) * (1 - u) + (at(1, 0) - at(1, 1)) * (1 - v));
  }
  const tones = new Float32Array(WIDE * HIGH);
  const lies = new Float32Array(WIDE * HIGH);
  for (let y = 0; y < HIGH; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const here = out[y * WIDE + x];
    const beside = out[y * WIDE + ((x + 2) % WIDE)] - here;
    const above = out[((y + 2) % HIGH) * WIDE + x] - here; // rows go up from the foot
    // Lit from above and from the left. A place that goes back as it goes up is a ledge.
    const crack = speck(x, y) > 0.35 && Math.abs(((x + out[y * WIDE + x] * 26) % 57) - 28) < 0.8 ? 0.5 : 1;
    tones[y * WIDE + x] = clamp(0.36 - above * 2.6 + beside * 1.5 + (speck(x, y + 700) - 0.5) * 0.09, 0.07, 0.86) * crack;
    lies[y * WIDE + x] = clamp(-above * 9 - 0.25);
  }
  face = { tones, lies };
  return face;
}

/** How much higher than its bank a cliff stands here, so its top is never a straight line. */
export const cragTop = (metres) => 1 + drift(metres / 17, 3) * 1.15 + drift(metres / 3.1, 4) * 0.22;
/**
 * A waterfall on the rock, whose own tone is `rock`: `across` metres from the middle of the stream and `up` from its foot, on a cliff this `high`. It drops
 * from one ledge to the next, wider below each, in strands that fall at their own pace, with dark wet rock beside it and spray where it lands.
 */
function waterAt(rock, across, up, high, tick) {
  const step = high / 3; // from ledge to ledge
  const [ledge, below] = [Math.floor(up / step), 1 - (up / step) % 1]; // which drop this is, and how far down it
  const middle = (speck(ledge, 21) - 0.5) * 1.1 * Math.min(1, ledge); // each a little to one side of the last
  const half = 0.55 + (2 - Math.min(2, ledge)) * 0.4 + below * 0.35 + (drift(up * 1.7, 31) - 0.5) * 0.35;
  const away = Math.abs(across - middle);
  const run = Math.floor((across - middle) * 6 + 60);
  const strand = speck(run, Math.floor(up * 1.1 + tick * (0.08 + speck(run, 8) * 0.05)));
  // Spray at the foot, thinning as it goes up and out, never the same twice.
  const spray = clamp(1.7 - up - away * 0.42) * (0.35 + speck(Math.floor(across * 5), Math.floor(up * 5) + (tick >> 3)) * 0.65);
  let tone = rock;
  if (away < half * (0.8 + strand * 0.25)) {
    const inside = 1 - (away / half) ** 2;
    tone = 0.1 + strand ** 1.6 * 0.42 + inside * 0.05; // dark between the strands, so you can see it fall
    if (below < 0.12) tone = 0.58; // it catches the light going over the edge
    else if (below > 0.86 && ledge) tone = 0.36 + strand * 0.26; // and breaks where it lands
  } else if (away < half + 1) tone *= 0.42 + (away - half) * 0.4;
  return mix(tone, 0.56, spray * 0.7);
}

/**
 * A stretch of cliff. `near` and `far` are its ends as [column, foot row, pixels to a metre], and `tall` and `nextTall` how
 * high the bank is at each. `falls` are the places along the road, in metres, where a stream comes over it.
 */
export function drawCrag(p, near, far, tall, nextTall, metres, long, [shade, other], [haze, fog], { snow, tick, falls = [], floor }) {
  const [[x, y, size], [nx, ny, ns]] = [near, far];
  const wide = nx - x;
  if (Math.abs(wide) < 0.01) return;
  const [first, last] = [Math.max(p.left, Math.ceil(Math.min(x, nx))), Math.min(p.right - 1, Math.floor(Math.max(x, nx)))];
  const { tones, lies } = rockFace();
  const stream = falls.find((at) => at > metres - 8 && at < metres + long + 8);
  for (let column = first; column <= last; column += 1) {
    const share = clamp((column - x) / wide);
    const here = mix(size, ns, share);
    const on = (share * ns) / here;
    const along = metres + on * long;
    const foot = mix(y, ny, share);
    const high = mix(tall, nextTall, on) * cragTop(along);
    const light = mix(shade, other, share);
    const until = Math.min(p.height, floor, Math.ceil(foot));
    const wet = stream === undefined ? 9 : Math.abs(along - stream);
    for (let row = Math.max(0, Math.ceil(foot - high * here)); row < until; row += 1) {
      const up = (foot - row) / here;
      const cell = (((Math.floor(up * GRAIN) * WIDE) % (WIDE * HIGH)) + (Math.floor(along * GRAIN) & (WIDE - 1))) | 0;
      let tone = tones[cell];
      if (high - up < 0.2 + speck(along * 3, 5) * 0.25) tone = 0.26 + speck(along * 9, row) * 0.34; // turf along the top
      else if (lies[cell] > 0.75 && here > 4) tone = 0.24 + speck(along * 11, row) * 0.34; // and on the ledges
      if (snow > 0.05 && (lies[cell] > 0.3 || high - up < 0.4)) tone = mix(tone, 0.8, snow);
      if (wet < 4) tone = waterAt(tone, along - stream, up, high, tick);
      p.level[row * p.width + column] = mix(Math.min(0.92, tone * light * (0.75 + 0.27 * Math.min(1, up))), haze, fog);
    }
  }
}

/** The mast, standing on [x, y] at `s` pixels to a metre: a lattice, the wires that hold it up, and its red lamps. */
export function drawMast(p, x, y, s, tone, floor, tick, haze = 0, fog = 0) {
  const at = (value) => mix(value, haze, fog);
  const half = Math.max(0.35, 0.95 * s);
  const line = (fromX, fromY, toX, toY, value) => {
    // Only what's in the picture and above whatever is in front.
    const steps = Math.min(900, Math.ceil(Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1)));
    for (let i = 0; i <= steps; i += 1) {
      const row = Math.round(mix(fromY, toY, i / steps));
      if (row < floor) p.set(Math.round(mix(fromX, toX, i / steps)), row, value);
    }
  };
  if (s > 0.3) for (const [up, out] of [[0.94, 30], [0.62, 22], [0.32, 13]]) for (const side of [-1, 1]) line(x, y - up * TALL * s, x + side * out * s, y, at(tone * 0.6));
  for (const side of [-1, 1]) p.rect(x + side * half - (side > 0 ? 0 : Math.max(1, 0.16 * s)), y - TALL * s, Math.max(1, 0.16 * s), TALL * s, at(tone * (side < 0 ? 1.7 : 1.1)), floor);
  if (s > 1) for (let k = 0; k < TALL / 2; k += 1) {
    const [low, high] = [y - k * 2 * s, y - (k + 1) * 2 * s];
    if (high > p.height || low < 0) continue;
    line(x - half, low, x + half, high, at(tone));
    line(x + half, low, x - half, high, at(tone * 0.75));
    p.rect(x - half, high, half * 2, Math.max(1, 0.1 * s), at(tone * 1.4), floor);
  }
  p.rect(x - 0.08 * s, y - (TALL + 7) * s, Math.max(1, 0.16 * s), 7 * s, at(tone * 1.4), floor);
  // Drums and dishes, facing every way there's somebody to hear.
  if (s > 0.8) for (const [up, side] of [[0.88, -1], [0.8, 1], [0.7, -1], [0.55, 1]]) p.disc(x + side * (0.95 * s + 0.9 * s), Math.min(floor - 1, y - up * TALL * s), 0.95 * s, at(tone * 1.9));
  if (tick % 100 < 60) for (const up of [TALL + 7, TALL * 0.66, TALL * 0.33]) {
    const row = y - up * s;
    if (row >= floor) continue;
    p.glow(x, row, clamp(2.2 * s, 5, 34), 0.75 * (1 - fog * 0.6), floor);
    p.rect(x - Math.max(1, 0.3 * s) / 2, row, Math.max(1, 0.3 * s), Math.max(1, 0.3 * s), 1.1 - fog * 0.4, floor);
  }
}

const known = new WeakMap();
/** Where the road goes on the map, with what's left over at the end taken out a long way from the mast. */
function mapOf(road) {
  if (known.has(road)) return known.get(road);
  if (road.back) {
    const map = mapOf(road.from); // the same places, with the road through them the other way
    known.set(road, { ...map, x: map.x.slice().reverse(), z: map.z.slice().reverse() });
    return known.get(road);
  }
  const [i] = Object.entries(road.landmarks).find(([, list]) => list.some(({ kind }) => kind === "mast"));
  const [index, { out }] = [Number(i), road.landmarks[i].map((one) => ({ ...one, out: outBy(one.out) })).find(({ kind }) => kind === "mast")];
  const [x, z] = [new Float32Array(road.count + 1), new Float32Array(road.count + 1)];
  for (let n = 0; n < road.count; n += 1) {
    x[n + 1] = x[n] + Math.sin(road.heading[n]) * SEG;
    z[n + 1] = z[n] + Math.cos(road.heading[n]) * SEG;
  }
  const [overX, overZ] = [x[road.count], z[road.count]];
  const mast = { x: x[index] + out * Math.cos(road.heading[index]), z: z[index] - out * Math.sin(road.heading[index]), y: road.height[index] };
  const from = index + Math.floor((road.count - index) * 0.3);
  for (let n = from; n <= road.count; n += 1) {
    const share = (n - from) / (road.count - from);
    x[n] -= overX * share;
    z[n] -= overZ * share;
  }
  const made = { x, z, mast };
  known.set(road, made);
  return made;
}

/** How far across and how deep the mast is from a place on the road, looking a certain way: [across, deep]. */
export function mastFrom(road, { start, across, facing }) {
  const { x, z, mast } = mapOf(road);
  const i = Math.floor(start / SEG) % road.count;
  const [on, h] = [(start % SEG) / SEG, road.heading[i]];
  const [dx, dz] = [mast.x - mix(x[i], x[i + 1], on) - across * Math.cos(h), mast.z - mix(z[i], z[i + 1], on) + across * Math.sin(h)];
  return [dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing)];
}

/** The summit against the sky, and the mast on it. Drawn before the road, so whatever's nearer hides it. */
export function drawSummit(p, road, eye, view, air, tick) {
  const [side, deep] = mastFrom(road, view);
  if (deep < 6 || Math.abs(side) > deep * 3) return;
  const s = eye.reach / deep;
  const { mast } = mapOf(road);
  const [x, y] = [eye.middle + side * s, eye.horizon + (eye.up - mast.y) * s];
  const fog = 1 - Math.exp(-deep / (air.clear * 2.4));
  const away = clamp((deep - 260) / 260);
  if (away) {
    // Its shoulders go down in steps, with rock showing on them.
    const [from, to] = [Math.max(p.left, Math.floor(x - 560 * s)), Math.min(p.right - 1, Math.ceil(x + 560 * s))];
    for (let column = from; column <= to; column += 1) {
      const out = (column - x) / s;
      const slope = Math.abs(out) / 560;
      const top = mast.y - 118 * slope ** 0.85 + (drift(out / 46 + 60, 21) - 0.5) * 26 * Math.min(1, slope * 5) + (drift(out / 11 + 90, 22) - 0.5) * 5;
      const row = Math.round(eye.horizon + (eye.up - top) * s);
      for (let at = Math.max(0, row); at <= Math.min(p.height - 1, eye.horizon); at += 1) {
        const down = (at - row) / s;
        const rock = speck(Math.floor(out / 7 + down / 9), Math.floor(down / 6)) > 0.72 ? 0.035 : 0;
        const tone = mix(0.045 + air.dark * 0.42 + rock + (at === row ? 0.05 + air.dark * 0.2 : 0), 0.55, air.snow * 0.6);
        const cell = at * p.width + column;
        p.level[cell] = mix(p.level[cell], mix(tone, air.haze, fog), away);
      }
    }
  }
  drawMast(p, x, y, s, 0.12 + air.dark * 0.7, Infinity, tick, air.haze, fog);
}
