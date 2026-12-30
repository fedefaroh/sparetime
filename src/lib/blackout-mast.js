// The mast with the power off, in plain boxes: the top of the hill, the station, and the stairs up. x is across, z runs north (minus), y is up. Metres.
export const boxes = [];   // solid: they stop people and shots. A `wire` one only stops people
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "", more) => { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), tone, kind, ...more }; boxes.push(b); return b; };
export const EDGE = 30, NORTH = -114;
export const START = { x: 0, z: -2.2, yaw: 0 };
export const SWITCH = { x: 0, y: 13.35, z: -97.95 };

// The fence round the top of the hill, and the gate at the end of the road.
const wire = (x0, x1, z0, z1, high = 2.4, kind = "fence") => box(x0, x1, 0, high, z0, z1, 0.3, kind, { wire: true });
for (const s of [-1, 1]) { wire(s * EDGE, s * (EDGE + 0.1), NORTH, 0); wire(s * 2.2, s * EDGE, 0, 0.1); }
wire(-2.2, 2.2, 0.1, 0.2, 2.2, "gate"); wire(-EDGE, EDGE, NORTH - 0.1, NORTH);

// Where the road stops: what it took to get up here, and the walls the sheep used to stand behind.
const wall = (x0, x1, z0, z1) => box(x0, x1, 0, 1.1, z0, z1, 0.45, "wall"), crates = (x, z, w, d, h = 1.15) => box(x, x + w, 0, h, z, z + d, 0.5, "wood"), bags = (x0, x1, z0, z1) => box(x0, x1, 0, 1.05, z0, z1, 0.5, "bags");
export const PLOUGH = { x: 6.2, z0: -21, z1: -14 }, VAN = { x: -10.6, z0: -31.4, z1: -26.6 };
box(5.1, 7.3, 0.35, 2.7, -21, -14.6, 0.5, "plough"); box(5.2, 7.2, 0, 0.35, -20.6, -15, 0.1, "under"); box(4.4, 8, 0, 1.15, -21.9, -21.3, 0.6, "blade");
box(-11.6, -9.6, 0.35, 2.3, -31.4, -26.6, 0.45, "van"); box(-11.5, -9.7, 0, 0.35, -31, -27, 0.1, "under");
wall(-22, -13, -14.6, -14); wall(-7.6, -2.8, -19.4, -18.8); wall(13, 22.6, -26.4, -25.8); wall(-22.6, -22, -36, -29); wall(22, 22.6, -25.8, -18);
crates(-15.4, -23.4, 1.2, 1.2); crates(2.6, -30.4, 2.4, 1.2); crates(12.4, -34.6, 1.2, 1.2, 1.7);
/** Rocks, where the hill comes through. */
export const ROCKS = [[14.6, -12, 1.3, 1.4], [-24.6, -21.4, 1.5, 1.6], [25.4, -35, 1.4, 1.5], [-4.6, -34.6, 1.1, 1.2], [-25, -76.4, 1.5, 1.6], [24.6, -92.6, 1.6, 1.7], [-22.6, -96.6, 1.4, 1.5], [13.6, -109, 1.3, 1.4], [-11.6, -108.4, 1.4, 1.5]];
for (const [x, z, r, y] of ROCKS) box(x - r * 0.8, x + r * 0.8, 0, y, z - r * 0.7, z + r * 0.7, 0.4, "rock");

/** The station: one long room full of what the mast runs on, with a door each side. You can go through it or round it. */
export const HALL = { x: 13, front: -45, back: -61, high: 3.5, doors: [[-1.1, 1.1], [7, 9.2]] };
{ const { x, front, back, high } = HALL, t = 0.3, w = (a, b, c, d, y0 = 0, y1 = high) => box(a, b, y0, y1, c, d, 0.5, "station");
  const long = (z, [a, b], panes) => { w(-x, a, z, z + t, 0, 1.1); w(-x, a, z, z + t, 2.4); w(b, x, z, z + t, 0, 1.1); w(b, x, z, z + t, 2.4); w(a, b, z, z + t, 2.3); // sills and heads, with windows between
    for (let u = -x; u < x - 0.1; u += 2) if (u + 2 <= a + 0.1 || u >= b - 0.1) { const pane = panes.some((p) => u <= p && u + 2 > p); w(u, u + (pane ? 0.4 : 2), z, z + t, 1.1, 2.4); if (pane) w(u + 1.6, u + 2, z, z + t, 1.1, 2.4); } w(a - 0.35, a, z, z + t, 1.1, 2.4); w(b, b + 0.35, z, z + t, 1.1, 2.4); };
  long(front - t, [-1.1, 1.1], [-10, -6, 4, 8, 11.5]); long(back, [6.9, 9.1], [-10, -6, -2, 2]);
  w(-x, -x + t, back + t, front - t); w(x - t, x, back + t, -54.2); w(x - t, x, -52.8, front - t); w(x - t, x, -54.2, -52.8, 2.3);
  box(-x - 0.3, x + 0.3, high, high + 0.25, back - 0.3, front + 0.3, 0.3, "ceiling"); }
