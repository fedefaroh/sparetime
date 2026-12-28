// Draws a soccer match: from the side and a little above, with the valley behind it and the evening going on.
import { Light } from "./night-drive-light.js";
import { athlete, lookOf, viewOf } from "./sports-ground-athletes.js";
import { KITS, limb, mix, speck } from "./sports-ground-people.js";
import { BAR, GOAL, LONG, WIDE } from "./sports-ground-soccer.js";

const [S, K, TOP, SIDE] = [20, 0.5, 118, 5]; // pixels to a metre, how much depth is squashed, the far touchline's row, and metres past each goal
export const HIGH = 416;
const TALL = 42;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const row = (z) => TOP + (z + WIDE / 2) * S * K;
const col = (x) => (x + LONG / 2 + SIDE) * S;
const FULL = Math.round((LONG + SIDE * 2) * S);
const [LAMPS, HOUSE] = [[196, 884], 452];
export const [SKYLINE, BEACON, MAST] = [118, 168, 598]; // the row the valley comes down to, and where its two lamps are
/** What sort of evening it is. It only changes how things look, never how they play. */
export const EVENINGS = ["clear", "rain", "mist"];
export const eveningOf = (chance) => (chance < 0.5 ? "clear" : chance < 0.75 ? "rain" : "mist");

