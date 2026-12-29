// The hotel with the power off, in plain boxes. x runs across the front, z runs north (minus), y is up. Metres.
export const boxes = [];   // solid: they stop people and shots
export const doors = [];   // { x, z, wide, along, box }: `along` is the way the wall runs. They're boxes too, until somebody walks into them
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

// The forecourt: a wall and gates behind you, a dry fountain, and a car nobody came back for.
box(-SIDE, -2, 0, 2.4, 0, 0.5, 0.4, "yard"); box(2, SIDE, 0, 2.4, 0, 0.5, 0.4, "yard"); box(-2, 2, 0, 2.2, 0.15, 0.3, 0.3, "gate");
for (const s of [-1, 1]) box(s * SIDE, s * (SIDE + 0.6), 0, 2.4, FRONT, 0.5, 0.4, "yard");
export const FOUNTAIN = { x: 0, z: -7.4 };
box(-1.7, 1.7, 0, 0.75, -9.1, -5.7, 0.55, "fountain"); box(-0.35, 0.35, 0.75, 1.9, -7.75, -7.05, 0.55, "fountain");
box(7.2, 11.4, 0.25, 0.95, -8.4, -6.6, 0.5, "car"); box(8.2, 10.6, 0.95, 1.42, -8.28, -6.72, 0.3, "car"); box(7.3, 11.3, 0, 0.25, -8.3, -6.7, 0.1, "car");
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
export const TABLES = [[-3.4, -36, 1], [3, -34.4, 0], [3.6, -40.8, 1], [-4.6, -42.4, 0], [0, -46.4, 1], [8.6, -41, 0], [-8.6, -47.6, 0]]; // the ones on their sides will hide you
for (const [x, z, over] of TABLES) if (over) box(x - 0.8, x + 0.8, 0, 1.45, z - 0.1, z + 0.1, 0.6, "round"); else box(x - 0.62, x + 0.62, 0, 0.74, z - 0.62, z + 0.62, 0.6, "round");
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

/** Everything the rules, the picture and the words need to know about being here. */
export const HOTEL = {
  id: "hotel", name: "the hotel", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes, doors,
  parts: [99, -28.5, -51], clearOf: 7,
  grid: { x: -21, z: -79, wide: 42, deep: 80 }, inside: (x, z) => Math.abs(x) <= SIDE - 0.3 && z <= -0.3 && z >= BACK, most: 14000, sky: 0.05,
  unlit: true, flank: { x: 19, z: -3 }, see: "There! In the hall!", floor: (x, z) => (z > FRONT ? "stone" : Math.abs(x) < OUT && z < SWING ? "stone" : "carpet"),
  job: JOB, rise: { x: 0, y: 5, z: 9, yaw: 0, cut: 1.5 }, // it's over in the boiler room, so you see it from the gates
  words: {
    go: "Get through the hotel to the boiler room. Walk into a door to open it.", near: "The switch is in the boiler room, on the back wall.", nearAt: -52,
    safe: "the last safe spot you got to", waits: "Nobody’s checking out.", title: "The hotel has its lights back", text: "Forty windows, and every one of them lit.",
  },
};
