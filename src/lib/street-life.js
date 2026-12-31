// What moves in High Street's town when nobody's taking a turn: the wind, and everything it gets hold of (the banner, trees, awnings,
// clouds and leaves), the birds on the roofs, whoever's out for a walk, and each place answering a hand held over it or pressed.
// It's drawn over a town already drawn (high-street-draw.js), and none of it is in the rules or saved. No React.
import { AIR, CAT, FAR_BASE, FRONTS, HIGH, LINE, NEAR_BASE, TREES, WALKERS, WIDE, coat, FACES, spot, walkerAt } from "./high-street-draw.js";
import { charge, priceOf, PLACES, FAR } from "./high-street-rules.js";
import { wideOf, write } from "./high-street-letters.js";
import { Light } from "./night-drive-light.js";
import { athlete } from "./sports-ground-athletes.js";
import { limb, mix, speck } from "./sports-ground-people.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const placed = (id) => PLACES.findIndex((one) => one.id === id);
/** How long a place takes to answer being pressed, in seconds, and how far into it the page about it opens. */
export const ANSWER = 0.9, OPENS = 0.42;
const BREEZE = { clear: 0.35, rain: 0.8, snow: 0.45, fog: 0.08 };
export const SKIES = ["clear", "rain", "snow", "fog"];
const TRAIN_FOR = 3.3, GATES_FOR = 0.7;

/** Where everything is on the front of the shop at `at`. */
function shape(at) {
  const { id } = PLACES[at], [, , high, roof, up, side] = FRONTS[id], base = at < FAR ? FAR_BASE : NEAR_BASE, x = Math.round(spot(at).x - 32);
  return { x, base, top: base - high, up, roof, door: side > 0 ? x + 47 : x + 4, pane: side > 0 ? x + 5 : x + 23, side };
}
const SHAPES = PLACES.map(({ shop }, at) => (shop ? shape(at) : null));
/** Where a bird can sit: the ridges and roof edges, and the fence of the yard. */
const PERCHES = [...SHAPES.flatMap((one) => {
  if (!one) return [];
  const y = one.top - one.up;
  return one.roof === "gable" ? [[one.x + 32, y - 1]] : [[one.x + 22, y], [one.x + 44, y]];
}), [284, FAR_BASE - 63], [306, FAR_BASE - 63], [1243, 178], [1266, 178]];

/** Everything that's moving. `seeds` is there so that two streets don't move alike. */
export function createLife(random = Math.random) {
  const free = PERCHES.map((_, i) => i).sort(() => random() - 0.5);
  return {
    time: random() * 60, wind: 0.35, gust: 0, drift: random() * 900, blown: 0,
    birds: free.slice(0, 15).map((perch) => ({ perch, from: null, t: 0, long: 1, face: random() < 0.5 ? -1 : 1, seed: random() * 40 })),
    flock: { x: -200, y: 18, wait: 4 + random() * 8 }, leaves: [],
    banner: { x: 0, y: 0, vx: 0, vy: 0, at: LINE, held: false }, hang: 0, // how much lower it's strung, where the top of the town is out of the window
    walkers: WALKERS.map(() => ({ far: random() * 1200, waving: 0 })),
    puss: { turn: 1, up: 0, vy: 0, blink: false }, hand: null,
    hot: null, warm: 0, poked: null, train: null, bus: null,
  };
}
export const BANNER = (() => { const wide = wideOf("HIGH STREET", 4) + 20; return { x: Math.round(LINE - wide / 2), y: 4, w: wide, h: 40, sag: 8 }; })();
const waveAt = (life, u, c) => {
  const windy = Math.abs(life.wind);
  return (Math.sin(c * 0.05 - life.time * 3.4) * (0.7 + 2.4 * windy) + Math.sin(c * 0.021 - life.time * 1.9 + 1) * (0.4 + 1.4 * windy)) * Math.sin(Math.PI * u) ** 0.7;
};
const tugAt = ({ banner }, c, u) => Math.exp(-(((BANNER.x + c - banner.at) / 74) ** 2)) * Math.min(1, Math.sin(Math.PI * u) * 2.4);
/** Whether there's cloth at x, y. */
/** The furthest down it can be strung and still leave the shops' names to be read. */
export const HANGS = 40;
export const onBanner = (x, y, hang = 0) => x > BANNER.x && x < BANNER.x + BANNER.w && y > BANNER.y + hang && y < BANNER.y + hang + BANNER.h + BANNER.sag * Math.sin((Math.PI * (x - BANNER.x)) / BANNER.w) + 4;

