// What stands along a road you can look all round, made solid: houses with four walls, a barn you can see the back of,
// gates, lamps and standing stones. Everything's measured in metres. No React.
import { HOUSE } from "./night-drive-house.js";
import { buildOn } from "./night-drive-endless.js";
import { furnish, lampPost } from "./night-drive-furniture.js";
import { EDGE, landOf, speck, spreadOut } from "./night-drive-land.js";
import { stretchAs } from "./night-drive-back.js";
import { SEA } from "./night-drive-shore.js";
import { BOOTH, SEG, markerAt, postOf } from "./night-drive-roads.js";
import { canalOn, hasStreets, pavedAt, roofsOn, streetsOf } from "./night-drive-streets.js";

const [PLAIN, STONEWORK, TILES, PLANKS, LIT, UNLIT, WEATHERED, LOGS, ENDS, LAMP, BOARD, ROCK] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const LANTERN = 77; // marks the glass of the lighthouse, which can be dark
const AFLOAT = 0.25; // added to what something's made of, when it goes up and down with the water

/** A pile of flat shapes, put together into one. Each is laid out from where `stand` was last told: right, up and away from the road. */
export class Pile {
  constructor() {
    Object.assign(this, { place: [], normal: [], lay: [], sort: [], glows: [] });
    this.stand(0, 0, 0, 0);
  }

  stand(x, y, z, h) {
    Object.assign(this, { x, y, z, sin: Math.sin(h), cos: Math.cos(h) });
    return this;
  }

  at([right, up, on]) {
    return [this.x + right * this.cos + on * this.sin, this.y + up, this.z - right * this.sin + on * this.cos];
  }

  /** Four corners, in order round it. `lay` is what's written on each: metres along and up, or for a window from 0 to 1. */
  flat(corners, kind, tone, lay = null, seed = 0) {
    const [a, b, c, d] = corners.map((corner) => this.at(corner));
    const [u, v] = [b.map((part, i) => part - a[i]), d.map((part, i) => part - a[i])];
    // Which way it faces, from corner to corner, so it's right for a three-cornered one as well.
    const [e, f] = [c.map((part, i) => part - a[i]), d.map((part, i) => part - b[i])];
    const normal = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const size = Math.hypot(...normal) || 1;
    const [wide, tall] = [Math.hypot(...u), Math.hypot(...v)];
    const on = lay ?? [[0, corners[0][1]], [wide, corners[1][1]], [wide, corners[1][1] + tall], [0, corners[0][1] + tall]];
    for (const n of [0, 1, 2, 0, 2, 3]) {
      this.place.push(...[a, b, c, d][n]);
      this.normal.push(...normal.map((part) => part / size));
      this.lay.push(...on[n]);
      this.sort.push(kind, tone, seed);
    }
  }

  box([l, r], [low, high], [near, far], kind, tone, seed = 0) {
    this.flat([[l, low, near], [r, low, near], [r, high, near], [l, high, near]], kind, tone, null, seed);
    this.flat([[r, low, far], [l, low, far], [l, high, far], [r, high, far]], kind, tone, null, seed);
    this.flat([[l, low, far], [l, low, near], [l, high, near], [l, high, far]], kind, tone * 0.9, null, seed);
    this.flat([[r, low, near], [r, low, far], [r, high, far], [r, high, near]], kind, tone * 0.9, null, seed);
    this.flat([[l, high, near], [r, high, near], [r, high, far], [l, high, far]], kind, tone * 1.1, null, seed);
  }

  /** Two slopes and the ends under them. The ridge runs from side to side, or away from the road if it's `deep`. */
  roof([l, r], [near, far], from, rise, { over = 0.35, deep = false, tone = 0.24, ends = STONEWORK, endTone = 0.45, seed = 0 } = {}) {
    const top = from + rise;
    const drop = (over / ((deep ? r - l : far - near) / 2)) * rise;
    if (deep) {
      const middle = (l + r) / 2;
      for (const side of [l - over, r + over]) {
        this.flat([[side, from - drop, near - over], [side, from - drop, far + over], [middle, top, far + over], [middle, top, near - over]], TILES, tone, null, seed);
      }
      for (const on of [near, far]) this.flat([[l, from, on], [r, from, on], [middle, top, on], [middle, top, on]], ends, endTone, [[0, from], [r - l, from], [(r - l) / 2, top], [(r - l) / 2, top]], seed);
      return;
    }
    const middle = (near + far) / 2;
    for (const side of [near - over, far + over]) {
      this.flat([[l - over, from - drop, side], [r + over, from - drop, side], [r + over, top, middle], [l - over, top, middle]], TILES, tone, null, seed);
    }
    for (const on of [l, r]) this.flat([[on, from, near], [on, from, far], [on, top, middle], [on, top, middle]], ends, endTone, [[0, from], [far - near, from], [(far - near) / 2, top], [(far - near) / 2, top]], seed);
  }

  /** A window or anything else flat on a wall: `on` is how far away the wall is, and `turn` which one: 0 faces the road, 1 and -1 the ends, 2 the back. */
  pane(across, up, wide, tall, on, lit, { turn = 0, tone = 0.42, kind = lit ? LIT : UNLIT, seed = 0, whole = true } = {}) {
    const [a, b] = [across - wide / 2, across + wide / 2];
    const out = 0.03;
    const corner = (s, u) => (turn === 0 ? [s, u, on - out] : turn === 2 ? [s, u, on + out] : [on + turn * out, u, s]);
    this.flat([corner(a, up), corner(b, up), corner(b, up + tall), corner(a, up + tall)], kind, tone, whole ? [[0, 0], [1, 0], [1, 1], [0, 1]] : null, seed);
  }

  /** Something round, from one place to another. `ends` is what shows on them. */
  rod(from, to, r, kind, tone, { sides = 10, ends = null, endTone = tone, tip = r, seed = 0 } = {}) {
    const run = to.map((part, i) => part - from[i]);
    const long = Math.hypot(...run) || 1;
    const way = run.map((part) => part / long);
    const side = Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const p = cross(way, side);
    const size = Math.hypot(...p);
    const one = p.map((part) => part / size);
    const two = cross(way, one);
    const ring = (at, radius, i) => at.map((part, axis) => part + (one[axis] * Math.cos((i / sides) * Math.PI * 2) + two[axis] * Math.sin((i / sides) * Math.PI * 2)) * radius);
    for (let i = 0; i < sides; i += 1) {
      this.flat([ring(from, r, i), ring(from, r, i + 1), ring(to, tip, i + 1), ring(to, tip, i)], kind, tone, null, seed);
      if (ends === null) continue;
      const turn = [0, 1].map((n) => ((i + n) / sides) * Math.PI * 2);
      for (const [at, radius] of [[from, r], [to, tip]]) this.flat([at, ring(at, radius, i), ring(at, radius, i + 1), at], ends, endTone, [[0, 0], [Math.cos(turn[0]), Math.sin(turn[0])], [Math.cos(turn[1]), Math.sin(turn[1])], [0, 0]]);
    }
  }

  /** Light you can see the shape of: `size` metres of it, never more than `most` of the picture's own dots. */
  glow(at, size, much, most = 70) {
    this.glows.push([...this.at(at), size, much, most]);
  }
}

