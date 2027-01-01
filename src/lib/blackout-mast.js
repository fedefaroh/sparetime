// The mast with the power off, in plain boxes: the top of the hill, the station, and the stairs up. x is across, z runs north (minus), y is up. Metres.
import { auto } from "./blackout-autos.js";
import { openness } from "./blackout-open.js";
import { rolled, roundly } from "./blackout-trees.js";
const { abs, hypot, max, min, round } = Math;
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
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
export const PLOUGH = { x: 6.2, z0: -21, z1: -14 }, VAN = { x: -10.6, z0: -31.8, z1: -26.6 };
/** The two that got up here. The box a shot can get through once the glass is out is the cab. */
export const autos = [];
autos.push(auto(0, { kind: "plough", x0: 5.1, x1: 7.3, z0: -21, z1: -14.6, tone: 0.56 }, [box(5.1, 7.3, 1.6, 2.7, -19.9, -18.2, 0.5, "plough"), box(5.1, 7.3, 0.35, 1.6, -21, -18.2, 0.5, "plough"), box(5.1, 7.3, 0.35, 1.95, -18.2, -14.6, 0.5, "plough")], boxes.at(-3)));
autos.push(auto(1, { kind: "van", x0: -11.65, x1: -9.55, z0: -31.8, z1: -26.6, tone: 0.5, load: "cable" }, [box(-11.65, -9.55, 0.35, 2.35, -31.8, -26.6, 0.45, "van")], boxes.at(-1)));
box(5.2, 7.2, 0, 0.35, -20.6, -15, 0.1, "under"); box(4.4, 8, 0, 1.15, -21.9, -21.3, 0.6, "blade");
box(-11.5, -9.7, 0, 0.35, -31.4, -27, 0.1, "under");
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
/** Poles, with the wires gone off them and a lamp on each. */
export const POLES = [[-7.6, -16.4], [10.6, -30.6], [-17.4, -38.6], [13.6, -77.6], [-12.6, -73], [-9.4, -101.4], [10.4, -99.6]];
for (const [x, z] of POLES) box(x - 0.1, x + 0.1, 0, 3.6, z - 0.1, z + 0.1, 0.4, "post");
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