const others = (life) => { const taken = new Set(life.birds.map(({ perch }) => perch)); return PERCHES.map((_, i) => i).filter((i) => !taken.has(i)); };
function fly(life, bird, random) {
  if (bird.from) return;
  const here = PERCHES[bird.perch], open = others(life), far = open.filter((i) => Math.abs(PERCHES[i][0] - here[0]) > 90), to = (far.length ? far : open)[Math.floor(random() * (far.length || open.length))];
  if (to === undefined) return;
  Object.assign(bird, { from: here, perch: to, t: 0, long: clamp(Math.hypot(PERCHES[to][0] - here[0], PERCHES[to][1] - here[1]) / 190, 0.9, 4), face: Math.sign(PERCHES[to][0] - here[0]) || 1 });
}
/** Everything sitting within `reach` of a place goes up. Says whether anything did. */
export function startle(life, x, y, reach, random = Math.random) {
  const near = life.birds.filter((bird) => !bird.from && Math.hypot(PERCHES[bird.perch][0] - x, PERCHES[bird.perch][1] - y) < reach);
  near.forEach((bird) => fly(life, bird, random));
  return near.length > 0;
}
function shed(life, [x, base, high, r], many, random) {
  for (let i = 0; i < many && life.leaves.length < 60; i += 1) life.leaves.push({ x: x + (random() - 0.5) * r * 1.6, y: base - high + random() * r * 2, vy: 7 + random() * 9, seed: random() * 9, ground: base + random() * 24 });
}
/** The big tree on the green, which is drawn with the green. */
const GREENS = [spot(placed("green")).x - 17, NEAR_BASE, 85, 15];

/** A hand moving over the town, at x, y: fast enough and it's a gust. Whatever it goes near takes notice. */
export function handAt(life, x, y, now, random = Math.random) {
  const was = life.hand, passed = was ? Math.max(0.008, (now - was.now) / 1000) : 1;
  const speed = was ? (x - was.x) / passed : 0;
  life.hand = { x, y, now };
  if (Math.abs(speed) > 500) life.gust = clamp(life.gust + clamp(speed / 9000, -0.5, 0.5), -1.7, 1.7);
  if (onBanner(x, y, life.hang) && !life.banner.held && was) { life.banner.at = x; life.banner.vx += clamp(speed * 0.05, -60, 60); life.banner.vy += clamp(((y - was.y) / passed) * 0.05, -60, 60); }
  return startle(life, x, y, 20, random);
}
/** The banner, taken hold of at x and pulled by dx, dy. It gives less the further it's pulled. */
export function tugBanner(life, x, dx, dy) {
  Object.assign(life.banner, { held: true, at: x, x: Math.tanh(dx / 60) * 34, y: Math.tanh(dy / 60) * 34, vx: 0, vy: 0 });
}
/** Let go of. Says whether it was pulled hard enough to crack like a sheet, which sends the birds up. */
export function dropBanner(life, random = Math.random) {
  const { banner } = life, hard = Math.hypot(banner.x, banner.y) > 14;
  banner.held = false;
  if (hard) startle(life, LINE, 30, 230, random);
  return hard;
}
/** Something in the town pressed that isn't a place: the cat, or somebody out for a walk. Says which. */
export function pressLife(life, x, y) {
  if (Math.abs(x - CAT[0]) < 11 && y > CAT[1] - 17 && y < CAT[1] + 5) { if (!life.puss.up) life.puss.vy = 62; return "cat"; }
  const i = life.walkers.findIndex(({ far }, k) => Math.abs(walkerAt(k, far) - x) < 10 && y > 142 && y < 184);
  if (i < 0) return null;
  life.walkers[i].waving = 1.8;
  return "walker";
}
/** A place pressed: it answers, and what's sitting on it leaves. Says what sort of answer it is, for the sound. */
export function pokePlace(life, at, g, random = Math.random) {
  const { id, shop } = PLACES[at], [x, y, w] = spot(at).box;
  life.poked = { at, t: 0 };
  startle(life, x + w / 2, y, id === "clock" ? 260 : 60, random);
  if (id === "green") { shed(life, GREENS, 26, random); life.gust = clamp(life.gust + 0.5, -1.7, 1.7); }
  if (["crossing", "station"].includes(id) && life.train === null) { life.train = 0; return "gates"; }
  if (id === "bus" && life.bus === null) { life.bus = WIDE + 40; return "bus"; }
  if (id === "clock") return "clock";
  return shop ? (g.shops[id].owner === null ? "rattle" : "door") : null;
}

