// The little theatre in Music Box's lid. Every strip that came with the box has a scene of its own and something in the middle
// that belongs to the tune; a strip somebody has punched gets the dancer. The valley goes by behind as the crank turns, and
// each note does something: a star rings, a footlight comes up, and a window lights, a bell swings or a firework opens. No React.
import { drawHome } from "./lamp-homes.js";
import { drawLighter, drawTree } from "./lamp-lane.js";
import { TEETH } from "./music-box.js";
import { Light } from "./night-drive-light.js";
import { seeded } from "./pixel-buffer.js";
import { outlined } from "./sill-plants.js";

const { round, floor, ceil, max, min, sin, cos, PI, abs } = Math, INK = 0.03, EACH = Array.from({ length: TEETH }, (_, tooth) => tooth);
const HOMES = ["hill-2", "cottages-3", "street-1", "farm-1", "street-3", "cottages-1", "hill-1", "farm-6"];
export const SCENES = ["windows", "bus", "twinkle", "jacques", "clair", "joy", "lullaby", "dancer"];
/** The scene for a strip. */
export const sceneOf = (strip) => (SCENES.includes(strip.id.slice(4)) && strip.id.startsWith("lid-") ? strip.id.slice(4) : "dancer");
export const starAt = (w, h, tooth) => ({ x: w * (0.075 + (0.85 * (tooth + 0.5)) / TEETH), y: h * (0.2 + 0.075 * ((tooth * 7) % 3) + 0.02 * sin(tooth * 1.9)) + 2 });

const clear = (w, h) => { const p = new Light(w, h); p.level.fill(-1); return p; };
/** Lays `strip` over the picture, `by` along and round again. */
function around(p, strip, by) { const { width: w, height: h } = p, long = strip.width, from = ((floor(by) % long) + long) % long; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const v = strip.level[y * long + ((x + from) % long)]; if (v >= 0) p.level[y * w + x] = v; } }
/** A pen for something `tall` high standing at `x`, `foot`: forty of its own steps from the ground to the top. */
function pen(p, x, foot, tall) {
  const u = tall / 40, X = (a) => x + a * u, Y = (b) => foot - b * u;
  return {
    u, X, Y, box: (a, b, w, h, v) => p.rect(round(X(a)), round(Y(b + h)), max(1, round(w * u)), max(1, round(h * u)), v), disc: (a, b, r, v) => p.disc(X(a), Y(b), r * u, v),
    limb: (a, b, c, d, v, wide = 1) => { const n = max(1, round(wide * u)); for (let i = 0; i < n; i += 1) p.line(X(a) + i - (n - 1) / 2, Y(b), X(c) + i - (n - 1) / 2, Y(d), v); }, poly: (points, v) => p.shape(points.map(([a, b]) => [X(a), Y(b)]), v),
  };
}

