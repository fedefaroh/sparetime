// The orchard with the power off, in plain boxes. x is across the rows, z runs north (minus), y is up. Metres.
import { forkOf, leanOf, roundly, thick } from "./blackout-trees.js";
export const boxes = [];   // solid: they stop people and shots
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "", more) => boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), tone, kind, ...more });
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const START = { x: 0, z: -2.2, yaw: 0 };
export const SWITCH = { x: 1.8, y: 1.35, z: -111.5 };
export const EDGE = 27, NORTH = -112;

/** The trees: eight rows, with the cart track up the middle. A trunk hides you if you're straight behind it, and not much else does. */
export const ROWS = [-21, -15, -9, -3, 3, 9, 15, 21];
const LINES = [-8, -14, -20, -26, -32, -38, -50, -56, -62, -68, -74, -80];
// Where there isn't one: the shed, the tank, the hives, and one that came down in the wind.
const GONE = new Set(["21,-50", "21,-56", "15,-56", "-21,-62", "-21,-68", "-15,-32", "9,-26"]);
export const trees = ROWS.flatMap((x, i) => LINES.filter((z) => !GONE.has(`${x},${z}`)).map((z, k) => {
  const off = (n) => (((i * 7 + k * 13 + n * 5) % 11) - 5) / 22; // nobody plants them perfectly straight
  return { x: x + off(1), z: z + off(2), r: 0.2 + ((i * 5 + k * 3) % 4) * 0.018, turn: i * 2.1 + k * 1.3, sort: "apple" };
}));
trees.forEach(({ x, z, r }, tree) => box(x - r, x + r, 0, 2.5, z - r, z + r, 0.4, "tree", { tree }));
export const STUMP = { x: 9, z: -26 };
box(8.7, 9.3, 0, 0.5, -26.3, -25.7, 0.45, "stump"); box(9.3, 13.4, 0, 0.62, -27.1, -26.5, 0.4, "log");

// Round the outside: a hedge too thick to push through, and the gate you came in by.
box(-EDGE - 1.2, -EDGE, 0, 2.7, NORTH, 1, 0.3, "hedge"); box(EDGE, EDGE + 1.2, 0, 2.7, NORTH, 1, 0.3, "hedge");
box(-EDGE, -1.9, 0, 2.7, 0, 1.2, 0.3, "hedge"); box(1.9, EDGE, 0, 2.7, 0, 1.2, 0.3, "hedge"); box(-1.9, 1.9, 0, 2.4, 0.3, 0.5, 0.45, "gate");
box(-EDGE, -6, 0, 2.7, NORTH - 1, NORTH, 0.3, "hedge"); box(6, EDGE, 0, 2.7, NORTH - 1, NORTH, 0.3, "hedge");

// What the pickers left: apple boxes, a cart with a load on, and a row of hives.
const crates = (x, z, w, d, h) => box(x, x + w, 0, h, z, z + d, 0.52, "wood");
box(0.5, 2.5, 0.55, 1.75, -22.4, -18.6, 0.5, "cart"); box(0.7, 2.3, 0, 0.55, -22.1, -18.9, 0.12, "under");
crates(-6.6, -12.4, 1.2, 1.2, 1.15); crates(5.4, -17, 1.2, 1.2, 1.15); crates(-7, -27.6, 2.4, 1.2, 1.15); crates(4.9, -33.6, 1.2, 1.2, 1.7); crates(17.4, -23.4, 1.2, 1.2, 1.15); crates(-19, -20, 1.2, 1.2, 1.15);
export const HIVES = [-29.4, -31.4, -33.4, -35.4].map((z) => ({ x: -13.6, z }));
for (const { x, z } of HIVES) box(x - 0.36, x + 0.36, 0, 1.12, z - 0.36, z + 0.36, 0.8, "hive");
export const SCARE = { x: 12.2, z: -32.6 }; // somebody standing very still
box(SCARE.x - 0.07, SCARE.x + 0.07, 0, 1.7, SCARE.z - 0.07, SCARE.z + 0.07, 0.3, "post");