/** On by `dt` seconds. `hot` is the place a hand's over, or the one being read about. */
export function stepLife(life, dt, { sky = "clear", hot = null, quiet = false }, random = Math.random) {
  life.time += dt;
  life.gust *= Math.exp(-dt * 0.8);
  const { time, banner, flock, puss } = life;
  const swell = Math.sin(time * 0.31) * 0.6 + Math.sin(time * 0.83 + 2) * 0.4;
  life.wind = (BREEZE[sky] ?? 0.35) * (1 + swell * 0.8) + life.gust;
  life.drift += dt * (2.5 + life.wind * 9);
  life.blown += dt * life.wind * 60;
  if (hot !== null && hot !== life.hot) { life.hot = hot; life.warm = 0; }
  life.warm = clamp(life.warm + (hot === null ? -dt * 5 : dt * 7), 0, 1);
  if (!life.warm && hot === null) life.hot = null;
  if (life.poked && (life.poked.t += dt) > ANSWER) life.poked = null;
  if (!banner.held) for (const [k, v] of [["x", "vx"], ["y", "vy"]]) {
    for (let i = 0; i < 4; i += 1) { banner[v] += (-banner[k] * 190 - banner[v] * 3.4) * (dt / 4); banner[k] = clamp(banner[k] + banner[v] * (dt / 4), -36, 36); }
  }
  const night = quiet;
  for (const bird of life.birds) {
    if (bird.from) { bird.t += dt / bird.long; if (bird.t >= 1) { bird.from = null; bird.t = 0; } }
    else if (!night && sky !== "rain" && random() < dt * (0.012 + Math.max(0, Math.abs(life.wind) - 0.9) * 0.2)) fly(life, bird, random);
  }
  if (flock.wait > 0) { flock.wait -= dt; if (flock.wait <= 0) Object.assign(flock, { x: -60, y: 10 + random() * 16, wait: night || sky !== "clear" ? 20 : 0 }); }
  else { flock.x += dt * (52 + life.wind * 20); if (flock.x > WIDE + 90) flock.wait = 9 + random() * 14; }
  if (random() < dt * Math.max(0, Math.abs(life.wind) - 0.25) * 2.4) shed(life, random() < 0.4 ? GREENS : TREES[Math.floor(random() * TREES.length)], 1, random);
  for (const leaf of life.leaves) { leaf.x += dt * (life.wind * 52 + Math.sin(time * 3 + leaf.seed) * 12); leaf.y = Math.min(leaf.ground, leaf.y + dt * leaf.vy * (1 + Math.sin(time * 4 + leaf.seed) * 0.7)); leaf.lain = (leaf.lain ?? 0) + (leaf.y >= leaf.ground ? dt : 0); }
  life.leaves = life.leaves.filter(({ x, lain }) => lain < 5 && x > -9 && x < WIDE + 9);
  life.walkers.forEach((one, i) => { if (one.waving > 0) one.waving = Math.max(0, one.waving - dt); else one.far += dt * (5 + i * 1.3); });
  if (life.hand) { const { x, y } = life.hand; puss.turn = clamp((x - CAT[0]) / 30, -1, 1); life.walkers.forEach((one, i) => { if (!one.waving && y > 142 && y < 184 && Math.abs(walkerAt(i, one.far) - x) < 9) one.waving = 0.6; }); }
  else puss.turn = Math.sin(time / 5) > 0 ? 1 : -1;
  puss.blink = time % 4.7 < 0.14;
  if (puss.up || puss.vy) { puss.up += puss.vy * dt; puss.vy -= 210 * dt; if (puss.up <= 0) { puss.up = 0; puss.vy = 0; } }
  if (life.train !== null && (life.train += dt) > TRAIN_FOR) life.train = null;
  if (life.bus !== null && (life.bus -= dt * 230) < -60) life.bus = null;
}
/** How far through the town a train nobody's waiting for has got, 0 to 1, and whether the gates are down for it. */
export const trainAt = ({ train }) => (train === null || train < GATES_FOR ? null : (train - GATES_FOR) / (TRAIN_FOR - GATES_FOR));
export const gatesDown = (life) => life.train !== null || (life.warm > 0.4 && PLACES[life.hot]?.id === "crossing");

