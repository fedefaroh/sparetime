// What's been left standing on the airfield, made solid and to its real size: aeroplanes, hangars you can drive into, the tower, and
// all the small things round them. Everything's measured in metres, and says for itself how much of the ground it takes up. No React.
import { speck, spreadOut, landOf } from "./night-drive-land.js";
import { fieldMap } from "./night-drive-field.js";
import { SEG } from "./night-drive-roads.js";
import { Pile } from "./night-drive-standing.js";

const [PLAIN, PLANKS, LAMP, SKIN, IRON, CHECK, GLYPH, CAST] = [0, 3, 9, 12, 13, 14, 15, 16];
const TAU = Math.PI * 2;
const mix = (from, to, share) => from + (to - from) * share;
/** What can be written on things, in the order it's kept in. See glyphs. */
export const LETTERS = "0123456789KFUEL";
const TIPS = 20_000; // where the numbers of what falls over begin, well clear of the roadside posts'

/** A pile that can be tipped and turned, and that knows what of it is solid. Long things lie along `right`, with their fronts that way. */
export class Stand extends Pile {
  constructor() {
    super();
    Object.assign(this, { solids: [], loose: [], lights: [], runners: [], movers: [], eyes: [] });
    this.pose();
  }

  /** How whatever comes next is held: moved by `at`, turned about the upright, nose up by `pitch` and over by `roll`. */
  pose({ at = [0, 0, 0], turn = 0, pitch = 0, roll = 0 } = {}) {
    this.held = { at, turn: [Math.sin(turn), Math.cos(turn)], pitch: [Math.sin(pitch), Math.cos(pitch)], roll: [Math.sin(roll), Math.cos(roll)] };
    return this;
  }

  at([a, b, c]) {
    if (!this.held) return super.at([a, b, c]);
    const { at, turn: [ts, tc], pitch: [ps, pc], roll: [rs, rc] } = this.held;
    const [y, z] = [b * rc - c * rs, b * rs + c * rc];
    const [x, up] = [a * pc - y * ps, a * ps + y * pc];
    return super.at([x * tc + z * ts + at[0], up + at[1], -x * ts + z * tc + at[2]]);
  }

  /** So much of the ground can't be driven over. */
  block([l, r], [near, far]) {
    const [a, b, m] = [[l, 0, (near + far) / 2], [r, 0, (near + far) / 2], [(l + r) / 2, 0, (near + far) / 2]].map((one) => this.at(one));
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    this.solids.push({ x: m[0], z: m[2], sin: (b[0] - a[0]) / long, cos: (b[2] - a[2]) / long, long: long / 2, wide: (far - near) / 2 });
  }

  post(x, on, r) {
    const [a, , c] = this.at([x, 0, on]);
    this.solids.push({ x: a, z: c, r });
  }

  /** Rings of points, one after another, with a skin over them that's lit as if it were round. */
  skin(rings, kind, tone, { seed = 0, shut = true } = {}) {
    const all = rings.map((ring) => ring.map((point) => this.at(point)));
    const many = rings[0].length;
    const round = (k) => (shut ? (k + many) % many : Math.max(0, Math.min(many - 1, k)));
    const normal = (n, k) => {
      const [a, b] = [all[Math.max(0, n - 1)][round(k)], all[Math.min(all.length - 1, n + 1)][round(k)]];
      const [c, d] = [all[n][round(k - 1)], all[n][round(k + 1)]];
      const [u, v] = [b.map((part, i) => part - a[i]), d.map((part, i) => part - c[i])];
      const out = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const size = Math.hypot(...out) || 1;
      return out.map((part) => part / size);
    };
    const along = rings.map((ring) => ring[0][0]);
    for (let n = 0; n < rings.length - 1; n += 1) {
      let gone = 0;
      for (let k = 0; k < (shut ? many : many - 1); k += 1) {
        const size = Math.hypot(...rings[n][k].map((part, i) => part - rings[n][round(k + 1)][i]));
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
          this.place.push(...all[n + a][round(k + b)]);
          this.normal.push(...normal(n + a, k + b));
          this.lay.push(along[n + a], gone + size * b);
          this.sort.push(kind, tone, seed);
        }
        gone += size;
      }
    }
  }

  /** Something round all the way along: [x, how high its middle is, how tall and how wide from there], from one end to the other. */
  tube(list, kind, tone, { sides = 14, z = 0, seed = 0 } = {}) {
    this.skin(list.map(([x, up, tall, wide = tall, aside = 0]) => Array.from({ length: sides }, (_, k) => [x, up + Math.cos((k / sides) * TAU) * tall, z + aside + Math.sin((k / sides) * TAU) * wide])), kind, tone, { seed });
  }

  /** A wing, from where it joins to its tip: [front edge, how high, how far out, how deep, how thick] at each. A fin is one that's `upright`. */
  wing(list, kind, tone, { upright = false } = {}) {
    const shape = [[0, 0], [0.06, 0.42], [0.3, 0.55], [0.65, 0.34], [1, 0.02], [0.65, -0.26], [0.3, -0.42], [0.06, -0.36]];
    const rings = list.map(([front, up, out, deep, thick]) => shape.map(([back, high]) => (upright ? [front - back * deep, out, up + high * thick] : [front - back * deep, up + high * thick, out])));
    this.skin(rings, kind, tone);
    const end = rings.at(-1);
    for (let k = 1; k < 7; k += 1) this.flat([end[0], end[k], end[k + 1], end[k + 1]], kind, tone);
  }

  wheel(x, on, r, wide = 0.24, tone = 0.1) {
    this.rod([x, r, on - wide / 2], [x, r, on + wide / 2], r, PLAIN, tone, { sides: 16, ends: PLAIN, endTone: tone * 1.1 });
    this.rod([x, r, on - wide / 2 - 0.015], [x, r, on + wide / 2 + 0.015], r * 0.45, PLAIN, 0.42, { sides: 10, ends: PLAIN, endTone: 0.42 });
  }

  propeller([x, up, on], r, blades = 3, from = 0.4, tone = 0.3) {
    for (let k = 0; k < blades; k += 1) {
      const turn = from + (k / blades) * TAU;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const point = (out, aside, on2) => [x + on2, up + c * out - s * aside, on + s * out + c * aside];
      this.flat([point(0.1, -0.07, 0), point(0.1, 0.07, 0.05), point(r, 0.08, 0.01), point(r, -0.05, -0.01)], PLAIN, tone);
      this.flat([point(0.35, -0.13, 0), point(0.35, 0.13, 0.05), point(r * 0.7, 0.12, 0.03), point(r * 0.7, -0.1, -0.01)], PLAIN, tone);
      this.flat([point(r * 0.9, -0.08, 0.01), point(r * 0.9, 0.09, 0.02), point(r, 0.08, 0.02), point(r, -0.06, 0.01)], PLAIN, 0.8);
    }
    this.tube([[x + 0.4, up, 0.01], [x + 0.3, up, 0.13], [x, up, 0.2], [x - 0.05, up, 0.2]], PLAIN, tone * 1.4, { sides: 10, z: on });
  }

  /** Letters flat on something: `to` says where a place so far along and so far up them is. */
  write(text, tall, to, tone = 0.1) {
    const wide = tall * 0.56;
    [...text].forEach((letter, n) => {
      const from = (n - text.length / 2) * wide * 1.24 + wide * 0.12;
      this.flat([to(from, 0), to(from + wide, 0), to(from + wide, tall), to(from, tall)], GLYPH, tone, [[0, 0], [1, 0], [1, 1], [0, 1]], LETTERS.indexOf(letter));
    });
  }

  lamp(at, size, much, { most = 70, shines = 0 } = {}) {
    this.glow(at, size, much, most);
    if (shines) this.lights.push([...this.at(at), shines]);
  }

  /** A light that does something: see `runnersNow`. */
  runs(at, kind, n = 0, size = 2) { this.runners.push({ at: this.at(at), kind, n, size }); }
}