// The valley, which is a long way off and so moves less as you follow the ball.
export function valley(evening, late, w = Math.round(FULL * 0.86)) {
  const p = new Light(w, TOP);
  const dull = evening === "clear" ? 1 : evening === "rain" ? 0.4 : 0.6;
  // The last of the light goes during the first half.
  p.rect(0, 0, w, TOP, (x, y) => 0.07 + (y / 80) ** 2 * (late ? 0.09 : 0.3) * dull + (evening === "rain" ? 0.05 : 0) + speck(x, y) * 0.01);
  if (evening !== "rain") {
    for (let i = 0; i < (late ? 170 : 70); i += 1) { const [x, y] = [speck(i, 1) * w, speck(i, 2) * 52]; p.set(x, y, (0.3 + speck(i, 3) * 0.6) * dull); if (speck(i, 4) > 0.94) { p.add(x - 1, y, 0.2); p.add(x + 1, y, 0.2); p.add(x, y - 1, 0.2); p.add(x, y + 1, 0.2); } }
    p.glow(700, 26, 34, 0.24 * dull); p.disc(700, 26, 9, 0.93); p.disc(704.5, 23.5, 7.6, 0.13);
  }
  // Long clouds.
  for (let i = 0; i < (evening === "clear" ? 5 : 12); i += 1) { const [x, y, long] = [speck(i, 21) * w, 14 + speck(i, 22) * 38, 60 + speck(i, 23) * 110]; for (let k = 0; k < long; k += 1) { const tall = Math.sin((k / long) * Math.PI) * (2.5 + speck(k >> 4, i + 40) * 3); for (let r = 0; r < tall; r += 1) p.add(x + k, y - r, (late ? 0.035 : 0.08) * (1 + (evening === "rain" ? 0.4 : 0))); } }
  // The sea, where the lighthouse is, and hills on both sides of it.
  p.rect(0, 74, 330, TOP, (x, y) => 0.1 + (speck(x >> 3, y) > 0.82 ? 0.1 : 0));
  const hill = (low, tall, long, tone, seed, from = 0) => { for (let x = from; x < w; x += 1) { const rise = Math.min(1, (x - from) / 90 + (from ? 0 : 1)); const top = low + (1 - rise) * 26 - (Math.sin(x / long + seed) * 0.6 + Math.sin((x / long) * 2.3 + seed * 2) * 0.4) * tall * 0.6 * rise; const trees = speck(x >> 1, seed) * 3 + (speck(x >> 3, seed + 3) > 0.8 ? 3 : 0); p.rect(x, top - trees, 1, TOP - top + trees + 1, tone + (speck(x, 9) - 0.5) * 0.01); } };
  hill(56, 26, 190, late ? 0.085 : 0.12, 1, 210); hill(72, 20, 96, late ? 0.06 : 0.085, 5, 250); hill(88, 8, 60, 0.045, 3);
  // The lighthouse on its rock.
  p.shape([[BEACON - 26, 80], [BEACON - 10, 71], [BEACON + 14, 70], [BEACON + 34, 80]], 0.07);
  p.shape([[BEACON - 4, 72], [BEACON - 2.6, 44], [BEACON + 2.6, 44], [BEACON + 4, 72]], (x, y) => (Math.floor((y - 44) / 6) % 2 ? 0.2 : 0.62)); p.rect(BEACON - 3, 39, 6, 5, 0.95); p.rect(BEACON - 4, 37, 8, 2, 0.1);
  // The mast, and lamps in other people's windows.
  limb(p, 598, 12, 598, 52, 1, 0.24); for (let y = 16; y < 50; y += 5) p.rect(597, y, 3, 1, 0.2);
  for (let i = 0; i < 46; i += 1) { const [x, y] = [280 + speck(i, 7) * (w - 280), 66 + speck(i, 8) * 22]; if (speck(i, 9) < (late ? 0.95 : 0.6)) { p.rect(x, y, 2, 2, 0.75); p.glow(x, y, 5, 0.12); } }
  return p;
}
export function clubhouse(p, x = HOUSE) {
  p.shape([[x - 12, 52], [x + 188, 52], [x + 170, 28], [x + 6, 28]], (c, r) => 0.1 + (r % 4 === 0 ? 0.035 : 0) + (speck(c >> 2, r >> 2) - 0.5) * 0.02);
  p.rect(x, 52, 176, 52, (c) => 0.19 + (c % 7 === 0 ? -0.05 : 0)); p.rect(x - 12, 51, 200, 2, 0.34);
  // The clock over the door, with its own little roof, and a chimney with somebody's kettle under it.
  p.rect(x + 72, 16, 32, 22, 0.24); p.shape([[x + 66, 17], [x + 110, 17], [x + 88, 5]], 0.13); p.disc(x + 88, 27, 8, 0.95); p.rect(x + 142, 18, 9, 14, 0.16); p.rect(x + 140, 17, 13, 2, 0.24);
  for (const wx of [10, 40, 112, 142]) {
    p.rect(x + wx - 1, 60, 24, 24, 0.09); p.rect(x + wx, 61, 22, 22, (c, r) => 0.94 - (r - 61) * 0.008); p.glow(x + wx + 11, 72, 32, 0.1);
    if (wx !== 40) { const lean = wx % 3; p.disc(x + wx + 8 + lean, 71, 3, 0.2); p.rect(x + wx + 4 + lean, 74, 8, 9, 0.24); }
    if (wx === 40) { p.rect(x + 47, 73, 7, 10, 0.4); p.rect(x + 49, 70, 3, 3, 0.4); p.rect(x + 45, 76, 2, 3, 0.4); }
    p.rect(x + wx + 10, 61, 2, 22, 0.16); p.rect(x + wx, 70, 22, 1, 0.16);
  }
  p.rect(x + 78, 62, 20, 42, 0.72); p.rect(x + 80, 64, 16, 40, 0.9); p.rect(x + 87, 64, 1, 40, 0.6);
  for (const post of [-8, 66, 106, 182]) p.rect(x + post, 53, 3, 51, 0.32);
}
/** Everything on the ground that stays where it is. Dark places above the boards are left at -1, so the valley shows through. */
function ground(evening) {
  const p = new Light(FULL, HIGH);
  p.level.fill(-1);
  const wet = evening === "rain";
  clubhouse(p);
  const [near, far] = [row(-WIDE / 2), row(WIDE / 2)];
  p.rect(0, 98, FULL, TOP - 98, 0.1);
  p.rect(0, near - 3, FULL, HIGH, (x, y) => {
    const [mx, mz] = [x / S - LONG / 2 - SIDE, (y - near) / (S * K) - WIDE / 2];
    let light = 0.52;
    for (const [lx, lz] of [[-14, -12], [14, -12], [-14, 12], [14, 12]]) light += 0.5 * Math.exp(-((mx - lx) ** 2 + (mz - lz) ** 2) / 165);
    const [ax, az] = [Math.abs(mx), Math.abs(mz)];
    const inside = ax <= LONG / 2 && az <= WIDE / 2;
    const stripe = inside ? (Math.floor((mx + LONG / 2) / 4) % 2 ? 0.05 : 0) + (Math.floor((mz + WIDE / 2) / 4) % 2 ? 0.018 : 0) : -0.04;
    let tone = 0.285 + stripe + (speck(x, y) - 0.5) * 0.05 + (speck(x >> 2, y >> 1) - 0.5) * 0.03;
    // Worn where everybody stands: in front of the goals, and in the middle.
    const worn = Math.max(0, 1 - Math.hypot((ax - 20.4) / 2.6, mz / 3.4)) + Math.max(0, 1 - Math.hypot(mx / 2.2, mz / 1.7)) * 0.6;
    if (worn > speck(x >> 1, y >> 1) * 0.8) tone = tone * 0.72 + 0.03;
    const line = (d, w) => Math.abs(d) < w;
    const thin = 0.052;
    const middle = Math.hypot(mx, mz);
    if (inside && (line(mx, thin) || line(middle - 4, thin * 1.35) || middle < 0.22 || (ax > LONG / 2 - 7 && line(Math.hypot(ax - LONG / 2, mz) - 6.5, thin * 1.4)) || (line(ax - 16.8, 0.07) && line(mz, 0.13)) || line(ax - LONG / 2 + 0.05, thin) || line(az - WIDE / 2 + 0.1, thin * 1.6))) tone = 0.72 - speck(x, y) * 0.12;
    // Rain leaves the lamps lying on the grass.
    if (wet) { tone *= 0.86; for (const lamp of LAMPS) tone += 0.2 * Math.exp(-(((x - lamp) / 26) ** 2)) * Math.exp(-(((y - near) / 150) ** 2)) * (0.4 + speck(x >> 2, y) * 0.9); }
    return tone * light;
  });
  const [left, right] = [col(-LONG / 2), col(LONG / 2)];
  const board = (x, y, w, h, tone) => { p.rect(x, y, w, h, (c, r) => tone - (r - y) * 0.006 - (c % 60 === 0 ? 0.12 : 0)); p.rect(x, y, w, 1, tone + 0.3); p.rect(x, y + h - 1, w, 1, tone * 0.4); };
  board(left, near - 17, right - left, 17, 0.42);
  ["THE HARBOUR", "MARKET STREET", "NIGHT POST", "FARM LANE", "ALDER STREET"].forEach((words, i) => { const w = words.length * 8 + 14; const x = left + 88 + i * 176 - w / 2; p.rect(x, near - 15, w, 13, i % 2 ? 0.86 : 0.13); p.text(x + 8, near - 13, words, i % 2 ? 0.08 : 0.92, 2); });
  board(left, far, right - left, 11, 0.32);
  for (const x of [left - 4, right]) { p.rect(x, near - 17, 4, row(-GOAL / 2) - near + 17, 0.44); p.rect(x, row(GOAL / 2), 4, far - row(GOAL / 2) + 11, 0.44); }
  for (const x of LAMPS) {
    limb(p, x, 14, x, near - 17, 3, 0.2); p.rect(x - 1, 14, 1, near - 31, 0.34); p.rect(x - 17, 4, 35, 13, 0.16);
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) p.disc(x - 12 + i * 8, 7.5 + j * 6, 2.4, 1);
  }
  return p;
}
/** One evening: the valley, the ground, and the marks people leave on it. */
const built = new Map();
export function createScene(evening = "clear") {
  if (!built.has(evening)) built.set(evening, { base: ground(evening), sky: [valley(evening, false), valley(evening, true)] });
  const { base, sky } = built.get(evening);
  const own = new Light(FULL, HIGH);
  own.level.set(base.level);
  return { evening, base: own, sky, cheer: 0 };
}
/** Follows the ball, looking a little further the way it's going, and never past the end of the ground. */
export function look(g, width, before = null) {
  const lead = g.ball.owner ? g.ball.owner.vx * 0.5 : g.ball.vx * 0.12;
  // Mostly on the ball, and a little on you.
  const reach = width / S / 2 - 3;
  const you = g.me ? clamp((g.me.x - g.ball.x) * 0.3, -reach * 0.5, reach * 0.5) : 0;
  const goal = clamp(col(g.ball.x + lead + you) - width / 2, 0, FULL - width);
  return before === null ? goal : before + (goal - before) * 0.07;
}
function backdrop(p, scene, from, g, still) {
  const { base, sky, evening } = scene;
  const w = p.width;
  const late = clamp(g.half === 2 ? 1 : 1 - g.clock / g.seconds, 0, 1);
  const off = Math.round((from / (FULL - w || 1)) * (sky[0].width - w));
  for (let y = 0; y < HIGH; y += 1) {
    const [a, b, c] = [y * FULL + from, y * sky[0].width + off, y * w];
    if (y >= TOP) p.level.set(base.level.subarray(a, a + w), c);
    else for (let x = 0; x < w; x += 1) { const v = base.level[a + x]; p.level[c + x] = v >= 0 ? v : sky[0].level[b + x] + (sky[1].level[b + x] - sky[0].level[b + x]) * late; }
  }
  const time = still ? 0 : g.tick;
  const open = (x, y) => x >= 0 && x < w && base.level[y * FULL + from + x] < 0;
  // The light at the lighthouse comes round every eleven seconds or so.
  const turn = Math.cos(time / 105);
  const bx = BEACON - off;
  const long = Math.abs(turn) * 420;
  const way = Math.sign(turn) || 1;
  for (let k = 4; k < long; k += 1) { const x = Math.round(bx + way * k); if (x < 0 || x >= w) continue; const half = 1 + k * 0.045; const tone = 0.2 * (1 - k / long) * Math.abs(turn); for (let y = Math.max(0, Math.round(41 - half)); y < Math.min(78, 41 + half); y += 1) if (open(x, y)) p.level[y * w + x] += tone; }
  if (bx > -30 && bx < w + 30) p.glow(bx, 41, 12 + 10 * (1 - Math.abs(turn)), 0.35 + 0.4 * (1 - Math.abs(turn)), 78);
  // The mast's lamp, slowly on and off, and the kettle.
  const mast = MAST - off;
  if (Math.floor(time / 60) % 3) { p.set(mast, 11, 1); p.glow(mast, 11, 8, 0.4); }
  for (let i = 0; i < 5; i += 1) { const t = ((time / 200 + i / 5) % 1); p.glow(HOUSE + 146 - from + Math.sin(t * 5 + i) * 5 * t + t * 8, 15 - t * 24, 3 + t * 6, 0.16 * (1 - t)); }
  // The clubhouse clock shows how much of the half has gone.
  const [cx, cy] = [HOUSE + 88 - from, 27];
  const gone = (1 - g.clock / g.seconds) * Math.PI * 2;
  p.line(cx, cy, cx + Math.sin(gone) * 6, cy - Math.cos(gone) * 6, 0.05); p.line(cx, cy, cx + (g.half === 2 ? -3 : 0), cy - (g.half === 2 ? 1 : 4), 0.05);
}
/** Everybody who came. They all watch the ball. */
function crowd(p, from, g, scene, still) {
  const scored = g.state === "goal";
  const near = Math.max(0, 1 - (LONG / 2 - Math.abs(g.ball.x)) / 9);
  scene.cheer += ((scored ? 1 : near * 0.35) - scene.cheer) * 0.08;
  const ball = col(g.ball.x) - from;
  const time = still ? 0 : g.tick;
  for (const back of [2, 1, 0]) for (let i = Math.floor(from / 11) - 1; i < (from + p.width) / 11 + 1; i += 1) {
    const seed = i * 3 + back;
    if (speck(seed, 61) > [0.86, 0.72, 0.5][back] || i * 11 < 4 || i * 11 > FULL - 8) continue;
    if (back && i * 11 > HOUSE + 66 && i * 11 < HOUSE + 104) continue;
    const jump = Math.max(0, Math.sin(time / (5 + speck(seed, 62) * 3) + seed)) * scene.cheer * (speck(seed, 63) > 0.25 ? 6 : 1);
    const [x, y] = [i * 11 + speck(seed, 64) * 6 + back * 4 - from, 90 - back * 7 + speck(seed, 65) * 4 - jump];
    const [coat, skin, hat] = [0.06 + speck(seed, 66) * 0.34, 0.32 + speck(seed, 67) * 0.42, speck(seed, 68)];
    const shade = 1 - back * 0.16;
    p.rect(x - 4, y + 4, 9, 20, coat * shade, TOP - 17); p.rect(x - 3, y + 3, 7, 2, coat * shade * 1.2, TOP - 17);
    if (speck(seed, 69) > 0.55) p.rect(x - 3, y + 3, 7, 2, (speck(seed, 70) > 0.5 ? 0.85 : 0.12) * shade);
    p.disc(x, y, 2.7, skin * shade);
    p.rect(x + clamp((ball - x) / 40, -1.6, 1.6), y, 1, 1, 0.05);
    if (hat > 0.72) { p.rect(x - 4, y - 2, 8, 1, 0.08); p.rect(x - 2, y - 5, 5, 3, 0.08); } else if (hat > 0.45) { p.rect(x - 3, y - 3, 6, 3, 0.5 * shade); p.set(x, y - 4, 0.8); } else p.rect(x - 2, y - 3, 5, 2, hat * 0.5 * shade);
    if (scene.cheer > 0.45 && speck(seed, 71) > 0.35) { limb(p, x - 4, y + 5, x - 6, y - 4, 2, coat * 1.2); limb(p, x + 4, y + 5, x + 6, y - 4, 2, coat * 1.2); if (speck(seed, 72) > 0.7) p.rect(x - 7, y - 7, 14, 3, 0.88); }
  }
}
function net(p, w, shift, bulge) {
  const [x, back] = [col((w * LONG) / 2) - shift, w * 1.5 * S];
  if (x < -60 || x > p.width + 60) return null;
  const [far, near, tall] = [row(-GOAL / 2), row(GOAL / 2), BAR * S];
  const pull = bulge * 13 * w;
  const at = (along, up) => { const out = Math.sin(along * Math.PI) * Math.sin(Math.min(1, up * 1.2) * Math.PI) * pull; return [x + back * (1 - up * 0.35) + out, mix(far, near, along) - tall * 0.9 * up]; };
  for (let i = 0; i <= 14; i += 1) for (let k = 0; k <= 44; k += 1) { const [a, b] = at(i / 14, k / 44); p.add(Math.round(a), Math.round(b), 0.2); }
  for (let j = 1; j <= 9; j += 1) for (let k = 0; k <= 60; k += 1) { const [a, b] = at(k / 60, j / 9); p.add(Math.round(a), Math.round(b), 0.16); }
  // The side and the top.
  for (const z of [0, 1]) for (let i = 1; i < 7; i += 1) { const t = i / 7; const [tx, ty] = at(z, 1); p.line(x + (tx - x) * t, mix(far, near, z) - tall * mix(1, 0.9, t), x + back * t, mix(far, near, z), 0.4); void ty; }
  for (let i = 0; i <= 8; i += 1) { const [tx, ty] = at(i / 8, 1); const y = mix(far, near, i / 8) - tall; for (let k = 0; k < 30; k += 1) p.add(Math.round(mix(x, tx, k / 30)), Math.round(mix(y, ty, k / 30)), 0.12); }
  limb(p, ...at(0, 0), ...at(0, 1), 2, 0.4); limb(p, ...at(1, 0), ...at(1, 1), 2, 0.5);
  return { x, far, near, tall };
}
const post = (p, goal, side) => {
  if (!goal) return;
  const { x, near, far, tall } = goal;
  if (side === "far") { limb(p, x, far, x, far - tall, 3, 0.78); limb(p, x, far - tall, x, near - tall, 3, 0.9); p.rect(x + 1, Math.min(far, near) - tall, 1, near - far, 0.7); }
  else { limb(p, x, near, x, near - tall, 4, 1); p.rect(x + 1, near - tall, 1, tall, 0.72); }
};
/** One shadow for each lamp. The two in front are fainter. */
/** The four faint shadows somebody has under floodlights. */
export function shade(p, x, y, long, much, wide = 1) {
  for (const [dx, dy, dark] of [[-0.62, 0.2, 1], [0.62, 0.2, 1], [-0.5, -0.15, 0.55], [0.5, -0.15, 0.55]]) {
    const steps = Math.ceil(long * 0.75);
    for (let i = 0; i < steps; i += 1) {
      const t = i / steps;
      const w = Math.max(1, Math.round(long * 0.095 * wide * (t < 0.2 ? 0.6 + t * 2 : t > 0.85 ? 0.7 : 1)));
      const [cx, cy] = [Math.round(x + dx * long * t), Math.round(y + dy * long * t)];
      if (cy < 0 || cy >= p.height) continue;
      for (let k = -w; k <= w; k += 1) if (cx + k >= 0 && cx + k < p.width) p.level[cy * p.width + cx + k] *= 1 - much * dark * (1 - t * 0.75);
    }
  }
}
const trail = new WeakMap();
export function drawMatch(p, g, shift, scene, { still = false, plain = false } = {}) {
  const w = p.width;
  const from = Math.round(clamp(shift, 0, FULL - w));
  const at = (o) => [Math.round(col(o.x) - from), Math.round(row(o.z))];
  const { ball: b } = g;
  const time = still ? 0 : g.tick;
  // A slide leaves a mark, and it stays there for the rest of the match.
  if (!g.again) for (const o of g.players) if (o.slide > 0 && !o.close && !o.gone) { const [x, y] = [Math.round(col(o.x)), Math.round(row(o.z))]; for (let k = -5; k <= 5; k += 1) { const i = (y + (k & 1)) * FULL + x + k; if (y > TOP + 4 && y < 390 && speck(x + k, y) > 0.35) scene.base.level[i] = Math.max(0.12, scene.base.level[i] * 0.9); } }
  backdrop(p, scene, from, g, still);
  crowd(p, from, g, scene, still);
  // The boards go in front of the crowd.
  for (let y = TOP - 17; y < TOP; y += 1) for (let x = 0; x < w; x += 1) { const v = scene.base.level[y * FULL + from + x]; if (v >= 0) p.level[y * w + x] = v; }
  for (const lamp of LAMPS) {
    const x = lamp - from;
    if (x < -90 || x > w + 90) continue;
    // The posts stand in front of the crowd too.
    p.rect(x - 1.5, 14, 3, TOP - 31, 0.22); p.rect(x - 1, 14, 1, TOP - 31, 0.36);
    p.glow(x, 10, 80, scene.evening === "clear" ? 0.34 : 0.5, TOP - 18);
    if (scene.evening !== "rain" && !still) for (let i = 0; i < 6; i += 1) { const t = time / (22 + i * 5) + i * 2.1 + lamp; const [mx, my] = [x + Math.cos(t) * (12 + i * 4) + Math.sin(t * 2.7) * 5, 14 + Math.sin(t * 1.6) * (8 + i * 2)]; p.set(mx, my, 1); if (Math.floor(time / 3 + i) % 2) p.set(mx + 1, my - 1, 0.8); }
  }
  const goals = [-1, 1].map((side) => net(p, side, from, g.state === "goal" && Math.sign(b.x) === side && Math.abs(b.x) > LONG / 2 ? Math.max(0, g.wait - 1.1) * (0.7 + 0.3 * Math.cos(g.wait * 18)) : 0));
  goals.forEach((goal) => post(p, goal, "far"));
  if (g.ring) { const [x, y] = at(g.ring); for (const size of [27, 20]) for (let a = 0; a < 130; a += 1) { const t = (a / 130) * Math.PI * 2; p.rect(x + Math.cos(t) * size, y + Math.sin(t) * size * 0.5, 2, 1, 0.97); } }
  // The ring round your feet is also your breath. It empties as you run flat out.
  if (g.me && !plain && g.state !== "over") {
    const [x, y] = at(g.me);
    for (let a = 0; a < 110; a += 1) {
      const t = (a / 110) * Math.PI * 2 - Math.PI / 2;
      const full = a / 110 <= g.me.breath;
      p.set(x + Math.cos(t) * 16, y + Math.sin(t) * 7.6, full ? 1 : 0.45);
      if (full) { p.set(x + Math.cos(t) * 15, y + Math.sin(t) * 7, 1); p.set(x + Math.cos(t) * 14, y + Math.sin(t) * 6.5, 0.9); }
    }
  }
  const people = plain ? [] : g.players.filter((o) => !o.gone).map((o) => ({ o, z: o.z }));
  if (!plain) people.push({ ball: true, z: b.z + 0.05 });
  for (const { o } of people) if (o) { const [x, y] = at(o); if (x > -40 && x < w + 40) shade(p, x, y, TALL * (o.slide > 0 || o.dive ? 0.5 : 1), 0.46, o.who.wide); }
  const [bx, by] = at(b);
  if (!plain) { shade(p, bx, by, 9 + b.y * 6, 0.5, 2.2); p.rect(bx - 3, by, 6, 2, 0.06); }
  // A hard shot leaves a streak behind it.
  const fast = Math.hypot(b.vx, b.vz);
  const path = trail.get(scene) ?? [];
  if (!plain) { if (!b.owner && fast > 13) path.push([b.x, b.z, b.y]); else path.length = 0; if (path.length > 9) path.shift(); trail.set(scene, path); }
  for (const { o, ball } of people.sort((q, r) => q.z - r.z)) {
    if (ball) {
      const y = by - b.y * S;
      if (!still) path.forEach(([x, z, up], i) => { const [tx, ty] = at({ x, z }); p.disc(tx, ty - up * S - 2, 1 + (i / 9) * 1.8, 0.35 + (i / 9) * 0.45); });
      p.disc(bx, y - 3, 4.1, 0.04); p.disc(bx, y - 3, 3.3, 0.98); p.rect(bx + Math.cos(b.spin * 5) * 2 - 0.5, y - 3 + Math.sin(b.spin * 5) * 2, 2, 2, 0.12); p.rect(bx - Math.cos(b.spin * 5) * 2 - 0.5, y - 3 - Math.sin(b.spin * 5) * 1.6, 1, 1, 0.12);
      continue;
    }
    const [x, y] = at(o);
    if (x < -50 || x > w + 50) continue;
    const speed = Math.min(1, Math.hypot(o.vx, o.vz) / 5.5);
    const kit = o.keeper ? KITS.keeper : o.team ? KITS.farms : KITS.harbour;
    const cheer = g.state === "goal" && g.by?.team === o.team && !o.keeper;
    const sad = g.state === "goal" && !cheer;
    const reach = o.wind > 0 || (o.close && o.slide > 0);
    athlete(p, x, y, TALL, kit, lookOf(o.who.name), {
      view: cheer || sad ? "front" : viewOf(o.face), side: Math.cos(o.face) >= 0 ? 1 : -1, run: o.run * 0.92, speed: speed > 0.12 && !cheer ? speed : 0, lean: o.flat ? 0.8 : 0,
      slide: o.slide > 0 && !o.close ? 1 : 0, dive: o.dive ? (o.team ? -1 : 1) : 0, kick: clamp(o.kick * 4.5, 0, 1), low: reach ? 0.75 : o.down > 0 ? 0.6 : 0, number: o.i + 1,
      arms: b.owner === o && o.keeper ? "hold" : cheer ? "up" : sad ? "hips" : reach ? "wide" : "down", up: cheer && !still ? Math.abs(Math.sin(g.tick / 7 + o.i)) * 8 : 0,
    });
    // Out of breath, on a cold evening.
    if (o.breath < 0.45 && !still) { const t = (time / 38 + o.i * 0.3) % 1; p.glow(x + (Math.cos(o.face) >= 0 ? 1 : -1) * (9 + t * 9), y - TALL + 6 - t * 6, 3 + t * 5, 0.32 * (1 - t)); }
  }
  goals.forEach((goal) => post(p, goal, "near"));
  weather(p, scene, time, from);
  // The nearest heads, along the rail on this side.
  if (!plain) for (let i = Math.floor((from * 1.15) / 58) - 1; i < (from * 1.15 + w) / 58 + 1; i += 1) if (speck(i, 81) > 0.45) { const x = i * 58 + speck(i, 82) * 26 - from * 1.15; const y = HIGH - 3 + speck(i, 83) * 4 - scene.cheer * Math.max(0, Math.sin(time / 6 + i)) * 7; p.disc(x, y, 8, 0.035); p.rect(x - 12, y + 6, 25, 10, 0.035); for (let k = -5; k <= 5; k += 1) p.set(x + k, y - Math.sqrt(66 - k * k), 0.3); }
  if (g.again || plain) return;
  words(p, g, from, at);
}
function weather(p, { evening }, time, from) {
  const w = p.width;
  if (evening === "rain") {
    for (let i = 0; i < 190; i += 1) { const speed = 5 + speck(i, 91) * 3; const y = (speck(i, 92) * 460 + time * speed) % 460 - 30; const x = (((speck(i, 93) * w * 1.3 - time * 1.1 - from * 0.8) % (w * 1.1)) + w * 1.1) % (w * 1.1); for (let k = 0; k < 9; k += 1) p.add(x - k * 0.22, y + k, 0.13); }
    for (let i = 0; i < 46; i += 1) { const t = (time / 16 + speck(i, 94)) % 1; const at = Math.floor(time / 16 + speck(i, 94)); const [x, y] = [speck(i, at + 95) * w, TOP + 6 + speck(i, at + 96) * 260]; p.add(x - 1 - t * 4, y, 0.24 * (1 - t)); p.add(x + 1 + t * 4, y, 0.24 * (1 - t)); }
  }
  if (evening === "mist") for (let y = 60; y < 330; y += 1) {
    const depth = y < TOP ? 0.55 : 0.52 * (1 - (y - TOP) / 230);
    for (let x = 0; x < w; x += 1) { const m = depth * (0.62 + 0.38 * Math.sin((x + from) / 74 + time / 170 + y / 21) * Math.sin((x + from) / 41 - time / 230 + y / 47)); if (m > 0) { const i = y * w + x; p.level[i] += (0.4 - p.level[i]) * m; } }
  }
}
function words(p, g, from, at) {
  const w = p.width;
  const size = w < 600 ? 3 : 2;
  const tag = (o, text, tone) => { const [x, y] = at(o); const long = (text.length * 4 - 1) * size; const left = Math.round(clamp(x - long / 2, 5, w - long - 5)); p.rect(left - 4, y - 60 - size * 3, long + 8, size * 5 + 6, 0.04); p.text(left, y - 57 - size * 3, text, tone, size); };
  const point = (o, tone, hollow) => { const [x, y] = at(o); for (let i = 0; i < 8; i += 1) for (let k = -8 + i; k <= 8 - i; k += 1) { const edge = i < 2 || Math.abs(k) >= 6 - i; if (!hollow || edge) p.set(x + k, y - 61 + i, tone); } for (let k = -9; k <= 9; k += 1) p.set(x + k, y - 62, 0.04); };
  const { me } = g;
  if (g.state === "goal" && g.by) {
    const text = g.by.who.name.toUpperCase();
    const big = w < 600 ? 7 : 8;
    const long = (text.length * 4 - 1) * big;
    const left = Math.round(w / 2 - long / 2);
    const top = 322; // below the play, where it covers nobody who matters
    p.rect(left - 18, top - 12, long + 36, big * 5 + 24, 0.035); p.rect(left - 18, top - 12, long + 36, 2, 0.95); p.rect(left - 18, top + big * 5 + 10, long + 36, 2, 0.95);
    p.text(left, top, text, 1, big);
  }
  if (me && (g.state === "play" || g.state === "ready")) {
    const [x] = at(me);
    // If you're out of the picture, an arrow says which side you're on.
    if (x < 5 || x > w - 5) { const s = x < 5 ? 1 : -1; const [ex, y] = [s > 0 ? 5 : w - 6, clamp(at(me)[1] - 20, 135, HIGH - 26)]; for (let i = 0; i < 10; i += 1) p.rect(ex + s * i, y - i, 1, i * 2 + 1, 1); }
    else if (!(g.charge > 0)) tag(me, me.who.name.toUpperCase(), 1);
    // A full arrow over whoever a pass would go to. An empty one over whoever you'd change to.
    if (g.target && g.charge === null) point(g.target, 1, false);
    else if (g.next && Math.abs(at(g.next)[0] - x) + Math.abs(at(g.next)[1] - at(me)[1]) > 50) point(g.next, 0.9, true);
  }
  // How hard you're about to hit it, and where it's going.
  if (g.charge > 0 && me && !me.keeper) {
    const [x, y] = at(me);
    const much = clamp(g.charge / 0.8, 0, 1);
    p.rect(x - 21, y - 64, 43, 10, 0.03); p.rect(x - 19, y - 62, 39 * much, 6, much > 0.85 ? 0.7 : 1); p.rect(x + 14, y - 64, 2, 10, 0.5);
    const up = g.aim?.z ?? 0;
    const z = (Math.abs(up) > 0.35 ? Math.sign(up) * 0.95 : g.players[5].z > 0 ? -0.35 : 0.35) * (GOAL / 2 - 0.45);
    const [gx, gy] = [Math.round(col(LONG / 2) - from), Math.round(row(z) - 19)];
    if (gx < w + 4) { for (const [dx, dy] of [[-8, 0], [5, 0]]) p.rect(gx + dx, gy + dy, 4, 2, 1); for (const dy of [-8, 6]) p.rect(gx, gy + dy, 2, 4, 1); }
  }
}
/**
 * Everybody together in front of the clubhouse. `kind` is "before", "tea" or "after", and `won` the team that did, or null.
 * On a wide picture they stand to the left, so there's room beside them.
 */