// Clouds: [middle, height, how many puffs]. They go right round, behind the hills.
const CLOUDS = [[118, 17, 5], [330, 13, 4], [468, 24, 6], [560, 12, 3], [760, 20, 6], [902, 11, 4], [1066, 23, 5], [1190, 14, 4]], ROUND_SKY = WIDE + 180;
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bird = (p, x, y, wing, tone) => { x = Math.round(x); y = Math.round(y); p.rect(x - 1, y, 3, 1, tone); for (const s of [-1, 1]) { p.set(x + s * 2, y - (wing > 0 ? 1 : 0), tone); p.set(x + s * 3, y - (wing > 0 ? 2 : -1), tone); } };
export function drawSky(p, life, { sky, day }) {
  if (sky === "fog" || !p.air) return;
  const dark = ease(0.42, 0.95, day), dusk = Math.exp(-(((day - 0.66) / 0.13) ** 2)), clear = sky === "clear", light = mix(1, 0.33, dark);
  const put = (x, y, tone, over) => { if (x < 0 || x >= WIDE || y < 0 || y >= AIR) return; const i = y * WIDE + x; if (p.air[i]) p.level[i] = over ? mix(p.level[i], tone, 0.6) : Math.max(p.level[i], tone); };
  CLOUDS.forEach(([cx, cy, n], c) => {
    const from = Math.round(((cx + life.drift * (0.7 + (c % 3) * 0.22)) % ROUND_SKY) - 90);
    for (let k = 0; k < n; k += 1) {
      const r = (6 + speck(k, cx) * 7) * (clear ? 1 : 1.35), mx = from + k * 10;
      for (let y = Math.ceil(-r); y < r * 0.35; y += 1) {
        const half = Math.sqrt(Math.max(0, r * r - y * y)), row = cy + y, dim = mix(1, light, clamp((row - 24) / 30, 0, 1));
        const tone = (clear ? mix(y < -r * 0.3 ? 1 : 0.86, 0.13, dark) - dusk * (y < 0 ? 0.3 : 0) : mix(y < -r * 0.3 ? 0.7 : 0.5, 0.08, dark)) * dim;
        for (let x = Math.ceil(mx - half); x < mx + half; x += 1) put(x, row, tone, !clear);
      }
    }
  });
  if (life.flock.wait <= 0) for (let i = 0; i < 7; i += 1) {
    const x = Math.round(life.flock.x - Math.ceil(i / 2) * 11), y = Math.round(life.flock.y + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 3 + Math.sin(life.time * 2 + i)), up = Math.sin(life.time * 9 + i * 1.7) > 0 ? 1 : 0, tone = mix(0.12, 0.5, dark);
    for (const [a, b] of [[0, 0], [1, 0], [-1, -up], [2, -up], [-2, -up * 2 + (up ? 0 : 1)], [3, -up * 2 + (up ? 0 : 1)]]) if (x + a >= 0 && x + a < WIDE && y + b >= 0 && p.air[(y + b) * WIDE + x + a]) p.level[(y + b) * WIDE + x + a] = tone;
  }
}