/** A stone that's leaned in the wind for four thousand years: a few flat faces, narrower at the top. */
function stone(p, wide, deep, tall, seed, tone = 0.42) {
  const sides = 7;
  const ring = (up, share) => Array.from({ length: sides }, (_, i) => {
    const turn = (i / sides) * Math.PI * 2;
    const rough = 0.85 + speck(i + seed * 7, 3) * 0.3;
    return [Math.cos(turn) * wide * share * rough + up * 0.04 * (speck(seed, 9) - 0.5), up - (up > tall * 0.9 ? speck(i, seed) * tall * 0.16 : 0), Math.sin(turn) * deep * share * rough];
  });
  const rings = [ring(-0.4, 1.05), ring(tall * 0.45, 0.96), ring(tall, 0.72)];
  for (let n = 0; n < 2; n += 1) for (let i = 0; i < sides; i += 1) {
    const j = (i + 1) % sides;
    p.flat([rings[n][i], rings[n][j], rings[n + 1][j], rings[n + 1][i]], WEATHERED, tone * (0.86 + speck(i, seed + 2) * 0.3), [[i * 0.6, rings[n][i][1]], [(i + 1) * 0.6, rings[n][j][1]], [(i + 1) * 0.6, rings[n + 1][j][1]], [i * 0.6, rings[n + 1][i][1]]], seed);
  }
  const top = [0, tall * 0.96, 0];
  for (let i = 0; i < sides; i += 1) p.flat([rings[2][i], rings[2][(i + 1) % sides], top, top], WEATHERED, tone * 1.2, null, seed);
}
/** Rock the sea has left standing: a lump of it, narrower higher up and broken into faces. */
function crag(p, [x, z], round, tall, seed, { deep = 3, lean = 0, top = 0.45, sides = 11, rows = 7 } = {}) {
  const at = (row, k) => {
    const up = row / rows;
    const turn = ((k + (row % 2) * 0.5) / sides) * Math.PI * 2;
    const rough = 0.72 + speck((k % sides) + seed * 13, row + 3) * 0.5;
    const r = round * (1.25 - (1.25 - top) * up ** 0.8) * rough;
    return [x + Math.cos(turn) * r + lean * up * tall, -deep + (tall + deep) * up - (row === rows ? speck(k % sides, seed) * tall * 0.14 : 0), z + Math.sin(turn) * r * 0.85];
  };
  const tone = 0.95 + speck(seed, 4) * 0.25;
  for (let row = 0; row < rows; row += 1) for (let k = 0; k < sides; k += 1) {
    const [a, b, c, d] = [at(row, k), at(row, k + 1), at(row + 1, k + 1), at(row + 1, k)];
    if (row % 2) { p.flat([a, b, d, d], ROCK, tone, null, seed); p.flat([b, c, d, d], ROCK, tone, null, seed); } else { p.flat([a, b, c, c], ROCK, tone, null, seed); p.flat([a, c, d, d], ROCK, tone, null, seed); }
  }
  const cap = [x + lean * tall, tall * 1.02, z];
  for (let k = 0; k < sides; k += 1) p.flat([at(rows, k), at(rows, k + 1), cap, cap], ROCK, tone * 1.1, null, seed);
}
/** A fishing boat lying along the road, its bow to the right. `sort` is more than nothing when it's afloat. */
export function boat(p, [x, y, z], s, seed, afloat = 0, lit = true) {
  const hull = [[-3, 0.55], [-2.6, 1], [-1, 1.22], [0.8, 1.16], [2.1, 0.8], [3.3, 0.04]];
  const rim = (at) => 1.25 + Math.max(0, at - 0.6) ** 2 * 0.1 + Math.max(0, -at - 2) * 0.1;
  const to = ([a, b, c]) => [x + a * s, y + b * s, z + c * s];
  const flat = (corners, kind, tone) => p.flat(corners.map(to), kind + afloat, tone, null, seed);
  for (let k = 0; k < hull.length - 1; k += 1) for (const side of [-1, 1]) {
    const [[a, w], [b, v]] = [hull[k], hull[k + 1]];
    flat([[a, 0, side * w * 0.45], [b, 0.05, side * v * 0.4], [b, rim(b) - 0.32, side * v * 0.95], [a, rim(a) - 0.32, side * w * 0.95]], PLANKS, 0.4 + (seed % 3) * 0.12);
    flat([[a, rim(a) - 0.32, side * w * 0.95], [b, rim(b) - 0.32, side * v * 0.95], [b, rim(b), side * v], [a, rim(a), side * w]], PLAIN, 0.86);
    if (side > 0) flat([[a, 0.78, -w * 0.9], [b, 0.78, -v * 0.9], [b, 0.78, v * 0.9], [a, 0.78, w * 0.9]], PLANKS, 0.36);
  }
  flat([[-3, 0, -0.25], [-3, 0, 0.25], [-3, rim(-3), 0.55], [-3, rim(-3), -0.55]], PLANKS, 0.42);
  const box = ([l, r], [low, high], [near, far], kind, tone) => p.box([x + l * s, x + r * s], [y + low * s, y + high * s], [z + near * s, z + far * s], kind + afloat, tone, seed);
  box([-1.7, 0.1], [0.78, 2.35], [-0.62, 0.62], PLAIN, 0.66);
  box([-1.85, 0.25], [2.35, 2.47], [-0.75, 0.75], PLAIN, 0.42);
  for (const side of [-1, 1]) for (const at of [-1.3, -0.45]) flat([[at - 0.26, 1.55, side * 0.64], [at + 0.26, 1.55, side * 0.64], [at + 0.26, 2.1, side * 0.64], [at - 0.26, 2.1, side * 0.64]], lit ? LAMP : PLAIN, lit ? 0.72 : 0.08);
  box([0.86, 0.96], [0.78, 5.3], [-0.05, 0.05], PLAIN, 0.5);
  p.rod(to([0.9, 1.5, 0]), to([-1.9, 3.9, 0]), 0.035 * s, PLAIN + afloat, 0.4, { sides: 5 });
  if (lit) { box([0.83, 0.99], [5.3, 5.5], [-0.08, 0.08], LAMP, 1); p.glow(to([0.9, 5.4, 0]), 1.8, 0.4, 40); }
}
const door = (p, across, on, wide, tall, tone = 0.2) => {
  p.pane(across, 0, wide + 0.3, tall + 0.15, on + 0.01, false, { kind: PLAIN, tone: 0.62 });
  p.pane(across, 0, wide, tall, on - 0.02, false, { kind: PLANKS, tone, whole: false });
};
const chimney = (p, x, on, from, to, tone = 0.4) => {
  p.box([x - 0.5, x + 0.5], [from, to], [on - 0.45, on + 0.45], STONEWORK, tone);
  p.box([x - 0.6, x + 0.6], [to, to + 0.2], [on - 0.55, on + 0.55], PLAIN, tone * 1.3);
};
const lantern = (p, x, z, s = 1) => {
  p.box([x - 0.06 * s, x + 0.06 * s], [0, 3.1 * s], [z - 0.06 * s, z + 0.06 * s], PLAIN, 0.3);
  p.box([x - 0.2 * s, x + 0.2 * s], [3.1 * s, 3.75 * s], [z - 0.2 * s, z + 0.2 * s], LAMP, 1.05);
  p.box([x - 0.32 * s, x + 0.32 * s], [3.75 * s, 3.85 * s], [z - 0.32 * s, z + 0.32 * s], PLAIN, 0.3);
  p.glow([x, 3.45 * s, z], 3.2 * s, 0.5, 60);
};