// The old wall across the middle. It's low enough to get over, and it has come down in two places.
export const WALLS = [[-27, -16.6], [-12.6, -5.6], [-1.9, 7.4], [11.4, 27]];
for (const [x0, x1] of WALLS) box(x0, x1, 0, 1.08, -44.5, -43.9, 0.5, "stone");

// The pickers' shed, open at the front and at one end.
box(16.6, 24, 0, 2.8, -58.2, -58, 0.42, "shed"); box(23.8, 24, 0, 2.8, -58, -51, 0.42, "shed");
box(16.6, 16.8, 0, 2.8, -52.6, -51, 0.42, "shed"); box(16.6, 16.8, 0, 2.8, -58, -55, 0.42, "shed"); box(16.6, 16.8, 2.2, 2.8, -55, -52.6, 0.42, "shed");
box(16.6, 18.2, 0, 2.8, -51.2, -51, 0.42, "shed"); box(20.4, 24, 0, 2.8, -51.2, -51, 0.42, "shed"); box(18.2, 20.4, 2.2, 2.8, -51.2, -51, 0.42, "shed");
box(16.4, 24.2, 2.8, 2.95, -58.4, -50.8, 0.3, "ceiling");
box(19.4, 22.2, 0, 1.0, -56, -55, 0.5, "table"); box(22.6, 23.7, 0, 1.75, -54.6, -52, 0.5, "wood");

// The tank, up on its legs.
export const TANK = { x: -20, z: -65, r: 2 };
for (const i of [-1, 1]) for (const j of [-1, 1]) box(TANK.x + i * 1.6 - 0.13, TANK.x + i * 1.6 + 0.13, 0, 4, TANK.z + j * 1.6 - 0.13, TANK.z + j * 1.6 + 0.13, 0.3, "post");
box(TANK.x - 2, TANK.x + 2, 4, 6.4, TANK.z - 2, TANK.z + 2, 0.45, "tank"); crates(-19.2, -68.6, 1.2, 1.2, 1.15);
crates(5.2, -62.6, 1.2, 1.2, 1.15); crates(-7.4, -72.2, 1.2, 2.4, 1.15); crates(-1.2, -58.4, 1.2, 1.2, 1.15);

// The pump yard: a log pile, the tractor, the big pipe from the river, and the pump house.
box(9.6, 13.6, 0, 1.2, -85, -84, 0.5, "logs"); box(-13.8, -9.8, 0, 1.2, -85.4, -84.4, 0.5, "logs");
box(5.6, 7.4, 0.35, 1.3, -93.6, -90.2, 0.4, "tractor"); box(5.7, 7.3, 1.3, 2.2, -91.6, -90.3, 0.3, "tractor"); box(5.8, 7.2, 0, 0.35, -93.4, -90.4, 0.1, "under");
box(-27, -7.4, 0, 1.05, -93.4, -92.6, 0.45, "pipe"); box(-8.2, -7.4, 0, 1.05, -101.6, -93.4, 0.45, "pipe"); box(-8.2, -6, 0, 1.05, -102.4, -101.6, 0.45, "pipe");
box(-3.4, -0.8, 0, 1.05, -91, -90.4, 0.48, "stone"); crates(13.2, -97.8, 2.4, 1.2, 1.15); crates(2.6, -96.6, 1.2, 1.2, 1.15);
export const HOUSE = { x: 6, front: -99.6, back: NORTH, high: 4.4, door: 1.7 };
{ const { x, front, back, high, door } = HOUSE, t = 0.35;
  box(-x, x, 0, high, back, back + t, 0.42, "brick");
  box(-x, -x + t, 0, high, back + t, front, 0.42, "brick");
  box(x - t, x, 0, high, back + t, -107.4, 0.42, "brick"); box(x - t, x, 0, high, -105.9, front, 0.42, "brick"); box(x - t, x, 2.3, high, -107.4, -105.9, 0.42, "brick");
  box(-x, -4.9, 0, high, front - t, front, 0.42, "brick"); box(-2.9, -door, 0, high, front - t, front, 0.42, "brick"); box(-4.9, -2.9, 0, 1.05, front - t, front, 0.42, "brick"); box(-4.9, -2.9, 2.5, high, front - t, front, 0.42, "brick");
  box(door, x, 0, high, front - t, front, 0.42, "brick"); box(-door, door, 3, high, front - t, front, 0.42, "brick");
  box(-x, x, high, high + 0.2, back, front, 0.3, "ceiling");
  box(-4.4, -1.4, 0, 1.3, -108.6, -105.4, 0.4, "engine"); box(3.2, 4.4, 0, 1.15, -103, -101.8, 0.5, "wood");
  box(1, 2.6, 0, 2.1, back + t, back + t + 0.4, 0.6, "metal"); }

