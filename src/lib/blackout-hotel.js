// The hotel with the power off, in plain boxes. x runs across the front, z runs north (minus), y is up. Metres.
import { auto } from "./blackout-autos.js";
import { roundly } from "./blackout-trees.js";
export const boxes = [];   // solid: they stop people and shots
export const doors = [];   // { x, z, wide, along, box }: `along` is the way the wall runs. They're boxes too, until somebody walks into them
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "") => { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), tone, kind }; boxes.push(b); return b; };
export const START = { x: 0, z: -2.2, yaw: 0 };
export const SWITCH = { x: -2.4, y: 1.35, z: -77.4 };
export const HIGH = 3.2, HALL = 5.6, FRONT = -14, SIDE = 20, BACK = -78; // ceilings, the ballroom's ceiling, and the outside walls

const T = 0.1; // half a wall
/** A wall with ways through it. Each hole: { at, wide, from, to, door }. `along` is "x" or "z", and `c` is where it stands on the other. */
function wall(along, c, a, b, holes = [], { t = T, high = HIGH, kind = "wall", tone = 0.5 } = {}) {
  const put = (u0, u1, y0, y1) => u1 - u0 > 0.01 && y1 - y0 > 0.01 && (along === "x" ? box(u0, u1, y0, y1, c - t, c + t, tone, kind) : box(c - t, c + t, y0, y1, u0, u1, tone, kind));
  let u = Math.min(a, b);
  for (const { at, wide, from = 0, to = 2.25, door } of [...holes].sort((p, q) => p.at - q.at)) {
    put(u, at - wide / 2, 0, high); put(at - wide / 2, at + wide / 2, 0, from); put(at - wide / 2, at + wide / 2, to, high); u = at + wide / 2;
    if (door) { const [x, z] = along === "x" ? [at, c] : [c, at], h = wide / 2; doors.push({ x, z, wide, along, number: door === true ? 0 : door, box: along === "x" ? box(x - h, x + h, 0, to, z - 0.04, z + 0.04, 0.4, "door") : box(x - 0.04, x + 0.04, 0, to, z - h, z + h, 0.4, "door") }); }
  }
  put(u, Math.max(a, b), 0, high);
}
const D = 1.2, IN = 13.2, OUT = 10.6; // a door, and the two sides of a corridor

// The forecourt: a wall and gates behind you, a dry fountain, and two cars nobody came back for.
box(-SIDE, -2, 0, 2.4, 0, 0.5, 0.4, "yard"); box(2, SIDE, 0, 2.4, 0, 0.5, 0.4, "yard"); box(-2, 2, 0, 2.2, 0.15, 0.3, 0.3, "gate");
for (const s of [-1, 1]) box(s * SIDE, s * (SIDE + 0.6), 0, 2.4, FRONT, 0.5, 0.4, "yard");
export const FOUNTAIN = { x: 0, z: -7.4 };
box(-1.7, 1.7, 0, 0.75, -9.1, -5.7, 0.55, "fountain"); box(-0.35, 0.35, 0.75, 1.9, -7.75, -7.05, 0.55, "fountain");
/** The cars, which come apart as they do on Bell Row. */
export const autos = [];
const park = (x0, x1, z0, z1, along, own) => {
  const from = boxes.length; box(x0, x1, 0.25, 0.95, z0, z1, 0.5, "car");
  if (along) box(x0 + 0.12, x1 - 0.12, 0.95, 1.42, z0 + 1, z1 - 0.8, 0.3, "car"); else box(x0 + 1, x1 - 0.8, 0.95, 1.42, z0 + 0.12, z1 - 0.12, 0.3, "car");
  box(x0 + 0.1, x1 - 0.1, 0, 0.25, z0 + 0.1, z1 - 0.1, 0.1, "car"); autos.push(auto(autos.length, { x0, x1, z0, z1, along, ...own }, boxes.slice(from), boxes[from + 1]));
};
park(7.2, 11.4, -8.4, -6.6, false, { tone: 0.4 }); park(-17.4, -15.6, -9.6, -5.4, true, { tone: 0.62, alarm: true });
box(-10.8, -7.6, 0, 1.05, -6.6, -5.8, 0.4, "planter"); box(-14.5, -13.3, 0, 1.15, -10.6, -9.4, 0.5, "trunk"); box(14.2, 17.4, 0, 1.05, -11, -10.2, 0.4, "planter");