/** Each is stood with its front at the roadside end, facing the road. */
const BUILT = {
  phone(p) {
    for (const x of [-0.5, 0.42]) for (const z of [0, 0.92]) p.box([x, x + 0.08], [0, 2.4], [z, z + 0.08], PLAIN, 0.45);
    p.box([-0.52, 0.52], [2.2, 2.5], [-0.02, 1.02], PLAIN, 0.5);
    p.box([-0.42, 0.42], [2.24, 2.42], [-0.05, 1.05], LAMP, 0.8);
    p.box([-0.52, 0.52], [0, 0.35], [-0.02, 1.02], PLAIN, 0.4);
    for (const [turn, on] of [[0, 0.05], [2, 0.95]]) for (const [x, up] of [[-0.21, 0.35], [0.21, 0.35], [-0.21, 1.27], [0.21, 1.27]]) p.pane(x, up, 0.4, 0.9, on, true, { turn, tone: 0.2 });
    for (const [turn, on] of [[-1, -0.45], [1, 0.45]]) for (const [x, up] of [[0.29, 0.35], [0.71, 0.35], [0.29, 1.27], [0.71, 1.27]]) p.pane(x, up, 0.4, 0.9, on, true, { turn, tone: 0.2 });
    p.glow([0, 1.5, 0.5], 2.6, 0.34, 46);
  },
  shelter(p) {
    p.box([-1.7, 1.7], [0, 2.2], [1.5, 1.6], PLANKS, 0.4);
    for (const x of [-1.7, 1.6]) p.box([x, x + 0.1], [0, 2.2], [0, 1.6], PLANKS, 0.32);
    p.box([-1.95, 1.95], [2.2, 2.4], [-0.25, 1.8], PLAIN, 0.5);
    p.box([-1.4, 0.4], [0.42, 0.52], [1, 1.45], PLANKS, 0.5);
    p.pane(1, 0.8, 0.8, 1.2, 1.47, true, { tone: 0.3, kind: LAMP });
    p.box([-0.3, 0.3], [2.08, 2.16], [0.7, 0.9], LAMP, 1);
    p.glow([0, 1.9, 0.7], 2.6, 0.4, 50);
  },
  barn(p) {
    p.box([-4.7, 4.7], [0, 0.8], [0, 12], STONEWORK, 0.46);
    p.box([-4.66, 4.66], [0.8, 3.7], [0.04, 11.96], PLANKS, 0.42);
    // A roof with a bend in it.
    for (const s of [-1, 1]) {
      p.flat([[s * 5.5, 3.3, -0.5], [s * 5.5, 3.3, 12.5], [s * 3.7, 5.8, 12.5], [s * 3.7, 5.8, -0.5]], TILES, 0.26);
      p.flat([[s * 3.7, 5.8, -0.5], [s * 3.7, 5.8, 12.5], [0, 7.3, 12.5], [0, 7.3, -0.5]], TILES, 0.29);
    }
    for (const z of [0.05, 11.95]) {
      p.flat([[-4.66, 3.7, z], [4.66, 3.7, z], [3.65, 5.75, z], [-3.65, 5.75, z]], PLANKS, 0.38, [[-4.66, 3.7], [4.66, 3.7], [3.65, 5.75], [-3.65, 5.75]]);
      p.flat([[-3.65, 5.75, z], [3.65, 5.75, z], [0, 7.2, z], [0, 7.2, z]], PLANKS, 0.38, [[-3.65, 5.75], [3.65, 5.75], [0, 7.2], [0, 7.2]]);
    }
    p.pane(0, 0, 3.4, 3.2, 0.02, false, { kind: LAMP, tone: 0.66 });
    for (const s of [-1, 1]) {
      // The doors, left open a little.
      const [a, b] = [[s * 1.7, 0, -0.06], [s * 0.35, 0, -0.95]];
      p.flat([a, b, [b[0], 3.1, b[2]], [a[0], 3.1, a[2]]], PLANKS, 0.34);
      p.flat([[a[0], 0.25, a[2] - 0.05], [a[0], 0.5, a[2] - 0.05], [b[0], 2.95, b[2] - 0.05], [b[0], 2.7, b[2] - 0.05]], PLAIN, 0.6);
    }
    p.pane(0, 4.4, 1.2, 1.1, 0.03, false);
    p.glow([0, 1.7, -0.3], 3.8, 0.24, 60);
  },
  farmhouse(p) {
    p.box([-5, 5], [0, 4.9], [0, 6.4], STONEWORK, 0.46, 3);
    p.roof([-5, 5], [0, 6.4], 4.9, 2.7, { seed: 3, endTone: 0.44 });
    for (const x of [-4.4, 4.4]) chimney(p, x, 3.2, 6.4, 8.6);
    for (const [x, up, on] of [[-3.3, 3.1, 0], [0, 3.1, 1], [3.3, 3.1, 0], [-3.3, 1, 1], [3.3, 1, 1]]) p.pane(x, up, 1.4, 1.35, 0, Boolean(on));
    for (const [x, up, on] of [[-3, 3.1, 0], [2.6, 3.1, 1], [-2.4, 1, 0], [2.6, 1, 1]]) p.pane(x, up, 1.3, 1.3, 6.4, Boolean(on), { turn: 2 });
    for (const [turn, on] of [[-1, -5], [1, 5]]) p.pane(3.2, 3.1, 1.1, 1.2, on, turn > 0, { turn });
    door(p, 0, 0, 1.2, 2.25);
    p.box([-0.95, 0.95], [2.5, 2.6], [-0.7, 0], PLAIN, 0.5);
    p.box([-0.12, 0.12], [2.62, 2.9], [-0.25, -0.05], LAMP, 1);
    p.glow([0, 2.75, -0.2], 2.6, 0.4, 60);
  },
  gate(p) {
    for (const x of [-1.8, 1.85]) p.box([x - 0.1, x + 0.1], [0, 1.45], [-0.1, 0.1], PLAIN, 0.7);
    for (const up of [0.22, 0.52, 0.8, 1.08]) p.box([-1.7, 1.75], [up, up + 0.1], [-0.03, 0.03], PLAIN, 0.6);
    p.flat([[-1.7, 0.25, -0.05], [-1.5, 0.25, -0.05], [1.75, 1.16, -0.05], [1.55, 1.16, -0.05]], PLAIN, 0.5);
    for (const x of [2.6, 3.15]) {
      p.rod([x, 0, 0.1], [x, 0.72, 0.1], 0.21, PLAIN, 0.72, { sides: 9 });
      p.rod([x, 0.72, 0.1], [x, 0.92, 0.1], 0.21, PLAIN, 0.8, { sides: 9, tip: 0.12, ends: PLAIN });
    }
  },
  bales(p) {
    for (const [x, up, z] of [[-1.3, 0.78, 0], [0.35, 0.78, 0.1], [2.1, 0.78, -0.05], [-0.45, 2.1, 0.05]]) p.rod([x, up, z], [x, up, z + 1.25], 0.78, LOGS, 0.44, { sides: 14, ends: ENDS, endTone: 0.42 });
  },
  tractor(p) {
    p.box([-0.5, 1.8], [0.85, 1.6], [0.35, 1.05], PLAIN, 0.62);
    p.box([1.2, 1.32], [1.6, 2.4], [0.6, 0.72], PLAIN, 0.4);
    p.box([-1.6, -0.1], [2.55, 2.7], [0.05, 1.35], PLAIN, 0.6);
    for (const x of [-1.5, -0.3]) for (const z of [0.1, 1.2]) p.box([x, x + 0.1], [1, 2.6], [z, z + 0.1], PLAIN, 0.5);
    p.box([-1.5, -0.3], [1, 1.5], [0.25, 1.15], PLAIN, 0.46);
    for (const [x, r, zs] of [[-1, 0.95, [-0.15, 1.2]], [1.5, 0.55, [0, 1.15]]]) for (const z of zs) {
      p.rod([x, r, z], [x, r, z + 0.32], r, PLAIN, 0.07, { sides: 16, ends: PLAIN, endTone: 0.07 });
      p.rod([x, r, z - 0.02], [x, r, z + 0.34], r * 0.55, PLAIN, 0.5, { sides: 12, ends: PLAIN, endTone: 0.55 });
    }
  },
  slab: (p) => stone(p, 1.7, 0.7, 2.9, 5),
  stone: (p, n) => stone(p, 1.25, 0.75, 5.4 + speck(n, 4) * 0.8, n),
  lintel(p) {
    const { x, z, sin, cos } = p;
    for (const [at, seed] of [[-2.4, 2], [2.4, 6]]) {
      p.stand(...p.at([at, 0, 0]), Math.atan2(sin, cos));
      stone(p, 1, 0.75, 5.8, seed);
      Object.assign(p, { x, z });
    }
    p.box([-3.9, 3.9], [5.5, 6.9], [-0.75, 0.75], WEATHERED, 0.48, 4);
  },
  cairn(p) {
    for (let row = 0; row < 8; row += 1) {
      const r = 1.75 - row * 0.21;
      const many = Math.max(3, Math.round(r * 5));
      for (let k = 0; k < many; k += 1) {
        const turn = ((k + (row % 2) * 0.5) / many) * Math.PI * 2;
        const [x, z] = [Math.cos(turn) * r * 0.8, Math.sin(turn) * r * 0.8];
        const size = 0.3 + speck(k, row) * 0.12;
        p.box([x - size, x + size], [row * 0.36, row * 0.36 + 0.4], [z - size, z + size], PLAIN, 0.34 + speck(k, row + 9) * 0.3);
      }
    }
  },
  lookout(p) {
    for (const up of [0.62, 0.86]) p.box([-1.3, 0.9], [up, up + 0.14], [-0.03, 0.03], PLANKS, 0.62);
    p.box([-1.3, 0.9], [0.42, 0.5], [0.05, 0.55], PLANKS, 0.62);
    for (const x of [-1.2, 0.72]) p.box([x, x + 0.1], [0, 1], [0, 0.5], PLAIN, 0.26);
    p.rod([1.8, 0, 0.6], [1.8, 1.35, 0.6], 0.08, PLAIN, 0.42);
    p.rod([1.8, 1.42, 0.35], [1.8, 1.72, 1.25], 0.13, PLAIN, 0.66, { ends: PLAIN, endTone: 0.2, tip: 0.17 });
    lantern(p, -2.2, 0.2, 0.8);
  },
  lantern: (p) => lantern(p, 0, 0),
  watermill(p) {
    p.box([-3.7, 3.7], [-2, 6.1], [0, 9], STONEWORK, 0.44, 8);
    p.roof([-3.7, 3.7], [0, 9], 6.1, 3.2, { deep: true, ends: PLANKS, endTone: 0.38, over: 0.5, seed: 8 });
    for (const [x, up] of [[0, 7], [-1.6, 4], [1.6, 4], [2, 1.2]]) p.pane(x, up, 1.2, 1.25, 0, true);
    for (const z of [2.6, 6.2]) p.pane(z, 3.6, 1.1, 1.2, 3.7, z < 3, { turn: 1 });
    p.pane(0, 4, 1.2, 1.2, 9, true, { turn: 2 });
    door(p, -0.6, 0, 1.3, 2.4);
  },
  cabin(p) {
    p.box([-4, 4], [0, 0.28], [-1.6, 5.6], PLANKS, 0.5);
    p.box([-3.6, 3.6], [0.28, 2.9], [0, 5.4], LOGS, 0.46);
    p.roof([-3.6, 3.6], [-1.4, 5.4], 2.9, 2.5, { ends: LOGS, endTone: 0.4, over: 0.5, tone: 0.25 });
    chimney(p, 2.6, 2.6, 3.4, 6.5);
    p.pane(-1.8, 1, 1.6, 1.2, 0, true);
    p.pane(2.5, 1, 1, 1, 0, true);
    p.pane(2.6, 1, 1.1, 1.1, -3.6, true, { turn: -1 });
    door(p, 0.75, 0, 1.1, 2.2);
    for (const x of [-3.9, 0, 3.76]) p.box([x, x + 0.14], [0.28, 2.8], [-1.55, -1.4], PLAIN, 0.6);
    p.box([1.5, 1.68], [2.3, 2.55], [-0.2, -0.02], LAMP, 1);
    p.glow([1.6, 2.4, -0.2], 2.4, 0.34, 60);
    for (let k = 0; k < 8; k += 1) p.rod([-4.9 + (k % 4) * 0.34, 0.18 + (k > 3 ? 0.3 : 0), 0.4], [-4.9 + (k % 4) * 0.34, 0.18 + (k > 3 ? 0.3 : 0), 1.3], 0.16, PLAIN, 0.4, { sides: 7, ends: PLAIN, endTone: 0.64 });
  },
  gatepost(p, seed) {
    // One each side of the way in, with a lamp on top.
    p.box([-0.8, 0.8], [-0.4, 0.3], [-0.8, 0.8], STONEWORK, 0.4, seed);
    p.box([-0.55, 0.55], [0.3, 2.5], [-0.55, 0.55], STONEWORK, 0.5, seed);
    p.box([-0.7, 0.7], [2.5, 2.72], [-0.7, 0.7], WEATHERED, 0.6, seed);
    for (const x of [-0.22, 0.18]) for (const z of [-0.22, 0.18]) p.box([x, x + 0.04], [2.72, 3.34], [z, z + 0.04], PLAIN, 0.2);
    p.box([-0.17, 0.17], [2.76, 3.3], [-0.17, 0.17], LAMP, 0.95);
    for (const [a, b] of [[[-0.34, -0.34], [0.34, -0.34]], [[0.34, -0.34], [0.34, 0.34]], [[0.34, 0.34], [-0.34, 0.34]], [[-0.34, 0.34], [-0.34, -0.34]]]) p.flat([[a[0], 3.34, a[1]], [b[0], 3.34, b[1]], [0, 3.72, 0], [0, 3.72, 0]], PLAIN, 0.24);
    p.glow([0, 3.05, 0], 2.8, 0.45, 60);
  },
  stump(p, seed) {
    // Cut down not long ago, with the axe left in it.
    const ring = (up, r, n) => [Math.cos((n / 14) * Math.PI * 2) * r * (1 + (up < 0.2 ? 0.22 * Math.sin((n / 14) * Math.PI * 10 + seed) : 0)), up, Math.sin((n / 14) * Math.PI * 2) * r * (1 + (up < 0.2 ? 0.22 * Math.sin((n / 14) * Math.PI * 10 + seed) : 0))];
    for (let n = 0; n < 14; n += 1) {
      for (const [low, a, high, b] of [[-0.2, 0.92, 0.28, 0.64], [0.28, 0.64, 0.82, 0.55]]) p.flat([ring(low, a, n), ring(low, a, n + 1), ring(high, b, n + 1), ring(high, b, n)], LOGS, 0.3, [[n * 0.25, low], [(n + 1) * 0.25, low], [(n + 1) * 0.25, high], [n * 0.25, high]], seed);
      const [a, b] = [ring(0.82, 0.55, n), ring(0.82, 0.55, n + 1)];
      p.flat([[0, 0.84, 0], a, b, [0, 0.84, 0]], ENDS, 0.5, [[0, 0], [a[0] * 1.7, a[2] * 1.7], [b[0] * 1.7, b[2] * 1.7], [0, 0]]);
    }
    p.rod([0.05, 0.92, -0.05], [0.72, 1.5, -0.2], 0.028, PLAIN, 0.52, { sides: 6 });
    p.flat([[-0.16, 0.8, -0.03], [-0.02, 0.78, 0], [0.12, 1.02, -0.06], [-0.02, 1.06, -0.09]], PLAIN, 0.82);
  },
  hide(p) {
    // Somewhere to sit very quietly and watch for deer.
    for (const [x, z] of [[-1.15, 0], [1.15, 0], [-1.15, 2], [1.15, 2]]) p.rod([x * 1.18, -0.3, z + (z ? 0.15 : -0.15)], [x, 3.55, z], 0.085, PLAIN, 0.42, { sides: 7 });
    for (const z of [0, 2]) for (const turn of [-1, 1]) p.rod([1.2 * turn, 1, z], [-1.15 * turn, 2.9, z], 0.045, PLAIN, 0.38, { sides: 5 });
    p.box([-1.35, 1.35], [3.5, 3.66], [-0.2, 2.2], PLANKS, 0.46);
    for (const [low, high] of [[3.66, 4.5], [5.1, 5.55]]) p.box([-1.25, 1.25], [low, high], [-0.1, 2.1], PLANKS, 0.42);
    for (const x of [-1.25, 1.17]) for (const z of [-0.1, 2.02]) p.box([x, x + 0.08], [4.5, 5.1], [z, z + 0.08], PLANKS, 0.42);
    p.box([-1.15, 1.15], [4.5, 5.1], [1.2, 1.25], PLAIN, 0.02);
    p.flat([[-1.55, 5.95, -0.5], [1.55, 5.95, -0.5], [1.55, 5.45, 2.5], [-1.55, 5.45, 2.5]], TILES, 0.26);
    for (const x of [-0.34, 0.34]) p.rod([x, 0, -0.95], [x, 3.7, -0.15], 0.045, PLAIN, 0.5, { sides: 5 });
    for (let k = 0; k < 8; k += 1) { const t = (k + 0.7) / 8.4; p.rod([-0.34, t * 3.7, -0.95 + t * 0.8], [0.34, t * 3.7, -0.95 + t * 0.8], 0.032, PLAIN, 0.56, { sides: 5 }); }
  },
  hollow(p) {
    // The tree itself is one of the woods' own. This is the way in, and how dark it is inside.
    const edge = [[-0.5, 0], [-0.46, 0.7], [-0.3, 1.35], [-0.04, 1.8], [0.24, 1.42], [0.42, 0.8], [0.5, 0]];
    const on = (x, r) => -Math.sqrt(Math.max(0, r * r - x * x));
    for (let n = 0; n < edge.length - 1; n += 1) {
      const [[a, b], [c, d]] = [edge[n], edge[n + 1]];
      p.flat([[a, 0, on(a, 1.16)], [c, 0, on(c, 1.16)], [c, d, on(c, 1.06)], [a, b, on(a, 1.06)]], PLAIN, 0.004);
      const out = (x, y, by) => [x * (1 + by), y + by * 0.35, on(x, 1.13 - y * 0.05) - by * 0.3];
      p.flat([out(a, b, 0), out(c, d, 0), out(c, d, 0.24), out(a, b, 0.24)], LOGS, 0.3);
    }
  },
  mushrooms(p, seed) {
    // A ring of them.
    for (let k = 0; k < 15; k += 1) {
      const turn = (k / 15) * Math.PI * 2;
      const [x, z, tall, r] = [Math.cos(turn) * (1.1 + speck(k, seed) * 0.25), Math.sin(turn) * (1.1 + speck(k, seed + 1) * 0.25), 0.16 + speck(k, 4) * 0.2, 0.09 + speck(k, 5) * 0.09];
      p.rod([x, 0, z], [x + 0.02, tall, z], r * 0.24, PLAIN, 0.72, { sides: 6 });
      for (const [low, a, high, b, tone] of [[tall - 0.02, r, tall + r * 0.4, r * 0.8, 0.86], [tall + r * 0.4, r * 0.8, tall + r * 0.72, 0.01, 0.98]]) p.rod([x, low, z], [x, high, z], a, PLAIN, tone, { sides: 9, tip: b });
    }
  },
  tent(p) {
    // Somebody's up late, with a light inside and a fire going.
    const [ridge, half, long] = [1.75, 1.35, 2.7];
    for (const side of [-1, 1]) p.flat([[side * half, 0, 0], [side * half, 0, long], [0, ridge, long], [0, ridge, 0]], PLAIN, 0.6);
    p.flat([[-half, 0, long], [half, 0, long], [0, ridge, long], [0, ridge, long]], PLAIN, 0.5);
    for (const side of [-1, 1]) p.flat([[side * half, 0, 0], [side * 0.34, 0, 0], [0, ridge, 0], [0, ridge, 0]], LAMP, 0.42);
    p.flat([[-0.34, 0, 0.5], [0.34, 0, 0.5], [0, 1.4, 0.5], [0, 1.4, 0.5]], LAMP, 0.85);
    for (const z of [0, long]) p.rod([0, 0, z], [0, ridge + 0.12, z], 0.025, PLAIN, 0.5, { sides: 5 });
    for (const [z, way] of [[0, -1], [long, 1]]) for (const x of [-1, 1]) p.rod([0, ridge, z], [x * 0.9, 0, z + way * 1.1], 0.008, PLAIN, 0.5, { sides: 3 });
    for (let k = 0; k < 9; k += 1) { const turn = (k / 9) * Math.PI * 2; const [x, z] = [-3 + Math.cos(turn) * 0.5, -0.6 + Math.sin(turn) * 0.5]; p.box([x - 0.12, x + 0.12], [0, 0.17], [z - 0.12, z + 0.12], WEATHERED, 0.45, k); }
    for (let k = 0; k < 5; k += 1) { const turn = (k / 5) * Math.PI * 2; p.rod([-3 + Math.cos(turn) * 0.38, 0.06, -0.6 + Math.sin(turn) * 0.38], [-3, 0.42, -0.6], 0.045, PLAIN, 0.12, { sides: 5 }); }
    for (const [turn, tall] of [[0.3, 0.8], [1.35, 0.95], [2.4, 0.7]]) { const [c, s] = [Math.cos(turn) * 0.2, Math.sin(turn) * 0.2]; p.flat([[-3 - c, 0.16, -0.6 - s], [-3 + c, 0.16, -0.6 + s], [-3, tall, -0.6], [-3, tall, -0.6]], LAMP, 0.98); }
    p.glow([-3, 0.6, -0.6], 3.4, 0.5, 100);
    p.glow([0, 0.9, 0], 2.4, 0.25, 70);
    p.rod([-4.9, 0.2, 0.2], [-3.9, 0.2, 1.1], 0.2, LOGS, 0.34, { sides: 8, ends: ENDS, endTone: 0.5 });
  },
  fox(p, seed) {
    // Sitting, with its tail round its feet, waiting for you to go.
    const turn = seed % 2 ? 1 : -1;
    const round = (from, to, r, tip, tone) => p.rod(from, to, r, PLAIN, tone, { sides: 9, tip });
    round([0.14 * turn, 0.02, 0], [0.1 * turn, 0.24, 0], 0.15, 0.15, 0.46);
    round([0.1 * turn, 0.24, 0], [-0.04 * turn, 0.52, 0], 0.15, 0.08, 0.5);
    round([-0.1 * turn, 0, -0.05], [-0.06 * turn, 0.36, -0.03], 0.025, 0.04, 0.16);
    round([-0.12 * turn, 0, 0.05], [-0.06 * turn, 0.36, 0.03], 0.025, 0.04, 0.16);
    p.flat([[-0.13 * turn, 0.22, -0.045], [-0.13 * turn, 0.22, 0.045], [-0.11 * turn, 0.5, 0.05], [-0.11 * turn, 0.5, -0.05]], PLAIN, 0.9);
    round([0.02 * turn, 0.58, 0], [-0.1 * turn, 0.57, -0.02], 0.085, 0.07, 0.54);
    round([-0.1 * turn, 0.57, -0.02], [-0.24 * turn, 0.53, -0.05], 0.06, 0.014, 0.62);
    for (const z of [-0.055, 0.055]) p.flat([[0, 0.64, z - 0.035], [0, 0.64, z + 0.035], [0.01 * turn, 0.77, z], [0.01 * turn, 0.77, z]], PLAIN, 0.3);
    round([0.24 * turn, 0.06, 0.05], [0.18 * turn, 0.07, -0.2], 0.07, 0.09, 0.44);
    round([0.18 * turn, 0.07, -0.2], [-0.08 * turn, 0.06, -0.24], 0.09, 0.02, 0.88);
  },
  logs(p) {
    for (const [row, count] of [[0, 5], [1, 4], [2, 3]]) for (let k = 0; k < count; k += 1) {
      const [x, up, r] = [(k - (count - 1) / 2) * 0.88, 0.42 + row * 0.73, 0.38 + speck(k, row) * 0.07];
      p.rod([x, up, 0], [x, up, 5.5 + speck(k, row + 3) * 0.6], r, LOGS, 0.28, { sides: 9, ends: ENDS, endTone: 0.52 });
    }
    for (const x of [-2.4, 2.3]) for (const z of [0.6, 4.6]) p.box([x - 0.07, x + 0.07], [0, 1.7], [z, z + 0.14], PLAIN, 0.5);
  },
  signpost(p) {
    p.box([-0.07, 0.07], [0, 2.8], [-0.07, 0.07], PLAIN, 0.48);
    for (const [turn, up] of [[1, 2.35], [-1, 1.9]]) {
      p.box([Math.min(0, turn * 1.35), Math.max(0, turn * 1.35)], [up, up + 0.32], [-0.1, -0.05], PLAIN, 0.8);
      p.flat([[turn * 1.35, up, -0.075], [turn * 1.35, up, -0.075], [turn * 1.62, up + 0.16, -0.075], [turn * 1.35, up + 0.32, -0.075]], PLAIN, 0.8);
      for (let k = 0; k < 4; k += 1) p.box([Math.min(turn * (0.3 + k * 0.24), turn * (0.43 + k * 0.24)), Math.max(turn * (0.3 + k * 0.24), turn * (0.43 + k * 0.24))], [up + 0.09, up + 0.23], [-0.12, -0.1], PLAIN, 0.06);
    }
  },
  chapel(p) {
    p.box([-0.6, 9.6], [0, 3.8], [0, 6], STONEWORK, 0.42, 1);
    p.roof([-0.6, 9.6], [0, 6], 3.8, 3.4, { tone: 0.2, endTone: 0.42, seed: 1 });
    p.box([-3.6, -0.2], [0, 8.4], [1.2, 4.6], STONEWORK, 0.5, 2);
    const tip = [-1.9, 14, 2.9];
    const foot = [[-3.9, 8.4, 0.9], [0.1, 8.4, 0.9], [0.1, 8.4, 4.9], [-3.9, 8.4, 4.9]];
    foot.forEach((corner, i) => p.flat([corner, foot[(i + 1) % 4], tip, tip], TILES, 0.22, [[0, 0], [4, 0], [2, 5.6], [2, 5.6]]));
    p.box([-1.96, -1.84], [13.9, 15.4], [2.84, 2.96], PLAIN, 0.42);
    p.box([-2.3, -1.5], [14.9, 15.03], [2.84, 2.96], PLAIN, 0.42);
    for (const [turn, on] of [[0, 0], [2, 6]]) for (const x of [1.6, 4, 6.4, 8.4]) {
      p.pane(x, 0.95, 0.85, 1.9, on, true, { turn });
      const [z, s] = [turn ? on + 0.03 : on - 0.03, 0.42];
      p.flat([[x - s, 2.85, z], [x + s, 2.85, z], [x, 3.4, z], [x, 3.4, z]], LAMP, 0.8);
    }
    p.pane(-1.9, 6.2, 1.2, 1.5, 1.2, false);
    door(p, -1.9, 1.2, 1.5, 2.5);
    p.box([-2, -1.8], [2.9, 3.15], [1, 1.15], LAMP, 1);
    p.glow([-1.9, 3, 1], 1.9, 0.4, 50);
    p.glow([4.5, 2, -0.3], 5, 0.12, 80);
    for (const [x, tall, z] of [[-7.4, 0.9, 1], [-5, 1.1, -1], [2.6, 0.8, -2], [5.2, 1.05, -1.6], [7.6, 0.85, -2.2], [11.6, 1, 1]]) p.box([x, x + 0.6], [-0.2, tall], [z, z + 0.14], WEATHERED, 0.56, x + 9);
  },
};
/** What only a road by the sea has, stood at the height of the water. */
const AT_SEA = {
  rocks(p, n) {
    for (let k = 0; k < 5; k += 1) crag(p, [(speck(n + k, 5) - 0.5) * 11, (speck(n + k, 6) - 0.5) * 9], 1.5 + speck(n + k, 7) * 2, 0.7 + speck(n + k, 8) * 3.2, n + k, { sides: 8, rows: 4, top: 0.4 });
  },
  stack(p, n) {
    const tall = 15 + speck(n, 5) * 7;
    crag(p, [0, 0], 5, tall, n, { lean: (speck(n, 6) - 0.5) * 0.12, top: 0.62, sides: 13, rows: 9 });
    crag(p, [6.5, 2.5], 2.7, tall * 0.4, n + 3, { sides: 9, rows: 5 });
    crag(p, [-6, -3], 2, 2.2, n + 5, { sides: 8, rows: 3 });
  },
};
/** The lighthouse, with the keeper's cottage beside it. How high its lamp is. */
export function lighthouse(p) {
  const sides = 20;
  const ring = (up, r) => Array.from({ length: sides + 1 }, (_, k) => [Math.cos((k / sides) * Math.PI * 2) * r, up, Math.sin((k / sides) * Math.PI * 2) * r]);
  const wide = (up) => 3.05 - up * 0.062 + Math.max(0, 1.6 - up) ** 2 * 0.16;
  const levels = [-1.5, 0, 0.8, 1.6, 6, 10.5, 15, 19.6];
  for (let n = 0; n < levels.length - 1; n += 1) {
    const [low, high] = [ring(levels[n], wide(Math.max(0, levels[n]))), ring(levels[n + 1], wide(levels[n + 1]))];
    for (let k = 0; k < sides; k += 1) p.flat([low[k], low[k + 1], high[k + 1], high[k]], n < 3 ? STONEWORK : PLAIN, n < 3 ? 0.5 : n === 4 ? 0.34 : 0.92);
  }
  const drum = (from, to, r, tip, kind, tone, seed = 0) => p.rod([0, from, 0], [0, to, 0], r, kind, tone, { sides, tip, ends: PLAIN, endTone: tone * 0.8, seed });
  drum(19.4, 19.8, 2.1, 2.75, PLAIN, 0.7);
  drum(19.8, 20.05, 2.75, 2.75, PLAIN, 0.85);
  for (let k = 0; k < sides; k += 1) {
    const [a, b] = [k, k + 1].map((n) => (n / sides) * Math.PI * 2);
    const [c, d] = [[Math.cos(a) * 2.65, Math.sin(a) * 2.65], [Math.cos(b) * 2.65, Math.sin(b) * 2.65]];
    p.box([c[0] - 0.04, c[0] + 0.04], [20.05, 21.1], [c[1] - 0.04, c[1] + 0.04], PLAIN, 0.6);
    for (const up of [20.55, 21.06]) p.flat([[c[0], up, c[1]], [d[0], up, d[1]], [d[0], up + 0.07, d[1]], [c[0], up + 0.07, c[1]]], PLAIN, 0.75);
  }
  drum(20.05, 20.9, 1.4, 1.4, PLAIN, 0.8);
  drum(20.9, 23, 1.32, 1.32, LAMP, 0.74, LANTERN);
  for (let k = 0; k < 10; k += 1) { const turn = (k / 10) * Math.PI * 2; const [x, z] = [Math.cos(turn) * 1.36, Math.sin(turn) * 1.36]; p.box([x - 0.05, x + 0.05], [20.9, 23], [z - 0.05, z + 0.05], PLAIN, 0.2); }
  drum(23, 24.3, 1.7, 0.25, PLAIN, 0.3);
  drum(24.3, 25.4, 0.06, 0.03, PLAIN, 0.5);
  for (const [up, turn] of [[4, 0], [8.4, 1], [12.6, -1], [16.6, 0], [6, -1], [14.4, 1]]) p.pane(0, up, 0.7, 1.15, turn * (wide(up) + 0.02) || -wide(up) - 0.02, up === 8.4 || up === 6, { turn });
  p.pane(0, 0, 1.3, 2.4, -wide(0) - 0.05, false, { kind: PLANKS, tone: 0.2, whole: false });
  // The cottage.
  p.box([4, 12], [-2, 3], [-0.5, 5], PLAIN, 0.84);
  p.roof([4, 12], [-0.5, 5], 3, 2.2, { tone: 0.2, ends: PLAIN, endTone: 0.8 });
  for (const x of [4.7, 11.3]) chimney(p, x, 2.2, 4.4, 6);
  for (const [turn, on] of [[0, -0.5], [2, 5]]) for (const [x, lit] of [[5.6, 1], [10.3, turn === 2 ? 1 : 0]]) p.pane(x, 1, 1.2, 1.2, on, Boolean(lit), { turn });
  door(p, 8, -0.5, 1, 2.1);
  p.box([12, 14.6], [-2, 2], [1, 4.4], PLAIN, 0.7);
  p.roof([12, 14.6], [1, 4.4], 2, 1.2, { tone: 0.2, ends: PLAIN, endTone: 0.7 });
  return 22;
}
/** The harbour: its wall, the pier, the boats tied up at it and what's been left lying about. `by` stands something on the road's own map. */
function harbour(p, road, land, lights) {
  const { shore } = land;
  const out = EDGE + shore.quay;
  const spots = [];
  for (let i = 0; i < road.count; i += 1) if (shore.isHarbour(i) && shore.isHarbour((i + 1) % road.count)) spots.push(i);
  for (const i of spots) {
    const [a, b] = [land.placeAt(i * SEG, out), land.placeAt((i + 1) * SEG, out)];
    p.stand(a.x, a.y, a.z, Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2);
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const [low, high] = [SEA - a.y - 4, 0.14];
    // Seen from the water, and along the top of it.
    for (const on of [-0.6, 1.1]) p.flat([[-0.05, low, on], [long + 0.05, low, on], [long + 0.05, high + b.y - a.y, on], [-0.05, high, on]], STONEWORK, 0.5, null, i);
    p.flat([[-0.05, high, -0.6], [long + 0.05, high + b.y - a.y, -0.6], [long + 0.05, high + b.y - a.y, 1.1], [-0.05, high, 1.1]], STONEWORK, 0.64, null, i);
    if (i % 4 === 0) { p.rod([1, high, 0.4], [1, high + 0.5, 0.4], 0.17, PLAIN, 0.3, { sides: 8, ends: PLAIN }); p.rod([1, high + 0.5, 0.4], [1, high + 0.62, 0.4], 0.26, PLAIN, 0.36, { sides: 8, ends: PLAIN }); }
    if (i % 12 === 5) { p.stand(...p.at([0, high, -1.6]), Math.atan2(p.sin, p.cos)); lantern(p, 0, 0); lights.push([...p.at([0, 3.4, 0]), 0.7]); }
  }
  /** Stands whatever's next at a place along the quay, looking out over the water. */
  const quay = (metres, on, up = null) => { const { x, y, z, h } = land.placeAt(metres, out + on); return p.stand(x, up ?? y + 0.14, z, h + Math.PI / 2); };
  // The pier goes out from the middle of it.
  const deck = quay(96, 1).y;
  const long = 58;
  p.box([-1.7, 1.7], [-0.28, 0], [0, long], PLANKS, 0.5);
  p.box([-3.4, 3.4], [-0.28, 0.02], [long - 5, long], PLANKS, 0.52);
  for (let on = 4; on <= long; on += 6) for (const x of on > long - 5 ? [-3.1, 3.1] : [-1.5, 1.5]) p.rod([x, SEA - deck - 7, on], [x, 0.75, on], 0.17, PLAIN, 0.27, { sides: 7, ends: PLAIN, endTone: 0.4 });
  for (const x of [-1.6, 1.6]) for (const up of [0.62]) p.box([x - 0.03, x + 0.03], [up, up + 0.07], [2, long - 5], PLAIN, 0.4);
  for (const [x, on] of [[1.3, 20], [-1.3, 38], [0, long - 1]]) { lantern(p, x, on); lights.push([...p.at([x, 3.4, on]), 0.7]); }
  for (const [x, on, s] of [[-2.6, long - 3.8, 0.9], [2.4, long - 2.4, 1], [2.5, long - 3.9, 0.7]]) p.box([x - s / 2, x + s / 2], [0.02, 0.02 + s * 0.7], [on - s / 2, on + s / 2], PLANKS, 0.4);
  // Boats at their moorings.
  for (const [metres, on, s, n, turned] of [[88, 20, 1.15, 1, 1], [104, 33, 1, 2, 0], [87, 46, 1.25, 3, 1], [60, 5, 1.05, 4, 0.5], [142, 4.6, 1.1, 5, 0.5], [30, 30, 1, 6, 0.8], [150, 44, 1.2, 7, 0.2], [174, 20, 0.95, 8, 1.1], [3540, 26, 1.1, 9, 0.9], [3480, 9, 1, 10, 0.5]]) {
    quay(metres, on, SEA - 0.4);
    p.stand(p.x, p.y, p.z, Math.atan2(p.sin, p.cos) + (turned * Math.PI));
    boat(p, [0, 0, 0], s, n, AFLOAT, n % 3 !== 0);
  }
  // Pots, crates and a net hung up to dry.
  for (const [metres, n] of [[46, 1], [118, 2], [128, 3], [158, 4], [3510, 5], [3568, 6]]) {
    quay(metres, -2.6);
    for (let k = 0; k < 5; k += 1) { const [x, up] = [(k % 3) * 0.85, k > 2 ? 0.5 : 0]; p.box([x + (up ? 0.4 : 0), x + 0.74 + (up ? 0.4 : 0)], [up, up + 0.46], [0, 0.6], n % 2 ? PLANKS : PLAIN, 0.3 + speck(n, k) * 0.2); }
  }
}
export const SOLID_KINDS = Object.freeze(Object.keys(BUILT));

