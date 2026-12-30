// The valley from the hill, with the power off: every place in it has its name up in bulbs, which come on for good once you've put its power back.
import { wideOf, write } from "./high-street-letters.js";
import { Light } from "./night-drive-light.js";

const { abs, ceil, cos, exp, floor, hypot, max, min, PI, round, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
/** Noise that changes slowly from one whole number to the next. */
const soft = (x, y = 0) => { const [i, j] = [floor(x), floor(y)], [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t)); return (speck(i, j) * (1 - u) + speck(i + 1, j) * u) * (1 - v) + (speck(i, j + 1) * (1 - u) + speck(i + 1, j + 1) * u) * v; };

/** The night in order. */
export const PLACES = [
  { id: "street", name: "The High Street", what: "Find the fuse, take it to the yard at the top, and get out again with the lights on.", ready: true },
  { id: "orchard", name: "The orchard", what: "Start the pump, keep them off it while the pressure builds, and throw the switch.", ready: true },
  { id: "hotel", name: "The hotel", what: "Find out from the front desk which rooms to search, find the key, and get into the boiler room.", ready: true },
  { id: "airfield", name: "The airfield", what: "Over the runway with a searchlight going back and forth, and up the control tower.", ready: true },
  { id: "forest", name: "The forest", what: "No lamps at all, and the line’s cut in three places. Mend each one before the torches get to you.", ready: true },
  { id: "mast", name: "The mast", what: "Past the station on top of the hill, and up the mast to the last switch.", ready: true },
];
/** The other thing to do from here: keep the lights on until six. It's the clock, at the end of the High Street. */
export const MORNING = "morning";
/** And the churchyard: Dead Hours. */
export const DEAD = "dead";
/** And the inn, where they all set out from: Last One Up. */
export const EVERYBODY = "everybody";
export const SPOTS = [...PLACES.map((one) => one.id), MORNING, DEAD, EVERYBODY];
/** The order the power goes in. */
export const GOING = ["mast", "airfield", "hotel", "forest", "orchard", "street", EVERYBODY, DEAD, MORNING];

/**
 * Where each place stands, as parts of the picture across and down, and how big it is. The far ones are along the top, the town's in the middle, and the
 * two nearest you are either side of the hill you're on. No two of them share any ground, so what you're pointing at is never in doubt.
 */
const WIDE_PLAN = { mast: [0.5, 0.375, 1], airfield: [0.165, 0.5, 1], hotel: [0.845, 0.52, 0.95], street: [0.405, 0.715, 1.06], morning: [0.655, 0.735, 1.02], orchard: [0.125, 0.755, 1], forest: [0.885, 0.76, 0.92], dead: [0.75, 0.945, 1.25], everybody: [0.255, 0.955, 1.6], you: [0.5, 1, 1] };
const TALL_PLAN = { mast: [0.76, 0.335, 0.8], airfield: [0.25, 0.425, 0.6], hotel: [0.76, 0.53, 0.56], street: [0.29, 0.615, 0.56], morning: [0.68, 0.69, 0.52], orchard: [0.23, 0.76, 0.56], forest: [0.78, 0.82, 0.52], dead: [0.79, 0.95, 0.66], everybody: [0.21, 0.94, 0.9], you: [0.535, 1, 0.74] };

/** How many CSS pixels one of the picture's is. */
export const scaleFor = (w, h) => (w >= 1500 && h >= 800 ? 3 : 2);

/**
 * The valley `W` by `H`, painted once. `draw(on, looking, time, name)` puts it on `p` with each place's power as far up as `on` says (0 to 1), your torch
 * on the place you're `looking` at, and the big sign as bright as `name`. `boxes` is where each place is: [left, top, right, bottom].
 */