export const RACKS = [[-10.6, -6.2, -50.2, -49.4], [-10.6, -6.2, -56.6, -55.8], [-3.4, -2.6, -58.6, -51], [2.8, 3.6, -57.6, -49.4], [7, 10.2, -50.4, -49.6]];
for (const [x0, x1, z0, z1] of RACKS) box(x0, x1, 0, 2.1, z0, z1, 0.4, "rack");
box(-12.5, -11.6, 0, 0.95, -55.4, -50.6, 0.5, "desk"); box(4.8, 6.4, 0, 1.05, -55.4, -54.4, 0.5, "desk");
/** The generator shed, and the tanks that fed it. */
export const SHED = { x0: 18, x1: 26, z0: -62, z1: -52 };
{ const { x0, x1, z0, z1 } = SHED, w = (a, b, c, d) => box(a, b, 0, 2.9, c, d, 0.42, "block");
  w(x0, x1, z0, z0 + 0.25); w(x0, x1, z1 - 0.25, z1); w(x1 - 0.25, x1, z0, z1); w(x0, x0 + 0.25, z0, -60); w(x0, x0 + 0.25, -54, z1);
  box(x0 - 0.3, x1 + 0.3, 2.9, 3.1, z0 - 0.3, z1 + 0.3, 0.3, "ceiling"); box(21, 23.4, 0, 1.6, -59.6, -54.6, 0.4, "engine"); }
export const TANKS = [[-22.4, -50], [-22.4, -54.4]];
for (const [x, z] of TANKS) box(x - 2.2, x + 2.2, 0, 2.5, z - 0.95, z + 0.95, 0.5, "tank");
/** Two dishes that came off their stands, and the drums the cable came on. */
export const DISHES = [[-20, -66, 0.5], [21.4, -71.4, -0.7]];
for (const [x, z] of DISHES) box(x - 1.5, x + 1.5, 0, 1.6, z - 1.1, z + 1.1, 0.5, "dish");
export const REELS = [[-9.6, -68.6], [4.8, -72.4], [12.6, -83.4], [-15.4, -84.4]];
for (const [x, z] of REELS) box(x - 0.95, x + 0.95, 0, 1.7, z - 0.6, z + 0.6, 0.4, "reel");
crates(-2.8, -70.6, 2.4, 1.2); crates(13.4, -67.4, 1.2, 1.2); crates(-11.2, -78.4, 1.2, 1.2, 1.7); crates(18.6, -80.6, 1.2, 2.4);
bags(-7.4, -4.2, -82.6, -81.9); bags(5.4, 8.6, -80.4, -79.7); bags(-1.6, 1.6, -76.2, -75.5); bags(7.6, 8.3, -91.4, -88.2);
/** What holds the mast up: a block at each corner of the yard, with the wires running to it. */
export const HOLDS = [[-20, -86.4], [20, -86.4], [-20, -105], [20, -105]];
for (const [x, z] of HOLDS) box(x - 0.9, x + 0.9, 0, 1.2, z - 0.9, z + 0.9, 0.5, "hold");