const FIGURES = {
  /** On one toe with both arms up. */
  dancer(p, x, foot, tall, { turn }) {
    const { u, X, Y, limb, poly, disc } = pen(p, x, foot, tall), side = cos(turn); limb(0, 0, 0, 15, 0.88, 1.8); limb(0, 14, side * 6, 10.5, 0.74, 1.6); limb(side * 6, 10.5, 0, 6, 0.8, 1.4);
    for (const [b, wide] of [[12.4, 7.5], [13.4, 10], [14.4, 11], [15.4, 9.5], [16.4, 7], [17.4, 4.6]]) p.rect(X(-wide), Y(b), wide * 2 * u, max(1, round(u)), (a) => ((((a - x) / u + turn * 4 + 600) % 3.4) < 1 ? 0.66 : 0.98));
    poly([[-2.2, 17], [2.2, 17], [2.9, 25], [-2.9, 25]], 0.6); limb(0, 24, 0, 28, 0.86, 1.6);
    for (const a of [-1, 1]) { limb(a * 2.4, 24.6, a * 6.2, 29.5, 0.86, 1.3); limb(a * 6.2, 29.5, a * 5, 35, 0.86, 1.3); limb(a * 5, 35, a * 1.2, 38.4, 0.86, 1.3); }
    disc(0, 30.2, 2.7, 0.92); disc(-side * 0.9, 31.6, 2.3, 0.36); disc(-side * 1.1, 34.2, 1.3, 0.36);
  },
  /** A tall house with a window for every note. Each comes on with its own, and takes a while to go out. */
  windows(p, x, foot, tall, { long }) {
    const { box, poly } = pen(p, x, foot, tall); box(-12, 0, 24, 32, 0.26); for (let b = 2; b < 32; b += 2.4) box(-12, b, 24, 0.5, 0.21); poly([[-14, 31.5], [14, 31.5], [9, 39], [-9, 39]], 0.15); box(5, 35, 3.4, 6, 0.3); box(-14, 31, 28, 1.2, 0.42);
    EACH.forEach((tooth) => { const [a, b] = [-9.6 + (tooth % 3) * 7.2, 4.4 + floor(tooth / 3) * 5.4], lit = long(tooth); box(a - 0.7, b - 0.7, 6.2, 4.9, INK); box(a, b, 4.8, 3.5, 0.13 + lit * 0.85); box(a + 2, b, 0.8, 3.5, 0.08 + lit * 0.4); if (tooth % 4 === 1 && lit > 0.2) box(a + 0.6, b, 1.6, 2.2, 0.1); });
    box(-1.6, 0, 3.2, 3.4, INK);
  },
  /** The last number four, with somebody at a window for each note. */
  bus(p, x, foot, tall, { turn, long, still }) {
    const { u, box, disc, limb } = pen(p, x, foot + (still ? 0 : round(sin(turn * 3) * 0.6)), tall * 0.94); box(-24, 3, 48, 32, 0.56); box(-24, 34, 48, 2, 0.8); box(-24, 17.6, 48, 2, 0.84); box(-24, 3, 48, 2.6, 0.24); box(-22, 35, 44, 2, 0.3);
    EACH.forEach((tooth) => { const up = tooth > 7, many = up ? 7 : 8, i = up ? tooth - 8 : tooth, a = -22 + i * (42 / many), b = up ? 23 : 8.4, lit = long(tooth); box(a, b, 42 / many - 1.2, 8, INK); box(a + 0.6, b + 0.6, 42 / many - 2.4, 6.8, 0.17 + lit * 0.8); if (lit > 0.08) { disc(a + 2.3, b + 3.4, 1.4, 0.06); box(a + 0.9, b + 0.6, 2.8, 1.8, 0.06); } });
    box(20.6, 5.8, 3.6, 10.4, 0.1); box(16, 32, 8.4, 4.4, INK); limb(19, 35.6, 18, 33.8, 0.98); limb(18, 33.8, 21.4, 33.8, 0.98); limb(20.4, 35.8, 20.4, 32.4, 0.98); box(24, 5.4, 1.4, 2.4, 0.99);
    for (const a of [-14, 14]) { disc(a, 3.4, 4.2, INK); disc(a, 3.4, 2.4, 0.5); limb(a - cos(turn * 2) * 2, 3.4 - sin(turn * 2) * 2, a + cos(turn * 2) * 2, 3.4 + sin(turn * 2) * 2, INK); } if (u > 1) box(-24, 14.6, 40, 0.6, 0.3);
  },
  /** A hill, a telescope, and somebody looking up it. */
  twinkle(p, x, foot, tall, { turn }) {
    const { box, disc, limb, poly } = pen(p, x, foot, tall), tip = sin(turn * 0.5) * 2; poly([[-26, 0], [-15, 7], [-4, 10], [9, 9], [18, 5], [26, 0]], 0.15); limb(3, 20, -2, 9.4, 0.5, 1); limb(3, 20, 8, 9, 0.5, 1); limb(3, 20, 3, 9.6, 0.5, 1); limb(-3, 17.6, 14, 28 + tip, INK, 6); limb(-3, 17.6, 14, 28 + tip, 0.72, 4); limb(9.6, 25.2 + tip * 0.75, 14.6, 28.2 + tip, 0.95, 5);
    box(-11, 9, 2, 5, 0.2); box(-8.4, 9, 2, 5, 0.2); poly([[-12, 13], [-5.6, 13], [-6, 21], [-10.8, 21]], 0.86); disc(-7.8, 23.6, 2.6, 0.9); disc(-8.6, 24.6, 2.5, 0.3); limb(-7, 19.6, -2.6, 17.6, 0.86, 1.5); limb(-11, 20.6, -17, 19 + sin(turn * 2) * 1.6, 0.6, 1.6); limb(-11, 19.6, -16, 16.6 + sin(turn * 2) * 1.6, 0.6, 1.4);
  },
  /** The bell tower. Three bells, and every note swings one. */
  jacques(p, x, foot, tall, { rung, still, at }) {
    const { box, disc, poly, limb } = pen(p, x, foot, tall); box(-15, 0, 30, 22, 0.3); for (let b = 1.4; b < 22; b += 2.6) for (let a = -15; a < 14; a += 5) box(a + ((b * 5) % 4), b, 3.6, 0.6, 0.24); box(-17, 21, 34, 1.8, 0.5); box(-16, 22.6, 2.4, 11, 0.42); box(13.6, 22.6, 2.4, 11, 0.42); box(-13.6, 22.6, 27.2, 11, 0.07); box(-17, 33, 34, 1.8, 0.5); poly([[-17, 34.8], [17, 34.8], [0, 43]], 0.2); limb(0, 42, 0, 46.5, 0.8); limb(-1.6, 45, 1.6, 45, 0.8);
    for (let i = 0; i < 3; i += 1) { let ring = 0; for (let tooth = i; tooth < TEETH; tooth += 3) ring = max(ring, rung(tooth)); const swing = still ? 0 : sin(at * 13 + i) * ring * 3.4, a = -8.8 + i * 8.8, low = 24.6; limb(a, 33, a + swing, 31, 0.5); poly([[a + swing * 0.7 - 1.3, 31.4], [a + swing * 0.7 + 1.3, 31.4], [a + swing * 1.5 + 3.4, low], [a + swing * 1.5 - 3.4, low]], 0.6 + ring * 0.38); disc(a + swing * 2.1, low - 0.5, 0.9, 0.9); }
    box(-3.4, 0, 6.8, 8, INK); disc(0, 8, 3.4, INK); disc(0, 15.4, 3.4, 0.85); limb(0, 15.4, 0, 17.8, INK); limb(0, 15.4, 1.8, 15.4, INK);
  },
  /** Pierrot in the moonlight with a candle. The moon's drawn behind. */
  clair(p, x, foot, tall, { turn, any }) {
    const { box, disc, limb, poly } = pen(p, x, foot, tall * 0.92), sway = sin(turn * 0.7) * 0.8; box(-4.6, 0, 3.4, 2, 0.12); box(1.2, 0, 3.4, 2, 0.12); poly([[-6, 1.6], [6, 1.6], [4.6, 13], [-4.6, 13]], 0.9); limb(0, 1.6, 0, 10, 0.5); poly([[-7, 11], [7, 11], [4, 24], [-4, 24]], 0.98); for (const b of [14, 17.4, 20.8]) disc(sway * 0.3, b, 0.9, INK);
    disc(-3, 24.4, 2, 0.8); disc(0, 24, 2.2, 0.92); disc(3, 24.4, 2, 0.8); disc(sway, 28.6, 3.8, 0.96); disc(sway - 0.4, 32, 3, 0.1); box(sway - 1.8, 27.6, 0.9, 0.9, INK); box(sway + 1.2, 27.6, 0.9, 0.9, INK); limb(3.6, 21.6, 10, 18.4, 0.9, 2.6); limb(-3.6, 21.6, -9, 16 + sway * 2, 0.9, 2.6); box(9.4, 18.6, 1.6, 5, 0.86); disc(10.2, 25.4, 1 + any * 0.8, 0.99);
  },
  /** Somebody on a box, conducting whatever's going on in the sky. */
  joy(p, x, foot, tall, { turn }) {
    const { box, disc, limb, poly } = pen(p, x, foot, tall * 0.94), beat = sin(turn * 3) * 4; box(-8, 0, 16, 4.6, 0.46); box(-8, 4, 16, 1, 0.8); limb(-1.8, 4.6, -1.6, 15, 0.12, 2.4); limb(1.8, 4.6, 1.6, 15, 0.12, 2.4); poly([[-4, 13], [4, 13], [4.6, 25], [-4.6, 25]], 0.12); poly([[-3.6, 14], [-1, 14], [-5, 6]], 0.12); poly([[3.6, 14], [1, 14], [5, 6]], 0.12); poly([[-1.6, 24.8], [1.6, 24.8], [0, 18]], 0.95);
    limb(-4, 24, -9.6, 26 + beat, 0.12, 2.2); limb(-9.6, 26 + beat, -11.6, 32 + beat, 0.12, 1.8); limb(4, 24, 9.6, 26 - beat, 0.12, 2.2); limb(9.6, 26 - beat, 11.6, 32 - beat, 0.12, 1.8); disc(-11.8, 33 + beat, 1.4, 0.92); disc(11.8, 33 - beat, 1.4, 0.92); limb(11.8, 33 - beat, 17, 39 - beat * 1.3, 0.98); disc(0, 28.6, 3, 0.92); disc(0, 30, 3, 0.66); for (const a of [-3, 3]) disc(a, 29.6, 1.6, 0.66);
  },
  /** The moon let down on two strings, with a cat asleep in it. */
  lullaby(p, x, foot, tall, { turn, at, still }) {
    const { u, X, Y, limb } = pen(p, x, foot, tall), sway = sin(turn * 0.5) * 3, b = 21, r = 14 * u, [cx, cy] = [X(sway), Y(b)]; limb(sway * 0.3 - 9, 60, sway - 11.6, b + 7, 0.5); limb(sway * 0.3 + 9, 60, sway + 11.6, b + 7, 0.5);
    for (let j = -ceil(r); j <= r; j += 1) for (let i = -ceil(r); i <= r; i += 1) if (Math.hypot(i, j) <= r && Math.hypot(i, j + r * 0.52) > r * 0.9) p.set(cx + i, cy + j, Math.hypot(i + r * 0.3, j - r * 0.72) < r * 0.12 || Math.hypot(i - r * 0.45, j - r * 0.56) < r * 0.09 ? 0.7 : 0.94);
    const breath = still ? 0 : sin(at * 1.6) * 0.35, cat = (a, c, s, v = 0.07) => p.disc(X(sway + a), Y(b - 5 + c), s * u, v); cat(0.8, 1.6, 4.4 + breath); cat(3.6, 1, 3.4); cat(-4, 0.9, 3); for (const a of [-6, -3.2]) p.shape([[X(sway + a), Y(b - 2.2)], [X(sway + a + 0.8), Y(b + 1)], [X(sway + a + 2), Y(b - 2)]], 0.07); limb(sway + 6, b - 5.4, sway + 0.4, b - 7.2, 0.07, 1.6); limb(sway - 5.6, b - 4.4, sway - 4.4, b - 4.4, 0.6);
  },
};