/** The crew's lamps. Each can be shot out. `hang` is how high up it's hung from; the rest stand on legs. */
export const LAMPS = [[-1.9, 2.5, -20, 11], [-11.4, 2.5, -35, 10], [-3.8, 2.5, -47.6, 11], [20.2, 2.3, -54.2, 9, 2.8], [-17, 2.5, -63.4, 10], [3.4, 2.7, -90, 13], [0.4, 3.3, -105.2, 11, 4.4]].map(([x, y, z, r, hang]) => ({ x, y, z, r, hang }));
/** Where the crew are, and what they're like. `to` is the other end of a walk. */
export const CREW = [
  { kind: "lamp", x: -0.6, z: -17, to: [-0.6, -31], part: 0 },
  { kind: "steady", x: 6.4, z: -28.5, part: 0 },
  { kind: "steady", x: -11.8, z: -31, to: [-6, -37], part: 0 },
  { kind: "rush", x: 17.6, z: -30, to: [17.6, -18], part: 0 },
  { kind: "steady", x: -3.8, z: -50, to: [9.4, -47], part: 1 },
  { kind: "round", x: 19.4, z: -53, part: 1 },
  { kind: "rush", x: -12, z: -59, to: [-12, -72], part: 1 },
  { kind: "steady", x: -18.2, z: -61.4, part: 1 },
  { kind: "steady", x: 6, z: -66, to: [6, -78], part: 1 },
  { kind: "round", x: 14, z: -74, to: [14, -64], part: 1 },
  { kind: "rush", x: 0, z: -88, to: [9, -88.4], part: 2 },
  { kind: "steady", x: -5, z: -94.4, part: 2 },
  { kind: "round", x: 12, z: -101, part: 2 },
  { kind: "steady", x: 3.6, z: -105, part: 2 },
];
/** Guns lying about: one on the shed table, one on a box under the tank. */
export const LOOSE = [{ kind: "shotgun", x: 20.8, y: 1.05, z: -55.5 }, { kind: "smg", x: -18.6, y: 1.2, z: -68 }];
/** Places to start again from, once you've got that far. */
export const STARTS = [START, { x: -5.8, z: -25.4, yaw: 0 }, { x: 2, z: -42.2, yaw: 0 }, { x: 11.6, z: -82.9, yaw: 0 }];

/**
 * What there is to do here: the switch is no good until the pump's up to pressure, and the pump can be heard all over the orchard. `at` is where you
 * stand to start it, and `long` how many seconds it needs. Every quarter of that lights another stretch of the trees, from the pump house outwards.
 * `ways` is where they come out of the dark, and `come` is who: [how far along the pump is, kind, way in, whether it's the pump they're after].
 */