// ---- the aeroplanes. Each has its nose to the right, and its front wheels at 0
function airliner(p, n) {
  // One of the old silver ones that sit back on their tails. It's been here long enough for the steps to have been left.
  const body = [[7.7, 2.62, 0.04], [7.5, 2.62, 0.42], [7, 2.66, 0.78], [6.2, 2.76, 1.06], [5, 2.86, 1.25], [3.4, 2.9, 1.32], [-2.4, 2.9, 1.32], [-5.2, 3.02, 1.14], [-8, 3.2, 0.78], [-10.4, 3.36, 0.4], [-12, 3.46, 0.08]];
  p.pose({ turn: n % 2 ? 0.16 : -0.14, pitch: 0.172, at: [0, 0, 6] });
  p.tube(body.map(([x, up, r]) => [x, up, r, r * 0.94]), SKIN, 0.62, { sides: 20 });
  // The glass at the front, the line of windows, and somebody's reading light.
  for (const s of [-1, 1]) {
    for (const [a, b, c, d] of [[[7.02, 3.3, 0.06], [7.02, 3.18, 0.52], [6.42, 3.66, 0.62], [6.42, 3.82, 0.06]], [[6.96, 3.16, 0.56], [6.3, 3.08, 0.94], [6.1, 3.52, 0.8], [6.38, 3.64, 0.64]]]) p.flat([a, b, c, d].map(([x, y, z]) => [x + 0.06, y + 0.04, z * s * 1.04]), PLAIN, 0.05);
    for (let k = 0; k < 7; k += 1) p.flat([[3.9 - k * 1.05, 2.98, s * 1.27], [3.42 - k * 1.05, 2.98, s * 1.27], [3.42 - k * 1.05, 3.4, s * 1.2], [3.9 - k * 1.05, 3.4, s * 1.2]], k === 4 && n % 2 === 0 ? LAMP : PLAIN, k === 4 && n % 2 === 0 ? 0.85 : 0.05);
    for (const [low, high] of [[2.68, 2.8], [2.58, 2.62]]) p.flat([[6.3, low, s * 1.05], [-5, low + 0.08, s * 1.12], [-5, high + 0.08, s * 1.13], [6.3, high, s * 1.06]], PLAIN, 0.14);
    p.wing([[4.5, 2.05, s * 0.8, 4.5, 0.62], [4.3, 2.1, s * 3.4, 4.2, 0.56], [2.7, 3, s * 12.8, 1.9, 0.24], [2, 3.08, s * 14.3, 0.8, 0.1]], SKIN, 0.56);
    p.tube([[6.15, 2.3, 0.5], [6.05, 2.3, 0.72], [5.2, 2.28, 0.78], [3.6, 2.2, 0.74], [1.6, 2.1, 0.5], [0.2, 2.15, 0.08]], SKIN, 0.5, { z: s * 2.85 });
    p.rod([6.12, 2.3, s * 2.85], [6.08, 2.3, s * 2.85], 0.62, PLAIN, 0.05, { ends: PLAIN, endTone: 0.05, sides: 14 });
    p.propeller([6.32, 2.3, s * 2.85], 1.72, 3, 0.3 + s, 0.22);
    p.wing([[-9.2, 3.5, s * 0.2, 2.5, 0.24], [-10, 3.52, s * 4, 1.3, 0.12]], SKIN, 0.58);
    for (const on of [-0.32, 0.32]) p.rod([0.5, 2, s * (2.85 + on)], [0, 0.6, s * (2.85 + on)], 0.06, PLAIN, 0.3, { sides: 6 });
  }
  p.wing([[-8.2, 0, 3.6, 3.7, 0.24], [-9.6, 0, 5.4, 2.4, 0.18], [-10.8, 0, 6.3, 1, 0.08]], SKIN, 0.6, { upright: true });
  p.write(n % 2 ? "71" : "38", 0.72, (a, up) => [-9.9 + a, 4.1 + up, -0.14], 0.1);
  p.rod([-10, 3, 0], [-10.2, 2.4, 0], 0.06, PLAIN, 0.3, { sides: 6 });
  // What's on the ground isn't tipped.
  p.pose({ turn: n % 2 ? 0.16 : -0.14, at: [0, 0, 6] });
  for (const s of [-1, 1]) { p.wheel(0, s * 2.85, 0.6, 0.36); p.block([-0.6, 0.6], [s * 2.85 - 0.5, s * 2.85 + 0.5]); for (const x of [0.75, -0.75]) p.box([x - 0.1, x + 0.1], [0, 0.22], [s * 2.85 - 0.35, s * 2.85 + 0.35], PLANKS, 0.5); }
  p.wheel(-10.3, 0, 0.26, 0.16);
  p.block([-12, -3.4], [-0.7, 0.7]);
  p.block([-3.4, 7.2], [-1.1, 1.1]);
  for (let k = 0; k < 6; k += 1) { p.box([-5.9, -4.9], [0.2 + k * 0.26, 0.26 + k * 0.26], [-3.1 + k * 0.32, -2.76 + k * 0.32], PLANKS, 0.5); for (const x of [-5.95, -4.9]) p.box([x, x + 0.05], [0, 1.1 + k * 0.26], [-3 + k * 0.32, -2.95 + k * 0.32], PLAIN, 0.55); }
  p.block([-6, -4.8], [-3.2, -1.1]);
  if (n % 2 === 0) p.lamp([-0.45, 3.2, -1.5], 1.3, 0.22, { most: 40 });
}

function bomber(p, n) {
  // Four engines and a glass nose, facing you. One leg's gone, and it's been leaning on that wing ever since.
  const turn = Math.PI / 2 + (n % 2 ? 0.2 : -0.16);
  const over = 0.115;
  p.pose({ turn, pitch: 0.1, roll: over, at: [0, -0.15, 12] });
  const body = [[8.9, 3.25, 0.1], [8.6, 3.25, 0.62], [7.9, 3.3, 0.98], [6.6, 3.4, 1.2], [4, 3.5, 1.3], [-1, 3.5, 1.3], [-5, 3.55, 1.08], [-8.6, 3.62, 0.74], [-11.2, 3.66, 0.44], [-12.3, 3.68, 0.14]];
  p.tube(body.slice(2).map(([x, up, r]) => [x, up, r, r * 0.8]), SKIN, 0.46, { sides: 18 });
  p.tube(body.slice(0, 3).map(([x, up, r]) => [x, up, r, r * 0.8]), PLAIN, 0.07, { sides: 18 });
  for (let k = 0; k < 6; k += 1) { const t = (k / 6) * Math.PI; for (const s of [-1, 1]) p.rod([8.92, 3.25, 0], [7.9, 3.3 + Math.cos(t) * 1 * s, Math.sin(t) * 0.8 * s], 0.025, PLAIN, 0.5, { sides: 4 }); }
  p.tube([[5.9, 4.4, 0.04], [5.6, 4.66, 0.34], [4.8, 4.78, 0.5], [3.2, 4.72, 0.46], [2.4, 4.6, 0.12]], PLAIN, 0.06, { sides: 12 });
  for (let k = 0; k < 4; k += 1) p.rod([5.3 - k * 0.7, 4.5, -0.5], [5.3 - k * 0.7, 4.5, 0.5], 0.02, PLAIN, 0.5, { sides: 4 });
  p.tube([[-1.6, 4.7, 0.1], [-2, 4.84, 0.5], [-2.9, 4.84, 0.5], [-3.3, 4.66, 0.1]], PLAIN, 0.08, { sides: 12 });
  p.rod([-2.9, 5.02, -0.14], [-4.2, 5.2, -0.14], 0.035, PLAIN, 0.3, { sides: 5 });
  p.rod([-2.9, 5.02, 0.14], [-4.2, 5.2, 0.14], 0.035, PLAIN, 0.3, { sides: 5 });
  for (const s of [-1, 1]) {
    p.wing([[3.9, 3.3, s * 0.7, 4.7, 0.9], [3.6, 3.4, s * 5, 4.3, 0.74], [2.3, 4, s * 14.6, 1.8, 0.28], [1.6, 4.04, s * 15.6, 0.7, 0.1]], SKIN, 0.42);
    for (const [z, up, x] of [[4, 3.3, 5.7], [8.2, 3.58, 5]]) {
      p.tube([[x, up, 0.5], [x - 0.1, up, 0.66], [x - 1.2, up, 0.72], [x - 3, up, 0.56], [x - 4.4, up + 0.05, 0.1]], SKIN, 0.46, { z: s * z });
      p.rod([x + 0.02, up, s * z], [x - 0.04, up, s * z], 0.5, PLAIN, 0.05, { ends: PLAIN, endTone: 0.05, sides: 12 });
      if (!(s > 0 && z > 5)) p.propeller([x + 0.2, up, s * z], 1.85, 3, z + s, 0.2);
    }
    p.wing([[-9.6, 3.9, s * 0.2, 2.4, 0.3], [-9.9, 3.95, s * 3.6, 1.9, 0.2]], SKIN, 0.44);
    p.wing([[-9.5, s * 3.6, 2.9, 1.5, 0.16], [-9.2, s * 3.6, 4, 2.4, 0.2], [-9.7, s * 3.6, 5.3, 1.3, 0.12]], SKIN, 0.46, { upright: true });
    for (let k = 0; k < 2; k += 1) p.write(["6", "2"][k], 0.95, (a, up) => [-1.9 + (k - 0.5) * 1.1 * -s - a * s, 3.1 + up, s * 1.07], 0.9);
  }
  p.pose({ turn, at: [0, 0, 12] });
  const leg = -4; // the side that still has one
  p.wheel(2.4, leg, 0.86, 0.5);
  for (const on of [-0.42, 0.42]) p.rod([2.4, 0.86, leg + on], [1.9, 3.5, leg + on], 0.09, PLAIN, 0.26, { sides: 6 });
  p.block([-12.4, 8.8], [-1.1, 1.1]);
  p.block([1.4, 3.4], [leg - 0.9, leg + 0.9]);
  p.block([-10.6, -9.4], [-4, 4]);
  p.block([-0.6, 5.6], [1, 9.2]);
  p.block([0, 2.6], [9.2, 15.4]);
}