// Outside walls. The windows either side of the door have lost their glass, so they're two more ways in.
wall("x", FRONT, -SIDE, SIDE, [{ at: 0, wide: 2.6, to: 2.7 }, { at: -7, wide: 2.4, from: 0.8, to: 2.5 }, { at: 7, wide: 2.4, from: 0.8, to: 2.5 }], { t: 0.2, kind: "stone" });
wall("z", -SIDE, BACK, FRONT, [], { t: 0.2, kind: "stone" }); wall("z", SIDE, BACK, FRONT, [], { t: 0.2, kind: "stone" }); wall("x", BACK, -SIDE, SIDE, [], { t: 0.2, kind: "stone" });
// The lobby, with the bar on one side and the breakfast room on the other.
const NORTH = -30;
wall("z", -IN, NORTH, FRONT, [{ at: -21, wide: 2.4 }]); wall("z", IN, NORTH, FRONT, [{ at: -21, wide: 2.4 }]);
wall("x", NORTH, -SIDE, SIDE, [{ at: -16.6, wide: D, door: true }, { at: -11.9, wide: D, door: true }, { at: 0, wide: 2.4, to: 2.5, door: true }, { at: 11.9, wide: D, door: true }]);
box(-9.6, -4.4, 0, 1.1, -26.2, -25.4, 0.5, "desk"); box(-9.6, -8.8, 0, 1.1, -28.4, -26.2, 0.5, "desk");
for (const x of [-5, 5]) for (const z of [-17.6, -23.4]) if (!(x < 0 && z < -20)) box(x - 0.3, x + 0.3, 0, HIGH, z - 0.3, z + 0.3, 0.6, "pillar");
box(-3.8, -1.7, 0, 0.98, -20.6, -19.7, 0.4, "sofa"); box(2.2, 4.1, 0, 0.98, -26.6, -25.7, 0.4, "sofa"); box(1.6, 2.9, 0, 1.15, -18.6, -17.7, 0.5, "trunk");
export const PLINTHS = [-2.3, 2.3]; // either side of the ballroom doors, each with a vase on it
for (const x of PLINTHS) box(x - 0.18, x + 0.18, 0, 1, -29.78, -29.42, 0.6, "plinth");
// The stairs, with half the beds in the place pushed down them.
export const STAIRS = { x0: 8, x1: 11, z0: -28.6, z1: -22.6 };
for (let i = 0; i < 4; i++) box(8, 11, 0, 0.18 * (i + 1), -28.6, -22.6 - i * 0.32, 0.5, "stair");
box(8, 11, 0, HIGH, -28.6, -24.2, 0.4, "pile"); box(7.8, 8, 0, 1.1, -28.6, -22.6, 0.5, "rail");
// The bar and the breakfast room.
box(-18.4, -17.6, 0, 1.12, -26.6, -19, 0.5, "bar"); box(-19.8, -19.3, 0, 2.2, -26.4, -19.2, 0.4, "shelf"); box(-16, -14.8, 0, 1.05, -17.4, -16.6, 0.5, "turned"); box(-15.4, -14.6, 0, 1.05, -26.6, -25.4, 0.5, "turned");
box(15, 16.2, 0, 1.05, -18, -17.2, 0.5, "turned"); box(17.4, 18.2, 0, 1.05, -23.8, -22.6, 0.5, "turned"); box(14.4, 15.6, 0, 0.75, -26.6, -25.4, 0.5, "table"); box(17.6, 19.6, 0, 1.0, -29.4, -28.7, 0.5, "shelf");

