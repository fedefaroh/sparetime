// The orchard with the power off, in plain boxes. x is across the rows, z runs north (minus), y is up. Metres.
export const boxes = [];   // solid: they stop people and shots
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "") => boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), tone, kind });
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
  return { x: x + off(1), z: z + off(2), r: 0.2 + ((i * 5 + k * 3) % 4) * 0.018, turn: i * 2.1 + k * 1.3 };
}));
for (const { x, z, r } of trees) box(x - r, x + r, 0, 2.5, z - r, z + r, 0.4, "tree");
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

/** Everything the rules, the picture and the words need to know about being here. */
export const ORCHARD = {
  id: "orchard", name: "the orchard", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes,
  parts: [99, -37, -78],
  grid: { x: -28, z: -113, wide: 56, deep: 114 }, inside: (x, z) => Math.abs(x) <= EDGE - 0.1 && z <= -0.3 && z >= NORTH, most: 20000, sky: 0.17, // nothing overhead but twigs and the moon
  flank: { x: 22, z: -3 }, see: "There! In the trees!", floor: (x, z) => (z < -99.6 || Math.abs(x) < 1.1 ? "stone" : "grass"),
  rise: { y: 4.6, z: -90, late: true }, job: JOB, litTo,
  words: {
    go: "Go up through the trees to the pump house.", near: "Start the pump. It’s loud, and they’ll all hear it.", nearAt: -86,
    safe: "the last safe spot you got to", waits: "The trees aren’t going anywhere.", title: "The orchard has its lights back", text: "They couldn’t stop the pump, and there’s a lamp lit on every tree.",
  },
};