function biplane(p, n, { turn = 0.35, tone = 0.72, tied = true, at = [0, 0, 3] } = {}) {
  // Two wings, wires and a wooden propeller, tied down against the wind.
  p.pose({ turn, pitch: 0.2, at });
  p.tube([[2.35, 1.5, 0.3], [2.3, 1.5, 0.46], [1.7, 1.5, 0.5], [0.4, 1.52, 0.5, 0.42], [-1.6, 1.56, 0.42, 0.34], [-3.6, 1.66, 0.22, 0.14], [-4.7, 1.74, 0.08, 0.04]], SKIN, tone * 0.8, { sides: 12 });
  p.rod([2.37, 1.5, 0], [2.33, 1.5, 0], 0.42, PLAIN, 0.07, { ends: PLAIN, endTone: 0.07, sides: 12 });
  for (let k = 0; k < 7; k += 1) { const t = (k / 7) * TAU; p.rod([2.42, 1.5 + Math.cos(t) * 0.12, Math.sin(t) * 0.12], [2.4, 1.5 + Math.cos(t) * 0.4, Math.sin(t) * 0.4], 0.055, PLAIN, 0.4, { sides: 5 }); }
  p.propeller([2.6, 1.5, 0], 1.2, 2, 0.5, 0.42);
  for (const x of [0.15, -0.95]) { p.rod([x, 2, 0], [x + 0.02, 2.06, 0], 0.3, PLAIN, 0.06, { ends: PLAIN, endTone: 0.05, sides: 10 }); p.flat([[x + 0.38, 1.96, -0.2], [x + 0.38, 1.96, 0.2], [x + 0.26, 2.24, 0.16], [x + 0.26, 2.24, -0.16]], PLAIN, 0.5); }
  for (const s of [-1, 1]) {
    for (const [up, front, out] of [[2.92, 1.75, 4.5], [1.18, 1.35, 4.2]]) p.wing([[front, up, 0, 1.4, 0.18], [front, up + 0.1, s * (out - 0.5), 1.36, 0.16], [front - 0.35, up + 0.12, s * out, 0.7, 0.06]], SKIN, tone);
    for (const z of [1.1, 3.3]) for (const x of [1.5, 0.5]) p.rod([x - 0.3, 1.3 + z * 0.02, s * z], [x, 2.96 + z * 0.02, s * z], 0.035, PLAIN, 0.5, { sides: 5 });
    for (const [a, b] of [[1.1, 3.3], [3.3, 1.1]]) p.rod([0.7, 1.36, s * a], [1, 2.98, s * b], 0.01, PLAIN, 0.55, { sides: 3 });
    p.wing([[-3.6, 1.8, 0, 1, 0.08], [-3.9, 1.8, s * 1.5, 0.7, 0.05]], SKIN, tone);
  }
  p.wing([[-3.7, 0, 1.7, 1.3, 0.08], [-4.2, 0, 2.7, 0.8, 0.05]], CHECK, 0.8, { upright: true });
  p.pose({ turn, at });
  for (const s of [-1, 1]) { p.wheel(1, s * 0.85, 0.38, 0.12); p.rod([1, 0.38, s * 0.8], [0.9, 1.25, s * 0.3], 0.035, PLAIN, 0.45, { sides: 5 }); if (tied) { p.rod([0.6, 2, s * 3.4], [0.5, 0, s * 3.9], 0.012, PLAIN, 0.6, { sides: 3 }); p.box([0.3, 0.7], [0, 0.3], [s * 3.9 - 0.2, s * 3.9 + 0.2], CAST, 0.5); p.post(0.5, s * 3.9, 0.25); } }
  p.rod([1, 0.38, -0.85], [1, 0.38, 0.85], 0.03, PLAIN, 0.4, { sides: 5 });
  p.block([-4.9, 2.6], [-0.5, 0.5]);
  p.block([0.2, 1.9], [-4.3, 4.3]);
}

function tail(p) {
  // The back half of something. Nobody knows about the front.
  p.pose({ turn: 0.5, pitch: -0.05, roll: 0.14, at: [0, 0, 4] });
  p.tube([[-4.4, 1.5, 1.28, 1.2], [-3, 1.5, 1.22, 1.15], [0, 1.5, 0.94, 0.88], [3, 1.6, 0.56, 0.5], [4.6, 1.72, 0.14, 0.12]], SKIN, 0.4, { sides: 18 });
  p.tube([[-4.3, 1.5, 1.2, 1.12], [-1, 1.5, 0.96, 0.9]], PLAIN, 0.05, { sides: 18 });
  for (let k = 0; k < 9; k += 1) { const t = (k / 9) * TAU; p.rod([-4.4, 1.5 + Math.cos(t) * 1.24, Math.sin(t) * 1.16], [-4.4 - 0.5 - speck(k, 3) * 0.7, 1.5 + Math.cos(t) * 1.3, Math.sin(t) * 1.2], 0.03, PLAIN, 0.34, { sides: 4 }); }
  const back = (list) => list.map(([x, up, out, deep, thick]) => [x + deep, up, out, deep, thick]);
  p.wing(back([[1.4, 0, 1.9, 2.9, 0.2], [2.9, 0, 5, 1.6, 0.1]]), SKIN, 0.44, { upright: true });
  p.wing(back([[2, 1.9, 0.2, 2, 0.2], [2.7, 1.95, 3.1, 1.2, 0.1]]), SKIN, 0.42);
  p.wing(back([[2, 1.9, -0.2, 2, 0.2], [2.7, 1.95, -3.1, 1.2, 0.1]]), SKIN, 0.42);
  p.write("K7", 0.9, (a, up) => [-1.4 + a, 1.15 + up, -1.1], 0.75);
  p.pose({ turn: 0.5, at: [0, 0, 4] });
  p.block([-4.8, 4.6], [-1.1, 1.1]);
}