// Two long corridors, with four rooms off the outside of each.
export const ROOMS = []; const END = -62, FAR = -66.6;
for (const s of [-1, 1]) {
  const nums = s < 0 ? [1, 2, 3, 4] : [5, 6, 7, 8], at = (z) => ({ at: z, wide: D });
  wall("z", s * IN, END, NORTH, nums.map((n, i) => ({ ...at(-34 - i * 8), door: n }))); wall("z", s * IN, FAR, END);
  wall("z", s * OUT, FAR, NORTH, [{ at: s < 0 ? -36 : -46, wide: D, door: true }]);
  for (let i = 0; i < 4; i++) {
    const near = NORTH - i * 8, through = (s < 0 ? i === 0 || i === 2 : i === 1) ? [{ at: s * 18.4, wide: 1.2, to: 2.1 }] : []; // where somebody has come through the wall
    wall("x", near - 8, s * SIDE, s * IN, through);
    ROOMS.push({ s, z: near, number: nums[i] });
    box(s * 17.6, s * 19.7, 0, 0.62, near - 3, near - 1.4, 0.7, "bed"); box(s * 13.5, s * 14.1, 0, 2.1, near - 7.4, near - 6, 0.4, "wardrobe");
    if ((i + (s > 0)) % 2) box(s * 15.2, s * 16.6, 0, 1.15, near - 5.7, near - 5.45, 0.7, "mattress"); else box(s * 15.4, s * 16.4, 0, 1, near - 6.4, near - 5.8, 0.45, "drawers");
  }
  box(s * SIDE, s * IN, 0, HIGH, BACK, END, 0.5, "solid");
}
box(-12.9, -12.3, 0, 1.05, -48.8, -47.6, 0.5, "trolley"); box(11, 11.6, 0, 1.05, -38.8, -37.6, 0.5, "trolley"); box(-11.5, -10.9, 0, 1.0, -57, -56, 0.5, "trunk"); box(12.4, 12.9, 0, 0.95, -56, -54.8, 0.5, "drawers");

// The ballroom, set for a dinner that never got as far as the soup.
const SWING = -52;
wall("x", SWING, -OUT, OUT, [{ at: -6, wide: 1.4, door: true }, { at: 6, wide: 1.4, door: true }], { high: HALL });
wall("x", NORTH, -OUT, OUT, [{ at: 0, wide: 21, to: HIGH }], { high: HALL }); for (const s of [-1, 1]) { box(s * (OUT - 0.1), s * (OUT + 0.1), HIGH, HALL, SWING, NORTH, 0.5, "wall"); }
for (const x of [-6.6, 6.6]) for (const z of [-35.4, -46.6]) box(x - 0.32, x + 0.32, 0, HALL, z - 0.32, z + 0.32, 0.6, "pillar");
export const TABLES = [[-3.4, -36, 1], [3, -34.4, 0], [3.8, -43.4, 1], [-4.6, -42.4, 0], [0, -46.4, 1], [8.6, -41, 0], [-8.6, -47.6, 0]]; // the ones on their sides will hide you
for (const [x, z, over] of TABLES) if (over) box(x - 0.8, x + 0.8, 0, 1.45, z - 0.05, z + 0.05, 0.6, "round"); else box(x - 0.62, x + 0.62, 0, 0.74, z - 0.62, z + 0.62, 0.6, "round");
box(6.8, 8.7, 0, 1.12, -51, -49.6, 0.15, "piano");
// The kitchen, the passage behind it, and the boiler room.
wall("x", -64, -OUT, OUT, [{ at: 0.4, wide: 1.4, door: true }]); wall("x", FAR, -OUT, OUT, [{ at: 4.6, wide: D, door: true }]); for (const s of [-1, 1]) { box(s * OUT, s * IN, 0, HIGH, FAR, FAR - 0.2, 0.5, "wall"); box(s * 6.6, s * IN, 0, HIGH, BACK, FAR - 0.2, 0.5, "solid"); }
wall("z", OUT, FAR, -64, [{ at: -65.3, wide: 2.4 }]); wall("z", -OUT, FAR, -64, [{ at: -65.3, wide: 2.4 }]);
box(-7.6, -2.4, 0, 1, -56.6, -55.7, 0.7, "steel"); box(2.2, 7.4, 0, 1, -56.6, -55.7, 0.7, "steel"); box(-7.6, -2.4, 0, 1, -61, -60.1, 0.7, "steel"); box(3.4, 7.8, 0, 1, -61, -60.1, 0.7, "steel");
box(-10.4, -9.6, 0, 1.05, -62.6, -54, 0.5, "range"); box(9.5, 10.4, 0, 2.1, -62.6, -59.6, 0.5, "steel"); box(-8.6, -7.6, 0, 1, -66.4, -65.9, 0.5, "trunk");
box(-6.2, -4.4, 0, 2.3, -76.4, -72.6, 0.4, "boiler"); box(-2.2, 0.2, 0, 1.1, -71.8, -71, 0.5, "coal"); box(5, 6.4, 0, 1.15, -74.8, -73.6, 0.5, "trunk"); box(1.6, 2, 0, HIGH, -73.2, -72.8, 0.5, "pillar");
box(-3.2, -1.6, 0, 2.1, -77.8, -77.4, 0.6, "metal");
// Ceilings: one over everything, and a higher one for the ballroom.
box(-SIDE, SIDE, HIGH, HIGH + 0.3, NORTH, FRONT, 0.4, "ceiling"); box(-SIDE, -OUT, HIGH, HIGH + 0.3, SWING, NORTH, 0.4, "ceiling"); box(OUT, SIDE, HIGH, HIGH + 0.3, SWING, NORTH, 0.4, "ceiling"); box(-SIDE, SIDE, HIGH, HIGH + 0.3, BACK, SWING, 0.4, "ceiling"); box(-OUT, OUT, HALL, HALL + 0.3, SWING, NORTH, 0.4, "ceiling");