// What breaks besides the two trucks: every window in the station and the shed, the dials on the works, the dishes, the crates, what's on the desks, and every lamp there is, up to the last red one.
export const glass = [];
const pane = (more) => glass.push({ kind: "pane", ...more });
/** One that looks east (1) or west (-1), and one that looks north (-1) or south (1). `x` and `z` are the face of it. */
const sideways = (look, x, y, z, wide, high, more) => pane({ s: -look, face: -look * x, x0: x - 0.03, x1: x + 0.03, y0: y - high / 2, y1: y + high / 2, z0: z - wide / 2, z1: z + wide / 2, ...more });
const facing = (look, x, y, z, wide, high, more) => pane({ zs: look, at: z, x0: x - wide / 2, x1: x + wide / 2, y0: y - high / 2, y1: y + high / 2, z0: z - 0.03, z1: z + 0.03, ...more });
/** Every bay of the station that isn't a door, front and back. Where the works stand against the wall it's been boarded up behind the glass. */
const BAYS = [1, -1].flatMap((look) => Array.from({ length: 13 }, (_, i) => -12 + i * 2).filter((x) => !HALL.doors.some(([a, b], k) => (k ? -1 : 1) === look && x + 0.9 > a - 0.3 && x - 0.9 < b + 0.3)).map((x) => ({ look, x, z: look > 0 ? HALL.front : HALL.back, open: !boxes.some((q) => q.kind === "station" && q.y0 === 1.1 && q.y1 === 2.4 && abs((q.z0 + q.z1) / 2 - (look > 0 ? HALL.front : HALL.back)) < 0.4 && q.x0 < x && q.x1 > x) })));
BAYS.filter((o) => !o.open).forEach(({ look, x, z }, i) => facing(look, x, 1.75, z + look * 0.015, 1.2, 1.28, { lit: true, wait: 2.2 + i * 0.12 }));
facing(1, 22, 1.9, SHED.z1 + 0.015, 1.8, 0.8, { lit: true, wait: 3.4 }); facing(-1, 23.4, 1.9, SHED.z0 - 0.015, 1.8, 0.8, { lit: true, wait: 3.6 });
export const PANES = glass.length; // those have a light to go on behind them. The rest you can see through
for (const { look, x, z } of BAYS.filter((o) => o.open)) facing(look, x, 1.75, z + (look > 0 ? -0.15 : 0.15), 1.2, 1.3, { clear: true });
export const CLEAR = glass.length;
/** A dial in the door of every cabinet, on both sides of it. */
export const DIALS = RACKS.flatMap(([x0, x1, z0, z1]) => { const across = x1 - x0 > z1 - z0, L = across ? x1 - x0 : z1 - z0, n = round(L / 0.8), w = L / n; return Array.from({ length: n }, (_, i) => [-1, 1].map((look) => ({ across, look, u: (across ? x0 : z0) + (i + 0.5) * w, at: across ? (look > 0 ? z1 : z0) : look > 0 ? x1 : x0 }))).flat(); });
for (const { across, look, u, at } of DIALS) (across ? facing(look, u, 1.72, at + look * 0.02, 0.28, 0.28, { round: true }) : sideways(look, at + look * 0.02, 1.72, u, 0.28, 0.28, { round: true }));
const bottle = (x, y, z, r = 0.045, tall = 0.26) => glass.push({ kind: "bottle", x0: x - r * 1.5, x1: x + r * 1.5, y0: y, y1: y + tall, z0: z - r * 1.5, z1: z + r * 1.5, x, z, r, tall });
bottle(-11.85, 0.95, -52.2, 0.055, 0.11); bottle(-11.8, 0.95, -50.9); bottle(-11.9, 0.95, -55.1, 0.08, 0.2); bottle(6.1, 1.05, -54.65, 0.055, 0.11); bottle(6.2, 1.05, -55.15);
{ let set = 0; for (const q of boxes.filter((b) => b.kind === "wood")) {
  const rows = max(1, round(q.y1 / 0.575)), nx = round((q.x1 - q.x0) / 1.2), nz = round((q.z1 - q.z0) / 1.2), w = (q.x1 - q.x0) / nx, d = (q.z1 - q.z0) / nz, h = q.y1 / rows, name = `crates${set++}`;
  for (let r = 0; r < rows; r++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = { x0: q.x0 + i * w, x1: q.x0 + (i + 1) * w, y0: r * h, y1: (r + 1) * h, z0: q.z0 + k * d, z1: q.z0 + (k + 1) * d }; glass.push({ kind: "crate", fill: "straw", set: name, top: r === rows - 1, tone: 0.42 + speck(a.x0 + a.y0 * 3, a.z0) * 0.16, draw: [a.x0, a.x1, a.y0, a.y1, a.z0, a.z1], ...a }); }
} }
/** The dishes: two on the ground, two on the station's roof, and three up the mast. */
const bowl = (at, r, way, more) => { const o = r * 0.9; glass.push({ kind: "dish", set: `dish${glass.length}`, at, r, way, x0: at[0] - o, x1: at[0] + o, y0: at[1] - o * 0.7, y1: at[1] + o, z0: at[2] - o, z1: at[2] + o, ...more }); };
for (const [x, z, turn] of DISHES) bowl([x, 0.75, z], 1.45, [Math.sin(turn) * 0.7, 0.75, Math.cos(turn) * 0.7], { x0: x - 1.5, x1: x + 1.5, y0: 0.35, y1: 1.7, z0: z - 1.1, z1: z + 1.1 });
bowl([-8, HALL.high + 1.7, -52], 1.3, [0.3, 0.75, 0.6]); bowl([-3.5, HALL.high + 1.7, -52], 0.9, [0.3, 0.75, 0.6]);
/** How far out the mast's corners are at a height, and the height of it. */
export const TOP = 52, wideAt = (y) => (y <= 15 ? MAST.half + 0.25 : 0.32 + (MAST.half - 0.07) * max(0, (TOP - y) / (TOP - 15)) ** 1.25);
for (const [y, s, turn] of [[19.5, 1, 0.6], [23, -1, -0.5], [27, 1, 2.4]]) bowl([s * (wideAt(y) + 0.5), y, MAST.z + 0.3], 0.95, [Math.sin(turn), 0.05, Math.cos(turn)]);
// What was for the generator. It'll run for a good while.
for (const [x, z] of TANKS) glass.push({ kind: "tank", x0: x - 2.1, x1: x + 2.1, y0: 0.6, y1: 2.45, z0: z - 0.95, z1: z + 0.95, holds: 60 });
export const LEAKS = glass.filter((g) => g.holds);
/** What's hung up: indoors, over the doors, on the poles, at the gate, and over the top of the stairs. Then the lamp on each landing, and the red ones up the mast. */
export const HUNG = [[-10, 2.75, -53, 11], [0.6, 2.75, -48.4, 11], [5.4, 2.75, -58.6, 11], [0, 2.9, -44.45, 13], [8, 2.9, -61.55, 13], [24.4, 2.2, -57, 10], [17.5, 2.5, -57, 12], ...POLES.map(([x, z]) => [x + 0.5, 3, z, 17]), [-2.2, 2.9, -0.35, 14], [2.2, 2.9, -0.35, 14], [3.75, 14.25, -95, 13]];
export const REDS = [16.4, 28, 40, TOP + 5.2];
const lantern = ([x, y, z, reach], n, r = 0.16) => glass.push({ kind: "lantern", n, reach, x0: x - r, x1: x + r, y0: y, y1: y + 0.3, z0: z - r, z1: z + r });
HUNG.forEach((one, n) => lantern(one, n)); LANDINGS.forEach((one, k) => { one.i = lantern([one.lamp[0], one.lamp[1] - 0.14, one.lamp[2], 26], HUNG.length + k, 0.2) - 1; });
REDS.forEach((y, k) => glass.push({ kind: "bulb", n: HUNG.length + 3 + k, x0: -0.22, x1: 0.22, y0: y - 0.24, y1: y + 0.24, z0: MAST.z - 0.22, z1: MAST.z + 0.22 }));
for (const one of autos) glass.push(...one.glass);
glass.forEach((g, i) => { g.i = i; });
/** Shots into what's round where its box is square: the tanks, the drums of cable, the rocks. A dish shows its own holes. */
export function touch(at, normal, box) {
  if (!box || !normal) return null; const [x, z] = [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2];
  if (box.kind === "tank") return at[1] < 0.55 ? { stuff: "metal", out: 0, bare: true } : { stuff: "metal", ...rolled(at, normal, [x, 1.5, z], 0.95, "x") };
  if (box.kind === "reel") return { stuff: "wood", ...rolled(at, normal, [x, 0.85, z], 0.85, "z") };
  if (box.kind === "dish") return { stuff: "metal", out: 0, bare: at[1] > 0.35 };
  if (box.kind === "rock" && !normal[1]) { const r = (box.x1 - box.x0) / 1.6, k = at[1] / box.y1; return k > 0.85 ? { stuff: "stone", out: 0, bare: true } : { stuff: "stone", ...roundly(at, normal, [x, z], r * (0.86 - k * 0.22)) }; }
  return null;
}