function drawCat(p, x, foot, u, shut) { p.disc(x, foot - 4 * u, 4 * u, INK); p.rect(x - 4 * u, foot - 3 * u, 8 * u, 3 * u, INK); p.disc(x + 3 * u, foot - 9 * u, 2.6 * u, INK); for (const a of [1.2, 4.2]) p.shape([[x + a * u, foot - 10 * u], [x + (a + 0.7) * u, foot - 14 * u], [x + (a + 1.8) * u, foot - 10 * u]], INK); if (!shut) for (const a of [2.2, 4.2]) p.set(x + a * u, foot - 9.4 * u, 0.95); }
function drawTrain(p, x, foot, u) { const box = (a, b, w, h, v) => p.rect(x + a * u, foot - (b + h) * u, max(1, w * u), max(1, h * u), v); for (const at of [0, 17, 34]) { box(at, 3, 15, 8, INK); if (at < 34) for (let i = 0; i < 3; i += 1) box(at + 2 + i * 4.3, 6, 2.6, 3, 0.96); for (const a of [3, 11]) p.disc(x + (at + a) * u, foot - 2 * u, 2 * u, 0.2); } box(35, 9, 6, 6, INK); box(36.5, 10.5, 3, 3, 0.96); box(44, 11, 2.4, 5, INK); box(49, 6, 1, 2, 0.99); }
function drawCyclist(p, x, foot, u) { const ring = (a) => { for (let i = 0; i < 20; i += 1) { const e = (i / 20) * PI * 2; p.set(x + a * u + cos(e) * 3.4 * u, foot - 3.6 * u + sin(e) * 3.4 * u, 0.62); } }, line = (a, b, c, d, v, wide = 1) => { for (let i = 0; i < wide; i += 1) p.line(x + a * u, foot - b * u + i, x + c * u, foot - d * u + i, v); }; ring(-5.5); ring(5.5); line(-5.5, 3.6, 0, 7.6, 0.62); line(0, 7.6, 4.4, 8.4, 0.62); line(5.5, 3.6, 4, 10.4, 0.62); line(-1.6, 9.6, 0.4, 3, INK, 2); line(-1.6, 9.8, 1.6, 15.4, INK, 3); line(1.4, 14, 4.4, 10.4, INK, 2); p.disc(x + 2.4 * u, foot - 17.6 * u, 2 * u, INK); p.rect(x + 0.4 * u, foot - 20.4 * u, 5 * u, max(1, 1.4 * u), INK); p.rect(x - 6.4 * u, foot - 12 * u, 5 * u, 4 * u, 0.8); }