// ---- the buildings
/** An arch of iron, from one end to the other: half as wide as `r`, standing on walls. */
function arch(p, r, foot, high, [near, far], tone, steps = 16) {
  const bow = (z, less = 0) => Array.from({ length: steps + 1 }, (_, k) => { const t = (k / steps) * Math.PI; return [-Math.cos(t) * (r - less), foot + Math.sin(t) * (high - less), z]; });
  for (const [less, shade] of [[0, 1], [0.14, 0.7]]) {
    const [a, b] = [bow(near, less), bow(far, less)];
    for (let k = 0; k < steps; k += 1) p.flat([a[k], b[k], b[k + 1], a[k + 1]], IRON, tone * shade * (0.9 + speck(k, r) * 0.2), [[0, k], [far - near, k], [far - near, k + 1], [0, k + 1]], k);
  }
  return bow;
}
function hangar(p, n) {
  // A round iron roof, with doors that were left open. There's a light on over whatever's inside, and you can drive in.
  p.pose({ at: [0, 0, 5] });
  const [half, deep, foot, high, door] = [13, 30, 3.6, 5.6, 9];
  const bow = arch(p, half, foot, high, [0, deep], 0.34, 20);
  for (const s of [-1, 1]) {
    p.box(s < 0 ? [-half, -half + 0.35] : [half - 0.35, half], [0, foot], [0, deep], CAST, 0.34);
    p.block(s < 0 ? [-half, -half + 0.4] : [half - 0.4, half], [0, deep]);
    for (let k = 0; k < 5; k += 1) p.pane(3.4 + k * 5.6, 1.5, 2, 1.3, s * half, false, { turn: s, tone: 0.3 });
    // The doors, pushed back either side: four leaves, one behind another.
    for (let k = 0; k < 2; k += 1) { const from = s * (door + k * 2.4 - 0.5); p.box([Math.min(from, from + s * 3.4), Math.max(from, from + s * 3.4)], [0.05, 6.1], [-0.5 - k * 0.3, -0.34 - k * 0.3], IRON, 0.4); }
    p.block(s < 0 ? [-half - 0.5, -door + 0.5] : [door - 0.5, half + 0.5], [-0.9, 0.1]);
  }
  // Over the doors, and the whole of the back.
  const [front, rear] = [bow(0), bow(deep)];
  for (let k = 0; k < front.length - 1; k += 1) {
    const [a, b] = [front[k], front[k + 1]];
    const low = (x) => (Math.abs(x) < door ? 6.1 : 0);
    if (Math.min(a[1], b[1]) > 6.1 || Math.abs(a[0]) > door - 0.1) p.flat([[a[0], Math.min(a[1], low((a[0] + b[0]) / 2)), 0], [b[0], Math.min(b[1], low((a[0] + b[0]) / 2)), 0], b, a], IRON, 0.36, [[a[0], 0], [b[0], 0], [b[0], 1], [a[0], 1]], 3);
    p.flat([[rear[k][0], 0, deep], [rear[k + 1][0], 0, deep], rear[k + 1], rear[k]], IRON, 0.3, [[a[0], 0], [b[0], 0], [b[0], 1], [a[0], 1]], 5);
  }
  p.box([-door - 3.6, door + 3.6], [6.05, 6.35], [-0.95, 0], PLAIN, 0.4);
  p.block([-half, half], [deep - 0.4, deep + 0.1]);
  p.write(String(n + 1), 1.5, (a, up) => [a, 6.7 + up, -0.06], 0.9);
  // The ribs that hold it up, the floor, and the lamps.
  for (let z = 1; z < deep; z += 4.8) { const rib = bow(z, 0.3); for (let k = 0; k < rib.length - 1; k += 1) p.rod(rib[k], rib[k + 1], 0.07, PLAIN, 0.42, { sides: 4 }); p.rod([-half + 0.3, foot, z], [half - 0.3, foot + 2.6, z], 0.03, PLAIN, 0.4, { sides: 3 }); p.rod([half - 0.3, foot, z], [-half + 0.3, foot + 2.6, z], 0.03, PLAIN, 0.4, { sides: 3 }); }
  for (const z of [7, 15, 23]) { p.rod([0, 7.4, z], [0, 9, z], 0.02, PLAIN, 0.2, { sides: 3 }); p.rod([0, 7.1, z], [0, 7.5, z], 0.5, PLAIN, 0.5, { tip: 0.1, sides: 10 }); if (n === 1 && z === 23) continue; p.rod([0, 7.08, z], [0, 7.12, z], 0.4, LAMP, 1, { sides: 10, ends: LAMP }); p.lights.push([...p.at([0, 2.2, z]), 0.5]); }
  for (const s of [-1, 1]) { p.box([s * 11 - 0.2, s * 11 + 0.2], [5.9, 6.1], [-1.5, -1.1], LAMP, 1.1); p.lamp([s * 11, 5.9, -1.4], 3, 0.45, {}); p.lights.push([...p.at([s * 11, 2.4, -2]), 0.7]); }
  const { at } = p.held;
  const inside = (x, z) => [at[0] + x, 0, at[2] + z];
  if (n === 1) {
    biplane(p, 9, { turn: Math.PI / 2 + 0.2, tone: 0.66, tied: false, at: inside(1.5, 13) });
    p.pose({ at });
    p.box([-12, -10.6], [0.8, 0.92], [6, 13], PLANKS, 0.5);
    for (const z of [6.1, 12.8]) p.box([-12, -10.7], [0, 0.8], [z - 0.05, z + 0.05], PLANKS, 0.4);
    for (let k = 0; k < 6; k += 1) p.box([-11.8 + speck(k, 4) * 0.6, -11.5 + speck(k, 4) * 0.6], [0.92, 1.1 + speck(k, 6) * 0.3], [6.5 + k, 6.8 + k + speck(k, 5) * 0.4], PLAIN, 0.2 + speck(k, 7) * 0.5);
    p.block([-12.2, -10.5], [6, 13]);
    for (const [x, up] of [[6.4, 0], [6.9, 0.9], [7.3, 1.8]]) p.box([x - 0.02, x + 0.03], [0, up + 0.9], [9, 9.05], PLAIN, 0.4);
  } else if (n === 0) {
    // Nothing in this one but drums along the wall, and something under a sheet.
    for (let k = 0; k < 7; k += 1) { const [x, z] = [-11.6 + (k % 2) * 0.72, 16 + k * 0.7]; p.rod([x, 0, z], [x, 0.88, z], 0.3, PLAIN, 0.3 + speck(k, 2) * 0.3, { sides: 12, ends: PLAIN, endTone: 0.4 }); }
    p.block([-12.2, -10.5], [15.6, 20.7]);
    p.skin([[6.4, 0.06], [6.7, 0.8], [7.7, 1], [8.4, 1.42], [9.8, 1.4], [10.6, 0.96], [11.2, 0.8], [11.4, 0.06]].map(([x, tall]) => Array.from({ length: 9 }, (_, k) => { const t = (k / 8) * Math.PI; return [x - 1 + Math.sin(k * 2.3 + x) * 0.05, Math.max(0.03, Math.sin(t) ** 0.55 * tall), 21 - Math.cos(t) * 1.02]; })), PLAIN, 0.5, { shut: false });
    p.block([5.3, 10.5], [20, 22]);
  } else {
    for (const [x, z, up] of [[-9, 20, 0], [-7.2, 20.4, 0], [-8.2, 20.1, 1.5], [8, 24, 0]]) { p.box([x - 0.85, x + 0.85], [up, up + 1.45], [z - 0.8, z + 0.8], PLANKS, 0.42); for (const s of [-1, 1]) p.box([x + s * 0.72 - 0.08, x + s * 0.72 + 0.08], [up, up + 1.46], [z - 0.85, z + 0.85], PLANKS, 0.56); }
    p.block([-9.9, -6.3], [19.2, 21.2]);
    p.block([7.1, 8.9], [23.2, 24.8]);
    p.pose({ at: inside(7, 9), turn: 1.2 });
    p.tube([[1.4, 0.9, 0.2], [1.2, 0.9, 0.62], [0.2, 0.9, 0.7], [-1, 0.9, 0.5], [-1.6, 0.9, 0.16]], SKIN, 0.4);
    for (const x of [-0.9, 0.8]) p.box([x - 0.08, x + 0.08], [0, 0.5], [-0.6, 0.6], PLANKS, 0.4);
    p.block([-1.7, 1.5], [-0.8, 0.8]);
  }
  p.pose();
}