/** The crew's lamps. Each can be shot out. `hang` is how high up it's hung from; the rest stand on legs. */
export const LAMPS = [[4.6, 2.5, -11, 11], [-1.4, 2.5, -23.8, 12], [-11.9, 2.55, -42, 10, HIGH], [0.6, 3.4, -41, 14, HALL], [11.9, 2.55, -53, 10, HIGH], [0, 2.55, -58.4, 11, HIGH], [1.2, 2.55, -70.2, 10, HIGH]].map(([x, y, z, r, hang = 0]) => ({ x, y, z, r, hang }));
/** Where the crew are, and what they're like. `to` is the other end of a walk. */
export const CREW = [
  { kind: "lamp", x: 5.4, z: -12.4, to: [-9, -11.8], part: 0 },
  { kind: "steady", x: -6.8, z: -27.4, part: 0 },
  { kind: "rush", x: 6.4, z: -21, to: [6.4, -16], part: 0 },
  { kind: "round", x: -16.4, z: -22.4, part: 0 },
  { kind: "steady", x: -11.9, z: -44, to: [-11.9, -33], part: 1 },
  { kind: "rush", x: -16.6, z: -44.6, part: 1 },
  { kind: "steady", x: -1, z: -44, to: [-8, -39], part: 1 },
  { kind: "steady", x: 6.6, z: -49, part: 1 },
  { kind: "steady", x: 11.9, z: -50, to: [11.9, -34], part: 1 },
  { kind: "round", x: 15.8, z: -47.8, part: 1 },
  { kind: "rush", x: -4.6, z: -58.4, to: [1, -58.4], part: 2 },
  { kind: "steady", x: 8.4, z: -57.6, part: 2 },
  { kind: "round", x: 9, z: -65.3, to: [-6, -65.3], part: 2 },
];
/** Guns lying about: one behind the bar, one on the bed in number seven. */
export const LOOSE = [{ kind: "shotgun", x: -18, y: 1.17, z: -22.4 }, { kind: "smg", x: 18.4, y: 0.7, z: -48.2 }];
/** Places to start again from, once you've got that far. */
export const STARTS = [START, { x: -14.4, z: -28.4, yaw: 0 }, { x: -11.9, z: -39.4, yaw: 0 }, { x: -11.2, z: -60.4, yaw: 0 }];

/**
 * What there is to do here: the boiler room's locked, and the porter's key is hanging in a wardrobe in one of the rooms. The book on the desk says which
 * three it could be. `rooms` is where you stand to look in each, `lock` the door it opens, `inside` whoever's been shut in behind it, and `hunt` who comes
 * to see what the noise was once you've got it: [seconds after, kind, way in].
 */