/** One of the last houses: twelve metres of it along the road, with its door in the middle. */
export function house(p, number, lit) {
  const { deep, tall, roof } = HOUSE;
  const tone = 0.46 + speck(number, 3) * 0.2;
  const on = (k) => speck(number, k + 60) < lit;
  p.box([-6, 6], [-0.4, tall], [0, deep], STONEWORK, tone, number);
  p.roof([-6, 6], [0, deep], tall, roof, { tone: 0.2 + speck(number, 8) * 0.1, endTone: tone * 0.95, seed: number });
  for (const x of [-5.4, ...(number % 2 ? [5.4] : [])]) chimney(p, x, deep / 2, tall + roof - 0.9, tall + roof + 1);
  door(p, 0, 0, 1.1, 2.2);
  p.box([-0.18, 0.18], [2.45, 2.75], [-0.16, -0.02], LAMP, 1);
  p.glow([0, 2.5, -0.2], 2.1, 0.3, 40);
  for (const [x, k] of [[-4, 0], [4, 1]]) {
    p.pane(x, 1.1, 1.6, 1.35, 0, on(k));
    p.box([x - 0.95, x + 0.95], [0.7, 0.95], [-0.32, -0.02], PLAIN, 0.2);
  }
  for (const [x, k] of [[-3.4, 2], [2.6, 0]]) p.pane(x, 1.1, 1.3, 1.2, deep, on(k + 5), { turn: 2 });
  for (const turn of [-1, 1]) {
    p.pane(deep / 2, 3, 1.1, 1.15, turn * 6, on(2), { turn });
    if (turn < 0) p.pane(deep / 2, 0.95, 1.4, 1.2, -6, on(0), { turn });
  }
}