function tower(p) {
  // Two floors of concrete and a glass room on top, with somebody in it.
  p.pose({ at: [0, 0, 2] });
  const [wide, deep] = [7, 9];
  p.box([-wide, wide], [0, 3.7], [0, deep], CAST, 0.46);
  p.box([-wide - 0.2, wide + 0.2], [3.7, 4], [-0.2, deep + 0.2], PLAIN, 0.5);
  p.box([-3.2, 3.2], [4, 8.3], [1.2, 7.6], CAST, 0.5);
  p.box([-4.3, 4.3], [8.3, 8.55], [0.1, 8.7], PLAIN, 0.55);
  p.block([-wide, wide], [0, deep]);
  for (const [x, lit] of [[-5.6, false], [-3.6, false], [3.2, true], [5.4, false]]) p.pane(x, 1.3, 1.3, 1.3, 0, lit, {});
  for (const turn of [-1, 1]) for (const z of [2.2, 5.6]) p.pane(z, 1.3, 1.3, 1.3, turn * wide, turn > 0 && z < 3, { turn });
  for (const x of [-4.4, 0, 4.4]) p.pane(x, 1.3, 1.3, 1.3, deep, false, { turn: 2 });
  for (const [x, lit] of [[-1.7, false], [1.6, true]]) p.pane(x, 5.6, 1.1, 1.3, 1.2, lit, {});
  p.pane(4.4, 5.6, 1.1, 1.3, 3.2, true, { turn: 1 });
  p.pane(4.4, 5.6, 1.1, 1.3, -3.2, false, { turn: -1 });
  p.box([-0.75, 0.75], [0, 2.3], [-0.06, 0.02], PLANKS, 0.16);
  p.box([-1.3, 1.3], [2.5, 2.62], [-1.1, 0], PLAIN, 0.55);
  p.box([-0.1, 0.1], [2.34, 2.5], [-0.7, -0.5], LAMP, 1);
  p.lamp([0, 2.35, -0.7], 2.2, 0.4, { shines: 0.8 });
  // Stairs up the side, and a rail round each roof.
  for (let k = 0; k < 14; k += 1) p.box([wide + 0.05, wide + 1.05], [0.2 + k * 0.27, 0.26 + k * 0.27], [7.6 - k * 0.42, 8 - k * 0.42], PLAIN, 0.5);
  p.rod([wide + 1.05, 1.2, 8], [wide + 1.05, 4.9, 2.1], 0.03, PLAIN, 0.6, { sides: 4 });
  p.block([wide, wide + 1.1], [2, 8]);
  for (const [w, near, far, up] of [[wide, 0, deep, 4], [4.2, 0.2, 8.6, 8.55]]) {
    const corners = [[-w, near], [w, near], [w, far], [-w, far]];
    corners.forEach(([x, z], k) => {
      const [a, b] = corners[(k + 1) % 4];
      for (const high of [0.5, 1]) p.rod([x, up + high, z], [a, up + high, b], 0.025, PLAIN, 0.6, { sides: 4 });
      const many = Math.round(Math.hypot(a - x, b - z) / 1.6);
      for (let m = 0; m < many; m += 1) p.rod([mix(x, a, m / many), up, mix(z, b, m / many)], [mix(x, a, m / many), up + 1, mix(z, b, m / many)], 0.025, PLAIN, 0.6, { sides: 4 });
    });
  }
  // The glass leans out, so that nothing shines back in it.
  const room = (w, up) => [[-w, 4.4 - w], [w, 4.4 - w], [w, 4.4 + w], [-w, 4.4 + w]].map(([x, z]) => [x, up, z]);
  const [low, sill, top] = [room(2.5, 8.55), room(2.62, 9.45), room(3.15, 11.3)];
  for (let k = 0; k < 4; k += 1) {
    const j = (k + 1) % 4;
    p.flat([low[k], low[j], sill[j], sill[k]], CAST, 0.5);
    for (let m = 0; m < 4; m += 1) {
      const point = (from, to, t) => from.map((part, i) => mix(part, to[i], t));
      const [a, b] = [m / 4, (m + 1) / 4];
      p.flat([point(sill[k], sill[j], a), point(sill[k], sill[j], b), point(top[k], top[j], b), point(top[k], top[j], a)], LAMP, 0.6 + speck(m, k) * 0.08);
      p.rod(point(sill[k], sill[j], a), point(top[k], top[j], a), 0.055, PLAIN, 0.12, { sides: 4 });
    }
  }
  // Whoever's up there, looking out.
  for (const [x, z] of [[0.7, 1.84]]) { p.box([x - 0.28, x + 0.28], [9.4, 10.35], [z - 0.16, z - 0.1], PLAIN, 0.02); p.box([x - 0.14, x + 0.14], [10.35, 10.68], [z - 0.18, z - 0.14], PLAIN, 0.02); }
  p.box([-3.45, 3.45], [11.3, 11.62], [0.95, 7.85], PLAIN, 0.5);
  for (const [x, z, tall] of [[-2.4, 3, 3.4], [-1.9, 6, 2.2], [2.5, 6.4, 4.2]]) p.rod([x, 11.6, z], [x, 11.6 + tall, z], 0.04, PLAIN, 0.4, { sides: 4, tip: 0.015 });
  p.rod([0, 11.6, 4.4], [0, 12.2, 4.4], 0.34, PLAIN, 0.3, { sides: 10, ends: PLAIN });
  p.rod([0, 12.2, 4.4], [0, 12.65, 4.4], 0.24, LAMP, 0.8, { sides: 10, ends: LAMP });
  p.lamp([0, 10.3, 1.2], 9, 0.2, { most: 190 });
  p.runs([0, 12.4, 4.4], "beacon", 0, 5);
  p.pose();
}

function huts(p) {
  for (const [x, awake] of [[-7, false], [0, true], [7, false]]) {
    p.pose({ at: [x, 0, 0] });
    arch(p, 2.8, 0, 2.9, [0, 11], 0.4, 12);
    for (const z of [0, 11]) for (let k = 0; k < 12; k += 1) { const t = [k, k + 1].map((each) => (each / 12) * Math.PI); p.flat([[-Math.cos(t[0]) * 2.75, 0, z], [-Math.cos(t[1]) * 2.75, 0, z], [-Math.cos(t[1]) * 2.75, Math.sin(t[1]) * 2.85, z], [-Math.cos(t[0]) * 2.75, Math.sin(t[0]) * 2.85, z]], PLANKS, 0.36); }
    p.box([-0.45, 0.45], [0, 1.95], [-0.05, 0.02], PLANKS, 0.16);
    for (const a of [-1.35, 1.35]) p.pane(a, 1.05, 0.75, 0.8, 0, awake, {});
    p.rod([1.4, 2.2, 7], [1.4, 3.9, 7], 0.09, PLAIN, 0.25, { sides: 7 });
    if (awake) p.lamp([0, 2.2, -0.3], 2, 0.35, { shines: 0.55 });
    p.block([-2.8, 2.8], [0, 11]);
  }
  p.pose();
}

function radar(p, n) {
  // It's been listening all this time. It goes round once in fourteen seconds.
  p.box([-2, 2], [0, 2.5], [0, 3.4], CAST, 0.42);
  p.box([-2.15, 2.15], [2.5, 2.7], [-0.15, 3.55], PLAIN, 0.46);
  p.box([-0.45, 0.45], [0, 1.95], [-0.05, 0.02], PLANKS, 0.14);
  p.pane(1.3, 1.1, 0.6, 0.6, 0, true, {});
  const foot = [[-1.3, 0.4], [1.3, 0.4], [1.3, 3], [-1.3, 3]];
  foot.forEach(([x, z], k) => {
    const [a, b] = foot[(k + 1) % 4];
    p.rod([x, 2.7, z], [x * 0.25, 7, 1.7 + (z - 1.7) * 0.25], 0.07, PLAIN, 0.42, { sides: 5 });
    for (const t of [0.15, 0.45, 0.72]) { const at = (u, v, s) => [u * (1 - 0.75 * s), 2.7 + 4.3 * s, 1.7 + (v - 1.7) * (1 - 0.75 * s)]; p.rod(at(x, z, t), at(a, b, t), 0.035, PLAIN, 0.4, { sides: 4 }); p.rod(at(x, z, t), at(a, b, t + 0.25), 0.025, PLAIN, 0.4, { sides: 3 }); }
  });
  p.block([-2, 2], [0, 3.4]);
  const dish = new Stand();
  const face = (u, v) => [u * 3.7, v * 1.7 + 0.9, -0.5 + (u * u * 1.1 + v * v * 0.35)];
  const inside = (u, v) => u * u * 0.96 + v * v * 1.02 < 1.02;
  for (let a = -8; a <= 8; a += 1) for (let b = -4; b < 4; b += 1) { const u = a / 8; const [v, w] = [b / 4, (b + 1) / 4]; if (inside(u, v) && inside(u, w)) dish.rod(face(u, v), face(u, w), 0.028, PLAIN, 0.62, { sides: 3 }); }
  for (let b = -4; b <= 4; b += 1) for (let a = -8; a < 8; a += 1) { const v = b / 4; const [u, w] = [a / 8, (a + 1) / 8]; if (inside(u, v) && inside(w, v)) dish.rod(face(u, v), face(w, v), 0.028, PLAIN, 0.62, { sides: 3 }); }
  for (const u of [-0.6, 0.6]) dish.rod([0, 0.3, 0.2], face(u, 0), 0.05, PLAIN, 0.45, { sides: 4 });
  dish.rod([0, 0, 0], [0, 0.7, 0], 0.22, PLAIN, 0.36, { sides: 8 });
  dish.rod([0, 0.4, 0], [0, 0.9, -2.1], 0.04, PLAIN, 0.5, { sides: 4 });
  dish.box([-0.25, 0.25], [0.8, 1], [-2.3, -2.05], PLAIN, 0.7);
  const [x, y, z] = p.at([0, 7, 1.7]);
  p.movers.push({ pile: dish, x, y, z, kind: "radar", n });
  p.runs([0, 9.9, 1.7], "blink", n, 1.1);
}

