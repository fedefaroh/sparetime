// The High Street with the power off, in plain boxes. x is across the road, z runs north (minus), y is up. Metres.
export const boxes = [];   // solid: they stop people and shots
export const panes = [];   // windows that light up when the power's back: { x, y, z, w, h, side }
export const START = { x: 0, z: -2.5, yaw: 0 };
export const SWITCH = { x: 0, y: 1.35, z: -77.55 };
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "") => boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), tone, kind });
const FRONT = 8, BACK = 16;
/** A box measured in from a shop front: `a` to `b` metres behind it. */
const shopBox = (s, a, b, y0, y1, z0, z1, tone, kind) => box(s * (FRONT + a), s * (FRONT + b), y0, y1, z0, z1, tone, kind);
const lights = (s, z, w, up) => { for (const at of up) for (const off of [-w / 4, w / 4]) panes.push({ x: s * (FRONT - 0.03), y: at, z: z + off, w: 1.1, h: 1.3, side: s }); };

/** A shut shop: solid, with a doorway deep enough to stand in. */
function shut(s, z, tone, h) {
  const [near, far, door] = [z, z - 8, z - 3.1 - (s < 0 ? 1.4 : 0)];
  shopBox(s, 1.35, BACK - FRONT, 0, h, far, near, tone);
  shopBox(s, 0, 1.35, 0, h, door + 0.95, near, tone);
  shopBox(s, 0, 1.35, 0, h, far, door - 0.95, tone);
  shopBox(s, 0, 1.35, 2.5, h, door - 0.95, door + 0.95, tone);
  shopBox(s, 1.3, 1.36, 0, 2.2, door - 0.55, door + 0.55, tone * 0.45, "door");
  lights(s, z - 4, 8, [4.2]);
  shopBox(s, -0.12, 0, 2.75, 3.3, far + 0.3, near - 0.3, tone * 1.5, "sign");
}
/** An open one, with its glass gone. `on` and `back` are ways through to the shops either side. */
function open(s, z, tone, h, { on = false, back = false } = {}) {
  const [near, far] = [z, z - 8], door = z - 1.7;
  shopBox(s, 0, 0.3, 0, h, near - 0.7, near, tone);
  shopBox(s, 0, 0.3, 0, h, door - 1.35, door - 1, tone);
  shopBox(s, 0, 0.3, 0, 0.85, far, door - 1.35, tone);
  shopBox(s, 0, 0.3, 0, h, far, far + 0.6, tone);
  shopBox(s, 0, 0.3, 2.5, h, far, near, tone);
  shopBox(s, 0.3, BACK - FRONT, 3, h, far, near, tone * 0.8, "ceiling");
  shopBox(s, BACK - FRONT - 0.3, BACK - FRONT, 0, 3, far, near, tone);
  for (const [at, way] of [[near - 0.15, back], [far, on]]) {
    if (!way) shopBox(s, 0.3, BACK - FRONT, 0, 3, at, at + 0.15, tone);
    else {
      shopBox(s, 0.3, 4.6, 0, 3, at, at + 0.15, tone);
      shopBox(s, 6.1, BACK - FRONT, 0, 3, at, at + 0.15, tone);
      shopBox(s, 4.6, 6.1, 2.3, 3, at, at + 0.15, tone);
    }
  }
  shopBox(s, 3, 3.6, 0, 1.05, far + 1.4, far + 5, 0.5, "wood");
  shopBox(s, 6.6, 7.6, 0, 2, far + 2.4, far + 5.2, 0.42, "wood");
  lights(s, z - 4, 8, [4.2]);
  shopBox(s, -0.12, 0, 2.75, 3.3, far + 0.3, near - 0.3, tone * 1.5, "sign");
}
box(-BACK, BACK, 0, 5, 0, 1, 0.36);
for (const s of [-1, 1]) box(s * FRONT, s * BACK, 0, 6, -6, 0, 0.34);
shut(-1, -6, 0.4, 6.2); open(-1, -14, 0.36, 5.6, { on: true }); open(-1, -22, 0.44, 6.4, { back: true });
shut(-1, -30, 0.34, 5.8); shut(-1, -38, 0.42, 6.6); open(-1, -46, 0.38, 5.7); shut(-1, -54, 0.4, 6.1);
shut(1, -6, 0.37, 5.7); shut(1, -14, 0.43, 6.5); shut(1, -22, 0.35, 5.9); open(1, -30, 0.41, 6.3, { on: true });
open(1, -38, 0.37, 5.6, { back: true }); shut(1, -46, 0.44, 6.4); shut(1, -54, 0.36, 5.8);
// What's been left in the road.
const car = (x0, x1, z0, z1, along = true) => {
  box(x0, x1, 0.25, 0.95, z0, z1, 0.5, "car");
  if (along) box(x0 + 0.12, x1 - 0.12, 0.95, 1.42, z0 + 1, z1 - 0.8, 0.3, "car"); else box(x0 + 1, x1 - 0.8, 0.95, 1.42, z0 + 0.12, z1 - 0.12, 0.3, "car");
  box(x0 + 0.1, x1 - 0.1, 0, 0.25, z0 + 0.1, z1 - 0.1, 0.1, "car");
};
car(2.1, 3.9, -16.2, -12);
box(-6.7, -5.3, 0, 1.15, -20.4, -19, 0.55, "wood"); box(-6.4, -5.6, 1.15, 1.75, -20.1, -19.3, 0.5, "wood");
box(-3.6, -1.5, 0.2, 2.35, -32.2, -27, 0.6, "van"); box(-3.5, -1.6, 0, 0.2, -32, -27.2, 0.1, "van");
box(3.6, 6.2, 0, 1.05, -31.3, -30.1, 0.5, "wood");
box(0.2, 1.7, 0, 1.15, -39.4, -38, 0.55, "wood"); box(4.9, 6.3, 0, 1.15, -44.4, -43, 0.5, "wood");
car(-5, -0.8, -48.8, -47, false);
box(2.4, 5.6, 0, 1.05, -53, -52.5, 0.48, "stone"); box(-6.8, -5.3, 0, 1.2, -57.4, -56, 0.55, "wood");
// The yard at the top, where the switch is.
for (const s of [-1, 1]) { box(s * 14, s * 15, 0, 4, -79, -62, 0.33); box(s * 14, s * BACK, 0, 6, -62.3, -62, 0.3); }
box(-15, 15, 0, 4, -79, -78, 0.36);
box(-7, -2.4, 0, 1.05, -66, -65.5, 0.48, "stone"); box(3, 8, 0, 1.05, -67, -66.5, 0.48, "stone");
box(9, 11.6, 0, 1.6, -73, -71, 0.5, "metal"); box(-12, -7, 0, 2.5, -74.6, -72, 0.46, "metal");
box(-1.2, 1.2, 0, 1.15, -71.4, -70, 0.55, "wood");
box(-0.8, 0.8, 0, 2.1, -78, -77.6, 0.6, "metal");
/** The street's own lamps, which are off until the end. */
export const posts = [-10, -26, -42, -58].flatMap((z) => [{ x: -5.2, z }, { x: 5.2, z: z - 6 }]);
for (const { x, z } of posts) box(x - 0.07, x + 0.07, 0, 4.2, z - 0.07, z + 0.07, 0.25, "post");
/** The crew's lamps. Each can be shot out. */
export const LAMPS = [[-4.6, 2.5, -22.5, 11], [-12.6, 2.6, -26, 8], [4.9, 2.5, -36, 11], [12.4, 2.6, -42, 8], [-3.4, 2.5, -51, 11], [7.2, 2.9, -69, 12], [-5.2, 2.9, -69.5, 12]].map(([x, y, z, r]) => ({ x, y, z, r, hang: Math.abs(x) > 8 ? 3 : 0 })); // `hang` is how high up it's hung from; the rest stand on legs
/** Where the crew are, and what they're like. `to` is the other end of a walk. */
export const CREW = [
  { kind: "lamp", x: -1, z: -21, to: [3.5, -24], part: 0 },
  { kind: "steady", x: -6.2, z: -24.5, face: Math.PI + 0.4, part: 0 },
  { kind: "steady", x: 3, z: -34.5, to: [3, -40], part: 1 },
  { kind: "rush", x: -4.8, z: -36.5, part: 1 },
  { kind: "round", x: 11, z: -39.6, part: 1 },
  { kind: "steady", x: -2, z: -52.5, part: 1 },
  { kind: "rush", x: 5, z: -60, to: [-4, -60], part: 2 },
  { kind: "steady", x: 6, z: -69.5, part: 2 },
  { kind: "steady", x: -4.4, z: -68, part: 2 },
];
/** What there is to do here besides the switch: the fuse has been taken out of it, and once it's back in you have to get home down a lit street. */
const JOB = {
  fuses: [{ x: -11.3, y: 1.12, z: -28.2 }, { x: 11.3, y: 1.12, z: -44.2 }], // on the counters of the two shops with a light on
  home: -5.5, // how far back down is far enough
  back: [{ x: 0, z: -68.6, yaw: Math.PI }, { x: 8.6, z: -57.1, yaw: Math.PI / 2 }, { x: -8.6, z: -35.2, yaw: -Math.PI / 2 }], // where to start again from on the way
  ways: [[-14.6, -49], [14.6, -41], [-3, -1.6], [3, -1.6]],
  // One stands guard in each lit shop, with their back to the way through from next door. `y` is somebody at an upstairs window.
  more: [
    { kind: "steady", x: -10.6, z: -23.9, face: -Math.PI / 2, part: 0 },
    { kind: "steady", x: 10.4, z: -45.2, face: Math.PI / 2, part: 1 },
    { kind: "steady", x: 7.8, y: 2.75, z: -48, part: 1, from: 1 },
    { kind: "steady", x: -7.8, y: 2.75, z: -36, part: 1, from: 2 },
    { kind: "steady", x: 7.8, y: 2.75, z: -20, part: 0, from: 2 },
    { kind: "round", x: -1, z: -62, to: [-9, -64], part: 2, from: 2 },
  ],
  // Who comes when the lights do: [seconds after, kind, way in].
  last: [[1.5, "rush", 0], [2.5, "steady", 1], [7, "steady", 2], [8, "rush", 3], [15, "round", 0], [16, "steady", 2]],
  lastHard: [[4, "rush", 1], [10, "round", 1], [12, "steady", 3], [18, "rush", 2]],
  rise: { y: 3.4, z: -7, face: 0 },
};
/** For Dead Hours: where you begin, the doorways and dark corners they come out of, and where there can be a box of rounds. */
const DEAD = {
  start: { x: -0.8, z: -35.5, yaw: 0 },
  doors: [[-8.6, -10.5], [-8.6, -34.5], [-8.6, -42.5], [-8.6, -58.5], [8.6, -9.1], [8.6, -17.1], [8.6, -25.1], [8.6, -49.1], [8.6, -57.1], [-14.6, -49], [14.6, -41], [-13, -76.9], [13, -76.9], [-13, -63.4], [13, -63.4], [-5, -1.6], [5, -1.6]],
  rise: { cut: 1.2, x: 0, y: 3.4, z: -7, yaw: 0 }, // where the morning's seen from
  boxes: [[-11.3, 1.05, -18.8], [-11.3, 1.05, -50.8], [11.3, 1.05, -34.8], [0, 1.15, -70.7], [0.95, 1.15, -38.7]],
};
/** For Last One Up: places to begin, well away from each other. */
const APART = [[0, -2.5], [-8.6, -34.5], [8.6, -57.1], [-11.5, -16.2], [12.5, -43.5], [-12.8, -48.4], [0, -76], [12, -69], [-11, -64], [8.6, -17.1], [12.5, -32]];
/** Guns lying about, on the counters of the open shops. */
export const LOOSE = [{ kind: "shotgun", x: -11.3, y: 1.1, z: -26.6 }, { kind: "smg", x: 11.3, y: 1.1, z: -42.6 }];
/** Doorways to start again from, once you've got that far. */
export const STARTS = [START, { x: -8.6, z: -35.2, yaw: -Math.PI / 2 }, { x: 8.6, z: -57.1, yaw: Math.PI / 2 }];
/** Everything the rules, the picture and the words need to know about being here. */
export const STREET = {
  id: "street", name: "the High Street", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes,
  parts: [99, -21, -50], // how far up you have to be before each part of the crew minds you
  grid: { x: -17, z: -79.5, wide: 34, deep: 80 }, inside: (x, z) => Math.abs(x) <= 15.9 && z <= -0.3 && z >= -78, most: 7000, sky: 0.05,
  flank: { x: 7, z: -3 }, see: "There! By the shops!",
  rise: { y: 3.1, z: -62.6 }, job: JOB, dead: DEAD, apart: APART,
  words: {
    go: "Go up the street and put the power back on.", near: "The switch is in the yard, against the far wall.", nearAt: -60,
    safe: "the last doorway that’s safe", waits: "The street waits for you.", title: "The High Street has its lights back", text: "Everybody’s at the window to see who did it.",
  },
};