/** A church you'd see from across the valley, and a house with its windows lit or not. */
export function church(p) {
  p.box([-6, 9], [0, 6], [0, 8], STONEWORK, 0.5);
  p.roof([-6, 9], [0, 8], 6, 4.6, { tone: 0.24 });
  p.box([-11, -6], [0, 14], [1.5, 6.5], STONEWORK, 0.56);
  const tip = [-8.5, 27, 4];
  const foot = [[-11.3, 14, 1.2], [-5.7, 14, 1.2], [-5.7, 14, 6.8], [-11.3, 14, 6.8]];
  foot.forEach((corner, i) => p.flat([corner, foot[(i + 1) % 4], tip, tip], TILES, 0.24));
  for (const [turn, on] of [[0, 0], [2, 8]]) for (const at of [-4, 0, 4, 7]) p.pane(at, 1.6, 1.6, 3.2, on, true, { turn });
}
export function home(p, wide, n, lit) {
  p.box([0, wide], [0, 5], [0, 7], PLAIN, 0.5);
  p.roof([0, wide], [0, 7], 5, 3.4, { tone: 0.22, ends: PLAIN, endTone: 0.48 });
  for (const [turn, on] of [[0, 0], [2, 7]]) for (const at of [0.22, 0.72]) if (speck(n * 37 + 5, at * 1000 + turn) < lit * 0.9 + 0.08) p.pane(wide * at, 1.5, 1.7, 1.8, on, true, { turn });
}