// ---- and the rest
function engine(p) {
  // A fire engine from the days when there was something to put out.
  p.box([-3.5, 1.1], [0.55, 2], [0.1, 2.3], PLAIN, 0.34);
  p.box([1.1, 2.7], [0.55, 2.75], [0.1, 2.3], PLAIN, 0.38);
  p.box([2.7, 3.6], [0.55, 1.75], [0.35, 2.05], PLAIN, 0.38);
  p.box([-3.55, 3.5], [1.28, 1.42], [0.06, 2.34], PLAIN, 0.8);
  p.flat([[2.74, 1.85, 0.25], [2.74, 1.85, 2.15], [2.72, 2.6, 2.05], [2.72, 2.6, 0.35]], PLAIN, 0.07);
  for (const z of [0.06, 2.34]) { p.flat([[1.4, 1.85, z], [2.5, 1.85, z], [2.45, 2.55, z], [1.45, 2.55, z]], PLAIN, 0.07); for (let k = 0; k < 3; k += 1) p.flat([[-3.2 + k * 1.4, 0.7, z], [-2 + k * 1.4, 0.7, z], [-2 + k * 1.4, 1.2, z], [-3.2 + k * 1.4, 1.2, z]], PLAIN, 0.24); }
  for (const z of [0.7, 1.7]) p.rod([-4, 2.5, z], [1.9, 3.05, z], 0.05, PLAIN, 0.66, { sides: 5 });
  for (let k = 0; k < 14; k += 1) { const t = k / 13; p.rod([-4 + 5.9 * t, 2.5 + 0.55 * t, 0.7], [-4 + 5.9 * t, 2.5 + 0.55 * t, 1.7], 0.03, PLAIN, 0.6, { sides: 4 }); }
  for (const x of [-2.5, 0.6]) p.box([x - 0.06, x + 0.06], [2, 2.75], [0.8, 1.6], PLAIN, 0.4);
  p.rod([2, 2.75, 1.2], [2, 3, 1.2], 0.14, PLAIN, 0.6, { sides: 8 });
  for (const z of [0.6, 1.8]) p.rod([3.58, 1.25, z], [3.66, 1.25, z], 0.15, PLAIN, 0.8, { sides: 10, ends: PLAIN, endTone: 0.7 });
  for (const x of [-2.3, 2.5]) for (const z of [0.2, 2.2]) p.wheel(x, z, 0.52, 0.26);
  p.block([-3.8, 3.7], [0, 2.4]);
}
function bowser(p) {
  p.box([-3.1, 3.2], [0.6, 0.8], [0.25, 2.15], PLAIN, 0.24);
  p.tube([[1.12, 1.75, 0.02], [1.08, 1.75, 0.5, 0.6], [1, 1.75, 0.86, 1.04], [-2.95, 1.75, 0.86, 1.04], [-3.03, 1.75, 0.5, 0.6], [-3.07, 1.75, 0.02]], SKIN, 0.5, { sides: 18, z: 1.2 });
  for (const x of [-2.2, -1, 0.3]) p.tube([[x + 0.03, 1.75, 0.89, 1.07], [x - 0.03, 1.75, 0.89, 1.07]], PLAIN, 0.3, { sides: 18, z: 1.2 });
  p.write("FUEL", 0.52, (a, up) => [-1 + a, 1.48 + up, 0.12], 0.06);
  p.box([1.3, 2.5], [0.6, 2.35], [0.2, 2.2], PLAIN, 0.44);
  p.box([2.5, 3.4], [0.6, 1.5], [0.4, 2], PLAIN, 0.44);
  p.flat([[2.54, 1.6, 0.3], [2.54, 1.6, 2.1], [2.52, 2.25, 2.05], [2.52, 2.25, 0.35]], PLAIN, 0.07);
  for (const z of [0.17, 2.23]) p.flat([[1.5, 1.55, z], [2.35, 1.55, z], [2.35, 2.2, z], [1.5, 2.2, z]], PLAIN, 0.07);
  for (const z of [0.65, 1.75]) p.rod([3.38, 1.1, z], [3.46, 1.1, z], 0.14, PLAIN, 0.8, { sides: 10, ends: PLAIN, endTone: 0.7 });
  for (const x of [-2.3, -1.2, 2.5]) for (const z of [0.3, 2.1]) p.wheel(x, z, 0.44, 0.24);
  p.block([-3.1, 3.5], [0.1, 2.3]);
}
function caravan(p) {
  // Chequered, so that pilots could see it. Somebody's still in it.
  p.box([-2, 2], [0.5, 2.6], [0.2, 2.4], CHECK, 0.8);
  p.box([-2.1, 2.1], [2.6, 2.7], [0.1, 2.5], PLAIN, 0.7);
  p.tube([[0.75, 2.7, 0.02], [0.68, 2.7, 0.4], [0.4, 2.7, 0.66], [0, 2.7, 0.76], [-0.4, 2.7, 0.66], [-0.68, 2.7, 0.4], [-0.75, 2.7, 0.02]], LAMP, 0.62, { sides: 12, z: 1.3 });
  p.box([-0.14, 0.14], [2.7, 3.25], [1.2, 1.3], PLAIN, 0.03);
  p.box([0.7, 1.45], [0.55, 2.3], [0.14, 0.2], PLANKS, 0.16);
  p.pane(-0.9, 1.35, 1, 0.75, 0.19, true, {});
  p.box([2, 3.1], [0.5, 0.6], [1.2, 1.4], PLAIN, 0.3);
  p.box([0.75, 1.4], [0.2, 0.26], [-0.35, 0.1], PLANKS, 0.5);
  for (const x of [-1, 0.3]) for (const z of [0.35, 2.25]) p.wheel(x, z, 0.36, 0.2);
  p.lamp([0, 3, 1.3], 3, 0.3, { shines: 0.6 });
  p.block([-2, 2.2], [0.1, 2.5]);
}
function tank(p) {
  // Water, a long way up.
  const foot = [[-2.5, 0.5], [2.5, 0.5], [2.5, 5.5], [-2.5, 5.5]];
  const at = ([x, z], t) => [x * (1 - 0.3 * t), 10 * t, 3 + (z - 3) * (1 - 0.3 * t)];
  foot.forEach((one, k) => {
    const next = foot[(k + 1) % 4];
    p.rod(at(one, 0), at(one, 1), 0.13, PLAIN, 0.34, { sides: 6 });
    for (let m = 0; m < 3; m += 1) { p.rod(at(one, m / 3), at(next, (m + 1) / 3), 0.04, PLAIN, 0.34, { sides: 4 }); p.rod(at(next, m / 3), at(one, (m + 1) / 3), 0.04, PLAIN, 0.34, { sides: 4 }); p.rod(at(one, (m + 1) / 3), at(next, (m + 1) / 3), 0.06, PLAIN, 0.36, { sides: 4 }); }
    p.post(one[0], one[1], 0.28);
  });
  p.rod([0, 0, 3], [0, 10, 3], 0.14, PLAIN, 0.3, { sides: 7 });
  p.post(0, 3, 0.25);
  p.rod([0, 9.9, 3], [0, 13.5, 3], 2.75, IRON, 0.4, { sides: 20, ends: PLAIN, endTone: 0.2 });
  p.rod([0, 13.5, 3], [0, 14.9, 3], 2.95, PLAIN, 0.3, { sides: 20, tip: 0.1 });
  for (let k = 0; k < 20; k += 1) p.rod([2, 0.7 * k, 0.72 + k * 0.03], [2.5, 0.7 * k, 0.72 + k * 0.03], 0.02, PLAIN, 0.5, { sides: 3 });
  p.runs([0, 15.1, 3], "blink", 3, 1.2);
}
function lights(p, n) {
  // The lights a pilot follows in, one after another, on their poles.
  for (const x of [-1.9, 1.9]) { p.rod([x, 0, 0.5], [x, 2.9, 0.5], 0.06, PLAIN, 0.4, { sides: 6 }); p.post(x, 0.5, 0.14); }
  p.box([-2.7, 2.7], [2.85, 2.97], [0.44, 0.56], PLAIN, 0.5);
  for (let k = 0; k < 5; k += 1) { const x = -2.4 + k * 1.2; p.rod([x, 2.97, 0.5], [x, 3.2, 0.5], 0.13, PLAIN, 0.5, { sides: 8 }); p.rod([x, 3.2, 0.5], [x, 3.34, 0.5], 0.12, LAMP, 0.9, { sides: 8, ends: LAMP }); p.runs([x, 3.3, 0.5], "chase", k + n * 5, 1.5); }
  p.lights.push([...p.at([0, 2, 0.5]), 0.5]);
}
function sock(p, n) {
  // Striped, on a tall pole, with a lamp above it, filling and falling.
  p.rod([0, 0, 0.5], [0, 7, 0.5], 0.09, PLAIN, 0.5, { sides: 7, tip: 0.05 });
  for (let k = 0; k < 3; k += 1) { const t = (k / 3) * TAU; p.rod([0, 4.5, 0.5], [Math.cos(t) * 2, 0, 0.5 + Math.sin(t) * 2], 0.012, PLAIN, 0.5, { sides: 3 }); }
  p.post(0, 0.5, 0.2);
  p.box([-0.12, 0.12], [7, 7.25], [0.38, 0.62], LAMP, 1);
  p.lamp([0, 7.15, 0.5], 3, 0.45, { most: 60 });
  const sleeve = new Stand();
  sleeve.rod([0, 0.3, 0], [0.3, 0.3, 0], 0.02, PLAIN, 0.5, { sides: 4 });
  for (let k = 0; k < 5; k += 1) { const ring = (m) => [0.2 + m * 0.72, 0.1 - m * 0.13 - m * m * 0.03, 0.46 - m * 0.055]; sleeve.tube([ring(k), ring(k + 1)], PLAIN, k % 2 ? 0.2 : 0.85, { sides: 12 }); }
  const [x, y, z] = p.at([0, 6.5, 0.5]);
  p.movers.push({ pile: sleeve, x, y, z, kind: "sock", n });
}
function searchlight(p, n) {
  // Left on, and still looking.
  p.rod([0, 0, 1], [0, 0.35, 1], 1.1, CAST, 0.4, { sides: 14, ends: PLAIN, endTone: 0.36 });
  p.rod([0, 0.35, 1], [0, 0.9, 1], 0.5, PLAIN, 0.34, { sides: 10 });
  for (const x of [-0.9, 0.9]) p.box([x - 0.06, x + 0.06], [0.8, 2], [0.85, 1.15], PLAIN, 0.4);
  p.box([-0.95, 0.95], [0.8, 0.92], [0.8, 1.2], PLAIN, 0.4);
  p.rod([0, 1.2, 1], [0, 2.25, 1], 0.74, PLAIN, 0.46, { sides: 16, ends: LAMP, endTone: 1.1 });
  p.post(0, 1, 1.15);
  p.runs([0, 2.3, 1], "beam", n, 2.6);
}
function hare(p, n) {
  // Up on its back legs, both ears listening.
  p.pose({ turn: speck(n, 3) * 6, at: [0, 0, 0] });
  p.tube([[0.02, 0.05, 0.02], [0.05, 0.1, 0.1, 0.1], [0.04, 0.2, 0.13, 0.11], [0.0, 0.34, 0.1, 0.09], [-0.02, 0.44, 0.03]].map(([x, up, r, w]) => [x, up, r, w]), PLAIN, 0.5, { sides: 8 });
  p.rod([0, 0.04, 0], [0.01, 0.42, 0], 0.13, PLAIN, 0.5, { sides: 8, tip: 0.07 });
  p.tube([[-0.06, 0.48, 0.02], [0, 0.49, 0.075, 0.06], [0.08, 0.48, 0.055, 0.045], [0.14, 0.46, 0.015]], PLAIN, 0.55, { sides: 8 });
  for (const s of [-1, 1]) { p.rod([-0.02, 0.52, s * 0.03], [-0.06, 0.8, s * 0.06], 0.026, PLAIN, 0.5, { sides: 5, tip: 0.01 }); p.eyes.push(p.at([0.07, 0.5, s * 0.05])); }
  p.pose();
}