/** The mast. In at the near right corner, and once round the inside of it by the stairs: three metres to a side, twelve to the top one. */
export const MAST = { half: 3.5, z: -95, wide: 1.2, rise: 3, steps: 15, floor: 12 };
export const STAIRS = []; // each step, for the picture: { x0, x1, z0, z1, y, side }
{ const { half: H, z: Z, wide: W, rise, steps, floor } = MAST, inner = H - W, run = (2 * inner) / steps, r = 0.06, rail = (x0, x1, y0, z0, z1) => box(x0, x1, y0 - 0.2, y0 + 1.05, z0, z1, 0.4, "rail", { wire: true });
  // Round it goes: north up the right side, west along the back, south down the left, and east along the front.
  const at = [(u0, u1, v0, v1) => [v0, v1, Z + inner - u1, Z + inner - u0], (u0, u1, v0, v1) => [inner - u1, inner - u0, Z - v1, Z - v0], (u0, u1, v0, v1) => [-v1, -v0, Z - inner + u0, Z - inner + u1], (u0, u1, v0, v1) => [-inner + u0, -inner + u1, Z + v0, Z + v1]];
  at.forEach((put, side) => {
    for (let i = 0; i < steps; i++) { const y = side * rise + ((i + 1) * rise) / steps, [x0, x1, z0, z1] = put(i * run, (i + 1) * run, inner, H); box(x0, x1, y - 0.16, y, z0, z1, 0.5, "step"); STAIRS.push({ x0, x1, z0, z1, y, side }); }
    for (let i = 0; i < steps; i += 3) { const y = side * rise + ((i + 1) * rise) / steps; for (const [a, b] of [[H, H + r], [inner - r, inner]]) { const [x0, x1, z0, z1] = put(i * run, (i + 3) * run, a, b); rail(x0, x1, y, z0, z1); } }
    if (side < 3) { const y = (side + 1) * rise, [x0, x1, z0, z1] = put(2 * inner, 2 * inner + W, inner, H); box(x0, x1, y - 0.16, y, z0, z1, 0.5, "landing"); for (const e of [put(2 * inner, 2 * inner + W, H, H + r), put(2 * inner + W, 2 * inner + W + r, inner, H)]) rail(e[0], e[1], y, e[2], e[3]); }
  });
  box(-H, H, floor - 0.16, floor, Z - H, Z + inner, 0.5, "grating"); box(inner, H, floor - 0.16, floor, Z + inner, Z + H, 0.5, "grating");
  rail(-H, H, floor, Z - H - r, Z - H); for (const s of [-1, 1]) rail(s * H, s * (H + r), floor, Z - H, s > 0 ? Z + H : Z + inner); rail(inner, H, floor, Z + H, Z + H + r); rail(-H, inner, floor, Z + inner, Z + inner + r);
  for (const a of [-1, 1]) for (const c of [-1, 1]) box(a * (H + 0.1), a * (H + 0.4), 0, floor + 3, Z + c * (H + 0.1), Z + c * (H + 0.4), 0.4, "leg");
  box(-0.75, 0.75, floor, floor + 2.1, Z - H + 0.05, Z - H + 0.5, 0.6, "metal"); }

/** The three landings, each at its own corner: the switch on the inside post, the lamp out on its arm, and sheets of iron tied to the rail to get down behind. */
export const LANDINGS = [[1, -1], [-1, -1], [-1, 1]].map(([s, t], i) => {
  const { half: H, wide, rise, z } = MAST, y = (i + 1) * rise, mid = H - wide / 2, out = H + 0.07;
  box(s * (H - wide), s * out, y, y + 0.98, z + t * H, z + t * out, 0.45, "plate"); box(s * H, s * out, y, y + 0.98, z + t * (H - wide), z + t * out, 0.45, "plate");
  return { x: s * mid, z: z + t * mid, y, post: [s * (H - wide), z + t * (H - wide)], turn: Math.atan2(s, t), lamp: [s * (H + 1.5), y + 2.7, z + t * (H + 1.5)] };
});
/** The mast's own job: a switch on each landing, one after another, and a cable from each corner of the yard that has to stay in while they come up. */
const JOB = {
  more: [], landings: LANDINGS, feeds: HOLDS.map(([x, z]) => ({ x, z })), long: { easy: 18, fair: 20, hard: 21 }, most: { easy: 4, fair: 5, hard: 5 },
  ways: [[26, -72], [-26, -72], [26, -111], [-26, -111], [8, -64]],
  come: [ // when, who, from which way, and whether they're after a cable
    [[0.02, "rush", 2, true], [0.08, "steady", 0], [0.3, "round", 3, true], [0.52, "rush", 0, true], [0.56, "lamp", 4]],
    [[0.02, "rush", 3, true], [0.06, "steady", 1], [0.22, "rush", 1, true], [0.42, "round", 2, true], [0.46, "lamp", 4], [0.62, "rush", 0, true]],
    [[0.02, "rush", 1, true], [0.05, "rush", 0, true], [0.1, "steady", 4], [0.3, "round", 3, true], [0.36, "rush", 2, true], [0.5, "lamp", 4], [0.62, "rush", 1, true], [0.66, "round", 0, true]],
  ],
  comeHard: [[[0.32, "rush", 1, true], [0.6, "steady", 4]], [[0.24, "round", 0, true], [0.66, "rush", 3, true]], [[0.4, "steady", 4], [0.72, "rush", 3, true]]],
};