const JOB = {
  rooms: ROOMS.map(({ s, z, number }) => ({ number, x: s * 14.85, z: z - 6.7 })),
  book: { x: -7.4, z: -24.8 }, lock: { x: 4.6, z: FAR },
  inside: [{ kind: "steady", x: 3.8, z: -75.6, part: 2 }, { kind: "rush", x: 0.8, z: -76.4, part: 2, from: 1 }],
  more: [{ kind: "steady", x: 16.4, z: -35.2, part: 1, from: 1 }, { kind: "steady", x: -16.8, z: -59.6, part: 1, from: 1 }, { kind: "round", x: 16.8, z: -59.4, part: 1, from: 2 }],
  ways: [[0, -12.4], [-16.8, -16], [16.8, -20.4], [7.8, -58.2]],
  hunt: [[2, "steady", 0], [3.5, "rush", 3], [6, "steady", 1], [11, "round", 2]], huntHard: [[4, "lamp", 0], [9, "rush", 1]],
};

// Every door is wood, and a shot goes through it, but the boiler room's, which is iron.
for (const d of doors) if (d.x === 4.6 && d.z === FAR) d.box.iron = true; else d.box.thin = true;
/** Each leaf of a door: { side, u0, u1 }, where it starts and ends along the wall, hinge first. Wide ones have two. */
export const leavesOf = ({ x, z, wide, along }) => (wide > 1.3 ? [-1, 1] : [-1]).map((side) => { const c = along === "x" ? x : z, s = along === "x" ? side : -side, hinge = c + (s * wide) / 2; return { side, u0: hinge, u1: wide > 1.3 ? c : c - (s * wide) / 2 }; });

// The floors above, and a tower on each end, which are only there to stop a shot.
box(-SIDE, SIDE, HIGH + 0.3, 13.4, -29.6, FRONT + 0.18, 0.6, "front"); for (const s of [-1, 1]) box(s * 17 - 2.7, s * 17 + 2.7, 13.4, 16.4, -20, FRONT + 0.3, 0.6, "front");