const JOB = {
  pump: { at: { x: -0.3, z: -106.6 }, long: { easy: 55, fair: 70, hard: 85 }, most: { easy: 4, fair: 5, hard: 6 } },
  more: [],
  ways: [[-14, -79], [1.5, -75], [15, -78], [24, -97]],
  come: [ // a lot of them for each stretch, from more than one side, and then a moment's quiet
    [0.02, "rush", 1, true], [0.03, "steady", 0], [0.05, "rush", 2, true], [0.08, "steady", 2],
    [0.26, "round", 3, true], [0.27, "lamp", 1], [0.28, "rush", 0, true], [0.3, "steady", 2], [0.33, "rush", 1, true],
    [0.51, "rush", 2, true], [0.52, "round", 3, true], [0.53, "steady", 0], [0.55, "lamp", 1], [0.57, "rush", 0, true],
    [0.76, "rush", 1, true], [0.765, "round", 3, true], [0.78, "steady", 0], [0.79, "rush", 2, true], [0.82, "steady", 1], [0.86, "rush", 0, true],
  ],
  comeHard: [[0.06, "round", 3, true], [0.31, "rush", 3, true], [0.54, "rush", 1, true], [0.59, "steady", 2], [0.77, "rush", 3, true], [0.84, "round", 2, true]],
};
/** How far down the orchard the lamps are lit with the pump at `stage` quarters. The last rows and the farmhouse wait for the switch. */
export const litTo = (stage) => HOUSE.front + Math.min(stage, 3) * 24;


/** The lamps the pickers work by, strung from tree to tree down every row, and then in to the pump house: each stretch is { p, q, sag, at }, with `at` where its bulbs are. */
export const HANG = 2.78;
export const SPANS = [];
{ const span = (p, q, sag, n) => SPANS.push({ p, q, sag, at: Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * Math.PI) * sag, p[2] + (q[2] - p[2]) * t]; }) });
  for (const row of ROWS) { const all = trees.filter((t) => Math.abs(t.x - row) < 1); all.forEach((t, i) => { const n = all[i + 1], d = n && t.z - n.z; if (n && d < 14) span([t.x, HANG, t.z], [n.x, HANG, n.z], d > 8 ? 0.4 : 0.26, d > 8 ? 5 : 3); }); }
  for (const s of [-1, 1]) { const t = trees.filter((one) => Math.abs(one.x - s * 3) < 1).at(-1); span([t.x, HANG, t.z], [s * 2.4, 3.6, HOUSE.front + 0.1], 0.35, 7); } }

