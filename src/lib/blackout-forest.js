// The forest with the power off, in plain boxes. x is across, z runs north (minus), y is up. Metres.
import { thick } from "./blackout-trees.js";
export const boxes = [];   // solid: they stop people and shots. A `wire` one only stops people
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "", more) => { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), tone, kind, ...more }; boxes.push(b); return b; };
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const EDGE = 30, NORTH = -128;
export const START = { x: 0, z: -2.2, yaw: 0 };
export const SWITCH = { x: 1.3, y: 1.35, z: -125.4 };

/** The way through: the strip they cut for the power line, winding up to the hut. This is the middle of it. */
export const rideAt = (z) => 11 * Math.sin(-z / 19) * Math.min(1, -z / 16) * Math.min(1, Math.max(0, (z + 116) / 26));
/** The poles, up one side of it. They're how you know where you're going. */
export const POLES = Array.from({ length: 12 }, (_, i) => { const z = -7 - i * 9.8; return { x: rideAt(z) + 2.3, z }; });
for (const { x, z } of POLES) box(x - 0.13, x + 0.13, 0, 6.2, z - 0.13, z + 0.13, 0.35, "post");

/** Where the crew are, and what they're like. `to` is the other end of a walk. With nothing lit, a lot of them have torches. */
export const CREW = [
  { kind: "lamp", x: 8.4, z: -28.6, to: [-3, -31], part: 0 },
  { kind: "steady", x: 12.4, z: -31, part: 0 },
  { kind: "rush", x: -13, z: -24, to: [-13, -36], part: 0 },
  { kind: "steady", x: 1, z: -39, to: [10, -37], part: 0 },
  { kind: "round", x: 20, z: -36, part: 0 },
  { kind: "lamp", x: -4, z: -50, to: [-12, -61], part: 1 },
  { kind: "steady", x: -14.4, z: -57, part: 1 },
  { kind: "steady", x: 3.4, z: -60, part: 1 },
  { kind: "rush", x: 14, z: -56, to: [18, -70], part: 1 },
  { kind: "lamp", x: 8, z: -72, to: [-6, -73], part: 1 },
  { kind: "round", x: -20, z: -73, part: 1 },
  { kind: "steady", x: -2, z: -80, part: 1 },
  { kind: "lamp", x: 12, z: -91, to: [1, -96], part: 2 },
  { kind: "steady", x: -9.6, z: -94, part: 2 },
  { kind: "rush", x: 21, z: -98, part: 2 },
  { kind: "lamp", x: -5, z: -110, to: [7, -109], part: 2 },
  { kind: "steady", x: 9.6, z: -116, part: 2 },
  { kind: "round", x: -12, z: -118, part: 2 },
];
/** Guns lying about: one on the table in the cabin, one on the sledge up by the rocks. */
export const LOOSE = [{ kind: "shotgun", x: -17.4, y: 0.95, z: -53 }, { kind: "smg", x: 15.4, y: 0.75, z: -86.4 }];
/** Places to start again from, once you've got that far. */
export const STARTS = [START, { x: -23, z: -40, yaw: 0 }, { x: 24, z: -76, yaw: 0 }, { x: -24, z: -100, yaw: 0 }];

// Round the outside, a deer fence, with the gate you came in by. There are more trees past it, and no way through them.
const wire = (x0, x1, z0, z1, high = 2.4, kind = "fence") => box(x0, x1, 0, high, z0, z1, 0.3, kind, { wire: true });
for (const s of [-1, 1]) { wire(s * EDGE, s * (EDGE + 0.1), NORTH, 0); wire(s * 1.9, s * EDGE, 0, 0.1); }
wire(-1.9, 1.9, 0.1, 0.2, 2.2, "gate"); wire(-EDGE, EDGE, NORTH - 0.1, NORTH);