// What breaks. Each is a box a shot can go through, and a `kind`; `set` is what's drawn again along with it.
export const glass = [];
const put = (kind, x0, x1, y0, y1, z0, z1, more) => glass.push({ kind, x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), ...more });
const stood = (kind, x, y, z, r, tall, set, more) => put(kind, x - r, x + r, y, y + tall, z - r, z + r, { x, z, r, tall, set, ...more });
/** Something flat on a wall, by its middle: one that looks along the hotel (`zs` is which way), or one that looks across it, towards the middle or, with `away`, from it. */
const facing = (kind, x, y, at, wide, high, zs, more) => put(kind, x - wide / 2, x + wide / 2, y - high / 2, y + high / 2, at - 0.03, at + 0.03, { zs, at, ...more });
const across = (kind, s, face, y, z, wide, high, away, more) => put(kind, s * face - 0.03, s * face + 0.03, y - high / 2, y + high / 2, z - wide / 2, z + wide / 2, { s: away ? -s : s, face: away ? -face : face, ...more });
// The front: six windows downstairs, thirty above, and one on each side of each tower. They come first, in the order they're drawn.
for (const s of [-1, 1]) for (const x of [11, 14.2, 17.4]) facing("pane", s * x, 1.62, FRONT + 0.21, 1.24, 1.7, 1, { lit: true, floor: 0 });
[5, 7.9, 10.8].forEach((y, i) => { for (let k = 0; k < 10; k++) facing("pane", -18 + k * 4, y, FRONT + 0.21, 1.24, 1.7, 1, { lit: true, floor: i + 1 }); });
for (const s of [-1, 1]) for (const o of [-1.1, 1.1]) facing("pane", s * 17 + o, 14.9, FRONT + 0.32, 1.24, 1.7, 1, { lit: true, floor: 4 });
export const PANES = glass.length;
// The window in every bedroom, and the mirrors: on the corridor walls, in half the bedrooms, in the lobby, and two tall ones at the end of the ballroom.
for (const { s, z } of ROOMS) across("pane", s, 19.72, 1.65, z - 5.1, 1.2, 1.5, false, { own: "window" });
for (const s of [-1, 1]) for (const z of [-38, -46, -54]) across("looking", s, 13.05, 1.62, z, 0.8, 1.05, false, { set: "mirrors" });
for (const { s, z, number } of ROOMS) if (number % 2 === 0) facing("looking", s * 16.05, 1.6, z - 0.145, 0.7, 1, -1, { set: "mirrors" });
facing("looking", 5.9, 1.7, -29.855, 1.1, 1.5, 1, { set: "mirrors" }); for (const x of [-2.6, 2.6]) facing("looking", x, 2.15, -51.855, 1.9, 2.5, 1, { set: "mirrors" });
// Pictures: one to each stretch of corridor, and one in each of the other bedrooms. `out` is which way it looks.
for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -33 - i * 4; if (Math.abs(z - (s < 0 ? -36 : -46)) > 1.4 && z > -62) across("picture", s, 10.73, 1.6, z, 1, 0.7, true, { set: "pictures", out: [s, 0], tone: 0.2 + speck(i, s) * 0.4 }); }
for (const { s, z, number } of ROOMS) if (number % 2) facing("picture", s * 16.05, 1.65, z - 0.13, 0.7, 0.7, -1, { set: "pictures", out: [0, -1], tone: 0.25 + speck(z, s) * 0.3 });
// The doors: a panel at the bottom of each leaf and one at the top, which is glass in the wide ones. Once one's out you can see through, and so can they.
doors.forEach((d, leaf) => {
  if (d.box.iron) return; const two = d.wide > 1.3, h = d.wide > 2 ? 2.5 : 2.25;
  for (const { side, u0, u1 } of leavesOf(d)) for (const up of [false, true]) {
    const s = Math.sign(u1 - u0), edge = two && up ? 0.24 : 0.16, a = u0 + s * edge, b = u1 - s * edge, [y0, y1] = !up ? [0.2, 0.92] : two ? [1.3, h - 0.35] : [1.12, h - 0.2], kind = two && up ? "port" : "panel";
    if (d.along === "x") put(kind, a, b, y0, y1, d.z - 0.05, d.z + 0.05, { leaf, side, up }); else put(kind, d.x - 0.05, d.x + 0.05, y0, y1, a, b, { leaf, side, up });
  }
});
// Vases, each with something dry in it. Then what's on the tables, the shelves and the bar.
for (const [x, y, z, r, tall] of [...PLINTHS.map((x) => [x, 1, -29.6, 0.14, 0.5]), [-4.8, 1.1, -25.8, 0.1, 0.34], [-18, 1.12, -19.35, 0.1, 0.34], [19.3, 1, -29.05, 0.11, 0.38], [12.65, 0.95, -55.4, 0.11, 0.38], ...ROOMS.filter((_, i) => i % 4 % 2 !== Number(i < 4 ? 1 : 0)).map(({ s, z }) => [s * 15.7, 1, z - 6.1, 0.09, 0.3])]) stood("vase", x, y, z, r, tall, "vases");
for (const y of [0.75, 1.25, 1.75]) for (let i = 0; i < 30; i++) if (speck(i, y) > 0.25) { const z = -26.2 + i * 0.235; stood("bottle", -19.5, y, z, 0.042, 0.29, `bar${y}`, { x1: -19.28, z0: z - 0.06, z1: z + 0.06 }); } // in front of the shelf that stops a shot
stood("bottle", 15.05, 0.75, -26, 0.042, 0.29, "tables");
for (const [x, z, over] of TABLES) if (!over) for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.8; stood("wine", x + Math.cos(a) * 0.38, 0.75, z + Math.sin(a) * 0.38, 0.045, 0.17, "tables"); }
for (let i = 0; i < 5; i++) for (let k = 0; k < 9; k++) if (speck(i, k) > 0.35) stood("bottle", 6.2, 0.44 + i * 0.5, -71.4 + k * 0.4, 0.11, 0.18 + speck(k, i) * 0.1, "jars");
for (const q of boxes.filter((b) => b.kind === "steel" && b.y1 < 1.5)) for (let i = 0; i < 5; i++) { const x = q.x0 + 0.5 + i * 0.95, z = (q.z0 + q.z1) / 2 + (speck(i, q.x0) - 0.5) * 0.3; if (x < q.x1 - 0.2 && speck(i, q.z0) <= 0.5) stood("plates", x, 1, z, 0.14, 0.03 * (i + 3), "plates"); }
for (let i = 0; i < 5; i++) stood("plates", 17.75 + i * 0.3, 1, -29.05, 0.11, 0.16, "plates");
for (const { s, z } of ROOMS) stood("bedlamp", s * 19.45, 0.55, z - 3.5, 0.17, 0.43, "bedside");
put("piano", 6.8, 8.7, 0, 1.12, -51, -49.6); // it can't be broken, only played
// What lights the place once there's power: a lamp between each pair of doors, a shade here and there, and three chandeliers, which come down.
{ let n = 0; const lamp = (x, y, z, reach, hung) => put("lantern", x - 0.09, x + 0.09, y, y + 0.2, z - 0.09, z + 0.09, { n: n++, x, y, z, reach, hung });
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) lamp(s * 13.01, 1.94, -32 - i * 4, 6.5);
  for (const x of [-1.75, 1.75]) lamp(x, 2.15, FRONT + 0.5, 9);
  for (const [x, y, z, reach] of [[SWITCH.x, 2.45, -76.6, 9], [-16, 2.2, -20.2, 8], [-16, 2.2, -25.4, 8], [16.4, 2.3, -21.6, 9], [-4.6, 2.5, -58.4, 9], [4.8, 2.5, -58.4, 9], [0, 2.6, -65.3, 9], [2.4, 2.5, -70.6, 8]]) lamp(x, y, z, reach, HIGH);
  for (const { s, z } of ROOMS) lamp(s * 16.4, 2.5, z - 4, 6, HIGH);
  for (const [x, y, z, r] of [[0, HIGH, -19.4, 0.5], [-5.4, HALL, -41, 0.9], [5.4, HALL, -41, 0.9]]) put("chandelier", x - r, x + r, y - r * 1.3, y - r * 0.8, z - r, z + r, { n: n++, x, y: y - r * 1.3, z, top: y, r, reach: 13 }); }