// What breaks besides the trees: every crate, every window, the tractor's lamps, what's on the shed table, and every bulb that's strung up. The tank only leaks.
export const glass = [];
const pane = (more) => glass.push({ kind: "pane", lit: true, ...more }); // `lit` is that what's left of it catches the light, once there is some
/** One in a wall that looks east or west, as it is everywhere else, and one in a wall that looks up or down the orchard. `zs` is which way it looks. */
const sideways = (face, y, z, wide, high) => pane({ s: -1, face: -face, x0: face - 0.03, x1: face + 0.03, y0: y - high / 2, y1: y + high / 2, z0: z - wide / 2, z1: z + wide / 2 });
const facing = (x, y, at, wide, high, zs, more) => pane({ zs, at, x0: x - wide / 2, x1: x + wide / 2, y0: y - high / 2, y1: y + high / 2, z0: at - 0.03, z1: at + 0.03, ...more });
export const PANES = 10; // the ones with a light to go on behind them come first
for (const z of [-102.6, -109.6]) sideways(HOUSE.x + 0.02, 2.2, z, 1.4, 1.8);
facing(0, HOUSE.high + 1.25, HOUSE.front + 0.06, 0.7, 0.7, 1, { round: true });
for (const x of [6.8, 9.4, 12.6, 15.2]) facing(x, 4, 11.97, 1.2, 1.4, -1); for (const x of [6.8, 9.4, 15.2]) facing(x, 1.7, 11.97, 1.2, 1.4, -1); // the farmhouse, over the hedge
facing(-3.9, 1.775, HOUSE.front - 0.17, 2, 1.45, 1, { clear: true }); // and the one you can see in by
for (const s of [-1, 1]) glass.push({ kind: "light", tractor: s, x0: 6.42 + s * 0.3 - 0.1, x1: 6.42 + s * 0.3 + 0.1, y0: 0.93, y1: 1.14, z0: -93.64, z1: -93.55 });
const bottle = (x, y, z, r = 0.045, tall = 0.26) => glass.push({ kind: "bottle", x0: x - r * 1.5, x1: x + r * 1.5, y0: y, y1: y + tall, z0: z - r * 1.5, z1: z + r * 1.5, x, z, r, tall });
bottle(19.9, 1, -55.6, 0.09, 0.2); bottle(21.4, 1, -55.3, 0.06, 0.11); bottle(21.65, 1, -55.34, 0.06, 0.11); bottle(20.5, 1, -55.25); bottle(21.05, 1, -55.72, 0.04, 0.3); // a teapot and two cups, still out, and the cider
bottle(-2.9, 1.06, -90.7); bottle(-1.3, 1.06, -90.62, 0.04, 0.3); bottle(-1.05, 1.06, -90.78); bottle(3.7, 1.16, -102.5); bottle(4.05, 1.16, -102.2, 0.04, 0.29);
// The crates, one by one. `top` is whether there's nothing on it, so you can see what's in it.
{ let set = 0; const one = (x0, x1, y0, y1, z0, z1, top, name, hit) => glass.push({ kind: "crate", set: name, top, tone: 0.46 + speck(x0 + y0 * 3, z0) * 0.16, draw: [x0, x1, y0, y1, z0, z1], x0, x1, y0, y1, z0, z1, ...hit });
  for (const q of boxes.filter((b) => b.kind === "wood" && !(b.x0 > 22 && b.z0 < -50 && b.z0 > -56))) {
    const rows = Math.max(1, Math.round(q.y1 / 0.575)), nx = Math.round((q.x1 - q.x0) / 1.2), nz = Math.round((q.z1 - q.z0) / 1.2), w = (q.x1 - q.x0) / nx, d = (q.z1 - q.z0) / nz, h = q.y1 / rows, name = `crates${set++}`;
    for (let r = 0; r < rows; r++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) one(q.x0 + i * w, q.x0 + (i + 1) * w, r * h, (r + 1) * h, q.z0 + k * d, q.z0 + (k + 1) * d, r === rows - 1, name);
  }
  for (let i = 0; i < 3; i++) for (const s of [0, 1]) { const z = -22.25 + i * 1.22; one(0.62 + s * 0.92, 1.48 + s * 0.92, 0.76, i === 1 ? 1.75 : 1.4, z, z + 1.1, true, "cart", { x0: s ? 1.5 : 0.5, x1: s ? 2.5 : 1.5, z0: i ? z - 0.06 : -22.4, z1: i < 2 ? z + 1.16 : -18.6 }); } } // on the cart, whose sides are what stop a shot
export const LEAKS = glass.push({ kind: "tank", x0: TANK.x - 2, x1: TANK.x + 2, y0: 4, y1: 6.4, z0: TANK.z - 2, z1: TANK.z + 2 }) - 1;
{ let n = 0; for (const span of SPANS) { span.i = []; for (const [x, y, z] of span.at) { span.i.push(glass.length); glass.push({ kind: "bulb", n: n++, x0: x - 0.09, x1: x + 0.09, y0: y - 0.2, y1: y, z0: z - 0.09, z1: z + 0.09 }); } } }
glass.forEach((g, i) => { g.i = i; });
/** Each stretch of lamps as the rules want it: the middle of it, and which of `glass` are its bulbs. */
const STRUNG = SPANS.map(({ p, q, i }) => ({ x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2, i }));

/** A shot into a trunk, or the tank, both of them round where their boxes are square. Over the fork of a tree there are only limbs, and nothing to leave a mark on. */
export function touch(at, normal, box) {
  if (!normal) return null;
  if (box?.kind === "tank" && !normal[1]) return { stuff: "wood", ...roundly(at, normal, [TANK.x, TANK.z], TANK.r) };
  if (box?.tree === undefined) return null;
  const t = trees[box.tree], [lx, lz] = leanOf(t, at[1]); if (at[1] > forkOf(t)) return { stuff: "bark", out: 0, bare: true };
  return { stuff: "bark", ...roundly(at, normal, [t.x + lx, t.z + lz], thick(t, at[1]) * 0.98) };
}

