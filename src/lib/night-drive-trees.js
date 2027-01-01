// The trees of the forest, in the round: trunks with roots and limbs, and leaves on sprays at the ends of them. Each is
// grown from a number, so it's the same tree every night. Lengths in metres, standing at nought, its longest limb along z. No React.
import { GIRTH, MANY } from "./night-drive-woods.js";
import { seeded } from "./pixel-buffer.js";

const mix = (from, to, share) => from + (to - from) * share;
const TURN = Math.PI * 2;
/** What a surface is. Under ten it's bark, and from ten on it's one of the sprays below. */
export const BARK = Object.freeze({ birch: 0, beech: 1, fir: 2, pine: 3, oak: 4, dead: 5, stem: 6 });
const SPRAY = Object.freeze({ broad: 10, fir: 11, pine: 12, fern: 13, thorn: 14, birch: 15 });
export const KINDS = Object.freeze(["birch", "beech", "fir", "pine", "oak", "dead", "fern", "bramble", "holly"]);

const add = (a, b, by = 1) => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const unit = (a) => { const long = Math.hypot(...a) || 1; return [a[0] / long, a[1] / long, a[2] / long]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const outward = (turn, up = 0) => [Math.sin(turn), up, Math.cos(turn)];

/** One shape: triangles, with which way they face, where they are on the bark or the spray, and what they're made of. */
class Growth {
  constructor() { Object.assign(this, { place: [], normal: [], lay: [], sort: [], index: [] }); }
  point(at, way, u, v, kind, tone, sway = 0) { this.place.push(...at); this.normal.push(...way); this.lay.push(u, v); this.sort.push(kind, tone, sway); }

  /** A trunk or a limb, through these places. `radii` is how thick it is at each; `roots` how far it spreads at the foot. */
  limb(path, radii, kind, sides, { roots = 0, seed = 0, from = 0, tone = 1, sway = 0 } = {}) {
    const first = this.place.length / 3;
    const plates = Math.max(3, Math.round((radii[0] * TURN) / 0.14));
    let gone = from;
    let across = null;
    path.forEach((at, n) => {
      const way = unit(add(path[Math.min(path.length - 1, n + 1)], path[Math.max(0, n - 1)], -1));
      if (n) gone += Math.hypot(...add(at, path[n - 1], -1));
      const side = across ? unit(add(across, way, -(across[0] * way[0] + across[1] * way[1] + across[2] * way[2]))) : unit(cross(way, Math.abs(way[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
      across = side;
      const other = cross(way, side);
      for (let k = 0; k <= sides; k += 1) {
        const turn = (k / sides) * TURN;
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        const spread = roots * Math.max(0, 1 - Math.max(0, at[1]) / 0.9) ** 2 * (0.55 + 0.45 * Math.cos(turn * 5 + seed));
        const face = [side[0] * c + other[0] * s, side[1] * c + other[1] * s, side[2] * c + other[2] * s];
        this.point(add(at, face, radii[n] * (1 + spread)), face, (k / sides) * plates, gone, kind, tone, sway);
      }
      if (n) for (let k = 0; k < sides; k += 1) { const a = first + (n - 1) * (sides + 1) + k; this.index.push(a, a + 1, a + sides + 2, a, a + sides + 2, a + sides + 1); }
    });
  }

  /** A spray of leaves: flat, `long` by `wide`, growing along `way` from `at` and bending down by `drop` on the way. */
  spray(at, way, across, long, wide, kind, tone, { drop = 0, parts = 1, out = null, sway = 1 } = {}) {
    const first = this.place.length / 3;
    const face = out ?? unit(cross(across, way));
    for (let n = 0; n <= parts; n += 1) {
      const share = n / parts;
      const spot = add(add(at, way, long * share), [0, -1, 0], drop * share * share * long);
      this.point(add(spot, across, -wide / 2), face, share, 0, kind, tone, sway);
      this.point(add(spot, across, wide / 2), face, share, 1, kind, tone, sway);
      if (n) { const a = first + n * 2 - 2; this.index.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    }
  }
}

/** A handful of sprays round a place, for leaves that grow in bunches. `heart` is the middle of the crown, which they face away from. */
function bunch(made, random, at, size, kind, count, heart, { hang = 0, flat = 0 } = {}) {
  const from = unit(add(at, heart, -1));
  for (let n = 0; n < count; n += 1) {
    const way = unit([random() * 2 - 1 + from[0] * 0.5, (random() * 1.4 - 0.5) * (1 - flat) - hang, random() * 2 - 1 + from[2] * 0.5]);
    const across = unit(cross(way, unit([random() - 0.5, flat ? 1.6 : random() - 0.5, random() - 0.5])));
    const big = size * (0.78 + random() * 0.44);
    const out = unit(add(add(from, way, 0.35), [0, 0.45, 0]));
    // Lighter on the outside and the top, and dark in among them.
    made.spray(add(at, way, -big * 0.42), way, across, big, big, kind, 0.66 + random() * 0.3 + from[1] * 0.16, { out });
  }
}
/** Places along a limb that wanders as it grows. */
function wander(random, from, way, long, steps, { rise = 0, wild = 0.2 } = {}) {
  const path = [from];
  let heading = unit(way);
  for (let n = 0; n < steps; n += 1) {
    heading = unit([heading[0] + (random() - 0.5) * wild, heading[1] + rise / steps + (random() - 0.5) * wild * 0.6, heading[2] + (random() - 0.5) * wild]);
    path.push(add(path[n], heading, long / steps));
  }
  return path;
}
const taper = (count, from, to) => Array.from({ length: count }, (_, n) => mix(from, to, (n / (count - 1)) ** 0.85));
/** A trunk, its foot where it stands: its path, and how to find a place part of the way up. */
function trunk(made, random, tall, girth, kind, { lean = 0.03, sides = 12, tip = 0.12, roots = 0.55, steps = 9 } = {}) {
  const [a, b, c] = [random() * TURN, random() * TURN, lean * tall];
  const path = Array.from({ length: steps + 2 }, (_, n) => {
    const up = n === 0 ? -1.7 : n === 1 ? 0 : n === 2 ? 0.45 : tall * ((n - 2) / (steps - 1)) ** 1.1 + 0.45;
    const share = Math.max(0, Math.min(1, up / tall));
    return [Math.sin(a) * c * share ** 2 + Math.sin(b + share * 5) * 0.09 * share * lean * 20, up, Math.cos(a) * c * share ** 2 + Math.cos(b * 2 + share * 4) * 0.09 * share * lean * 20];
  });
  const radii = path.map(([, up]) => girth * mix(1.04, tip, Math.max(0, Math.min(1, up / tall)) ** 0.9));
  made.limb(path, radii, kind, sides, { roots, seed: a, from: -1.2 }); // well down into the ground, for where it slopes
  const at = (share) => {
    const up = share * tall;
    const n = Math.max(1, path.findIndex(([, y]) => y >= up));
    const t = Math.max(0, Math.min(1, (up - path[n - 1][1]) / (path[n][1] - path[n - 1][1])));
    return { spot: path[n].map((to, axis) => mix(path[n - 1][axis], to, t)), r: mix(radii[n - 1], radii[n], t) };
  };
  return at;
}
/** Limbs with smaller ones on them, and leaves at the ends. */
function crown(made, random, at, { limbs, from, to, reach, rise, thick, kind, spray, size, each, twigs = 3, heart, hang = 0, first = 1, sides = 6, flat = 0 }) {
  for (let n = 0; n < limbs; n += 1) {
    const share = mix(from, to, n / Math.max(1, limbs - 1)) + (random() - 0.5) * 0.03;
    const { spot, r } = at(Math.min(0.97, share));
    const turn = n * 2.4 + random() * 0.5;
    const long = reach((share - from) / Math.max(0.01, 1 - from)) * (0.82 + random() * 0.36) * (n === 0 ? first : 1);
    const path = wander(random, spot, outward(turn, rise(share)), long, 4, { rise: hang ? -0.15 : 0.3, wild: 0.32 });
    const width = Math.min(r * 0.72, thick * (0.4 + long * 0.13));
    made.limb(path, taper(5, width, width * 0.25), kind, sides, { sway: 0.3 });
    for (let k = 0; k < twigs; k += 1) {
      const on = path[2 + (k % 3)];
      const side = outward(turn + (k % 2 ? 1 : -1) * (0.5 + random() * 0.7), 0.25 + random() * 0.4 - hang);
      const more = long * (0.3 + random() * 0.2);
      const twig = wander(random, on, side, more, 2, { wild: 0.4 });
      made.limb(twig, taper(3, width * 0.34, width * 0.12), kind, 4, { sway: 0.6 });
      bunch(made, random, twig[2], size, spray, each, heart, { hang, flat });
      if (k % 2 === 0) bunch(made, random, twig[1], size * 0.85, spray, Math.ceil(each / 2), heart, { hang, flat });
    }
    bunch(made, random, path[4], size, spray, each, heart, { hang, flat });
  }
}

const GROW = {
  birch(made, random) {
    const tall = 12 + random() * 2.5;
    const at = trunk(made, random, tall, GIRTH.birch, BARK.birch, { lean: 0.055, tip: 0.16, roots: 0.35, sides: 10 });
    crown(made, random, at, { limbs: 13, from: 0.34, to: 0.96, reach: (s) => mix(2.6, 1, s), rise: () => 0.9, thick: 0.1, kind: BARK.birch, spray: SPRAY.birch, size: 1.5, each: 3, heart: [0, tall * 0.55, 0], hang: 0.5, sides: 5 });
  },
  beech(made, random) {
    const tall = 13 + random() * 2;
    const at = trunk(made, random, tall, GIRTH.beech, BARK.beech, { lean: 0.03, roots: 0.7, sides: 14 });
    crown(made, random, at, { limbs: 14, from: 0.27, to: 0.97, reach: (s) => mix(4.6, 1.6, s), rise: (s) => 0.25 + s * 0.7, thick: 0.24, kind: BARK.beech, spray: SPRAY.broad, size: 1.9, each: 4, heart: [0, tall * 0.5, 0], flat: 0.35 });
  },
  oak(made, random) {
    const tall = 11 + random() * 1.5;
    const at = trunk(made, random, tall, GIRTH.oak, BARK.oak, { lean: 0.05, roots: 0.8, tip: 0.2, sides: 18 });
    crown(made, random, at, { limbs: 12, from: 0.36, to: 0.94, reach: (s) => mix(6, 2.4, s), rise: (s) => 0.16 + s * 0.8, thick: 0.44, kind: BARK.oak, spray: SPRAY.broad, size: 2, each: 4, twigs: 4, heart: [0, tall * 0.5, 0], first: 1.5, sides: 8 });
  },
  pine(made, random) {
    const tall = 17.5 + random() * 3;
    const at = trunk(made, random, tall, GIRTH.pine, BARK.pine, { lean: 0.025, tip: 0.24, roots: 0.35, sides: 12 });
    // The stubs of the branches it's done with.
    for (let n = 0; n < 9; n += 1) {
      const { spot, r } = at(0.16 + n * 0.05 + random() * 0.03);
      made.limb(wander(random, spot, outward(random() * TURN, 0.1), r + 0.3 + random() * 1.1, 2), taper(3, 0.035, 0.012), BARK.dead, 4);
    }
    crown(made, random, at, { limbs: 13, from: 0.62, to: 0.98, reach: (s) => mix(3.1, 1.2, s), rise: (s) => 0.05 + s * 0.6, thick: 0.15, kind: BARK.pine, spray: SPRAY.pine, size: 1.45, each: 4, heart: [0, tall * 0.74, 0], flat: 0.45 });
  },
  fir(made, random) {
    const tall = 14 + random() * 4;
    const at = trunk(made, random, tall, GIRTH.fir, BARK.fir, { lean: 0.012, tip: 0.06, roots: 0.4, sides: 10 });
    for (let n = 0; n < 12; n += 1) {
      const { spot, r } = at(0.05 + n * 0.008 + random() * 0.01);
      made.limb(wander(random, spot, outward(n * 2.4, -0.05), r + 0.5 + random() * 0.9, 2, { rise: -0.15 }), taper(3, 0.025, 0.008), BARK.dead, 4);
    }
    const rows = 23;
    for (let row = 0; row < rows; row += 1) {
      const share = mix(0.13, 0.985, (row / (rows - 1)) ** 0.92);
      const long = Math.max(0.35, tall * 0.2 * (1 - share) ** 0.82 * (0.86 + random() * 0.28));
      const { spot } = at(share);
      const count = row > rows - 4 ? 4 : 7;
      for (let k = 0; k < count; k += 1) {
        const turn = (k / count) * TURN + row * 0.77 + random() * 0.35;
        const way = unit(outward(turn, mix(-0.1, 0.55, share)));
        const side = unit(add(cross([0, 1, 0], way), [0, 1, 0], (random() - 0.5) * 0.7));
        const size = long * (0.84 + random() * 0.32);
        made.spray(spot, way, side, size, Math.max(0.3, size * 0.72), SPRAY.fir, 0.72 + random() * 0.34, { drop: mix(0.34, 0.05, share), parts: 2, out: unit(add(way, [0, 1.1, 0])) });
      }
    }
  },
  dead(made, random) {
    const tall = 8 + random() * 3;
    const at = trunk(made, random, tall, GIRTH.dead, BARK.dead, { lean: 0.07, tip: 0.3, roots: 0.6, sides: 10 });
    for (let n = 0; n < 9; n += 1) {
      const share = 0.3 + n * 0.075;
      const { spot, r } = at(Math.min(0.97, share));
      const long = (1 + random() * 1.9) * (1.3 - share * 0.6);
      const path = wander(random, spot, outward(n * 2.4 + random(), 0.45 + random() * 0.5), long, 4, { wild: 0.7 });
      made.limb(path, taper(5, r * 0.45, 0.012), BARK.dead, 5);
      for (let k = 0; k < 3; k += 1) made.limb(wander(random, path[1 + k], outward(random() * TURN, 0.5), long * 0.42, 2, { wild: 0.8 }), taper(3, 0.028, 0.006), BARK.dead, 3);
    }
  },
  fern(made, random) {
    const count = 10;
    for (let n = 0; n < count; n += 1) {
      const turn = (n / count) * TURN + random() * 0.4;
      const way = unit(outward(turn, 1.05 + random() * 0.9));
      const long = 0.95 + random() * 0.4;
      made.spray([0, 0, 0], way, unit(cross([0, 1, 0], way)), long, long * 0.42, SPRAY.fern, 0.78 + random() * 0.4, { drop: 0.5, parts: 4, out: unit(add(way, [0, 1, 0])) });
    }
  },
  bramble(made, random) {
    for (let n = 0; n < 11; n += 1) {
      const way = outward(random() * TURN, 1.1);
      const from = [(random() - 0.5) * 1.1, 0, (random() - 0.5) * 1.1];
      const long = 1.5 + random() * 0.9;
      const path = Array.from({ length: 6 }, (_, k) => { const s = k / 5; return [from[0] + way[0] * long * s * 0.8, Math.sin(Math.min(1, s * 1.15) * 2.7) * (0.75 + random() * 0.1) * long * 0.5, from[2] + way[2] * long * s * 0.8]; });
      made.limb(path, taper(6, 0.016, 0.006), BARK.stem, 3, { sway: 0.5 });
      for (let k = 1; k < 6; k += 1) bunch(made, random, path[k], 0.5, SPRAY.thorn, 2, [0, 0, 0]);
    }
  },
  holly(made, random) {
    for (let n = 0; n < 34; n += 1) {
      const turn = n * 2.4;
      const up = 0.2 + (n / 34) * 1.75;
      const out = Math.sin(Math.min(1, up / 2.1) * 2.5 + 0.35) * 0.72 * (0.7 + random() * 0.4);
      const spot = [Math.sin(turn) * out, up, Math.cos(turn) * out];
      if (n % 4 === 0) made.limb([[0, 0, 0], [spot[0] * 0.3, up * 0.55, spot[2] * 0.3], spot], [0.035, 0.022, 0.008], BARK.stem, 4);
      bunch(made, random, spot, 0.62, SPRAY.thorn, 3, [0, 0.8, 0]);
    }
  },
};

/** One shape of one kind, ready to be drawn, with how tall it is and how far it spreads. */
export function grow(kind, which) {
  const made = new Growth();
  GROW[kind](made, seeded(1009 * (KINDS.indexOf(kind) + 1) + which * 57));
  let [tall, wide] = [0, 0];
  for (let n = 0; n < made.place.length; n += 3) { tall = Math.max(tall, made.place[n + 1]); wide = Math.max(wide, Math.hypot(made.place[n], made.place[n + 2])); }
  return { place: made.place, normal: made.normal, lay: made.lay, sort: made.sort, index: made.index, tall, wide };
}
export const shapesOf = () => KINDS.flatMap((kind) => Array.from({ length: MANY }, (_, which) => grow(kind, which)));

// ---- the sprays: flat pictures of leaves on their twigs, growing from the left
export const LEAF_SIZE = 128;
/** Every spray in turn: two numbers to a dot, how bright it is and whether it's there. */
export function sprays() {
  const [N, LAYERS] = [LEAF_SIZE, 6];
  const data = new Uint8Array(N * N * 2 * LAYERS);
  const random = seeded(4242);
  let layer = 0;
  const dot = (x, y, tone) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return;
    const at = (layer * N * N + j * N + i) * 2;
    data[at] = Math.max(0, Math.min(255, tone * 200));
    data[at + 1] = 255;
  };
  const line = (x0, y0, x1, y1, thick, tone) => {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1;
    for (let n = 0; n <= steps; n += 1) for (let a = -thick / 2; a <= thick / 2; a += 0.7) for (let b = -thick / 2; b <= thick / 2; b += 0.7) dot(mix(x0, x1, n / steps) + a, mix(y0, y1, n / steps) + b, tone);
  };
  /** A leaf with a rib down it, one half turned a little further from the light than the other. */
  const leaf = (x, y, turn, long, wide, tone, toothed = 0) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let a = 0; a <= long; a += 0.5) {
      const t = a / long;
      const half = wide * Math.sin(Math.PI * t ** 0.8) * (toothed ? 0.72 + 0.28 * Math.abs(Math.sin(t * Math.PI * toothed)) : 1);
      for (let b = -half; b <= half; b += 0.5) dot(x + a * c - b * s, y + a * s + b * c, tone * (Math.abs(b) < 0.4 ? 1.3 : b > 0 ? 1.06 : 0.84) * (1 - 0.12 * t));
    }
  };
  /** Twigs off a stem, with leaves all along them. */
  const leafy = ({ twigs, size, wide, toothed = 0, gap, spread = 0.95 }) => {
    line(0, N / 2, N * 0.84, N / 2, 2, 0.34);
    const ends = [];
    for (let k = 0; k < twigs; k += 1) {
      const from = [N * (0.06 + (k / twigs) * 0.72), N / 2];
      const turn = (k % 2 ? 1 : -1) * (0.55 + random() * 0.55) * spread;
      const long = N * (0.44 - Math.abs(k / twigs - 0.4) * 0.34);
      const to = [from[0] + Math.cos(turn) * long, from[1] + Math.sin(turn) * long];
      line(...from, ...to, 1.3, 0.34);
      for (let d = 5; d < long + 2; d += gap) ends.push([from[0] + Math.cos(turn) * d, from[1] + Math.sin(turn) * d, turn + (random() > 0.5 ? 1 : -1) * (0.4 + random() * 0.9)]);
    }
    for (let d = 10; d < N * 0.86; d += gap) ends.push([d, N / 2, (random() > 0.5 ? 1 : -1) * (0.3 + random())]);
    for (const [x, y, turn] of ends) leaf(x, y, turn, size * (0.8 + random() * 0.45), wide * (0.85 + random() * 0.3), 0.5 + random() * 0.5, toothed);
  };
  // 10, broad leaves.
  leafy({ twigs: 9, size: 15, wide: 4.6, gap: 6.5 });
  layer = 1; // 11, a branch of a fir, wide at the trunk and narrow at the tip, its twigs hung with needles
  {
    line(0, N / 2, N * 0.97, N / 2, 2.4, 0.4);
    for (let x = 3; x < N * 0.96; x += 4.2) for (const side of [-1, 1]) {
      const long = Math.min(x * 1.4 + 8, (N - x) * 0.66 + 4) * (0.8 + random() * 0.3) * 0.86;
      const turn = side * (0.82 + random() * 0.2);
      const tone = 0.48 + random() * 0.34;
      for (let d = 0; d < long; d += 1.25) {
        const [px, py] = [x + Math.cos(turn) * d, N / 2 + Math.sin(turn) * d];
        const reach = 4.4 * (1 - (d / long) * 0.5);
        for (const lean of [-0.75, 0.75]) line(px, py, px + Math.cos(turn + lean) * reach, py + Math.sin(turn + lean) * reach, 0.8, tone * (0.72 + (d / long) * 0.55));
      }
      line(x, N / 2, x + Math.cos(turn) * long, N / 2 + Math.sin(turn) * long, 0.9, 0.34);
    }
  }
  layer = 2; // 12, pine needles in tufts
  for (let k = 0; k < 15; k += 1) {
    const [x, y] = [N * (0.16 + random() * 0.66), N * (0.18 + random() * 0.64)];
    line(N * 0.02, N / 2, x, y, 1.2, 0.34);
    for (let n = 0; n < 46; n += 1) { const turn = random() * TURN; const long = 9 + random() * 11; line(x, y, x + Math.cos(turn) * long, y + Math.sin(turn) * long, 0.8, 0.42 + random() * 0.5); }
  }
  layer = 3; // 13, a frond
  line(0, N / 2, N * 0.98, N / 2, 2, 0.5);
  for (let x = 14; x < N * 0.97; x += 5.4) for (const side of [-1, 1]) {
    const share = x / N;
    const long = N * 0.48 * Math.sin(Math.PI * Math.min(1, 0.18 + share * 0.84)) ** 0.8;
    leaf(x, N / 2, side * 1.22, long, 2.9 * (1.2 - share * 0.4), 0.55 + random() * 0.3, 9);
  }
  layer = 4; // 14, bramble and holly
  leafy({ twigs: 6, size: 23, wide: 8, toothed: 5, gap: 13 });
  layer = 5; // 15, birch: little leaves on long twigs
  leafy({ twigs: 11, size: 9, wide: 3.2, gap: 7.5, spread: 0.7 });
  return { data, size: N, layers: LAYERS };
}