/** How far out in the open a spot is, 0 to 1. People going anywhere would sooner go from one thing to the next. */
export const openAt = openness(boxes, -31, -115, 62, 116);
/** The way up, for whoever isn't you: up the middle of each flight, and how high it is there. In at the near right corner, and out at the top of the same one. */
const MIDDLE = MAST.half - 0.75, IN = MAST.half - MAST.wide;
const RAMP = {
  foot: [[MIDDLE, MAST.z + MIDDLE], [MIDDLE, MAST.z + MIDDLE - 0.5]], top: [[MIDDLE - 0.5, MAST.z + MIDDLE], [MIDDLE, MAST.z + MIDDLE]],
  at(x, z) {
    const u = x, v = z - MAST.z, e = abs(abs(u) - MIDDLE) < 0.2, n = abs(abs(v) - MIDDLE) < 0.2, up = (k, t) => (k + min(1, max(0, t))) * MAST.rise; if (!(e && abs(v) < MIDDLE + 0.2) && !(n && abs(u) < MIDDLE + 0.2)) return null;
    if (e && u > 0) return n ? (v < 0 ? up(0, 1) : null) : up(0, (IN - v) / (IN * 2)); if (n && v < 0) return e ? up(1, 1) : up(1, (IN - u) / (IN * 2));
    if (e) return n && v > 0 ? up(2, 1) : up(2, (v + IN) / (IN * 2)); return up(3, (u + IN) / (IN * 2));
  },
};
/** Where people start from when it's everybody for themselves, well away from each other. */
const APART = [[0, -6], [-23, -9], [22, -7], [-17, -25], [16, -30], [-26, -42], [26, -42], [-9, -48], [6, -59], [-16, -61], [15.4, -58], [-2, -66.4], [25, -75], [-25, -80], [7, -84], [-13, -90], [16, -98], [-16, -110], [3, -109]];
/** Whatever there is to hang about by, and what you'd call it. */
const MARKS = [[0, MAST.z, "at the foot of the mast", 7], [PLOUGH.x, -18, "by the plow", 5], [VAN.x, -29, "by the van", 4.5], [22, -57, "by the generator", 5.5], [-22.4, -52, "by the fuel tanks", 4.5], [-20, -66, "by the fallen dish", 3.5], [21.4, -71.4, "by the other dish", 3.5], [0, -70, "behind the station", 5]];
const PERCH = [...[[1, -1], [-1, -1], [-1, 1]].map(([s, t], i) => [s * MIDDLE, MAST.z + t * MIDDLE, (i + 1) * MAST.rise]), [MIDDLE, MAST.z - 0.25, MAST.floor], [-MIDDLE, MAST.z - 1.75, MAST.floor]];
const MATCH = {
  mid: -76, half: 66, ends: [-10, -102], deep: 34, back: 50, side: 26, long: [-111, -4], pull: 0.03, sight: 1.15, round: true, line: () => 0, haunts: MARKS,
  inside: (x, z) => (abs(x) < HALL.x && z < HALL.front && z > HALL.back) || abs(x) > 17, within: (x, z) => abs(x) < 28.5 && z < -3 && z > -111,
  dear: Object.assign((x, z) => openAt(x, z) * 1.2, { bends: true }),
  /** Where the switch is worked from, the places to hold on the way up, and who'd go up there, how often: nobody can hide at the top, so it isn't for everybody. */
  lever: [0.25, -96.75, MAST.floor], perch: PERCH, climb: { far: 1, bold: 0.5, doors: 0.5, wait: 0.5, dark: 0.2 },
  rows: [[[-1.5, -4.4], [1.6, -5], [-3.4, -6.4], [3.6, -6.2]], [[-9, -107], [9, -106], [0, -104], [5, -109], [-5, -110]]],
  where(w, o) {
    const { x, z, y = 0 } = o; if (y > 1.4) return y > 10.6 ? "at the top of the mast" : `on the ${["first", "second", "third"][min(2, max(0, round(y / MAST.rise) - 1))]} landing`; if (abs(x) < HALL.x && z < HALL.front && z > HALL.back) return "in the station"; if (x > SHED.x0 && x < SHED.x1 && z > SHED.z0 && z < SHED.z1) return "in the generator shed";
    const by = MARKS.map((m) => [hypot(m[0] - x, m[1] - z) - m[3], m[2]]).sort((a, b) => a[0] - b[0])[0]; if (by[0] < 0) return by[1];
    return z > w.z + 10 ? "behind us" : `${z > HALL.back ? "this side of the station" : "past the station"}, on the ${x < 0 ? "left" : "right"}`;
  },
};

/** Everything the rules, the picture and the words need to know about being here. */
export const HILL = {
  id: "mast", name: "the mast", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes, glass, autos, touch, apart: APART, match: MATCH, lanterns: glass.filter((g) => g.kind === "lantern"),
  upper: MAST.floor, ramp: RAMP,
  parts: [99, -37, -74],
  grid: { x: -31, z: -115, wide: 62, deep: 116 }, inside: (x, z) => Math.abs(x) <= EDGE - 0.3 && z <= -0.3 && z >= NORTH + 0.3, most: 70000, sky: 0.13,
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