/** Where people start from when it's everybody for themselves, well away from each other. */
const APART = [[0, -5.5], [-18, -17], [18, -14], [-24, -38], [6, -29.5], [24, -40], [-6, -53], [12, -65], [-23.5, -73], [21, -77], [0, -83], [-20, -90], [17, -103], [-9, -41]];
/** Whatever there is out here to hang about by, and what you'd call it. */
const MARKS = [[20.3, -54.6, "the shed", 5.5], [TANK.x, TANK.z, "the tank", 5], [1.5, -20.5, "the cart", 4], [-13.6, -32.4, "the hives", 4], [SCARE.x, SCARE.z, "the scarecrow", 3.5], [-3.8, -44.2, "the gap in the wall", 3.5], [9.4, -44.2, "the gap in the wall", 3.5], [6.5, -92, "the tractor", 4], [11.6, -84.5, "the logs", 4], [-11.8, -84.9, "the logs", 4], [0, -105, "the pump house", 8.5], [-16, -93, "the pipe", 4]];
const ROW = ["first", "second", "third", "last"];
/** What the two ways of playing need to know; blackout-street.js says what each of them is. With `lanes` they keep to the rows, where there's a trunk every few steps. */
const MATCH = {
  mid: -55, half: 55, ends: [-9, -100], deep: 38, back: 58, side: 24, long: [-111, -3], pull: 0.08, sight: 1.25, lanes: ROWS, inside: (x) => Math.abs(x) > 12, line: () => 0,
  within: (x, z) => z > -111.4 && z < -3 && Math.abs(x) < 25.6 && !(x < -6 && z < -92), haunts: MARKS,
  // behind the pipe there's nowhere to come out again
  rows: [[[-1.5, -4.2], [1.7, -4.8], [-5.4, -5.6], [5.4, -6]], [[-3, -97.6], [3, -98], [0, -102.4], [10, -98.6], [-9, -89.8]]],
  where(w, o) { const by = MARKS.map((m) => [Math.hypot(m[0] - o.x, m[1] - o.z) - m[3], m[2]]).sort((a, b) => a[0] - b[0])[0], off = Math.abs(o.x); return by[0] < 0 ? `by ${by[1]}` : o.z > w.z + 8 ? "behind us" : off < 1.8 ? "on the track" : `in the ${ROW[Math.min(3, Math.max(0, Math.round((off - 3) / 6)))]} row, on the ${o.x < 0 ? "left" : "right"}`; },
};
/** Everything the rules, the picture and the words need to know about being here. */
export const ORCHARD = {
  id: "orchard", name: "the orchard", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes, trees, touch, glass, apart: APART, match: MATCH, strung: STRUNG,
  parts: [99, -37, -78],
  grid: { x: -28, z: -113, wide: 56, deep: 114 }, inside: (x, z) => Math.abs(x) <= EDGE - 0.1 && z <= -0.3 && z >= NORTH, most: 20000, sky: 0.17, // nothing overhead but twigs and the moon
  flank: { x: 22, z: -3 }, see: "There! In the trees!", floor: (x, z) => (z < -99.6 || Math.abs(x) < 1.1 ? "stone" : "grass"),
  rise: { y: 4.6, z: -90, late: true }, job: JOB, litTo,
  words: {
    go: "Go up through the trees to the pump house.", near: "Start the pump. It’s loud, and they’ll all hear it.", nearAt: -86,
    safe: "the last safe spot you got to", waits: "The trees aren’t going anywhere.", title: "The orchard has its lights back", text: "They couldn’t stop the pump, and there’s a lamp lit on every tree.",
  },
};