export function drawPhoto(p, scene, kind, won, time = 0) {
  const w = p.width;
  const narrow = w < 600;
  const h = narrow ? 104 : 124;
  const middle = narrow ? w / 2 : 236;
  const g = { half: kind === "before" ? 1 : 2, clock: 1, seconds: 1, tick: time, state: "photo", ball: { x: (narrow ? 0 : 6), z: 0, y: 0, vx: 0, vz: 0, spin: 0, owner: null }, players: [], me: null };
  drawMatch(p, g, HOUSE + 88 - middle, scene, { plain: true, still: !time });
  const squad = (team, y, gap, tall) => [2, 0, 4, 1, 3].forEach((i, n) => {
    const names = team ? ["Hal", "Jack", "Peg", "Amos", "Nell"] : ["Ines", "Wen", "Eli", "Joan", "Finlay"];
    const x = middle + (n - 2) * gap + (y < 300 ? gap / 2 : 0) - (narrow ? gap / 4 : 0);
    const happy = kind === "after" && won === team;
    const low = kind === "after" && won !== null && won !== team;
    shade(p, x, y, tall * 0.55, 0.4, 1.2);
    athlete(p, x, y, tall, i ? (team ? KITS.farms : KITS.harbour) : KITS.keeper, lookOf(names[i]), {
      view: "front", sway: time ? Math.sin(time / 50 + n * 1.7 + team) * 0.25 : 0,
      arms: kind === "tea" ? "cup" : happy ? (n % 2 ? "up" : "hips") : low ? "down" : i === 0 ? "hold" : n % 2 ? "hips" : "down",
      up: happy && time ? Math.max(0, Math.sin(time / 9 + n)) * 7 : 0,
    });
    if (i === 0 && kind === "before") { p.disc(x, y - tall * 0.45, tall * 0.075, 0.05); p.disc(x, y - tall * 0.45, tall * 0.064, 0.97); p.rect(x - 2, y - tall * 0.46, 4, 4, 0.15); }
    if (kind === "tea" && time) { const t = (time / 90 + n * 0.23) % 1; p.glow(x - tall * 0.09, y - tall * 0.62 - t * 16, 4 + t * 5, 0.26 * (1 - t)); }
  });
  const front = won === 1 ? 1 : 0;
  const gap = narrow ? 76 : 88;
  squad(1 - front, 262, gap, h * 0.9);
  squad(front, 372, gap, h);
}
/** The scoreboard, hung at the top of the picture: each side in its own shirt, the score, the time left and which half it is. */
export function drawBoard(p, g) {
  const narrow = p.width < 600;
  const [name, plate, clock, high] = [narrow ? 94 : 132, 34, 92, 42];
  const left = Math.round(p.width / 2 - name - plate - clock / 2);
  const top = 5;
  const long = (name + plate) * 2 + clock;
  p.rect(left - 3, top - 3, long + 6, high + 6, 0.03);
  p.rect(left - 3, top - 3, long + 6, 1, 0.5);
  const write = (words, x, wide, y, tone, size) => p.text(Math.round(x + (wide - (words.length * 4 - 1) * size) / 2), y, words, tone, size);
  // The shirts.
  p.rect(left, top, name, high, 0.93);
  for (let i = 0; i * 12 < name; i += 1) p.rect(left + i * 12, top + high - 7, 6, 7, 0.5);
  write("HARBOUR", left, name, top + 11, 0.05, 3);
  const right = left + name + plate * 2 + clock;
  p.rect(right, top, name, high, 0.12);
  p.rect(right, top + high - 7, name, 3, 0.8);
  write(narrow ? "FARMS" : "HILL FARMS", right, name, top + 11, 0.97, 3);
  // The numbers are hung up by hand. The one that has just changed is turned round to white.
  for (const team of [0, 1]) {
    const x = left + name + team * (plate + clock);
    const fresh = g.state === "goal" && g.next === 1 - team;
    p.rect(x, top, plate, high, 0.03);
    p.rect(x + 2, top + 2, plate - 4, high - 4, fresh ? 1 : 0.24);
    p.rect(x + 2, top + high / 2, plate - 4, 1, fresh ? 0.8 : 0.12);
    const score = String(g.score[team]);
    write(score, x, plate, top + (score.length > 1 ? 13 : 9), fresh ? 0.03 : 1, score.length > 1 ? 3 : 5);
  }
  // The time left. The colon isn't in the lettering, so it's two dots.
  const x = left + name + plate;
  p.rect(x, top, clock, high, 0.05);
  const seconds = Math.ceil(g.clock);
  const [minutes, rest] = [String(Math.floor(seconds / 60)), String(seconds % 60).padStart(2, "0")];
  const from = x + Math.round((clock - 60) / 2);
  p.text(from, top + 4, minutes, 1, 5);
  p.rect(from + 18, top + 10, 4, 4, 1); p.rect(from + 18, top + 20, 4, 4, 1);
  p.text(from + 25, top + 4, rest, 1, 5);
  write(g.half === 1 ? "1ST HALF" : "2ND HALF", x, clock, top + 31, 0.75, 2);
}
/** Says that this is a goal being shown again. */
export function drawReplayMark(p) {
  const x = p.width / 2;
  p.rect(x - 64, HIGH - 48, 128, 24, 0.035);
  p.rect(x - 64, HIGH - 48, 128, 1, 0.9);
  p.rect(x - 64, HIGH - 25, 128, 1, 0.9);
  p.text(x - 35, HIGH - 41, "ONCE MORE", 1, 2);
}