/** The woodcutters' cabin. The door's on the side nearest the line. */
export const CABIN = { x0: -20, x1: -14.6, z0: -55, z1: -49, high: 2.5 };
{ const { x0, x1, z0, z1, high } = CABIN, t = 0.25, w = (a, b, c, d, y0 = 0, y1 = high) => box(a, b, y0, y1, c, d, 0.4, "cabin");
  w(x0, x0 + t, z0, z1); w(x0, x1, z1 - t, z1, 0, 1); w(x0, -18, z1 - t, z1, 1); w(-16.6, x1, z1 - t, z1, 1); w(-18, -16.6, z1 - t, z1, 1.9);
  w(x0, x1, z0, z0 + t); w(x1 - t, x1, z0, -52.6); w(x1 - t, x1, -51.3, z1); w(x1 - t, x1, -52.6, -51.3, 2.1);
  box(x0 - 0.3, x1 + 0.3, high, high + 0.15, z0 - 0.3, z1 + 0.3, 0.3, "ceiling"); box(-18.2, -16.6, 0, 0.9, -53.5, -52.5, 0.5, "table"); box(-19.6, -18.7, 0, 0.55, -51.6, -49.6, 0.5, "bunk"); box(-15.7, -14.95, 0, 1.1, -54.7, -54, 0.3, "stove"); }
// What they've cut, and what the wind has brought down.
const logs = (x0, x1, z0, z1, y = 1.15) => box(x0, x1, 0, y, z0, z1, 0.4, "logs");
logs(-9.4, -5.2, -20.2, -19); logs(14, 18.2, -27.4, -26.2); logs(-11.2, -7, -47.8, -46.6); logs(6.4, 7.6, -57.8, -53.6, 1.6); logs(-11.6, -10.4, -68.4, -64.2); logs(17.6, 21.8, -82, -80.8); logs(2.4, 6.6, -105.8, -104.6); logs(12.4, 13.6, -113.6, -109.4);
export const FELL = [[-24.6, -16.4, -31.4], [10.8, 17.8, -46.6], [-20.8, -12.4, -83.6], [6.6, 14.2, -101.4]]; // each lies along x
for (const [x0, x1, z] of FELL) box(x0, x1, 0, 0.98, z - 0.32, z + 0.32, 0.4, "fell");
/** Rocks, left where the ice put them down. */
export const ROCKS = [[3.4, -16.4, 1.1, 1.25], [-19, -17.8, 1.3, 1.5], [20.4, -48, 1.5, 1.7], [-24.6, -66, 1.4, 1.5], [1.6, -87.8, 1.4, 1.35], [11, -84.6, 1.1, 1.2], [-15.4, -91.4, 1.6, 1.9], [24.4, -88.6, 1.5, 1.6], [-9.6, -103.6, 1.2, 1.3], [18, -106.8, 1.4, 1.5], [-18.6, -111.8, 1.3, 1.4]];
for (const [x, z, r, y] of ROCKS) box(x - r * 0.8, x + r * 0.8, 0, y, z - r * 0.7, z + r * 0.7, 0.4, "rock");
export const SLEDGE = { x: 15.4, z: -86.4 };
box(14.8, 16, 0.2, 0.7, -87.6, -85.2, 0.4, "sledge"); box(21.4, 23.2, 0.3, 1.5, -60.6, -57, 0.4, "tractor"); box(21.6, 23, 0, 0.3, -60.4, -57.2, 0.1, "under");
export const BENCH = { x: -6.6, z: -56.4 }; box(-7.6, -5.6, 0, 0.98, -56.8, -56, 0.45, "bench"); box(-9.6, -8.4, 0, 1, -53.6, -52.4, 0.5, "chopped");

/** The hut at the end of the line, with the switch on its back wall. */
export const HUT = { x: 3.6, front: -119.4, back: -126, high: 3.1, door: 1.1 };
{ const { x, front, back, high, door } = HUT, t = 0.35, w = (a, b, c, d, y0 = 0, y1 = high) => box(a, b, y0, y1, c, d, 0.5, "stone");
  w(-x, x, back, back + t); w(-x, -x + t, back + t, front); w(x - t, x, back + t, -123.4); w(x - t, x, -122.1, front); w(x - t, x, -123.4, -122.1, 2.15);
  w(-x, -2.9, front - t, front); w(-2.9, -1.8, front - t, front, 0, 1.05); w(-2.9, -1.8, front - t, front, 2, high); w(-1.8, -door, front - t, front); w(door, x, front - t, front); w(-door, door, front - t, front, 2.3);
  box(-x - 0.3, x + 0.3, high, high + 0.2, back - 0.3, front + 0.3, 0.3, "ceiling"); box(-3, -1.2, 0, 1.6, -125.5, -124.1, 0.4, "works"); box(0.5, 2.1, 0, 2.1, back + t, back + t + 0.35, 0.6, "metal"); }