export function createValley(W, H) {
  const p = new Light(W, H), tall = W / H < 1.2 || W < 200, tallName = max(2, min(5, floor((W - 26) / 47))), plan = tall ? TALL_PLAN : WIDE_PLAN;
  const fit = tall ? min(1.5, W / 195, H / 249) : min(W / 640, H / 330); // how big things are, next to the picture they were drawn for
  const letter = tall ? 1 : max(1, round(1.7 * fit)), up = 2 * letter + 3, hz = round(H * (tall ? 0.34 : 0.37)), boxes = {}, windows = [], signs = [], lamps = [];
  const at = (id) => [round(plan[id][0] * W), round(plan[id][1] * H), plan[id][2] * fit];
  const deep = (y) => max(0.001, (y - hz) / (H - hz)); // 0 at the horizon, 1 at your feet
  const moon = [round(W * (tall ? 0.17 : 0.885)), round(H * (tall ? 0.215 : 0.135)), tall ? 9 : max(9, round(14 * fit))];

  // The sky: stars, cloud with the moon behind the edge of it, and the glow round the moon.
  p.rect(0, 0, W, H, (x, y) => {
    const m = hypot(x - moon[0], y - moon[1]) / (moon[2] * 9), c = soft(x / 46 + 3, y / 8) * 0.6 + soft(x / 17, y / 4 + 9) * 0.4, cloud = max(0, c - 0.52) * 2.1 * min(1, y / 12);
    return 0.028 + (y / hz) * 0.05 + max(0, 1 - m) ** 2 * 0.24 + cloud * (0.07 + max(0, 1 - m * 0.75) ** 2 * 0.55);
  });
  const stars = [];
  for (let i = 0; i < W * hz / 330; i += 1) { const x = floor(speck(i, 1) * W), y = floor(speck(i, 2) ** 1.3 * hz * 0.92), v = speck(i, 3); if (hypot(x - moon[0], y - moon[1]) < moon[2] * 3 || p.level[y * W + x] > 0.13) continue; stars.push([x, y, 0.2 + v * v * 0.75, i]); }
  p.disc(moon[0], moon[1], moon[2], 0.95);
  for (let y = -moon[2]; y <= moon[2]; y += 1) for (let x = -moon[2]; x <= moon[2]; x += 1) if (hypot(x, y) < moon[2] - 0.5) { const s = soft((x + 30) / 5, (y + 30) / 5); p.set(moon[0] + x, moon[1] + y, s > 0.6 ? 0.74 : 0.9 + s * 0.1); }

  // The hills behind, each with the moon along its top.
  const ridge = (x, k) => [
    0.125 * exp(-(((x / W - plan.mast[0]) / (tall ? 0.3 : 0.15)) ** 2)) * 0.45 + soft(x / 58, 1) * 0.07 + 0.045, // the highest is the one the mast's on, a bit in front
    0.06 * soft(x / 40 + 7, 2) + 0.028 + (tall ? 0.03 : 0.05) * exp(-(((x / W - (tall ? 0.45 : 0.17)) / 0.16) ** 2)),
  ][k] * H;
  for (const k of [0, 1]) for (let x = 0; x < W; x += 1) { const top = hz - ridge(x, k) + soft(x / 5, k) * 2, away = abs(x - moon[0]) / W; for (let y = floor(top); y < hz + 14; y += 1) { const d = y - top; p.set(x, y, 0.085 + k * 0.018 + (d < 1 ? 0.2 - away * 0.12 : d < 5 ? 0.05 - away * 0.03 : 0) + (soft(x / 7, y / 3) - 0.5) * 0.035 + (speck(x, y) > 0.93 ? 0.02 : 0)); } }
  // The mast's own hill comes nearer than the rest.
  const [mx, my, mu] = at("mast");
  const knoll = (x) => my + ((x - mx) / (tall ? 58 * mu : 92 * mu)) ** 2 * 26 * mu + (soft(x / 9, 5) - 0.5) * 2.4;
  for (let x = 0; x < W; x += 1) for (let y = max(0, floor(knoll(x))); y < hz + 26 * fit; y += 1) { const d = y - knoll(x); p.set(x, y, 0.14 + (d < 1 ? 0.2 : d < 6 ? 0.055 : 0) + (soft(x / 11 + d / 9, y / 4) - 0.5) * 0.06 + (speck(x, y) > 0.95 ? 0.04 : 0)); }

  // The fields, going away from you, with hedges between them.
  const riverAt = (d) => (tall ? 0.53 : 0.585) + 0.13 * sin(d * 7.4 + 0.5) * (1 - d * 0.35) - d * 0.13, roadAt = (d) => 0.5 + 0.075 * sin(d * 8.2 + 2.3) * (1 - d) - (0.07 * (1 - d));
  const field = (x, y) => { const d = deep(y), z = 1.6 / (d + 0.13), X = ((x / W - 0.5) * z * (W / H)) * 1.7; return [X + soft(z * 1.1, 8) * 0.8, z * 2.1 + soft(X * 0.7, 3) * 0.9, d, z]; };
  p.rect(0, hz, W, H - hz, (x, y) => {
    if (y < knoll(x) + 24 * fit * (1 - abs(x - mx) / (W * 0.25)) && y > knoll(x) && abs(x - mx) < W * 0.25) return p.level[y * W + x];
    const [a, b, d] = field(x, y), [i, j] = [floor(a), floor(b)], tone = speck(i, j), edge = min(a - i, 1 - (a - i), (b - j) * 0.8, (1 - (b - j)) * 0.8);
    const rows = tone > 0.45 ? (sin((tone > 0.72 ? a : b) * 46) > 0.25 ? 0.022 : -0.012) * min(1, d * 5) : 0, sheen = max(0, 1 - hypot((x - moon[0]) / W, (y - hz) / H) * 1.5) * 0.05;
    if (edge < 0.035 + 0.02 * soft(a * 9, b * 9)) return 0.06 + (speck(x, y) > 0.66 ? 0.09 : 0);
    return 0.135 + tone * 0.085 + sheen * 1.6 + rows * 1.5 + (soft(x / 4, y / 2) - 0.5) * 0.03 - d * 0.025;
  });
  // The river, with the moon in it, and the road through the town.
  for (let y = hz + 3; y < H; y += 1) {
    const d = deep(y), x = riverAt(d) * W, w = (1.4 + d * 15) * fit;
    for (let k = -w; k <= w; k += 1) { const X = round(x + k), bank = abs(k) > w - 1.4; if (X >= 0 && X < W) p.set(X, y, bank ? 0.05 : 0.17 + (speck(floor(X / 3), y) > 0.55 ? 0.16 * (1 - d * 0.5) : 0) + (y % 2 ? 0.03 : 0)); }
  }
  for (let y = hz + 12; y < H; y += 1) { const d = deep(y), x = roadAt(d) * W, w = (0.8 + d * 13) * fit; for (let k = -w; k <= w; k += 1) { const X = round(x + k); p.set(X, y, abs(k) > w - 1 ? 0.26 : 0.19 + speck(X, y) * 0.035 + (abs(k) < d * 1.1 && floor(b2(d)) % 2 ? 0.25 : 0)); } }
  function b2(d) { return 9 / (d + 0.12); }

  // What's drawn from here on: light on the side the moon's on.
  const box = (x, y, w, h, tone) => p.rect(x, y, max(1, w), max(1, h), (a, b) => tone * (a >= x + w * 0.72 ? 1.22 : 1) + (speck(a, b) - 0.5) * 0.025);
  const pane = (id, x, y, w, h, v = 1) => { p.rect(x, y, max(1, w), max(1, h), 0.035); windows.push([id, round(x), round(y), max(1, round(w)), max(1, round(h)), v]); };
  const gable = (x, y, w, h, tone) => { for (let k = 0; k < h; k += 1) { const a = (k + 1) / h * w / 2; p.rect(round(x + w / 2 - a), round(y - h + k), max(1, round(a * 2)), 1, (c) => (c > x + w / 2 ? tone * 1.75 : tone) + (k % 2 ? 0.02 : 0)); } };
  const tree = (x, y, h, tone = 0.06) => { for (let k = 0; k < h; k += 1) { const w = (k / h) * h * 0.27 * (k % 4 === 3 ? 0.72 : 1) + 0.5; p.rect(round(x - w), round(y - h + k), max(1, round(w * 2)), 1, (a) => tone + (a > x + w * 0.3 ? 0.13 : a > x - w * 0.2 ? 0.04 : 0) + (speck(a, k) > 0.84 ? 0.05 : 0)); } p.rect(round(x), round(y), 1, max(1, round(h * 0.1)), 0.04); };
  const bush = (x, y, r, tone = 0.055) => { for (let j = -r; j <= 0; j += 1) for (let i = -r * 1.4; i <= r * 1.4; i += 1) if (hypot(i / 1.4, j) < r * (0.75 + speck(round(x + i), j) * 0.35)) p.set(round(x + i), round(y + j), tone + (j < -r * 0.5 && i > 0 ? 0.075 : 0) + speck(x + i, y + j) * 0.03); };
  /** A name in bulbs on a board, held up on posts down to `foot`. */
  const sign = (id, x, y, words, foot, s = letter) => {
    const lines = words.split("/"), w = max(...lines.map((one) => wideOf(one, s))), h = lines.length * 9 * s - 2 * s, pad = 2 * s, l = max(pad + 2, min(W - w - pad - 2, round(x - w / 2))), t = round(y - h);
    for (const k of w > 60 ? [0.08, 0.5, 0.92] : [0.12, 0.88]) p.rect(round(l + w * k), t + h, 1, max(0, foot - t - h), 0.26);
    p.rect(l - pad - 1, t - pad - 1, w + pad * 2 + 2, h + pad * 2 + 2, 0.02); p.rect(l - pad, t - pad, w + pad * 2, h + pad * 2, 0.07); p.rect(l - pad, t - pad, w + pad * 2, 1, 0.3); p.rect(l + w + pad - 1, t - pad, 1, h + pad * 2, 0.24);
    lines.forEach((one, i) => signs.push({ id, words: one, x: round(l + (w - wideOf(one, s)) / 2), y: t + i * 9 * s, s, w, h }));
    return [l - pad - 1, t - pad - 1, l + w + pad + 1, t + h + pad];
  };
  /** Where a place is, as far as it's in the picture. */
  const keep = (id, ...all) => { boxes[id] = [max(0, min(...all.map((b) => b[0]))), max(0, min(...all.map((b) => b[1]))), min(W, max(...all.map((b) => b[2]))), min(H, max(...all.map((b) => b[3])))]; };

  // A lane from the town to everywhere, so there's always a way there.
  for (const [a, b] of [["street", "airfield"], ["street", "mast"], ["morning", "hotel"], ["street", "orchard"], ["morning", "forest"], ["street", "everybody"], ["morning", "dead"], ["street", "morning"]]) {
    const [x0, y0] = at(a), [x1, y1] = at(b), n = ceil(hypot(x1 - x0, y1 - y0) * 1.5);
    for (let k = 0; k <= n; k += 1) { const t = k / n, y = y0 + (y1 - y0) * t + 4 * fit, x = x0 + (x1 - x0) * t + sin(t * PI * 2) * 9 * fit, w = (0.8 + deep(max(hz, y)) * 2.6) * fit; for (let c = -w; c <= w; c += 1) p.set(round(x + c), round(y), 0.25 + speck(round(x + c), round(y)) * 0.07); }
  }

  // Trees and hedges all over, further apart where there's something to see.
  const clear = SPOTS.map((id) => { const [x, y, u] = at(id); return [x, y - 10 * u, (id === "street" ? 88 : id === "morning" || id === "dead" || id === "everybody" ? 40 : 66) * u, (id === "street" ? 34 : 28) * u]; });
  for (let i = 0; i < (tall ? 130 : 210); i += 1) { const y = hz + 6 + speck(i, 21) ** 1.5 * (H - hz) * 0.86, x = speck(i, 22) * W, d = deep(y); if (abs(x - riverAt(d) * W) < (6 + d * 26) * fit || abs(x - roadAt(d) * W) < (4 + d * 24) * fit || clear.some(([a, b, w, h]) => abs(x - a) < w && abs(y - b) < h)) continue; if (speck(i, 23) > 0.42) tree(x, y, (4 + d * 26) * fit * (0.7 + speck(i, 24) * 0.6), 0.045 + (1 - d) * 0.03); else bush(x, y, round((1.5 + d * 6) * fit)); }

  // The line from the mast to everywhere else, on poles.
  const pole = (x, y, h) => { p.rect(x, y - h, 1, h, 0.21); p.rect(x - max(1, round(h * 0.16)), round(y - h * 0.9), max(3, round(h * 0.32)) + 1, 1, 0.21); };
  const wire = ([ax, ay], [bx, by]) => { const n = max(2, abs(bx - ax)); for (let k = 0; k <= n; k += 1) { const t = k / n; if (round(k) % 3) p.set(round(ax + (bx - ax) * t), round(ay + (by - ay) * t + sin(t * PI) * abs(bx - ax) * 0.055), 0.24); } };
  for (const [a, b] of [["mast", "airfield"], ["mast", "hotel"], ["airfield", "orchard"], ["hotel", "forest"], ["mast", "street"]]) { const [x0, y0] = at(a), [x1, y1] = at(b), tops = []; for (let k = 0; k <= 5; k += 1) { const t = 0.12 + k * 0.152, x = round(x0 + (x1 - x0) * t + (k % 2 ? 3 : -3)), y = round(y0 + (y1 - y0) * t + 3), h = round((7 + deep(max(hz, y)) * 26) * fit); pole(x, y, h); tops.push([x, round(y - h * 0.9)]); } for (let k = 1; k < tops.length; k += 1) wire(tops[k - 1], tops[k]); }

  { // The mast, stayed with wires, and the station under it.
    const foot = my + 2, h = tall ? max(16, min(74 * mu, foot - round(H * 0.05) - 9 * tallName - 13 * mu)) : 100 * mu, half = (k) => (0.6 + (k / h) * 6.4 * mu), top = round(foot - h);
    for (const s of [-1, 1]) for (const [k, far] of [[0.12, 46], [0.42, 34]]) { const x1 = mx + s * far * mu, y0 = top + h * k; p.line(mx, y0, x1, knoll(x1) + 1, 0.17); }
    for (let k = 0; k < h; k += 1) { const w = half(k), y = top + k, part = max(4, 8.5 * mu), q = (k % part) / part; p.set(round(mx - w), y, 0.42); p.set(round(mx + w), y, 0.62); if (k % part < 1) p.rect(round(mx - w), y, round(w * 2), 1, 0.4); else { p.set(round(mx - w + w * 2 * q), y, 0.3); p.set(round(mx + w - w * 2 * q), y, 0.3); } }
    p.rect(mx, round(top - 9 * mu), 1, round(9 * mu), 0.6); for (const [k, r] of [[0.24, 3.2], [0.36, 2.4]]) { const y = round(top + h * k); p.disc(mx + 3 * mu, y, r * mu, 0.55); p.disc(mx + 3.6 * mu, y, r * mu * 0.5, 0.2); }
    for (const k of [-0.08, 0.3, 0.62]) lamps.push(["mast", mx, round(top + h * k), 10 * mu]);
    const hx = round(mx - 30 * mu), hy = round(foot + 2); box(hx, hy - 9 * mu, 19 * mu, 10 * mu, 0.27); p.rect(hx - 1, round(hy - 11 * mu), round(21 * mu), max(1, round(2 * mu)), 0.42); for (const k of [3, 9, 14]) pane("mast", hx + k * mu, hy - 6 * mu, 2.4 * mu, 2.6 * mu); p.rect(round(hx + 6.4 * mu), round(hy - 6 * mu), max(1, round(2 * mu)), round(7 * mu), 0.06);
    const half0 = wideOf("MAST", letter) / 2 + up, s = tall ? sign("mast", mx - 9 * mu - half0, foot - 11 * mu - up, "MAST", foot - 9 * mu) : sign("mast", mx + 9 * mu + half0, foot - 6 * mu, "MAST", foot + 8 * mu); keep("mast", s, [mx - 32 * mu, top - 6, mx + 14 * mu, foot + 4]);
  }
  { // The airfield: the runway lying across the fields, two hangars, the tower and a windsock.
    const [x, y, u] = at("airfield");
    p.shape([[x - 62 * u, y + 15 * u], [x + 58 * u, y + 5 * u], [x + 66 * u, y + 8 * u], [x - 58 * u, y + 22 * u]], (a, b) => 0.24 + speck(a, b) * 0.03); for (let k = 0; k < 11; k += 1) { const t = k / 10; p.rect(round(x - 56 * u + t * 114 * u), round(y + 17.5 * u - t * 11 * u), max(1, round(4 * u)), 1, 0.62); if (k % 2) lamps.push(["airfield", round(x - 60 * u + t * 122 * u), round(y + 22 * u - t * 13 * u), 5 * u]); }
    for (const o of [-46, -14]) { const w = 29 * u, h = 10 * u, l = x + o * u; for (let k = 0; k < w; k += 1) { const up = sin((k / w) * PI) ** 0.55 * 9 * u; p.rect(round(l + k), round(y - h - up), 1, round(up + 1), 0.2 + (k / w) * 0.2 + (floor(k / 2) % 2 ? 0.025 : 0)); } box(l, y - h, w, h + 1, 0.24); p.rect(round(l + 4 * u), round(y - h * 0.86), round(w - 8 * u), round(h * 0.86 + 1), 0.06); windows.push(["airfield", round(l + 5 * u), round(y - h * 0.78), round(w - 10 * u), round(h * 0.7), 0.62]); for (let k = 1; k < 4; k += 1) p.rect(round(l + 4 * u + (k * (w - 8 * u)) / 4), round(y - h * 0.86), 1, round(h * 0.86), 0.17); }
    const tx = x + (tall ? 30 : 36) * u; box(tx, y - 21 * u, 8 * u, 22 * u, 0.3); for (let k = 0; k < 4; k += 1) p.rect(round(tx + 3 * u), round(y - (18 - k * 5) * u), max(1, round(1.4 * u)), max(1, round(2 * u)), 0.07); box(tx - 4 * u, y - 30 * u, 16 * u, 9 * u, 0.4); pane("airfield", tx - 3 * u, y - 28 * u, 14 * u, 4.6 * u); for (const k of [0.33, 0.66]) p.rect(round(tx - 3 * u + 14 * u * k), round(y - 28 * u), 1, round(4.6 * u), 0.4); p.rect(round(tx - 5 * u), round(y - 31 * u), round(18 * u), 1, 0.6); p.rect(round(tx + 4 * u), round(y - 38 * u), 1, round(7 * u), 0.45); lamps.push(["airfield", tx + 4 * u, y - 38 * u, 8 * u]);
    const wx = round(x + 57 * u); p.rect(wx, round(y - 14 * u), 1, round(16 * u), 0.4); for (let k = 0; k < 9 * u; k += 1) p.rect(wx + 1 + k, round(y - 14 * u + k * 0.25), 1, max(1, round((3.4 - k * 0.22 / u) * u)), floor(k / (2 * u)) % 2 ? 0.75 : 0.3);
    const s = sign("airfield", tx - 5 * u - wideOf("AIRFIELD", letter) / 2 - up, y - 20 * u - up, "AIRFIELD", y - 14 * u); keep("airfield", s, [x - 62 * u, y - 32 * u, x + 64 * u, y + 22 * u]);
  }
  { // The hotel: three floors and an attic, a tower at each end, and steps up to the door.
    const [x, y, u] = at("hotel"), w = 98 * u, l = x - w / 2, h = 33 * u;
    for (let k = 0; k < 9 * u; k += 1) p.rect(round(l + 4 * u + k * 0.6), round(y - h - 1 - k), round(w - 8 * u - k * 1.2), 1, (a, b) => 0.17 + (b % 2 ? 0.05 : 0) + (a > x + w * 0.2 ? 0.05 : 0)); for (let k = 0; k < 7; k += 1) { const a = l + (14 + k * 11.2) * u; box(a, y - h - 7 * u, 4.6 * u, 6 * u, 0.36); pane("hotel", a + 1.1 * u, y - h - 5.4 * u, 2.2 * u, 3 * u); gable(a - u, y - h - 7 * u, 6.6 * u, 3 * u, 0.12); }
    box(l, y - h, w, h, 0.31); for (const k of [0, 11, 22]) p.rect(round(l), round(y - h + k * u), round(w), 1, 0.5); p.rect(round(l - u), round(y - h - u), round(w + 2 * u), max(1, round(1.5 * u)), 0.56);
    for (let r = 0; r < 3; r += 1) for (let i = 0; i < 14; i += 1) { const a = l + (4.2 + i * 6.7) * u; if (r === 2 && abs(a + 1.6 * u - x) < 8 * u) continue; pane("hotel", a, y - h + (3 + r * 11) * u, 2.8 * u, 5 * u, speck(i, r) > 0.22 ? 1 : 0.3); p.rect(round(a - 0.6 * u), round(y - h + (8.6 + r * 11) * u), max(1, round(4 * u)), 1, 0.46); }
    for (const s of [-1, 1]) { const a = x + s * w * 0.48 - 7 * u; box(a, y - h - 9 * u, 14 * u, h + 9 * u, 0.35); gable(a - u, y - h - 9 * u, 16 * u, 13 * u, 0.13); p.rect(round(a + 7 * u), round(y - h - 27 * u), 1, round(5 * u), 0.5); for (let r = 0; r < 4; r += 1) for (const o of [2.4, 8.4]) pane("hotel", a + o * u, y - h + (-6 + r * 10.4) * u, 3 * u, 5 * u, speck(r, o + s) > 0.3 ? 1 : 0.25); p.rect(round(a), round(y - h + 2 * u), round(14 * u), 1, 0.52); }
    p.rect(round(x - 9 * u), round(y - 12 * u), round(18 * u), max(1, round(2 * u)), 0.62); for (const o of [-8, -3.4, 2.4, 7]) p.rect(round(x + o * u), round(y - 10 * u), max(1, round(1.3 * u)), round(10 * u), 0.58); p.rect(round(x - 2 * u), round(y - 8 * u), round(4.4 * u), round(8 * u), 0.03); windows.push(["hotel", round(x - 1.4 * u), round(y - 7 * u), max(1, round(3 * u)), round(6 * u), 0.9]); for (let k = 0; k < 3; k += 1) p.rect(round(x - (10 + k * 2) * u), round(y + k * 1.4 * u), round((20 + k * 4) * u), max(1, round(1.4 * u)), 0.42 - k * 0.07);
    for (const o of [-34, -20, 20, 34]) bush(x + o * u, y + 4 * u, round(3 * u)); for (const o of [-27, 27]) { p.rect(round(x + o * u), round(y - 4 * u), 1, round(9 * u), 0.4); lamps.push(["hotel", x + o * u, y - 4 * u, 9 * u]); }
    const s = sign("hotel", x, y - h - 8 * u - up, "HOTEL", y - h - 8 * u); keep("hotel", s, [l - 4 * u, y - h - 24 * u, l + w + 4 * u, y + 6 * u]);
  }
  /** A house with its roof to you, and a shop under it if it's in front. */
  const house = (id, x, y, w, h, i, shop, u) => {
    const tone = 0.22 + speck(i, 9) * 0.16; box(x, y - h, w - 1, h, tone); const r = round(6.4 * u);
    for (let k = 0; k < r; k += 1) p.rect(round(x - 1 + (r - k) * 0.22), round(y - h - r + k), round(w + 1 - (r - k) * 0.44), 1, (a) => 0.1 + (k % 2 ? 0.035 : 0) + (a > x + w * 0.7 ? 0.05 : 0)); p.rect(round(x), round(y - h - r), round(w - 2), 1, 0.33);
    const c = round(x + w * (i % 2 ? 0.2 : 0.7)); box(c, y - h - r - 4 * u, 3 * u, 6 * u, 0.24); p.rect(c - 1, round(y - h - r - 4 * u), round(3 * u) + 2, 1, 0.42);
    const n = w > 13 * u ? 3 : 2; for (let k = 0; k < n; k += 1) { const a = x + ((k + 0.5) / n) * w - 1.6 * u; pane(id, a, y - h + 3 * u, 3 * u, 4.2 * u, speck(i, k + 30) > 0.3 ? 1 : 0.2); p.rect(round(a - 0.5 * u), round(y - h + 7.6 * u), max(2, round(4 * u)), 1, 0.45); }
    if (shop) { p.rect(round(x), round(y - 9.6 * u), round(w - 1), max(1, round(2.4 * u)), 0.42); for (let a = 0; a < w - 1; a += 1) p.rect(round(x + a), round(y - 7.2 * u), 1, max(1, round(1.8 * u)), floor(a / max(1, 1.6 * u)) % 2 ? 0.62 : 0.12); pane(id, x + 1.4 * u, y - 5.2 * u, w * 0.54, 4 * u, 0.9); p.rect(round(x + w * 0.72), round(y - 5.6 * u), max(1, round(2.6 * u)), round(5.6 * u), 0.05); }
  };
  { // The High Street, both sides of it, with the square at the front and its lamps.
    const [x, y, u] = at("street"), l = x - 70 * u; let a = l + 6 * u;
    for (let i = 0; i < 9; i += 1) { const w = (13 + speck(i, 4) * 4) * u; house("street", a, y - 15 * u + abs(i - 4) * 0.5 * u, w, (14 + speck(i, 5) * 6) * u, i, false, u); a += w; }
    p.shape([[l - 4 * u, y - 13 * u], [x + 66 * u, y - 13 * u], [x + 78 * u, y + 1], [l - 12 * u, y + 1]], (c, d) => 0.2 + ((c + (d % 2) * 2) % 4 === 0 ? -0.05 : 0) + speck(c, d) * 0.03);
    for (let i = 0; i < 6; i += 1) { const b = l + (4 + i * 25) * u; p.rect(round(b), round(y - 18 * u), 1, round(8 * u), 0.42); p.rect(round(b - u), round(y - 19 * u), max(2, round(3 * u)), 1, 0.5); lamps.push(["street", b, y - 18 * u, 11 * u]); }
    a = l - 4 * u; for (let i = 0; i < 9; i += 1) { const w = (14.6 + speck(i, 14) * 4) * u; if (i === 4) { a += 7 * u; continue; } house("street", a, y + 5 * u, w, (13 + speck(i, 15) * 4) * u, i + 20, true, u); a += w; }
    p.rect(round(l - 6 * u), round(y + 5 * u), round(156 * u), max(1, round(2 * u)), (c, d) => 0.3 + speck(c, d) * 0.04);
    const s = sign("street", x - 2 * u, y - 40 * u - up, "HIGH STREET", y - 30 * u); keep("street", s, [l - 6 * u, y - 36 * u, x + 78 * u, y + 7 * u]);
  }
  { // The clock at the end of it.
    const [x, y, u] = at(MORNING), w = 15 * u, h = 46 * u, l = x - (tall ? 26 : 34) * u;
    p.rect(round(l - 5 * u), round(y - 1), round(w + 10 * u), max(1, round(3 * u)), 0.32); box(l, y - h, w, h, 0.31); for (let k = 0; k < h; k += 1) if (k % 4 === 0) p.rect(round(l), round(y - k), round(w), 1, 0.26); for (const s of [0, w - 2 * u]) p.rect(round(l + s), round(y - h), max(1, round(2 * u)), round(h), 0.42);
    p.rect(round(l - 1.5 * u), round(y - h - u), round(w + 3 * u), max(1, round(2 * u)), 0.6); p.rect(round(l - u), round(y - h * 0.58), round(w + 2 * u), max(1, round(1.4 * u)), 0.54); gable(l - u, y - h - u, w + 2 * u, 17 * u, 0.12); p.rect(round(l + w / 2), round(y - h - 24 * u), 1, round(7 * u), 0.5);
    p.rect(round(l + w * 0.36), round(y - 9 * u), max(1, round(w * 0.3)), round(9 * u), 0.04); pane(MORNING, l + w * 0.42, y - 21 * u, 2.4 * u, 6 * u);
    const s = sign(MORNING, l + w + 3 * u + up + wideOf("MORNING", letter) / 2, y - 8 * u - 2, "UNTIL/MORNING", y); keep(MORNING, s, [l - 4 * u, y - h - 20 * u, l + w + 2 * u, y + 3 * u]);
    boxes.clock = [round(l + w / 2), round(y - h + 9 * u), max(3, round(6.2 * u))];
  }
  { // The churchyard: a chapel with a bell, stones that have started to lean, and one of the graves open.
    const [x, y, u] = at(DEAD), l = x - 19 * u, w = 21 * u, h = 11 * u;
    box(l, y - h, w, h, 0.3); gable(l - 1.5 * u, y - h, w + 3 * u, 9 * u, 0.12); box(l - 8 * u, y - 19 * u, 8 * u, 19 * u, 0.36); gable(l - 9 * u, y - 19 * u, 10 * u, 12 * u, 0.13); p.rect(round(l - 4 * u), round(y - 36 * u), 1, round(6 * u), 0.55); p.rect(round(l - 5.4 * u), round(y - 34 * u), max(3, round(3.4 * u)), 1, 0.55); p.rect(round(l - 6 * u), round(y - 16.5 * u), max(2, round(3.6 * u)), round(4 * u), 0.04);
    for (const k of [3, 8.6, 14.2]) pane(DEAD, l + k * u, y - 8 * u, 2.6 * u, 5.4 * u); p.rect(round(l - 6 * u), round(y - 6 * u), max(2, round(3.8 * u)), round(6 * u), 0.03);
    for (let i = 0; i < 11; i += 1) { const a = x + (-38 + i * 6.6 + speck(i, 90) * 2) * u, b = y + (5 + (i % 3) * 3.4) * u, tall0 = (3.4 + speck(i, 91) * 2.4) * u, tip = (speck(i, 92) - 0.5) * 2 * u; if (i === 6) { p.rect(round(a - u), round(b - u), max(4, round(6 * u)), max(2, round(2 * u)), 0.01); p.rect(round(a - 2 * u), round(b - 2 * u), max(2, round(1.6 * u)), max(1, round(1.4 * u)), 0.3); continue; } for (let k = 0; k < tall0; k += 1) p.rect(round(a + (k / tall0) * tip), round(b - k), max(2, round(2.8 * u)), 1, k > tall0 - 1.5 ? 0.72 : 0.44 + speck(i, 93) * 0.1); }
    lamps.push([DEAD, l - 4 * u, y - 8 * u, 9 * u]);
    const s = sign(DEAD, l + up + wideOf("DEAD HOURS", letter) / 2, y - 20 * u - up, "DEAD HOURS", y - 12 * u); keep(DEAD, s, [x - 39 * u, y - 36 * u, x + 32 * u, y + 13 * u]);
  }
  { // The inn: long and low, with a lantern out on an arm and smoke going up.
    const [x, y, u] = at(EVERYBODY), l = x - 13 * u, w = 26 * u, h = 10 * u;
    box(l, y - h, w, h, 0.4); for (const k of [0, 6.4, 12.8, 19.2, 25]) p.rect(round(l + k * u), round(y - h), 1, round(h), 0.13); gable(l - 1.5 * u, y - h, w + 3 * u, 8 * u, 0.12); box(l + 19 * u, y - 21 * u, 3 * u, 8 * u, 0.3);
    for (let k = 0; k < 9 * u; k += 1) p.set(round(l + 20.5 * u + sin(k / 3) * u + k * 0.25), round(y - 22 * u - k), 0.24 - k * 0.012);
    for (const k of [2, 8.2, 20.4]) pane(EVERYBODY, l + k * u, y - 7 * u, 3 * u, 3.4 * u); p.rect(round(l + 14 * u), round(y - 7 * u), max(2, round(3.8 * u)), round(7 * u), 0.03);
    p.rect(round(l - 6 * u), round(y - 14 * u), 1, round(15 * u), 0.4); p.rect(round(l - 6 * u), round(y - 14 * u), max(3, round(4 * u)), 1, 0.5); p.rect(round(l - 3.4 * u), round(y - 13 * u), max(2, round(2 * u)), max(2, round(2.6 * u)), 0.7); lamps.push([EVERYBODY, l - 2.6 * u, y - 12 * u, 11 * u]);
    const s = sign(EVERYBODY, x, y - 19 * u - up, "LAST ONE UP", y - 12 * u); keep(EVERYBODY, s, [l - 7 * u, y - 22 * u, x + 16 * u, y + 4 * u]);
  }
  { // The orchard: rows of bare trees behind a wall, the pump house, and a gate.
    const [x, y, u] = at("orchard");
    for (let r = 0; r < 4; r += 1) for (let i = 0; i < 9; i += 1) { const a = x + (-58 + i * 12.6 + r * 3.4) * u, b = y + (-17 + r * 7) * u, h = (9 + r * 1.6) * u; p.rect(round(a), round(b - h * 0.55), max(1, round(0.9 * u)), round(h * 0.55), 0.24); for (let k = 0; k < 8; k += 1) { const t = PI + (k / 7) * PI, q = h * (0.42 + speck(i + r * 9, k) * 0.24); p.line(a, b - h * 0.5, a + cos(t) * q, b - h * 0.5 + sin(t) * q * 0.95, k > 4 ? 0.3 : 0.17); } p.rect(round(a - 3 * u), round(b), round(7 * u), 1, 0.07); }
    const hx = x + (tall ? -56 : 40) * u; box(hx, y - 10 * u, 19 * u, 14 * u, 0.34); gable(hx - 1.5 * u, y - 10 * u, 22 * u, 9 * u, 0.12); p.rect(round(hx + 11 * u), round(y - 5 * u), round(4 * u), round(9 * u), 0.04); pane("orchard", hx + 3 * u, y - 6 * u, 4.6 * u, 4.6 * u); p.rect(round(hx + 5 * u), round(y - 6 * u), 1, round(4.6 * u), 0.34); p.rect(round(hx - 5 * u), round(y - 2 * u), round(4 * u), round(6 * u), 0.42); lamps.push(["orchard", hx + 13 * u, y - 7 * u, 12 * u]);
    for (let k = -66; k < 64; k += 1) if (abs(k + 6) > 9) p.rect(round(x + k * u), round(y + 9 * u - (floor(k / 5) % 2 ? 1 : 0)), max(1, ceil(u)), round(4 * u), (a, b) => 0.25 + (speck(floor(a / 3), b) - 0.5) * 0.12);
    const s = sign("orchard", x - 2 * u, y - 25 * u - up, "ORCHARD", y - 14 * u); keep("orchard", s, [x - 66 * u, y - 26 * u, x + 64 * u, y + 14 * u]);
  }
  { // The forest, thick, with the line cut through it.
    const [x, y, u] = at("forest"), all = []; for (let i = 0; i < 96; i += 1) all.push([x + (speck(i, 60) - 0.5) * 138 * u, y - 19 * u + (i / 96) * 33 * u, (19 + speck(i, 61) * 13) * u, i]);
    for (const [a, b, h, i] of all) if (abs(a - x + (b - y) * 0.5) > 5 * u || i < 20) tree(a, b, h, 0.05 + (i % 4) * 0.022);
    for (let k = 0; k < 6; k += 1) lamps.push(["forest", x + (-50 + k * 20) * u, y - (2 - (k % 3) * 5) * u, 12 * u]);
    const s = sign("forest", x, y - 27 * u - up, "FOREST", y - 22 * u); keep("forest", s, [x - 68 * u, y - 40 * u, x + 70 * u, y + 16 * u]);
  }
  // Where two would still share a strip on a small screen, they have half of it each: one place, or the other, and never both.
  for (const a of SPOTS) for (const b of SPOTS) {
    const [A, B] = [boxes[a], boxes[b]], x = min(A[2], B[2]) - max(A[0], B[0]), y = min(A[3], B[3]) - max(A[1], B[1]);
    if (a === b || x <= 0 || y <= 0 || (x < y ? A[0] > B[0] : A[1] > B[1])) continue;
    const k = x < y ? 0 : 1; A[k + 2] -= (k ? y : x) / 2; B[k] = A[k + 2];
  }
  // The big sign, on the hill to the left.
  { const s = tall ? tallName : max(3, round(4 * fit)), w = wideOf("BLACKOUT", s), x = tall ? round((W - w) / 2) : round(W * 0.035), y = tall ? round(H * 0.05) : round(H * 0.085), foot = hz - ridge(x + w / 2, 1);
    for (let i = 0; i < 9; i += 1) { const X = round(x - s + (i * (w + s * 2)) / 8); if (tall) continue; p.rect(X, y - s, 1, max(0, round(hz - ridge(X, 1)) - y + s + 2), 0.2); if (i) { p.line(X, y + 8 * s, round(X - (w + s * 2) / 8), min(foot, y + 15 * s), 0.12); } }
    if (tall) for (const X of [x - s, x + w]) p.rect(X, 0, 1, y + 9 * s, 0.2);
    for (const a of [-s - 1, 8 * s]) p.rect(x - s * 2, y + a, w + s * 4, 1, 0.3);
    for (let i = 0; i < 8; i += 1) p.rect(x + i * 6 * s - 1, y - 1, 5 * s + 2, 7 * s + 2, 0.045);
    signs.push({ id: "name", words: "BLACKOUT", x, y, s, w, h: 7 * s });
  }
  // The near hill, the grass on it, an old fence, and you, with your pack on.
  const near = (x) => H * (tall ? 0.955 : 0.965) - (tall ? 0.035 : 0.055) * H * exp(-(((x / W - plan.you[0]) / 0.16) ** 2)) + (soft(x / 13, 40) - 0.5) * 4;
  for (let x = 0; x < W; x += 1) { const t = near(x), blade = speck(x, 80) * 5 * fit; for (let y = floor(t - blade); y < H; y += 1) p.set(x, y, y < t ? 0.045 + (speck(x, 83) > 0.8 ? 0.1 : 0) : 0.03 + (y - t < 2 ? 0.07 : 0) + (speck(x, y) > 0.9 ? 0.03 : 0)); }
  const [yx, , yu] = at("you"), foot = round(near(yx) + 3);
  const you = () => {
    const r = (x, y, w, h, v) => p.rect(round(yx + x * yu), round(foot + y * yu), max(1, round(w * yu)), max(1, round(h * yu)), (a, b) => v * (a > yx + 5 * yu ? 1.3 : 1) + (speck(a, b) - 0.5) * 0.03);
    r(-7, -18, 6, 18, 0.13); r(1, -18, 6, 18, 0.15); r(-8, -2, 7, 3, 0.05); r(1, -2, 7, 3, 0.05); r(-10, -40, 20, 24, 0.24); r(-13, -39, 4, 17, 0.2); r(9, -39, 4, 12, 0.27); // legs, coat, arms
    r(-8, -40, 16, 18, 0.4); r(-8, -40, 16, 5, 0.5); r(-6, -31, 12, 7, 0.33); r(-1, -29, 2, 3, 0.7); r(-9, -44, 18, 4, 0.58); // the pack, with a blanket rolled on it
    r(-6, -46, 12, 4, 0.72); r(5, -45, 3, 11, 0.62); r(-5, -54, 10, 9, 0.3); r(-6, -56, 12, 5, 0.13); r(-4, -58, 8, 2, 0.13); r(-6, -52, 12, 1, 0.34); // scarf, head, and a wool hat
    for (let k = 0; k < 30; k += 1) r(12 - k * 0.7, -54 + k * 1.25, 2.4, 2, k < 19 ? 0.42 : 0.11); r(11, -58, 1.4, 6, 0.6); // the rifle on your back
    r(-20, -34, 10, 4, 0.24); r(-25, -35, 6, 5, 0.6); r(-27, -36, 2, 7, 0.95); // the arm with the torch in it
  };
  const torch = [round(yx - 27 * yu), round(foot - 33 * yu)];
  const still = p.level.slice();
  const middle = (id) => [(boxes[id][0] + boxes[id][2]) / 2, (boxes[id][1] + boxes[id][3]) / 2, (boxes[id][2] - boxes[id][0]) * 0.6, (boxes[id][3] - boxes[id][1]) * 0.62];
  /** What you catch sight of when your torch finds a place, `m` of the way there. */
  const dot = (x, y, w, h, v) => p.rect(round(x), round(y), max(1, round(w)), max(1, round(h)), v);
  const bird = (x, y, up, v) => { p.set(round(x), round(y), v); for (const s of [-1, 1]) { p.set(round(x + s), round(y - up), v); p.set(round(x + s * 2), round(y - up * 2), v); } };
  const alive = {
    mast(m, t, [x, y, u]) { // still sending, to nobody
      const top = boxes.mast[1] + 6; for (const k of [0, 0.5]) { const q = (t * 0.45 + k) % 1, r = (5 + q * 24) * u; for (const s of [0, PI]) for (let a = -0.75; a <= 0.75; a += 0.7 / r) p.set(round(x + cos(a + s) * r), round(top + sin(a + s) * r), 0.75 * m * (1 - q)); }
      if (t % 1.6 < 0.9) p.glow(x, round(top), 8 * u, 0.7 * m);
    },
    airfield(m, t, [x, y, u]) { // the runway, one light after another, as if something's coming in
      for (let k = 0; k < 9; k += 1) { const near = 1 - min(1, ((t * 7 + 9 - k) % 9) / 3); if (near > 0) p.glow(round(x + (-56 + k * 14) * u), round(y + (20 - k * 1.5) * u), max(3, 6 * u), near * m); }
      const turn = t * 1.1, tx = x + (tall ? 34 : 40) * u; for (let k = 4; k < 44 * u; k += 1) for (let j = 0; j < k * 0.16; j += 1) { const X = round(tx + cos(turn) * k), Y = round(y - 25 * u + j); if (X >= 0 && X < W) p.level[Y * W + X] += 0.22 * m * (1 - k / (44 * u)); }
    },
    hotel(m, t, [x, y, u]) { // somebody with a candle, along one floor and down to the next
      const k = floor(t * 1.7) % 42, r = floor(k / 14), i = r % 2 ? 13 - (k % 14) : k % 14, a = x + (-44.8 + i * 6.7) * u, b = y + (-30 + r * 11) * u; if (r === 2 && abs(a - x) < 8 * u) return;
      dot(a, b, 2.8 * u, 5 * u, 0.95 * m); p.glow(round(a + u), round(b + 2 * u), max(4, 9 * u), 0.5 * m);
    },
    street(m, t, [x, y, u]) { // the crew's torches, up and down between the shops
      for (const [k, far, pace] of [[0, 58, 0.23], [2, 44, 0.31], [4, 50, 0.19]]) { const a = x + sin(t * pace * 2 + k) * far * u, b = y - (3 + k * 1.4) * u, way = cos(t * pace * 2 + k) > 0 ? 1 : -1; dot(a - u, b - 7 * u, 3 * u, 7 * u, 0.04); p.glow(round(a + way * 5 * u), round(b - 3 * u), max(4, 9 * u), 0.7 * m); dot(a + way * 2 * u, b - 5 * u, 1.5 * u, u, 0.95 * m); }
    },
    orchard(m, t, [x, y, u]) { // crows, put up out of the trees
      for (let i = 0; i < 7; i += 1) { const q = t * 0.35 + speck(i, 200) * 6, a = x + (sin(q) * (24 + i * 6) + (i - 3) * 5) * u, b = y + (-21 + sin(q * 1.7 + i) * 8) * u; bird(a, b, sin(t * 11 + i * 2) > 0 ? 1 : -0.5, 0.05); bird(a, b - 1, sin(t * 11 + i * 2) > 0 ? 1 : -0.5, 0.8 * m); }
    },
    forest(m, t, [x, y, u]) { // torches, going behind one trunk after another
      for (let i = 0; i < 4; i += 1) { const a = x + sin(t * 0.22 + i * 1.9) * 56 * u, b = y + (-7 + i * 5) * u; if (sin(a * 0.9 / u) < -0.35) continue; p.glow(round(a), round(b), max(5, 11 * u), 0.62 * m); dot(a, b, 1.4 * u, 1.4 * u, 0.98 * m); }
    },
    [MORNING](m, t) { // the light behind the dial, and the ring of the hour going out
      const [x, y, r] = boxes.clock; p.glow(x, y, r * 3.2, 0.5 * m); const q = (t * 0.4) % 1, R = r + 2 + q * r * 2.6; for (let a = 0; a < PI * 2; a += 0.8 / R) p.set(round(x + cos(a) * R), round(y + sin(a) * R), 0.6 * m * (1 - q));
    },
    [DEAD](m, t, [x, y, u]) { // some of them getting up
      for (const [i, k] of [[0, -24], [1, -6], [2, 9], [3, 24]]) {
        const up = m * (0.62 + 0.38 * sin(t * 0.8 + i * 1.7)), h = 13 * u * up, a = x + (k + sin(t * 1.3 + i * 2) * 1.2) * u, b = y + (12 - (i % 2) * 3) * u; if (h < 2) continue;
        dot(a - 2.4 * u, b - h, 5 * u, h, 0.33); dot(a - 1.6 * u, b - h - 4 * u, 3.6 * u, 4 * u, 0.62); dot(a - 1 * u, b - h - 2.6 * u, u, u, 0.03); dot(a + u, b - h - 2.6 * u, u, u, 0.03);
        dot(a - 5 * u, b - h + u, 3 * u, 1.4 * u, 0.5); dot(a + 2.4 * u, b - h + u * (1 + sin(t * 2 + i)), 4 * u, 1.4 * u, 0.5);
      }
    },
    [EVERYBODY](m, t, [x, y, u]) { // all of them at the windows, in their hats
      const l = x - 13 * u; [2, 8.2, 20.4].forEach((k, i) => { const a = l + k * u, b = y - 7 * u, by = sin(t * 0.9 + i * 2.2) * 0.8 * u; dot(a, b, 3 * u, 3.4 * u, 0.88 * m); dot(a + 0.8 * u + by, b + 1.4 * u, 1.5 * u, 2 * u, 0.06); dot(a + 0.4 * u + by, b + 0.9 * u, 2.3 * u, 0.7 * u, 0.06); p.glow(round(a + 1.5 * u), round(y - 5 * u), max(4, 8 * u), 0.3 * m); });
      p.glow(round(l - 2.4 * u + sin(t * 2.1) * 1.6 * u), round(y - 11 * u), max(5, 11 * u), 0.7 * m);
    },
  };
  return {
    p, boxes, moon,
    draw(on, looking, time, name = 0) {
      p.level.set(still);
      for (const [x, y, v, i] of stars) p.set(x, y, v * (0.78 + 0.22 * sin(time * (0.6 + speck(i, 6)) + i)));
      for (let y = hz + 4; y < H * 0.9; y += 1) { const d = deep(y), X = floor(riverAt(d) * W + (speck(y, floor(time * 1.6)) - 0.5) * (2 + d * 20) * fit); if (still[y * W + X] > 0.16 && speck(y, 3) > 0.45) p.rect(X, y, 2 + round(d * 3), 1, 0.62); }
      // Your torch: whatever it's on is lifted out of the dark, and there's a beam as far as it.
      for (const [id, much] of Object.entries(looking)) {
        if (much < 0.02) continue; const [cx, cy, rx, ry] = middle(id);
        for (let y = max(0, floor(cy - ry)); y < min(H, cy + ry); y += 1) for (let x = max(0, floor(cx - rx)); x < min(W, cx + rx); x += 1) { const d = hypot((x - cx) / rx, (y - cy) / ry); if (d < 1) { const i = y * W + x; p.level[i] = p.level[i] * (1 + 1.1 * much * min(1, (1 - d) * 2.2)) + 0.035 * much * (1 - d); } }
        const [tx, ty] = torch, long = hypot(cx - tx, cy - ty), [ax, ay] = [(cx - tx) / long, (cy - ty) / long];
        for (let k = 2; k < long; k += 0.8) { const w = 1 + (k / long) * rx * 0.55; for (let j = -w; j <= w; j += 0.8) { const x = floor(tx + ax * k - ay * j), y = floor(ty + ay * k + ax * j); if (x >= 0 && y >= 0 && x < W && y < H) p.level[y * W + x] += 0.13 * much * (1 - (k / long) * 0.75) * (1 - abs(j) / (w + 1)); } }
      }
      for (const [id, x, y, w, h, v] of windows) { const up = (on[id] ?? 0) * v; if (up > 0.02) p.rect(x, y, w, h, (a, b) => max(p.level[b * W + a], up * (0.82 + speck(a, b) * 0.18))); }
      for (const [id, x, y, r] of lamps) { const up = on[id] ?? 0; if (up > 0.02) { p.glow(round(x), round(y), r, 0.5 * up); p.rect(round(x), round(y), max(1, round(fit)), 1, up); } }
      { const [x, y, r] = boxes.clock, up = on[MORNING] ?? 0, h = time * 0.05; p.disc(x, y, r, 0.1); p.disc(x, y, r - 1, 0.55 + 0.42 * up); p.line(x, y, x, y - r + 2, 0.03); p.line(x, y, round(x + sin(h) * (r - 3)), round(y - cos(h) * (r - 3)), 0.03); if (up > 0.02) p.glow(x, y, r * 3.4, 0.4 * up); }
      for (const [id, much] of Object.entries(looking)) if (much > 0.05) alive[id](much, time, at(id));
      for (const { id, words, x, y, s, w, h } of signs) {
        const up = id === "name" ? name : on[id] ?? 0, seen = id === "name" ? 0.3 : 0.4 + 0.36 * (looking[id] ?? 0), v = seen + (1 - seen) * up;
        if (up > 0.02) { const r = h * 1.7; for (let b = max(0, floor(y - r)); b < min(H, y + h + r); b += 1) for (let a = max(0, floor(x - r)); a < min(W, x + w + r); a += 1) { const d = hypot(max(x - a, 0, a - x - w), max(y - b, 0, b - y - h)) / r; if (d < 1) p.level[b * W + a] += (words.length > 6 && id === MORNING ? 0.1 : id === MORNING ? 0.12 : 0.22) * up * (1 - d) ** 2; } }
        write({ rect: (a, b, c, d, t) => p.rect(a, b, s > 2 ? c - 1 : c, s > 2 ? d - 1 : d, t) }, x, y, words, v, s, 1);
      }
      you();
      if (Object.values(looking).some((much) => much > 0.3)) p.glow(torch[0], torch[1], 9 * yu, 0.5);
    },
  };
}