/** How far the box has turned, what's on the stage, and which notes are ringing. Times are in seconds. */
export class Turning {
  constructor(scene = "dancer") { this.gone = 14; this.left = 0; this.rang = new Float64Array(TEETH).fill(-99); this.at = 0; this.scene = scene; this.next = scene; this.curtain = 1; this.place = -0.5; this.still = false; this.shown = null; this.rung = (tooth) => this.ringing(tooth, 2); this.long = (tooth) => this.ringing(tooth, 3.6); }
  /** A tooth has sounded, or will in `after` seconds. */
  ring(tooth, now, after = 0) { this.rang[tooth] = now + after; }
  /** The crank or a hand has moved the paper on. */
  go(steps) { this.gone += steps; }
  /** Where the comb is on the strip. */
  moveTo(place) { this.place = place; }
  /** What's in the middle has been pushed. */
  push(steps) { this.left = min(24, this.left + steps); }
  /** The curtain comes across, and opens on another scene. */
  show(scene) { this.next = scene; }
  ringing(tooth, lasts) { const since = this.at - this.rang[tooth]; if (since < 0 || since > lasts) return 0; return this.still ? 1 : 1 - since / lasts; }
  /** Moves on to `now`. Returns whether anything's happening, apart from the night going on by itself. */
  tick(now, still) {
    const gap = max(0, min(0.1, now - this.at)); this.at = now; this.still = still;
    if (this.left > 0) { const by = min(this.left, gap * (2 + this.left * 1.6)); this.left = this.left - by < 0.02 ? 0 : this.left - by; this.gone += by; }
    if (still) { this.scene = this.next; this.curtain = 0; } else if (this.next !== this.scene) { this.curtain = min(1, this.curtain + gap * 3.4); if (this.curtain === 1) { this.scene = this.next; this.rang.fill(-99); } } else this.curtain = max(0, this.curtain - gap * 1.7);
    const look = `${still ? 0 : this.gone.toFixed(2)} ${this.scene} ${this.curtain.toFixed(2)} ${EACH.map((i) => round(this.ringing(i, 3.6) * 60)).join()}`, fresh = look !== this.shown; this.shown = look; return fresh;
  }
}