for (const one of autos) glass.push(...one.glass);
glass.forEach((g, i) => { g.i = i; });

const WALLS = new Set(["wall", "solid"]);
/** A shot into something that isn't as square as the box that stopped it, or that's papered over. */
export function touch(at, n, b) {
  if (!b) return null;
  if (b.iron) return { stuff: "metal", out: 0 };
  const mid = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
  if (!n[1] && b.kind === "pillar") return at[1] < 0.3 || at[1] > b.y1 - 0.3 ? { stuff: "stone", out: 0 } : { stuff: "plaster", ...roundly(at, n, mid, ((b.x1 - b.x0) / 2) * (0.92 - 0.09 * ((at[1] - 0.3) / (b.y1 - 0.6)))) };
  if (!n[1] && b.kind === "fountain") return { stuff: "stone", ...roundly(at, n, mid, b.x1 > 1 ? (at[1] < 0.62 ? 1.72 : 1.82) : at[1] < 1.5 ? 0.22 : 0.4) };
  if (!n[1] && b.kind === "round") { const over = TABLES.some(([x, z, on]) => on && x === mid[0] && z === mid[1]); if (over) return Math.hypot(at[0] - mid[0], at[1] - 0.72) > 0.78 ? { stuff: "wood", out: 0, bare: true } : { stuff: "wood", out: 0 }; return at[1] < 0.28 ? { stuff: "wood", out: 0, bare: true } : { stuff: "soft", ...roundly(at, n, mid, 0.74) }; }
  if (WALLS.has(b.kind)) return { stuff: "plaster", out: 0 };
  if (b.kind === "stone" && !n[1] && (Math.abs(n[0]) ? Math.sign(n[0]) !== Math.sign(at[0]) : n[2] * (at[2] + 46) < 0)) return { stuff: "plaster", out: Math.abs(n[0]) ? 0.012 : 0 }; // from indoors
  return null;
}