export const MADE = { airliner, bomber, biplane, tail, hangar, tower, huts, radar, engine, bowser, caravan, tank, lights, sock, searchlight, hare };
export const STANDS = Object.keys(MADE);

/** One empty drum, and a stack of old tyres. */
export function drumOn(p, n, down = false) {
  const tone = 0.34 + speck(n, 8) * 0.3;
  const [a, b] = down ? [[-0.44, 0.3, 0], [0.44, 0.3, 0]] : [[0, 0, 0], [0, 0.88, 0]];
  p.rod(a, b, 0.3, PLAIN, tone, { sides: 14, ends: PLAIN, endTone: tone * 0.8 });
  const at = (t) => a.map((part, i) => mix(part, b[i], t));
  p.rod(at(0.36), at(0.64), 0.305, PLAIN, n % 2 ? 0.85 : 0.12, { sides: 14 });
  for (const t of [0.33, 0.66]) p.rod(at(t - 0.015), at(t + 0.015), 0.32, PLAIN, tone * 0.8, { sides: 14 });
}
export function tyres(p, n) {
  for (let k = 0; k < 4; k += 1) {
    const [x, z, up] = [(speck(n, k) - 0.5) * 0.08, (speck(n, k + 9) - 0.5) * 0.08, k * 0.22];
    p.rod([x, up + 0.02, z], [x, up + 0.07, z], 0.33, PLAIN, 0.07, { sides: 14, tip: 0.38 });
    p.rod([x, up + 0.07, z], [x, up + 0.16, z], 0.38, PLAIN, k % 2 === n % 2 ? 0.72 : 0.09, { sides: 14 });
    p.rod([x, up + 0.16, z], [x, up + 0.22, z], 0.38, PLAIN, 0.08, { sides: 14, tip: 0.3, ends: PLAIN, endTone: 0.03 });
  }
  p.post(0, 0, 0.38);
}