/** The stage, `w` by `h`. `paint(target, turning)` draws it as things stand. */
export function createStage(w, h) {
  const p = new Light(w, h), long = max(w + 90, 460), u = max(0.42, min(1.7, h / 84)), random = seeded(41), layer = () => clear(long, h), [far, town, road] = [layer(), layer(), layer()], track = h - max(4, round(9 * u)), mid = w / 2;
  const specks = Array.from({ length: round((w * h) / 260) }, () => ({ x: random() * w, y: random() * h * 0.62, v: 0.16 + random() * 0.32, t: random() * 9 })), flakes = Array.from({ length: round((w * h) / 380) }, () => ({ x: random() * w, y: random() * h, s: 5 + random() * 8, t: random() * 9 }));
  const land = (q, base, high, waves, v) => { for (let x = 0; x < long; x += 1) q.rect(x, round(base * h + sin((x / long) * PI * 2 * waves) * high * u + sin((x / long) * PI * 2 * (waves * 2 + 1)) * high * 0.4 * u), 1, h, v); };
  land(far, 0.6, 5, 3, 0.19); { const [x, top, foot] = [round(long * 0.16), round(h * 0.3), round(h * 0.66)]; for (let j = top; j < foot; j += 1) { const half = ((j - top) / (foot - top)) * 5 * u; far.set(x - half, j, 0.4); far.set(x + half, j, 0.4); if ((j - top) % max(3, round(5 * u)) === 0) far.rect(x - half, j, half * 2, 1, 0.4); } far.disc(x, top, 1, 0.99); }
  land(town, 0.75, 2.5, 4, 0.12); const size = 0.56 * u; HOMES.forEach((id, i) => { const home = clear(round(74 * size), round(66 * size)); drawHome(home, id, home.width / 2, home.height - 2, size, { far: true, on: i % 3 ? 1 : true }); const cx = round(((i + 0.5) / HOMES.length) * long), foot = round(h * 0.79); home.level.forEach((v, at) => { if (v >= 0) town.set(cx - (home.width >> 1) + (at % home.width), foot - home.height + floor(at / home.width), v > 0.85 ? 0.97 : v * 0.9 + 0.05); }); });
  for (let x = 6; x < long; x += 11 + random() * 22) if (abs((((x / long) * HOMES.length) % 1) - 0.5) > 0.26) drawTree(town, round(x), round(h * 0.82), round((9 + random() * 12) * u), 0.07);
  for (let x = 0; x < long; x += 1) { road.rect(x, track, 1, h - track, 0.34); road.set(x, track, 0.7); if (x % 5 === 0) road.rect(x, track + 2, 2, 1, 0.12); }
  drawLighter(road, round(long * 0.46), track, 21 * u, false, 0, false); drawCyclist(road, long * 0.64, track, u); drawTree(road, round(long * 0.78), track, round(26 * u), INK); drawTree(road, round(long * 0.82), track, round(17 * u), INK);
  const tall = min(h * (h < 50 ? 0.7 : 0.56), 92), doll = clear(round(tall * 1.5) + 4, h), folds = (x) => 0.24 + 0.15 * cos(x * 0.9) + 0.06 * cos(x * 0.37), val = max(3, round(h * 0.075)), side = max(3, round(w * 0.045));
  const wrap = (x, over) => ((x % over) + over) % over;
  return {
    paint(target, turning) {
      const { gone: turned, still, scene, curtain, rung, long: slow } = turning, gone = still ? 14 : turned, at = still ? 0 : turning.at, turn = gone * (PI / 6), bright = scene === "clair" ? 0.09 : 0;
      p.rect(0, 0, w, h, (_, y) => 0.05 + bright + (y / h) ** 2 * 0.24); for (const s of specks) p.set(s.x, s.y, s.v * (0.72 + 0.28 * sin(at * 1.7 + s.t))); const any = EACH.reduce((most, tooth) => max(most, rung(tooth)), 0);
      if (scene === "clair") { const r = tall * 0.46, y = track - tall * 0.82; p.glow(mid, y, r * 1.9, 0.18 + any * 0.16); p.disc(mid, y, r, 0.74 + any * 0.1); for (const [a, b, s] of [[-0.4, -0.3, 0.2], [0.35, 0.2, 0.26], [0.1, -0.55, 0.13], [-0.5, 0.35, 0.12]]) p.disc(mid + a * r, y + b * r, s * r, 0.62 + any * 0.1); }
      around(p, far, gone * 0.9); around(p, town, gone * 2.2);
      EACH.forEach((tooth) => {
        const { x, y } = starAt(w, h, tooth), ring = rung(tooth), dy = y + (still ? 0 : sin(ring * 9) * ring * 2), r = max(1.4, (scene === "twinkle" ? 3.6 : 2.7) * u) + ring * 1.6 * u; for (let j = 0; j < dy - r; j += 1) p.add(x, j, 0.13);
        if (scene === "joy" && ring > 0.02) { const wide = (1 - ring) ** 0.6 * 17 * u + 2; p.glow(x, dy, wide * 1.3, ring * 0.4); for (let i = 0; i < 14; i += 1) { const e = (i / 14) * PI * 2 + tooth, fall = (1 - ring) ** 2 * 7 * u; for (const [k, v] of [[1, 1], [0.8, 0.7], [0.6, 0.4]]) p.set(x + cos(e) * wide * k, dy + sin(e) * wide * k + fall, 0.2 + ring * v * 0.79); } }
        else if (ring > 0.02) p.glow(x, dy, 9 * u + ring * 15 * u, ring * 0.6);
        if (scene === "twinkle" && ring > 0.02 && !still) for (let i = 0; i < 16 * u; i += 1) { const gone_ = (1 - ring) * 60 * u - i, dir = tooth < 7 ? 1 : -1; if (gone_ > 0) p.set(x + dir * gone_, dy + gone_ * 0.5, max(0.1, ring * (1 - i / (16 * u)))); }
        for (let j = -ceil(r); j <= r; j += 1) for (let i = -ceil(r); i <= r; i += 1) if (Math.sqrt(abs(i)) + Math.sqrt(abs(j)) <= Math.sqrt(r) + 0.25) p.set(x + i, dy + j, 0.6 + ring * 0.399);
      });
      // The train goes through by itself. Everything else on the road waits for the crank.
      drawTrain(p, wrap(w * 0.1 + at * 15 * u - gone * 2, w * 1.9) - 60 * u, round(h * 0.86), u * 0.72); around(p, road, gone * 5); drawCat(p, wrap(w * 0.8 - gone * 5, long) - 10, track, u, at % 5 > 4.8);
      doll.level.fill(-1); FIGURES[scene](doll, doll.width / 2, track, tall, { turn, rung, long: slow, any, at, still });
      if (scene === "dancer") { const drum = max(3, round(6 * u)), wide = round(13 * u), copy = doll.level.slice(); doll.level.fill(-1); for (let y = drum; y < h; y += 1) for (let x = 0; x < doll.width; x += 1) doll.level[(y - drum) * doll.width + x] = copy[y * doll.width + x]; doll.rect(doll.width / 2 - wide, track - drum, wide * 2, drum, (x) => 0.36 + 0.4 * Math.exp(-((((x - doll.width / 2) / wide + 0.35) / 0.3) ** 2)) - (((x + round(gone * 3) + 700) % 6) < 1 ? 0.14 : 0)); }
      outlined(doll, INK); const from = floor(mid - doll.width / 2); doll.level.forEach((v, i) => { if (v >= 0) p.set(from + (i % doll.width), floor(i / doll.width), v); });
      if (scene === "lullaby") for (const f of flakes) p.set(wrap(f.x + sin(at * 0.6 + f.t) * 4 - gone * 2, w), wrap(f.y + at * f.s * 0.6, h), 0.5 + 0.4 * sin(f.t) ** 2);
      // The front of the stage: its boards, a footlight for each note, and the curtain.
      const edge = max(2, round(4 * u)); p.rect(0, h - edge, w, edge, INK); EACH.forEach((tooth) => { const x = starAt(w, h, tooth).x, ring = rung(tooth); if (ring > 0.02) p.glow(x, h - edge, 13 * u, ring * 0.34); p.rect(round(x - u), h - edge - 1, max(2, round(2.4 * u)), max(2, edge - 1), 0.3 + ring * 0.69); });
      const shut = side + (mid - side + 1) * (1 - (1 - curtain) ** 2); for (let y = 0; y < h - 1; y += 1) { const tied = curtain > 0.02 ? 0 : max(0, sin((y / h) * PI)) * side * 0.35, at_ = floor(shut - tied); for (let x = 0; x < at_; x += 1) { const v = folds((x / shut) * (6 + mid * 0.42 * (shut / mid)) * 2.2) + (y > h * 0.93 ? 0.12 : 0) - (x >= at_ - 1 ? 0.3 : 0); p.set(x, y, v); p.set(w - 1 - x, y, v); } }
      const scallop = max(10, round(24 * u)); for (let x = 0; x < w; x += 1) { const dip = abs(sin(((x - mid) / scallop) * PI)), low = round(val * (0.7 + 0.75 * dip)); for (let y = 0; y < low; y += 1) p.set(x, y, y >= low - 1 ? INK : y >= low - 3 ? 0.78 - ((x + y) % 3 === 0 ? 0.34 : 0) : 0.2 + 0.1 * cos(x * 0.8) + dip * 0.08); }
      p.onto(target);
    },
  };
}