const spare = new Float32Array(90 * 130);
/** Moves what's in a box about, by `by(column, row)` = [across, down], as if it were cloth. Its edges stay put. */
function sway(p, [x, y, w, h], by) {
  [x, y, w, h] = [x, y, w, h].map(Math.round);
  const [left, top, right, bottom] = [Math.max(0, x), Math.max(0, y), Math.min(WIDE, x + w), Math.min(HIGH, y + h)], wide = right - left;
  for (let r = top; r < bottom; r += 1) spare.set(p.level.subarray(r * WIDE + left, r * WIDE + right), (r - top) * wide);
  for (let r = top; r < bottom; r += 1) for (let c = left; c < right; c += 1) {
    const [dx, dy] = by(c - x, r - y), edge = Math.min(1, (Math.min(c - x, x + w - 1 - c)) / 3);
    const from = clamp(Math.round(c - dx * edge), left, right - 1), row = clamp(Math.round(r - dy), top, bottom - 1);
    if (from !== c || row !== r) p.level[r * WIDE + c] = spare[(row - top) * wide + from - left];
  }
}
const cloth = (() => {
  const { w, h } = BANNER, p = new Light(w, h);
  p.rect(0, 0, w, h, (c, r) => (c < 1 || r < 1 || c >= w - 1 || r >= h - 1 ? 0.03 : c < 4 || r < 4 || c >= w - 4 || r >= h - 4 ? 0.94 : 0.07));
  write(p, 10, 6, "HIGH STREET", 0.98, 4);
  return p;
})();
/** The cloth over the line, tied at its four corners and nowhere else. */
export function drawBanner(p, life, day = 0) {
  const { x, w, h, sag } = BANNER, y = BANNER.y + life.hang, light = mix(1, 0.78, ease(0.5, 0.95, day)), { banner } = life;
  for (const [from, to] of [[x, x - 27], [x + w - 1, x + w + 26]]) for (const at of [y + 1, y + h - 2]) limb(p, from, at, to, at + (at > 20 ? 3 : -3), 1.4, 0.12);
  let before = 0;
  for (let c = 0; c < w; c += 1) {
    const u = c / (w - 1), hang = Math.sin(Math.PI * u), pull = tugAt(life, c, u), wave = waveAt(life, u, c), down = sag * hang + wave + pull * banner.y, slope = c ? down - before : 0;
    before = down;
    for (let r = 0; r < h; r += 1) {
      const lean = (r / h) * hang * (life.wind * 4 + Math.sin(life.time * 2.2 + c * 0.03) * 1.2 * Math.abs(life.wind)) + pull * banner.x, from = Math.round(c - lean);
      if (from < 0 || from >= w) continue;
      const v = cloth.level[r * w + from];
      p.set(x + c, y + r + Math.round(down + (r / h) * pull * banner.y * 0.25), clamp((v < 0.2 ? v + 0.05 + slope * 0.16 : v * (1 + slope * 0.5)) * light, 0.02, 1));
    }
  }
}