/** The crew's lamps. Each can be shot out. The last one hangs down the middle of the mast, and lights whoever's on the stairs. */
export const LAMPS = [[1.8, 2.5, -24, 13], [-7, 2.5, -40, 12], [-7, 2.95, -53, 11, 3.5], [5.6, 2.95, -52.4, 11, 3.5], [9.8, 2.5, -72, 13], [-7.4, 2.5, -88, 12], [0, 6.4, -95, 13, 11.84]].map(([x, y, z, r, hang]) => ({ x, y, z, r, hang }));
/** Where the crew are, and what they're like. `to` is the other end of a walk. Everybody who was left came up here. */
export const CREW = [
  { kind: "steady", x: 1, z: -26.4, to: [-5, -24], part: 0 },
  { kind: "lamp", x: 10, z: -29, to: [18, -30], part: 0 },
  { kind: "rush", x: -17, z: -31, to: [-17, -19], part: 0 },
  { kind: "steady", x: 9.6, z: -40, part: 0 },
  { kind: "round", x: -20, z: -42, part: 0 },
  { kind: "steady", x: -5, z: -47.6, to: [-11, -47.6], part: 1 },
  { kind: "steady", x: 0.4, z: -56, part: 1 },
  { kind: "rush", x: 11, z: -57.6, part: 1 },
  { kind: "round", x: 24.6, z: -57, part: 1 },
  { kind: "steady", x: -16.6, z: -60, to: [-16.6, -49], part: 1 },
  { kind: "steady", x: 7, z: -67, to: [-5, -66], part: 1 },
  { kind: "lamp", x: 0, z: -80, to: [12, -78], part: 2 },
  { kind: "steady", x: -13, z: -81, part: 2 },
  { kind: "steady", x: 17, z: -88.6, part: 2 },
  { kind: "rush", x: -18, z: -101, part: 2 },
  { kind: "steady", x: 5.6, z: -93, to: [5.6, -102], part: 2 },
  { kind: "round", x: 9, z: -106, part: 2 },
  { kind: "steady", x: -6.6, z: -97, part: 2 },
];
/** Guns lying about: one on the crate behind the van, one on the desk in the station. */
export const LOOSE = [{ kind: "shotgun", x: -14.8, y: 1.2, z: -22.8 }, { kind: "smg", x: 5.6, y: 1.1, z: -54.9 }];
/** Places to start again from, once you've got that far. */
export const STARTS = [START, { x: 27, z: -43, yaw: 0 }, { x: -27.4, z: -62, yaw: 0 }, { x: 27.6, z: -77, yaw: 0 }];

/** Everything the rules, the picture and the words need to know about being here. */
export const HILL = {
  id: "mast", name: "the mast", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes,
  parts: [99, -37, -74],
  grid: { x: -31, z: -115, wide: 62, deep: 116 }, inside: (x, z) => Math.abs(x) <= EDGE - 0.3 && z <= -0.3 && z >= NORTH + 0.3, most: 26000, sky: 0.13,
  flank: { x: 26, z: -3 }, see: "There! Don’t let them near the mast!",
  job: JOB,
  floor: (x, z, y = 0) => (y > 0.1 ? "metal" : (Math.abs(x) < HALL.x && z < HALL.front && z > HALL.back) || (x > SHED.x0 && x < SHED.x1 && z > SHED.z0 && z < SHED.z1) ? "stone" : "snow"),
  rise: { y: 54, z: -8, late: true, look: 0.36 }, // out over the rail and the station, to the edge, with all of it below
  words: {
    go: "Get past the station to the foot of the mast.", near: "The first switch is on the first landing. The stairs start at the near right corner.", nearAt: -72,
    safe: "the last safe spot you got to", waits: "It’s cold up here, but it’ll keep.", title: "The mast has its lights back", text: "You can see it from anywhere. What’s still dark down there is waiting for you.",
    all: { title: "The valley has its lights back", text: "That’s every window, all the way down to the river. The night’s done." }, // once you've been everywhere else
  },
};