const known = new WeakMap();
/** All of it: { pile, solids, loose, lights, runners, movers, eyes, wires }. `road` is the one going the usual way. */
export function fieldStands(road) {
  if (!known.has(road)) known.set(road, stand(road));
  return known.get(road);
}
function stand(road) {
  const land = landOf(road);
  const map = fieldMap(road);
  const p = new Stand();
  const by = (metres, across, face = Math.sign(across)) => {
    const { x, z, h } = land.placeAt(metres, across);
    return p.pose().stand(x, land.groundAt(x, z).y, z, h + (face * Math.PI) / 2);
  };
  // The stand is turned to face the road, so its own right is the other way along it on the left.
  const seen = {};
  for (const [i, list] of Object.entries(road.landmarks)) for (const { kind, out } of list) {
    if (!MADE[kind]) continue;
    seen[kind] = (seen[kind] ?? -1) + 1;
    if (kind === "hangar") { const { x, z, h } = map.hangars[seen.hangar]; p.pose().stand(x, land.groundAt(x, z).y, z, h); } else by(i * SEG, spreadOut(out));
    const had = p.solids.length;
    MADE[kind](p, seen[kind]);
    for (let k = had; k < p.solids.length; k += 1) p.solids[k].of = `${kind} ${i}`;
    p.pose();
  }
  const wires = [];
  // Old tyres round the outsides of the bends, in threes with room to go between, and drums where the road's named for them.
  let n = 0;
  for (let i = 0; i < road.count; i += 2) {
    const bend = road.bend[i];
    const named = road.names.findLast(([from]) => from <= i * SEG)?.[1] ?? "";
    const barrels = /barrel/i.test(named);
    if (Math.abs(bend) > 1 / 110 && !barrels) {
      const side = -Math.sign(bend);
      if (i % 6) for (const on of [0, 0.86, 1.72]) { by(i * SEG + on, side * 9.9); n += 1; if (clear(p)) tyres(p, n); }
    }
    if (barrels && i % 4 === 0) for (const side of [-1, 1]) {
      by(i * SEG + speck(i, side + 2) * 3, side * (9.3 + speck(i, side + 7) * 1.4));
      if (!clear(p)) continue;
      p.loose.push({ x: p.x, z: p.z, r: 0.3, id: TIPS + p.loose.length, y: p.y, n: i + (side > 0 ? 1 : 0) });
    }
  }
  /** Nothing small stands inside anything big. */
  function clear({ x, z }) { return !p.solids.some((one) => Math.hypot(one.x - x, one.z - z) < (one.r ?? Math.hypot(one.long, one.wide)) + 0.3 && !one.r); }
  // Lamps along the edges of the two runways you drive on, a stride apart from each other and some of them out.
  map.runways.slice(0, 2).forEach((slab, k) => {
    for (let u = -slab.long + 6; u <= slab.long - 6; u += 27) for (const s of [-1, 1]) {
      const [x, z] = [slab.x + slab.sin * u + slab.cos * s * (slab.wide + 0.8), slab.z + slab.cos * u - slab.sin * s * (slab.wide + 0.8)];
      const { y, out } = land.groundAt(x, z);
      if (out < 2.4) continue;
      p.pose().stand(x, y, z, slab.h);
      if (p.solids.some((one) => !one.r && Math.hypot(one.x - x, one.z - z) < Math.hypot(one.long, one.wide) + 0.6)) continue;
      p.rod([0, 0, 0], [0, 0.26, 0], 0.09, PLAIN, 0.5, { sides: 7, tip: 0.07 });
      const on = speck(Math.round(u) + k * 400, s + 5) > 0.2;
      p.rod([0, 0.26, 0], [0, 0.42, 0], 0.08, on ? LAMP : PLAIN, on ? 1 : 0.1, { sides: 7, tip: 0.03 });
      if (on) p.glow([0, 0.36, 0], 1.3, 0.5, 26);
    }
  });
  // And the fence: concrete posts that lean out at the top, with wire between them.
  map.fence.forEach(([ax, az], k) => {
    const [bx, bz] = map.fence[(k + 1) % map.fence.length];
    const size = Math.hypot(bx - ax, bz - az);
    const many = Math.round(size / 4);
    const h = Math.atan2(bx - ax, bz - az);
    const at = (m) => { const [x, z] = [mix(ax, bx, m / many), mix(az, bz, m / many)]; return p.pose().stand(x, land.groundAt(x, z).y, z, h); };
    let before = null;
    for (let m = 0; m <= many; m += 1) {
      at(m);
      const lines = [0.25, 0.6, 0.95, 1.3, 1.65, 2].map((up) => [0, up]).concat([[0.12, 2.16], [0.26, 2.34]]).map(([x, up]) => p.at([x, up, 0]));
      if (before) lines.forEach((to, line) => wires.push(...before[line], ...to));
      before = lines;
      if (m === many) break;
      p.box([-0.06, 0.06], [0, 2.05], [-0.06, 0.06], PLAIN, 0.46);
      p.rod([0, 2, 0], [0.3, 2.4, 0], 0.05, PLAIN, 0.44, { sides: 4 });
    }
  });
  return { pile: p, solids: p.solids, loose: p.loose, lights: p.lights, runners: p.runners, movers: p.movers, eyes: p.eyes, wires };
}

/** The drums, as they are now: the ones you've been through lie on their sides a little way off. */
export function looseOn(loose, fallen) {
  const p = new Stand();
  for (const { x, y, z, id, n } of loose) {
    const down = fallen.includes(id);
    const turn = speck(n, 4) * TAU;
    p.stand(down ? x + Math.sin(turn) * 0.8 : x, y, down ? z + Math.cos(turn) * 0.8 : z, turn + 1);
    drumOn(p, n, down);
  }
  return p;
}
/** How bright each of the lights that do something is at this moment: [how much, how far it spreads]. */
export function runnerNow({ kind, n, size }, tick, [dx, dz]) {
  if (kind === "blink") return tick % 90 < 45 || !tick ? [0.7, size] : [0, size];
  if (kind === "chase") return tick && Math.floor(tick / 7) % 20 === 19 - n % 20 ? [1, size * 1.5] : [0.35, size];
  if (kind === "beam") return [0.55, size];
  // The light on the tower comes round every four seconds, and for a moment it's looking straight at you.
  const met = Math.max(0, Math.cos(tick * 0.026 - Math.atan2(dx, dz))) ** 24;
  return [0.3 + met * 0.6, size * (0.5 + met * 1.9)];
}
/** Which way a thing that moves is turned at this moment. */
export const movedNow = ({ kind, n }, tick) => (kind === "radar" ? tick * 0.0075 + n : 0.9 + Math.sin(tick * 0.011 + n) * 0.16 + Math.sin(tick * 0.031) * 0.07);

// ---- letters and figures, as strokes, so that they're sharp at any size
const STROKES = {
  0: [[0, 0.2, 0, 0.8, 0.2, 1, 0.8, 1, 1, 0.8, 1, 0.2, 0.8, 0, 0.2, 0, 0, 0.2]], 1: [[0.5, 0, 0.5, 1]], 2: [[0, 0.82, 0.2, 1, 0.8, 1, 1, 0.82, 1, 0.62, 0, 0, 1, 0]],
  3: [[0, 1, 1, 1, 0.45, 0.58, 0.8, 0.58, 1, 0.4, 1, 0.2, 0.8, 0, 0.2, 0, 0, 0.16]], 4: [[0.75, 0, 0.75, 1, 0, 0.3, 1, 0.3]], 5: [[1, 1, 0.08, 1, 0, 0.56, 0.75, 0.6, 1, 0.42, 1, 0.2, 0.8, 0, 0.2, 0, 0, 0.14]],
  6: [[0.9, 1, 0.3, 0.86, 0, 0.45, 0, 0.18, 0.2, 0, 0.8, 0, 1, 0.18, 1, 0.38, 0.8, 0.55, 0.2, 0.55, 0, 0.38]], 7: [[0, 1, 1, 1, 0.35, 0]], 8: [[0.2, 0.54, 0, 0.7, 0, 0.86, 0.2, 1, 0.8, 1, 1, 0.86, 1, 0.7, 0.8, 0.54, 0.2, 0.54, 0, 0.36, 0, 0.16, 0.2, 0, 0.8, 0, 1, 0.16, 1, 0.36, 0.8, 0.54]],
  9: [[0.1, 0, 0.7, 0.14, 1, 0.55, 1, 0.82, 0.8, 1, 0.2, 1, 0, 0.82, 0, 0.62, 0.2, 0.45, 0.8, 0.45, 1, 0.62]], K: [[0, 0, 0, 1], [1, 1, 0, 0.42], [0.34, 0.6, 1, 0]], F: [[0, 0, 0, 1, 1, 1], [0, 0.54, 0.8, 0.54]], U: [[0, 1, 0, 0.2, 0.2, 0, 0.8, 0, 1, 0.2, 1, 1]], E: [[1, 0, 0, 0, 0, 1, 1, 1], [0, 0.54, 0.8, 0.54]], L: [[0, 1, 0, 0, 1, 0]],
};
export const [GLYPH_WIDE, GLYPH_TALL] = [36, 64];
/** LETTERS side by side: 128 is the edge of a stroke, and more is inside it. */
export function glyphs() {
  const data = new Uint8Array(LETTERS.length * GLYPH_WIDE * GLYPH_TALL);
  [...LETTERS].forEach((letter, n) => {
    for (let y = 0; y < GLYPH_TALL; y += 1) for (let x = 0; x < GLYPH_WIDE; x += 1) {
      const [px, py] = [(x + 0.5) / GLYPH_WIDE * 0.5625, (y + 0.5) / GLYPH_TALL]; // in heights
      let least = 9;
      for (const line of STROKES[letter]) for (let k = 0; k + 3 < line.length; k += 2) {
        const [ax, ay, bx, by] = [line[k] * 0.39 + 0.086, line[k + 1] * 0.84 + 0.08, line[k + 2] * 0.39 + 0.086, line[k + 3] * 0.84 + 0.08];
        const [dx, dy] = [bx - ax, by - ay];
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
        least = Math.min(least, Math.hypot(px - ax - dx * t, py - ay - dy * t));
      }
      data[(y * LETTERS.length + n) * GLYPH_WIDE + x] = Math.max(0, Math.min(255, 128 + (0.062 - least) * 1400));
    }
  });
  return data;
}
/** What a runway's called from each end, from which way it lies: [from the near end, from the far one]. */
export const calledBy = (h) => { const of = (turn) => String(Math.round((((turn * 18) / Math.PI + 27 + 72) % 36)) || 36).padStart(2, "0"); return [of(h), of(h + Math.PI)]; };