const peep = new Light(34, 23), worn = new Map();
const dressed = (name, v) => { const key = `${name}${v}`; if (!worn.has(key)) { const dim = (o) => Object.fromEntries(Object.entries(o).map(([k, one]) => [k, typeof one === "number" && !["tall", "wide"].includes(k) ? one * v : one])); worn.set(key, [dim(coat(name)), dim(FACES[name])]); } return worn.get(key); };
/** A price on a card, hung over the door by a string. */
function hung(p, x, y, words, swing) {
  const w = wideOf(words, 1) + 8, left = Math.round(x - w / 2 + swing);
  limb(p, x, y - 5, x + swing, y, 1, 0.05);
  p.rect(left - 1, y - 1, w + 2, 14, 0.03); p.rect(left, y, w, 12, 0.98); write(p, left + 4, y + 3, words, 0.04, 1);
}
/** A shop with a hand over it, or just pressed: it comes forward, its window warms, and whoever keeps it waves, or looks out under the shutter. */
function answers(p, life, at, k, knock, { g, day, shut, toLet }) {
  const { id, keeper } = PLACES[at], one = SHAPES[at], { owner } = g.shops[id] ?? {}, [bx, by, bw, bh] = spot(at).box, { time } = life;
  // Only what's built is lit, not the sky or the road past the slope of its roof.
  const built = (c, r) => !(r < AIR && p.air?.[r * WIDE + c]) && (!one || r >= one.top || one.roof === "flat" || Math.abs(c - one.x - 32) <= (one.roof === "gable" ? 34 * ((r - one.top + one.up + 4) / one.up) : 33 - Math.max(0, (one.top - r) * (one.roof === "slate" ? 0.7 : 1.6))));
  const swell = (x, y, w, h, by2) => { for (let r = Math.max(0, y); r < Math.min(HIGH, y + h); r += 1) for (let c = Math.max(0, x); c < Math.min(WIDE, x + w); c += 1) if (built(c, r)) p.level[r * WIDE + c] = Math.min(1, p.level[r * WIDE + c] * by2 + 0.015); };
  if (!one) {
    swell(bx, by, bw, bh, 1 + 0.2 * k);
    const base = at < FAR ? FAR_BASE : NEAR_BASE, x = Math.round(spot(at).x - 32), more = k * (1 + knock * 1.6);
    if (id === "office") sway(p, [x + 6, base - 47, 36, 38], (c, r) => [Math.sin(time * 8 + c * 0.6) * 1.1 * more * ((r % 9) / 9), 0]);
    if (id === "notice") sway(p, [x + 11, base - 54, 42, 34], (c, r) => [0, Math.sin(time * 9 + c * 0.45 + r * 0.1) * 1.2 * more]);
    if (id === "market") sway(p, [x + 1, base - 56, 62, 24], (c) => [0, Math.sin(time * 7 + c * 0.3) * 1.7 * more]);
    if (id === "yard") sway(p, [x + 9, base - 46, 24, 45], (c, r) => [Math.sin(time * 6) * 2.2 * more * (1 - r / 45), 0]);
    if (id === "green") sway(p, [GREENS[0] - 17, NEAR_BASE - 86, 36, 46], (c, r) => [Math.sin(time * 11) * 1.6 * more * (1 - r / 50), 0]);
    if (id === "clock") { p.glow(26, 98, 34 + knock * 26, (0.35 + knock * 0.5) * k); }
    if (id === "station") for (const lamp of [595, 683]) p.glow(lamp + 1, 234, 26, 0.45 * k);
    if (id === "bus") p.glow(WIDE - 26, 196, 32, 0.35 * k);
    return;
  }
  const closed = owner === null || shut(id), lift = Math.round(3 * k + knock * 2), { x, base, top, up, door, pane } = one, roof = top - up - (one.roof === "flat" || one.roof === "round" ? 2 : 5);
  // Forward: the whole front up a little, and its shadow under it.
  for (let r = Math.max(0, roof); r < base + 10; r += 1) { const to = r - lift; if (to >= 0) p.level.copyWithin(to * WIDE + x - 2, r * WIDE + x - 2, r * WIDE + x + 66); }
  if (lift) p.rect(x - 1, base + 10 - lift, 66, lift, 0.1);
  swell(x - 1, roof - lift, 66, base - roof + 2, 1 + 0.24 * k);
  const y = base - lift, dark = ease(0.42, 0.95, day);
  if (!shut(id)) {
    if (closed) {
      // The shutter's up a foot or two, and there's somebody under it.
      const open = Math.round(15 * k), rattle = knock > 0.05 ? Math.round(Math.sin(life.poked.t * 46) * 1.6 * knock) : 0;
      if (rattle) sway(p, [pane - 3, y - 29, 40, 26], () => [rattle * 1.4, 0]);
      if (open > 1) {
        peep.rect(0, 0, 34, 23, 0.13); const [kit, look] = dressed(keeper, 0.95); athlete(peep, 17, 31, 27, kit, look, { view: "front", arms: "wave", bounce: Math.sin(time * 9) });
        for (let r = 0; r < open; r += 1) p.level.set(peep.level.subarray((23 - open + r) * 34, (24 - open + r) * 34), (y - 5 - open + r) * WIDE + pane);
        p.rect(pane, y - 6 - open, 34, 1, 0.95);
      }
    } else {
      p.rect(door, y - 30, 12, 30, 0.07 + 0.3 * Math.max(k * 0.6, dark)); const [kit, look] = dressed(keeper, 1);
      athlete(p, door + 6, y + 1 - Math.round(knock * 2), 27, kit, look, { view: "front", arms: "wave", bounce: Math.sin(time * 9) });
      p.glow(pane + 17, y + 6, 34, 0.3 * k, y + 26);
    }
    if (k > 0.5) hung(p, x + 32, y - 75, `$${toLet || owner === null ? priceOf(g, id) : charge(g, id)}`, Math.sin(time * 3) * (0.8 + Math.abs(life.wind)));
  }
}