/** The trees. None on the line, or where anybody needs to stand. */
export const trees = [], beyond = [];
{ const spots = [...CREW, ...CREW.filter((c) => c.to).map(({ to: [x, z] }) => ({ x, z })), ...STARTS, ...LOOSE, ...POLES];
  const kept = [[-22.4, -47.4, -56.8, -3.6], [-4.8, -117.8, -128, 6], [-6.4, -118, -110, 7], [-2.6, -5, 0, 2.6]].map(([a, b, c, d]) => [Math.min(a, d), Math.max(a, d), Math.min(b, c), Math.max(b, c)]);
  for (let i = 0; i < 20; i++) for (let k = 0; k < 32; k++) {
    const x = -47 + i * 4.9 + (k % 2) * 2.4 + (speck(i, k) - 0.5) * 2.7, z = 8 - k * 4.7 + (speck(k, i + 40) - 0.5) * 2.7, r = 0.2 + speck(i + 9, k) * 0.13, tree = { x, z, r, high: 8 + speck(i, k + 70) * 5, turn: speck(i + 3, k + 5) * 6 };
    if (Math.abs(x) > EDGE + 1 || z > 1.4 || z < NORTH - 1) { if (Math.abs(x) > 3 || z < 0) beyond.push(tree); continue; }
    if (Math.abs(x) > EDGE - 0.8 || z > -1 || z < NORTH + 0.8 || Math.abs(x - rideAt(z)) < 2.9) continue;
    if (kept.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) || spots.some((s) => Math.hypot(s.x - x, s.z - z) < 1.3)) continue;
    if (boxes.some((b) => !b.wire && x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue;
    trees.push(tree);
  }
  trees.forEach(({ x, z, r }, tree) => box(x - r, x + r, 0, 4, z - r, z + r, 0.4, "tree", { tree })); }

/** The line's cut in three places, one in each stretch of it: after any one of these poles, by number. `hunt` is who comes with a light once you start on the first, the second and the third, and how long that takes them. */
export const JOB = {
  more: [], poles: POLES, breaks: [[2, 3], [5, 6], [8, 9, 10]],
  hunt: [[[2, "lamp"], [6, "steady"], [9, "rush"]], [[1.5, "lamp"], [5, "lamp"], [8, "steady"], [10, "round"]], [[1.5, "lamp"], [4, "lamp"], [7, "rush"], [9, "steady"], [12, "lamp"]]],
};

/** A shot into a trunk, which is round where its box is square: where the bark really is, and which way it faces there. */
export function touch(at, normal, box) {
  if (box?.tree === undefined || !normal) return null;
  const { x, z, r } = trees[box.tree], wood = thick(trees[box.tree], at[1]) * 0.98, across = normal[0] ? 2 : 0, mid = across ? z : x, o = Math.max(-0.9, Math.min(0.9, (at[across] - mid) / wood)), deep = Math.sqrt(1 - o * o), face = [0, 0, 0], slip = [0, 0, 0];
  face[across] = o; face[2 - across] = normal[2 - across] * deep; slip[across] = mid + o * wood - at[across]; return { stuff: "bark", out: wood * deep - r, face, slip }; // `slip` brings one that caught the box's corner in to the wood
}
// What breaks besides the trees: the two windows, the lamp on every pole, the tractor's, and the bottles somebody's left about.
export const glass = [];
const pane = (face, y, z, wide, high) => glass.push({ kind: "pane", s: -1, face: -face, x0: face - 0.03, x1: face + 0.03, y0: y - high / 2, y1: y + high / 2, z0: z - wide / 2, z1: z + wide / 2 }); // both look east
pane(CABIN.x1 + 0.17, 1.5, -54, 0.7, 0.8); pane(HUT.x + 0.02, 1.7, -120.8, 0.8, 0.8);
POLES.forEach(({ x, z }, n) => glass.push({ kind: "lantern", n, x0: x - 1.07, x1: x - 0.63, y0: 3.86, y1: 4.24, z0: z - 0.22, z1: z + 0.22 }));
for (const s of [-1, 1]) glass.push({ kind: "light", tractor: s, x0: 22.3 + s * 0.3 - 0.1, x1: 22.3 + s * 0.3 + 0.1, y0: 0.85, y1: 1.05, z0: -60.62, z1: -60.52 });
const bottle = (x, y, z, r = 0.045, tall = 0.26) => glass.push({ kind: "bottle", x0: x - r * 1.5, x1: x + r * 1.5, y0: y, y1: y + tall, z0: z - r * 1.5, z1: z + r * 1.5, x, z, r, tall });
bottle(-17.95, 0.9, -53.3); bottle(-16.8, 0.9, -53.3, 0.04, 0.29); bottle(-16.95, 0.9, -53.15); bottle(-9.3, 1.04, -52.7); bottle(-9.05, 1.04, -53.2, 0.04, 0.3); bottle(15.1, 0.7, -85.6); bottle(-2.75, 1.07, -119.58, 0.045, 0.24); bottle(-2, 1.07, -119.6, 0.04, 0.3); // on the table, the woodpile, the sledge and the hut's sill
glass.forEach((g, i) => { g.i = i; });

/** Where people start from when it's everybody for themselves, as far apart as the trees allow. */
const APART = [[0, -8], [-18, -14], [17, -17], [-22, -36], [3, -33], [22, -41], [-17.4, -51], [-3, -60], [15, -62], [-20, -76], [4, -79], [20, -90], [-8, -96], [9, -109]];
/** Whatever there is out here to hang about by, and what you'd call it. */
const MARKS = [[-17.3, -52, "the cabin", 6], [0, -122, "the hut", 7], [22.3, -58.8, "the tractor", 5], [15.4, -86.4, "the sledge", 5], [-6.6, -56.4, "the sawhorse", 4], [-20.7, -31.4, "the fallen tree", 5], [14.3, -46.6, "the fallen tree", 5], [-16.6, -83.6, "the fallen tree", 5], ...ROCKS.map(([x, z]) => [x, z, "the rocks", 3.5])];
/** What the two ways of playing need to know; blackout-street.js says what each of them is. `within` keeps everybody where the others are, and `sight` is how much further anybody can make somebody out against the snow. */
const MATCH = {
  mid: -56, half: 56, ends: [-10, -102], deep: 40, back: 60, side: 24, long: [-112, -3], pull: 0.12, sight: 1.4, inside: (x, z) => Math.abs(x - rideAt(z)) > 12, line: rideAt,
  within: (x, z) => z > -113 && z < -3 && Math.abs(x - rideAt(z) * 0.6) < 21, haunts: MARKS,
  rows: [[[-3.4, -4.4], [3.4, -5], [-6.6, -6.4], [6.4, -7]], [[-7, -99], [4, -100], [-3, -106], [8, -106], [-12, -104]]],
  where(w, o) { const by = MARKS.map((m) => [Math.hypot(m[0] - o.x, m[1] - o.z) - m[3], m[2]]).sort((a, b) => a[0] - b[0])[0], off = o.x - rideAt(o.z); return by[0] < 0 ? `by ${by[1]}` : o.z > w.z + 8 ? "behind us" : Math.abs(off) < 4 ? "on the track" : `in the trees, ${off < 0 ? "left" : "right"} of the track`; },
};
/** Everything the rules, the picture and the words need to know about being here. */
export const FOREST = {
  id: "forest", name: "the forest", START, SWITCH, STARTS, CREW, LAMPS: [], LOOSE, boxes, trees, touch, job: JOB, glass, apart: APART, match: MATCH, lanterns: glass.filter((g) => g.kind === "lantern"),
  parts: [99, -41, -84],
  grid: { x: -31, z: -129, wide: 62, deep: 130 }, inside: (x, z) => Math.abs(x) <= EDGE - 0.3 && z <= -0.3 && z >= NORTH + 0.3, most: 26000, sky: 0.13, // the moon, on snow
  unlit: 0.15, flank: { x: 27, z: -3 }, see: "There! Behind the trees!", floor: (x, z) => (Math.abs(x) < HUT.x && z < HUT.front) || (x > CABIN.x0 && x < CABIN.x1 && z > CABIN.z0 && z < CABIN.z1) ? "stone" : "snow",
  rise: { y: 3.5, z: -114.6, late: true, look: 0.06 },
  words: {
    go: "The line’s cut in three places. Follow it, and mend each one.", near: "The line’s whole again. The switch is in the hut where it ends.", nearAt: -94,
    safe: "the last safe spot you got to", waits: "Nothing out here but trees.", title: "The forest has its lights back", text: "There’s a lamp on every pole, and the deer have come out to look.",
  },
};