/** The rooms there are to go into: where the door is, where to stand outside it, three places to look from, and how many ways in there are. */
const SAID = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
const rooms = [
  ...ROOMS.map(({ s, z, number }) => ({ called: `in number ${SAID[number - 1]}`, x0: Math.min(s * 13.3, s * 19.8), x1: Math.max(s * 13.3, s * 19.8), z0: z - 7.9, z1: z - 0.1, door: [s * IN, z - 4], out: [s * 11.9, z - 4], corners: [[s * 15, z - 1.4], [s * 18.6, z - 4.6], [s * 17.4, z - 7]], ways: [5, 8].includes(number) ? 1 : 2 })),
  { called: "in the bar", x0: -19.8, x1: -13.3, z0: -29.9, z1: -14.2, door: [-IN, -21], out: [-11.6, -21], corners: [[-15, -15.4], [-16.2, -22.6], [-14.4, -28.2]], ways: 2 },
  { called: "in the breakfast room", x0: 13.3, x1: 19.8, z0: -29.9, z1: -14.2, door: [IN, -21], out: [11.6, -21], corners: [[17.6, -15.6], [16.2, -21.4], [18.6, -26.8]], ways: 1 },
  { called: "in the boiler room", x0: -6.5, x1: 6.5, z0: BACK + 0.2, z1: FAR - 0.1, door: [4.6, FAR], out: [4.6, -65.3], corners: [[3.4, -69.4], [-1, -74.4], [3.8, -76.2]], ways: 1 },
];
/** Where people start from when it's everybody for themselves, well away from each other. */
const APART = [[0, -3.2], [-13, -12.4], [14.6, -4.6], [-15, -27.6], [16.4, -20.4], [-16, -43.6], [-16.4, -59.6], [16.4, -39.4], [17, -56], [0, -38.8], [0.8, -58.4], [2.8, -70.4], [11.9, -64.6], [1, -23.4]];
/** What the two ways of playing need to know; blackout-street.js says what each of them is. With `rooms` they go in by more than one way at once, and with `round` they'll go about to get at you from the side. */
const MATCH = {
  mid: -40, half: 38, ends: [-7, -60], deep: 30, back: 46, side: 18, long: [-76, -2], pull: 0.02, round: true, rooms, haunts: rooms.map((r) => r.out), line: () => 0,
  inside: (x, z) => rooms.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1), within: (x, z) => z > -77.4 && z < -0.6 && Math.abs(x) < 19.6, fresh: (x, z) => z > FAR, // nobody begins in the boiler room, which has the one way out
  rows: [[[-3.4, -3.4], [3.2, -3.6], [-6.2, -3.6], [5.6, -4.4]], [[-4, -58.4], [2.6, -58.4], [0, -62.6], [8.4, -57.4], [-5.6, -65.3]]],
  where(w, { x, z }) {
    const room = rooms.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1); if (room) return room.called;
    return z > FRONT ? "out front" : z > NORTH ? "in the lobby" : Math.abs(x) > OUT ? `in the ${x < 0 ? "left" : "right"}-hand corridor` : z > SWING ? "in the ballroom" : z > -64 ? "in the kitchen" : "behind the kitchen";
  },
};

/** Everything the rules, the picture and the words need to know about being here. */
export const HOTEL = {
  id: "hotel", name: "the hotel", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes, doors, glass, autos, touch, apart: APART, match: MATCH, lanterns: glass.filter((g) => g.kind === "lantern" || g.kind === "chandelier"),
  parts: [99, -28.5, -51], clearOf: 7,
  grid: { x: -21, z: -79, wide: 42, deep: 80 }, inside: (x, z) => Math.abs(x) <= SIDE - 0.3 && z <= -0.3 && z >= BACK, most: 14000, sky: 0.05,
  unlit: true, flank: { x: 19, z: -3 }, see: "There! In the hall!", floor: (x, z) => (z > FRONT ? "stone" : Math.abs(x) < OUT && z < SWING ? "stone" : "carpet"),
  job: JOB, rise: { x: 0, y: 5, z: 9, yaw: 0, cut: 1.5 }, // it's over in the boiler room, so you see it from the gates
  words: {
    go: "Get through the hotel to the boiler room. Walk into a door to open it.", near: "The switch is in the boiler room, on the back wall.", nearAt: -52,
    safe: "the last safe spot you got to", waits: "Nobody’s checking out.", title: "The hotel has its lights back", text: "Forty windows, and every one of them lit.",
  },
};