/** All of it, over a town already drawn. `answer` is off while there's a choice of places lit up to walk to. */
export function drawLife(p, life, { g, day = 0, sky = "clear", shut = () => false, answer = true, toLet = false }) {
  const { time, wind } = life, windy = Math.abs(wind), dark = ease(0.42, 0.95, day);
  drawSky(p, life, { sky, day });
  for (const [x, base, high, r] of [...TREES, GREENS]) {
    const tall = r < 12 ? high * 0.8 : r * 2 + 8;
    sway(p, [x - r - 3, base - high - 1, r * 2 + 7, tall], (c, row) => [(wind * 2.1 + Math.sin(time * 2.6 + row * 0.16 + x) * (0.5 + windy * 1.1)) * (1 - row / tall) ** 0.7, 0]);
  }
  PLACES.forEach(({ id, shop }, at) => {
    if (!shop || shut(id) || g.shops[id].owner === null) return;
    const { x, base, pane, top } = SHAPES[at];
    sway(p, [pane - 9, base - 38, 54, 13], (c, r) => [0, Math.sin(c * 0.3 - time * 5 + x) * (0.35 + windy) * (r / 9)]);
    if (g.shops[id].level > 2) sway(p, [x, top + 3, 66, 15], (c, r) => [Math.sin(time * 6 + c * 0.2) * (0.5 + windy) * (r / 9) + wind * (r / 9), 0]);
  });
  const { poked, hot, warm } = life, knock = poked ? Math.sin(clamp(poked.t / 0.5, 0, 1) * Math.PI) : 0, at = poked?.at ?? hot;
  if (answer && at !== null && (warm > 0 || poked)) {
    if (warm > 0.2) for (let i = 0; i < p.level.length; i += 1) p.level[i] *= 1 - 0.16 * warm;
    answers(p, life, at, poked ? Math.max(warm, clamp(poked.t * 7, 0, 1) * clamp((ANSWER - poked.t) * 5, 0, 1)) : warm, knock, { g, day, shut, toLet });
  }
  drawBanner(p, life, day);
  for (const one of life.birds) {
    const [tx, ty] = PERCHES[one.perch], pale = one.perch >= 0 && (one.from ? mix(one.from[1], ty, one.t) : ty) > 120 ? 0.92 : mix(0.06, 0.62, dark);
    if (one.from) {
      const t = one.t * one.t * (3 - 2 * one.t), x = mix(one.from[0], tx, t), y = mix(one.from[1], ty, t) - Math.sin(Math.PI * t) * (26 + one.long * 12);
      bird(p, x, Math.max(3, y), Math.sin(time * 21 + one.seed), y > 120 ? 0.95 : pale); continue;
    }
    const hop = Math.sin(time * 1.3 + one.seed) > 0.94 ? 1 : 0, x = tx, y = ty - hop, peck = Math.sin(time * 0.9 + one.seed * 3) > 0.6 ? 1 : 0;
    p.rect(x - 1, y - 3, 4, 2, pale); p.set(x + (one.face > 0 ? 3 : -2), y - 4 + peck, pale); p.set(x + (one.face > 0 ? 2 : -1), y - 4 + peck, pale); p.set(x + (one.face > 0 ? -2 : 4), y - 2, pale); p.set(x, y - 1, pale); p.set(x + 1, y - 1, pale);
  }
  for (const { x, y, seed } of life.leaves) p.rect(x, y, Math.sin(time * 5 + seed) > 0 ? 2 : 1, 1, seed > 4.5 ? 0.86 : 0.05);
}