const flatOf = ({ x, z }) => [x, z];
/** Everything along the road that never moves: { pile, lights, studs, wires, posts, wheels }. `lit` is how many are still up. */
export function standingOn(road, lit) {
  const steps = standingSteps(road, lit);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
/** The same a little at a time, for something else to be got on with between. */
export function* standingSteps(road, lit) {
  const land = landOf(road);
  const p = new Pile();
  const [lights, studs, wires, posts, wheels, smoke] = [[], [], [], [], [], []];
  /** Stands whatever comes next `m` metres from the middle, with its back to the fields. */
  const by = (metres, across, up = null) => {
    const { x, y, z, h } = land.placeAt(metres, across);
    const ground = Math.abs(across) > land.edgeOf(across > 0 ? 1 : 0, Math.floor(metres / SEG)) ? land.groundAt(x, z).y : y;
    return p.stand(x, up === null ? ground : y + up, z, h + (Math.sign(across) * Math.PI) / 2);
  };
  const isTar = (i) => (road.laid?.[i] ?? "tar") === "tar"; // nobody puts reflecting studs in gravel
  const town = hasStreets(road);
  const lined = town || (land.made && road.beside.includes("street")); // with a street on it somewhere
  for (const [i, all] of Object.entries(road.landmarks)) for (const { kind, out } of all) {
    if (!BUILT[kind]) continue;
    const paved = pavedAt(road, Number(i));
    by(i * SEG, paved && kind === "phone" ? Math.sign(out) * (BOOTH - 0.45) : spreadOut(out), paved && (town || Math.abs(spreadOut(out)) < 25) ? 0 : null);
    BUILT[kind](p, Number(i));
    if (kind === "watermill") wheels.push({ x: p.at([-4.3, 2.1, 4])[0], y: p.y + 1.3, z: p.at([-4.3, 2.1, 4])[2], h: Math.atan2(p.sin, p.cos) });
    if (kind === "cabin") smoke.push(p.at([2.6, 6.8, 2.6]));
    if (kind === "lantern" || kind === "lookout" || kind === "phone" || kind === "shelter") lights.push([...p.at([kind === "lookout" ? -2.2 : 0, 2.8, 0]), 0.75]);
    if (["chapel", "farmhouse", "cabin", "barn"].includes(kind)) lights.push([...p.at([kind === "chapel" ? -1.9 : 0, 2.6, -1]), 0.5]);
    if (kind === "gatepost") lights.push([...p.at([0, 3, 0]), 0.55]);
    if (kind === "tent") lights.push([...p.at([-3, 0.8, -0.6]), 0.9, 1]); // and a fire's never still
    if (kind === "fox") for (const x of [-0.035, 0.035]) studs.push([...p.at([0, 0.6, -0.14]), 10 + x]);
    if (kind === "hollow") for (const x of [-0.08, 0.08]) studs.push([...p.at([0, 1, -1.24]), 30 + x]);
  }
  let streets = null;
  if (lined) {
    const made = { PLAIN, STONEWORK, TILES, PLANKS, LAMP };
    furnish(p, road, land, lights, wires);
    yield;
    if (land.canal) canalOn(p, land.canal, made, lights, lampPost, AFLOAT);
    yield;
    streets = streetsOf(road, land, lights);
    yield;
    yield* roofsOn(p, streets, made, lit);
  }
  yield;
  const { shore } = land;
  const beacon = shore?.light ? { x: shore.light.x, z: shore.light.z, y: 0 } : null;
  if (shore) {
    for (const { x, z, kind, n } of shore.feet) AT_SEA[kind](p.stand(x, SEA, z, speck(n, 12) * 6), n);
    if (beacon) {
      const ground = land.groundAt(beacon.x, beacon.z).y;
      const [ax, az] = shore.light.from;
      beacon.y = ground + lighthouse(p.stand(beacon.x, ground - 0.2, beacon.z, Math.atan2(beacon.x - ax, beacon.z - az)));
      lights.push([...p.at([8, 2.4, -1.2]), 0.5]);
    }
    if (!land.made) harbour(p, road, land, lights);
    for (const [i, all] of Object.entries(road.landmarks)) for (const { kind, out } of all) if (kind === "boat") {
      // Two pulled up out of the water, on trestles.
      by(i * SEG, spreadOut(out) + Math.sign(out) * 1.5);
      boat(p, [0, 0.7, 0], 1.05, Number(i), 0, false);
      for (const x of [-1.8, 1.4]) { p.box([x - 0.1, x + 0.1], [0, 0.72], [-0.9, 0.9], PLAIN, 0.3); for (const z of [-0.8, 0.72]) p.box([x - 0.08, x + 0.08], [0, 1.3], [z, z + 0.1], PLAIN, 0.34); }
    }
  }
  let pole = null;
  const strung = (tops) => tops.forEach((to, n) => {
    const from = pole[n];
    for (let k = 0; k < 12; k += 1) wires.push(...[k, k + 1].flatMap((step) => from.map((part, axis) => part + ((to[axis] - part) * step) / 12 - (axis === 1 ? Math.sin((step / 12) * Math.PI) * 0.85 : 0))));
  });
  let firstPole = null;
  for (let i = 0; i < road.count; i += 1) {
    if (i % 24 === 0) yield;
    const kind = road.beside[i];
    if (kind === "houses") for (const side of [-1, 1]) {
      const plot = stretchAs(road, i);
      if ((plot + (side > 0 ? 7 : 3)) % 9 !== 1 || road.beside[(i + 2) % road.count] !== "houses" || road.beside[(i + road.count - 1) % road.count] !== "houses") continue;
      by(i * SEG + 2, spreadOut(side * HOUSE.near));
      house(p, Math.floor(plot / 9) * 2 + (side > 0 ? 1 : 0), lit);
    }
    for (const side of [-1, 1]) {
      const which = side > 0 ? 1 : 0;
      if (road.lamps[i] === which + 1 && !pavedAt(road, i)) {
        by(i * SEG, side * (7.3 + (road.wide?.[which][i] ?? 0)), 0);
        p.box([-0.12, 0.12], [0, 0.9], [-0.12, 0.12], PLAIN, 0.3);
        p.rod([0, 0.9, 0], [0, 5.6, 0], 0.07, PLAIN, 0.36, { sides: 7, tip: 0.05 });
        p.box([-0.05, 0.05], [5.5, 5.6], [-1.4, 0], PLAIN, 0.36);
        p.box([-0.18, 0.18], [5.5, 5.64], [-1.7, -1], PLAIN, 0.3);
        p.box([-0.14, 0.14], [5.38, 5.5], [-1.64, -1.06], LAMP, 1.15);
        p.glow([0, 5.4, -1.35], 2.6, 0.62);
        lights.push([...p.at([0, 5.4, -1.35]), 1]);
      }
      const marker = markerAt(road, i, side);
      const edge = land.edgeOf(which, i);
      if (marker === "board") {
        by(i * SEG, side * (edge - 0.35), 0);
        p.box([-0.06, 0.06], [0, 1.1], [0.02, 0.1], PLAIN, 0.3);
        p.flat([[-1.15, 1, 0], [1.15, 1, 0], [1.15, 2.2, 0], [-1.15, 2.2, 0]], BOARD, 0.75, [[0, 0], [1, 0], [1, 1], [0, 1]], -side);
      } else if (marker) posts.push({ id: postOf(road, i, side), i, side, across: side * (edge - 0.35) });
      if (Math.abs(road.bend[i]) > 1 / 170 && isTar(i)) {
        const { x, y, z } = land.placeAt(i * SEG, side * 5.78);
        studs.push([x, y + 0.05, z, 0]);
      }
    }
    if (i % 2 === 0 && isTar(i)) {
      const { x, y, z } = land.placeAt(i * SEG);
      studs.push([x, y + 0.03, z, 1]);
    }
    if (i % 10 !== 3) continue;
    // Telegraph poles, on the left, with the wire hanging between them.
    if (pavedAt(road, i) || (land.made && (land.made.overhead(...flatOf(land.placeAt(i * SEG, -12)), 8) || road.under[i] || road.near[0][i] < 34 || road.sea[0][i])) || road.land[0][i] <= -0.35 || kind === "bridge" || kind === "wood" || kind === "field") { pole = null; continue; }
    by(i * SEG, -(land.edgeOf(0, i) + 1.2 + land.banks[0][i] * 0.4));
    p.rod([0, 0, 0], [0, 6.6, 0], 0.11, PLAIN, 0.26, { sides: 7, tip: 0.08 });
    p.box([-0.05, 0.05], [6.1, 6.2], [-0.7, 0.7], PLAIN, 0.28);
    const top = [-0.62, 0.62].map((on) => p.at([0, 6.24, on]));
    if (pole) strung(top);
    pole = top;
    firstPole ??= top;
  }
  if (road.endless) strung(firstPole.map(([x, y, z]) => [x, y, z + road.length])); // and on to the next stretch
  // Farms, houses and the church, down in the valley.
  for (const { x, z, kind, n } of land.homes) {
    const ground = land.groundAt(x, z);
    if (ground.shore < 14 || ground.out < 24) continue;
    p.stand(x, ground.y - 0.3, z, speck(n, 77) * Math.PI * 2);
    if (kind === "church") {
      church(p);
      continue;
    }
    home(p, kind === "farm" ? 15 : 9 + speck(n, 5) * 3, n, lit);
    if (kind !== "farm") continue;
    p.box([18, 30], [0, 6], [0, 9], PLANKS, 0.4);
    p.roof([18, 30], [0, 9], 6, 4, { tone: 0.2, ends: PLANKS, endTone: 0.38 });
  }
  const standing = { land, pile: p, lights, studs, wires, posts, wheels, smoke, beacon, streets };
  return road.endless ? buildOn(road, standing) : standing;
}
/** The posts along the edge: the ones that have been knocked down lie where they fell. */
export function postsOn(land, posts, fallen) {
  const p = new Pile();
  for (const { id, i, across } of posts) {
    const { x, y, z, h } = land.placeAt(i * SEG, across);
    p.stand(x, y, z, h + (Math.sign(across) * Math.PI) / 2);
    if (fallen.includes(id)) { p.box([-0.5, 0.5], [0, 0.18], [-0.1, 0.1], PLAIN, 0.8); continue; }
    p.box([-0.1, 0.1], [0, 1.05], [-0.06, 0.06], PLAIN, 0.95);
    p.box([-0.105, 0.105], [0.6, 0.86], [-0.065, 0.065], PLAIN, 0.06);
    for (const on of [-0.07, 0.07]) p.flat([[-0.06, 0.64, on], [0.06, 0.64, on], [0.06, 0.82, on], [-0.06, 0.82, on]], PLAIN, 1.8);
  }
  return p;
}
/** The mill's wheel, about its own middle. */
export function wheelPile() {
  const p = new Pile();
  for (let k = 0; k < 12; k += 1) {
    const [a, b] = [(k * Math.PI) / 6, ((k + 1) * Math.PI) / 6];
    const at = (turn, r, x) => [x, Math.cos(turn) * r, Math.sin(turn) * r];
    for (const x of [-0.55, 0.55]) {
      p.flat([at(a, 2.6, x), at(b, 2.6, x), at(b, 2.2, x), at(a, 2.2, x)], PLANKS, 0.62);
      p.flat([at(a - 0.05, 2.3, x), at(a + 0.05, 2.3, x), at(a + 0.4, 0.2, x), at(a - 0.4, 0.2, x)], PLAIN, 0.5);
    }
    p.flat([at(a, 2.6, -0.55), at(a, 2.6, 0.55), at(a + 0.12, 2, 0.55), at(a + 0.12, 2, -0.55)], PLANKS, 0.56);
  }
  return p;
}
