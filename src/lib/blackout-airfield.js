// The airfield with the power off, in plain boxes. x runs along the runway, z runs north (minus), y is up. Metres.
import { auto } from "./blackout-autos.js";
import { roundly } from "./blackout-trees.js";
const { abs, hypot, max, min, round } = Math;
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const boxes = [];   // solid: they stop people and shots. A `wire` one only stops people
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "", more) => { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), tone, kind, ...more }; boxes.push(b); return b; };
export const EDGE = 34, NORTH = -126;
export const START = { x: 0, z: -2.2, yaw: 0 };
/** The runway, across the middle, and the last thing you do: up in the tower, looking down on it. */
export const RUNWAY = { z0: -70, z1: -54 };
export const SWITCH = { x: 0, y: 5.1, z: -110.55 };

// The fence, and the gate you came in by. Where the runway goes out through it they've pulled wire across.
const wire = (x0, x1, z0, z1, high = 2.4, kind = "fence") => box(x0, x1, 0, high, z0, z1, 0.3, kind, { wire: true });
for (const s of [-1, 1]) { wire(s * EDGE, s * (EDGE + 0.1), -53, 0); wire(s * EDGE, s * (EDGE + 0.1), NORTH, -71); wire(s * EDGE, s * (EDGE + 0.9), -71, -53, 2.4, "coil"); wire(s * 2, s * EDGE, 0, 0.1); }
wire(-2, 2, 0.1, 0.2, 2.2, "gate"); wire(-EDGE, EDGE, NORTH - 0.1, NORTH);

/** A hangar, open at one end, with a small door in one side. `open` is which way it faces: 1 south, -1 north. */
const T = 0.15;
export const HANGARS = [{ x0: -30, x1: -11, z0: -34, z1: -13, open: -1, side: 1, at: -19, number: 1 }, { x0: 11, x1: 30, z0: -106, z1: -85, open: 1, side: -1, at: -101, number: 2 }];
export const EAVES = 5.4, WAY = 6.6, OVER = 4.6; // the walls, half the big doorway, and the top of it
for (const { x0, x1, z0, z1, open, side, at } of HANGARS) {
  const wall = (a, b, c, d, y0 = 0, y1 = EAVES) => box(a, b, y0, y1, c, d, 0.42, "tin"), mid = (x0 + x1) / 2, face = open > 0 ? z1 : z0, back = open > 0 ? z0 : z1, sx = side > 0 ? x1 : x0, plain = side > 0 ? x0 : x1;
  wall(x0, x1, back - T, back + T); wall(plain - T, plain + T, z0, z1);
  wall(sx - T, sx + T, z0, at - 0.8); wall(sx - T, sx + T, at + 0.8, z1); wall(sx - T, sx + T, at - 0.8, at + 0.8, 2.3);
  wall(x0, mid - WAY, face - T, face + T); wall(mid + WAY, x1, face - T, face + T); wall(mid - WAY, mid + WAY, face - T, face + T, OVER);
  box(x0 - 0.2, x1 + 0.2, EAVES, EAVES + 0.2, z0 - 0.2, z1 + 0.2, 0.3, "ceiling");
  for (const z of [z0, z1]) { const o = z === z0 ? -1 : 1; box(mid - 6.6, mid + 6.6, EAVES + 0.2, 7.2, z - o * 0.1, z + o * 0.3, 0.34, "gable"); } // under the curve of the roof, at both ends
  for (const s of [-1, 1]) box(mid + s * (WAY - 0.4), mid + s * (WAY + 2.7), 0.05, OVER, face + open * 0.19, face + open * 0.41, 0.52, "slide"); // the doors, run back
}

/** What's parked here with glass and tires to lose: blackout-autos.js says where those are. The box a shot can get through once the glass is out is the cabin, or the cab. */
export const autos = [];
const park = (kind, at, more, hollow, ...boxes) => autos.push(auto(autos.length, { ...at, kind, ...more }, [...boxes, hollow], hollow));
/** The small aeroplanes, one in each hangar: high wings, so you can walk under them. `way` is where the nose points. */
export const LIGHT = [{ x: -20.5, z: -22.6, way: -1 }, { x: 20.5, z: -96, way: 1 }];
for (const { x, z, way } of LIGHT) {
  const body = box(x - 0.55, x + 0.55, 0.3, 1.5, z - 3, z + 3, 0.6, "light"), cabin = box(x - 0.46, x + 0.46, 1.5, 2.05, z + way * 1.45, z - way * 1.1, 0.6, "light"); box(x - 5, x + 5, 2.05, 2.2, z - 0.8, z + 0.8, 0.7, "light");
  park("plane", { x0: x - 0.55, x1: x + 0.55, z0: z - 3, z1: z + 3 }, { flip: way > 0 }, cabin, body);
}
/** The big one, on the apron, with its nose to the runway. Its wheels are something to get behind, and you can see feet under it. */
export const BIG = { x: 5, nose: -50.4, tail: -35.6, belly: 1.15, back: 3.65, engines: [-0.6, 10.6] };
park("liner", { x0: 3.8, x1: 6.2, z0: -50, z1: -37 }, {}, box(4.1, 5.9, 3.06, 3.65, -49.5, -47.9, 0.62, "big"), box(3.8, 6.2, 1.15, 3.65, -47.9, -37, 0.62, "big"), box(4, 6, 1.3, 3.06, -50.2, -47.9, 0.62, "big")); box(-8, 18, 2.35, 2.65, -45.8, -42.8, 0.66, "big"); box(0.8, 9.2, 2.9, 3.05, -37.6, -36, 0.66, "big");
for (const x of BIG.engines) { box(x - 0.6, x + 0.6, 1.85, 3, -47.6, -43, 0.5, "big"); box(x - 0.32, x + 0.32, 0, 1.15, -45.2, -44.1, 0.1, "wheel"); box(x - 0.08, x + 0.08, 1.15, 1.9, -44.75, -44.55, 0.4, "leg"); }
box(4.75, 5.25, 0, 1.15, -49, -48.3, 0.1, "wheel");
/** And one that came down short. */
export const WRECK = { x: -16.5, z: -61.5 };
box(-17.3, -15.7, 0, 1.5, -63.4, -60, 0.4, "wreck"); box(-20.6, -17.3, 0, 0.55, -63.2, -61.8, 0.4, "wreck");

// What there is to get behind out in the open, which isn't much.
const bags = (x0, x1, z0, z1) => box(x0, x1, 0, 1.05, z0, z1, 0.5, "bags"), crates = (x, z, w, d, h = 1.15) => box(x, x + w, 0, h, z, z + d, 0.5, "wood"), drums = (x, z, w, d) => box(x, x + w, 0, 0.98, z, z + d, 0.35, "drums");
bags(-7.4, -4.4, -52.4, -51.7); bags(6.4, 9.6, -71.9, -71.2); bags(-7.2, -3.8, -74.4, -73.7); bags(24, 24.7, -76.4, -73.2); bags(-27, -23.8, -77.2, -76.5); bags(-2.4, 1, -88.2, -87.5); bags(10.6, 13.4, -81, -80.3); bags(10.5, 13.1, -68.9, -68.2); bags(-28.6, -28, -48, -45);
box(-4.6, -2, 0.35, 1.2, -62.6, -61.4, 0.45, "trolley"); box(1.4, 3.8, 0, 1.3, -63, -61.4, 0.4, "tug"); // the luggage, stopped halfway over
park("bowser", { x0: 19, x1: 21.4, z0: -59.6, z1: -53.2 }, { tone: 0.5 }, box(19, 21.4, 1.5, 2.4, -58.95, -57.45, 0.45, "bowser"), box(19, 21.4, 0.3, 2.6, -57.45, -53.2, 0.45, "bowser"), box(19, 21.4, 0.3, 1.5, -59.6, -57.45, 0.45, "bowser")); box(19.2, 21.2, 0, 0.3, -59.3, -53.6, 0.1, "under");
drums(23.4, -13.4, 2.4, 1.2); drums(18.4, -21.6, 1.2, 2.4); drums(27.4, -27, 2.4, 1.2); drums(-31.8, -83, 1.2, 2.4); drums(12.4, -34.4, 2.4, 1.2); drums(-10.8, -58.4, 2.4, 1.2); drums(27.6, -64.6, 1.2, 2.4);
box(12, 12.5, 0, 1.6, -19.4, -11.6, 0.5, "stone"); box(12.5, 17, 0, 1.6, -11.9, -11.4, 0.5, "stone"); // the wall round the fuel
crates(-5.8, -24.6, 1.2, 1.2); crates(4.4, -28.8, 2.4, 1.2); crates(-13.6, -38.4, 1.2, 1.2); crates(-9, -95.6, 1.2, 1.2); crates(4.6, -97.4, 1.2, 2.4); crates(-15.6, -82.6, 2.4, 1.2); crates(8.4, -104, 1.2, 1.2, 1.7);
crates(-28.6, -17, 1.2, 1.2, 1.7); crates(-13.8, -31, 1.2, 1.2); crates(12.6, -89.4, 1.2, 1.2); crates(26.8, -104.4, 2.4, 1.2, 1.7);
box(-29.6, -28.6, 0, 0.95, -28.6, -23.4, 0.5, "bench"); box(28.6, 29.6, 0, 0.95, -99, -93.6, 0.5, "bench");
box(-5.3, -4.9, 0, 1.15, -5.15, -4.75, 0.5, "post"); // the barrier
/** The hut by the gate. */
export const HUT = { x0: 5.4, x1: 9.4, z0: -9.6, z1: -5.6 };
{ const { x0, x1, z0, z1 } = HUT, w = (a, b, c, d, y0 = 0, y1 = 2.5) => box(a, b, y0, y1, c, d, 0.5, "plank");
  w(x0, x1, z0, z0 + 0.15, 0, 1); w(x0, x1, z0, z0 + 0.15, 2, 2.5); w(x1 - 0.15, x1, z0, z1); w(x0, x1, z1 - 0.15, z1); w(x0, x0 + 0.15, z0, -8.3); w(x0, x0 + 0.15, -7, z1); w(x0, x0 + 0.15, -8.3, -7, 2.15);
  box(x0 - 0.2, x1 + 0.2, 2.5, 2.65, z0 - 0.2, z1 + 0.2, 0.3, "ceiling"); box(8.2, 9.2, 0, 0.9, -9, -6.6, 0.5, "table"); }
/** The fire shed, open along the front, with the engine in it. */
export const SHED = { x0: -31, x1: -21, z0: -101, z1: -93 };
{ const { x0, x1, z0, z1 } = SHED, w = (a, b, c, d) => box(a, b, 0, 3.4, c, d, 0.42, "brick");
  w(x0, x1, z0, z0 + 0.25); w(x0, x0 + 0.25, z0, z1); w(x1 - 0.25, x1, z0, -98.4); w(x1 - 0.25, x1, -96.8, z1); w(-26.2, -25.8, z1 - 0.4, z1);
  box(x0 - 0.2, x1 + 0.2, 3.4, 3.6, z0 - 0.2, z1 + 0.2, 0.3, "ceiling"); park("engine", { x0: -29.8, x1: -27.6, z0: -99.8, z1: -94.4 }, { tone: 0.4, flip: true, alarm: true }, box(-29.8, -27.6, 1.55, 2.3, -95.9, -94.9, 0.4, "engine"), box(-29.8, -27.6, 0.3, 2, -99.8, -95.9, 0.4, "engine"), box(-29.8, -27.6, 0.3, 1.55, -95.9, -94.4, 0.4, "engine")); box(-29.6, -27.8, 0, 0.3, -99.6, -94.6, 0.1, "under"); }

/** The tower. In at the bottom, up the stairs along the back, and the switch is on the desk under the big windows. */
export const TOWER = { x: 4, front: -110, back: -118, floor: 3.8, sill: 4.75, head: 6.15, top: 6.6 };
{ const { x, front, back, floor, sill, head, top } = TOWER, t = 0.25, w = (a, b, c, d, y0, y1) => box(a, b, y0, y1, c, d, 0.75, "tower");
  w(-x, 1, front - t, front, 0, sill); w(2.4, x, front - t, front, 0, sill); w(1, 2.4, front - t, front, 2.3, sill); // the front door
  w(-x, x, back, back + t, 0, sill); w(x - t, x, back + t, front - t, 0, sill);
  w(-x, -x + t, back + t, -114.4, 0, sill); w(-x, -x + t, -113, front - t, 0, sill); w(-x, -x + t, -114.4, -113, 2.3, sill); // and one at the side
  for (const a of [-1, 1]) for (const c of [front - t, back]) w(a * x, a * (x - t), c, c + t, sill, head);
  w(-x, x, back, front, head, top); box(-x - 0.5, x + 0.5, top, top + 0.2, back - 0.5, front + 0.5, 0.35, "ceiling");
  box(-x + t, x - t, floor - 0.2, floor, -116.35, front - t, 0.4, "floor"); box(-x + t, -2.8, floor - 0.2, floor, back + t, -116.35, 0.4, "floor");
  box(-2.8, x - t, floor, floor + 0.95, -116.4, -116.3, 0.3, "rail");
  for (let i = 0; i < 19; i++) box(2.9 - (i + 1) * 0.3, 2.9 - i * 0.3, 0, (i + 1) * 0.2, back + t, -116.35, 0.45, "stair");
  box(-2.6, 2.6, floor, floor + 0.85, -110.95, front - t, 0.4, "desk"); box(-3.4, -2, 0, 0.9, -112, -110.6, 0.5, "table"); }

/** The crew's lamps. Each can be shot out. `hang` is how high up it's hung from; the rest stand on legs. */
export const LAMPS = [[-2.6, 2.5, -15, 12], [-20.5, 4.1, -28.6, 14, EAVES], [0.6, 2.5, -40, 12], [15, 2.5, -64.6, 13], [20.5, 4.1, -90, 14, EAVES], [-5.6, 2.5, -104, 12], [2.4, 5.9, -114, 9, 6.6]].map(([x, y, z, r, hang]) => ({ x, y, z, r, hang }));
/** Where the crew are, and what they're like. `to` is the other end of a walk. */
export const CREW = [
  { kind: "lamp", x: 3, z: -20, to: [-7, -18], part: 0 },
  { kind: "steady", x: -18, z: -30, part: 0 },
  { kind: "rush", x: 21, z: -29, to: [21, -17], part: 0 },
  { kind: "round", x: -26, z: -20, part: 0 },
  { kind: "steady", x: -2, z: -42, to: [-2, -49], part: 1 },
  { kind: "steady", x: 13, z: -60, to: [24, -63], part: 1 },
  { kind: "rush", x: -24, z: -56, to: [-12, -67], part: 1 },
  { kind: "steady", x: -2, z: -76, to: [8, -75], part: 1 },
  { kind: "round", x: 27, z: -79, part: 1 },
  { kind: "steady", x: -20, z: -73.6, part: 1 },
  { kind: "steady", x: 17, z: -88.4, part: 2 },
  { kind: "rush", x: 25, z: -92, part: 2 },
  { kind: "steady", x: 9.4, z: -94, to: [9.4, -84], part: 2 },
  { kind: "round", x: -23.4, z: -92, to: [-14, -88], part: 2 },
  { kind: "steady", x: -3, z: -100, to: [5, -102], part: 2 },
  { kind: "steady", x: 1.6, z: -113.4, part: 2 },
];
/** Guns lying about: one on the table in the hut, one on the bench in the second hangar. */
export const LOOSE = [{ kind: "shotgun", x: 8.6, y: 0.95, z: -7.6 }, { kind: "smg", x: 28.9, y: 1, z: -96 }];
/** Places to start again from, once you've got that far. */
export const STARTS = [START, { x: -9.4, z: -32, yaw: 0 }, { x: -31, z: -50, yaw: 0 }, { x: -12, z: -84.4, yaw: 0 }];

/** The searchlight on the tower. It goes along `route`, one end of the field to the other, first further out and then nearer in. `half` is how wide it opens, in radians. */
export const JOB = {
  more: [],
  sweep: { x: 0, y: 11.6, z: -111, half: 0.075, r: 0.55, route: [[-27, -58], [27, -58], [27, -71], [-27, -71]] },
};

// What breaks besides what's parked: every window there is, the crates, the luggage, the jars on the benches, and every lamp down the runway. The drums and the tanker leak.
export const glass = [];
const pane = (more) => glass.push({ kind: "pane", ...more });
/** One that looks east (1) or west (-1), and one that looks north (-1) or south (1). `x` and `z` are the face of it. */
const sideways = (look, x, y, z, wide, high, more) => pane({ s: -look, face: -look * x, x0: x - 0.03, x1: x + 0.03, y0: y - high / 2, y1: y + high / 2, z0: z - wide / 2, z1: z + wide / 2, ...more });
const facing = (look, x, y, z, wide, high, more) => pane({ zs: look, at: z, x0: x - wide / 2, x1: x + wide / 2, y0: y - high / 2, y1: y + high / 2, z0: z - 0.03, z1: z + 0.03, ...more });
HANGARS.forEach(({ x0, x1, z0, z1, open }, k) => {
  const own = { lit: true, wait: 2.6 + k * 0.5 };
  for (let i = 0; i < 5; i++) { const z = z0 + ((i + 0.5) * (z1 - z0)) / 5; sideways(-1, x0 - 0.17, 4.1, z, 2.6, 1.1, own); sideways(1, x1 + 0.17, 4.1, z, 2.6, 1.1, own); }
  for (const s of [-1, 1]) facing(open, (x0 + x1) / 2 + s * 4.6, 6.62, (open > 0 ? z1 : z0) + open * 0.33, 2.9, 0.9, own); for (let i = 0; i < 4; i++) facing(-open, x0 + 3 + i * 4.3, 4.1, open < 0 ? z1 + 0.17 : z0 - 0.17, 2.6, 1.1, own);
});
facing(1, (HUT.x0 + HUT.x1) / 2, 1.75, HUT.z1 + 0.02, 1.4, 0.8, { lit: true, wait: 3.6 }); sideways(1, SHED.x1 + 0.02, 2.6, -95, 1.4, 0.7, { lit: true, wait: 3.2 });
export const PANES = glass.length; // those have a light to go on behind them. The rest you can see through
for (const s of [-1, 1]) facing(-1, (HUT.x0 + HUT.x1) / 2 + s * 0.94, 1.51, HUT.z0 + 0.075, 1.78, 0.97, { clear: true });
{ const { x, front, back, sill, head, floor } = TOWER, y = (sill + head) / 2, high = head - sill, own = { clear: true, up: floor }, at = [-3.75, -2.4, -0.8, 0.8, 2.4, 3.75];
  for (const [look, z] of [[1, front - 0.125], [-1, back + 0.125]]) for (let i = 0; i < 5; i++) facing(look, (at[i] + at[i + 1]) / 2, y, z, at[i + 1] - at[i] - 0.07, high, own);
  for (const look of [-1, 1]) for (let i = 0; i < 6; i++) { const a = max(back + 0.25, -117.75 + i * 1.25), c = min(front - 0.25, a + 1.25); sideways(look, look * (x - 0.125), y, (a + c) / 2, c - a - 0.07, high, own); } }
export const CLEAR = glass.length;
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) facing(-1, s * (0.75 + i * 0.42), TOWER.floor + 1, SWITCH.z - 0.05, 0.22, 0.22, { round: true }); // the dials on the desk
const bottle = (x, y, z, r = 0.045, tall = 0.26) => glass.push({ kind: "bottle", x0: x - r * 1.5, x1: x + r * 1.5, y0: y, y1: y + tall, z0: z - r * 1.5, z1: z + r * 1.5, x, z, r, tall });
for (const [x, z] of [[-28.25, -27.9], [-28.25, -26.1], [-28.25, -24.2], [29.5, -98.5], [29.5, -94.8], [29.3, -94]]) bottle(x - 0.9 * (x < 0), 0.95, z, 0.08, 0.2); // jars of this and that, along both benches
bottle(8.45, 0.9, -8.7, 0.06, 0.11); bottle(8.95, 0.9, -6.95, 0.045, 0.27); bottle(-3.2, 0.9, -111.7, 0.06, 0.11); bottle(-2.3, 0.9, -110.85, 0.045, 0.27); bottle(2.35, 4.65, -110.72, 0.055, 0.1);
{ let set = 0; for (const q of boxes.filter((b) => b.kind === "wood")) {
  const rows = max(1, round(q.y1 / 0.575)), nx = round((q.x1 - q.x0) / 1.2), nz = round((q.z1 - q.z0) / 1.2), w = (q.x1 - q.x0) / nx, d = (q.z1 - q.z0) / nz, h = q.y1 / rows, name = `crates${set++}`;
  for (let r = 0; r < rows; r++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = { x0: q.x0 + i * w, x1: q.x0 + (i + 1) * w, y0: r * h, y1: (r + 1) * h, z0: q.z0 + k * d, z1: q.z0 + (k + 1) * d }; glass.push({ kind: "crate", fill: "straw", set: name, top: r === rows - 1, tone: 0.42 + speck(a.x0 + a.y0 * 3, a.z0) * 0.16, draw: [a.x0, a.x1, a.y0, a.y1, a.z0, a.z1], ...a }); }
} }
for (let i = 0; i < 3; i++) for (const k of [0, 1]) { const x = -4.6 + i * (2.6 / 3), z = k ? -62 : -62.6; glass.push({ kind: "case", set: "luggage", x0: x, x1: x + 2.6 / 3, y0: 0.35, y1: 1.2, z0: z, z1: z + 0.6, side: k ? 1 : -1, tone: 0.3 + speck(i, 8 + k) * 0.45, tall: 0.46 + speck(i, 9 + k) * 0.24 }); }
// Fuel. A hole in a drum runs until it's down to the hole; the tanker goes on a good while.
for (const q of boxes.filter((b) => b.kind === "drums")) for (let x = q.x0; x < q.x1 - 0.1; x += 0.6) for (let z = q.z0; z < q.z1 - 0.1; z += 0.6) glass.push({ kind: "drum", x0: x, x1: x + 0.6, y0: 0, y1: 0.98, z0: z, z1: z + 0.6, holds: 9 });
glass.push({ kind: "tank", of: "bowser", x0: 19, x1: 21.4, y0: 0.72, y1: 2.6, z0: -57.45, z1: -53.2, holds: 60 });
export const LEAKS = glass.filter((g) => g.holds);
/** The lamps down both sides of the runway, on past the fence and off into the dark, and what's hung up indoors and over the big doors. */
export const LINE = Array.from({ length: 47 }, (_, i) => -115 + i * 5).flatMap((x) => [RUNWAY.z0 - 0.5, RUNWAY.z1 + 0.5].map((z) => [x, z]));
LINE.forEach(([x, z], n) => glass.push({ kind: "bulb", n, x, z, x0: x - 0.11, x1: x + 0.11, y0: 0.17, y1: 0.38, z0: z - 0.11, z1: z + 0.11 }));
export const HUNG = [...HANGARS.flatMap(({ x0, x1, z0, z1, open }) => [[(x0 + x1) / 2 - 5, 4.75, (z0 + z1) / 2, 15], [(x0 + x1) / 2 + 5, 4.75, (z0 + z1) / 2, 15], [(x0 + x1) / 2, 4.95, (open > 0 ? z1 : z0) + open * 0.9, 19]]), [-24, 2.9, -96, 11], [7.4, 2.15, -7.6, 8], [-1.6, 5.7, -113.4, 11], [1.7, 2.75, -109.45, 13]];
HUNG.forEach(([x, y, z, reach], k) => glass.push({ kind: "lantern", n: LINE.length + k, reach, x0: x - 0.16, x1: x + 0.16, y0: y, y1: y + 0.3, z0: z - 0.16, z1: z + 0.16 }));
for (const one of autos) glass.push(...one.glass);
glass.forEach((g, i) => { g.i = i; });
/** A shot into a drum, which is round where its box is square. */
export function touch(at, normal, box) {
  if (box?.kind !== "drums" || !normal || normal[1]) return null;
  const near = (v, lo, hi) => lo + (Math.floor(min(hi - lo - 0.01, max(0, v - lo)) / 0.6) + 0.5) * 0.6; const [x, z] = [near(at[0], box.x0, box.x1), near(at[2], box.z0, box.z1)];
  return abs(normal[0] ? at[2] - z : at[0] - x) > 0.255 ? { stuff: "metal", out: 0, bare: true } : { stuff: "metal", ...roundly(at, normal, [x, z], 0.28) }; // in between two of them there's nothing to mark
}

/** How far out in the open a spot is, 0 to 1, a metre at a time. People going anywhere would sooner go from one thing to the next. */
const DEEP = 128, bare = new Float32Array(70 * DEEP);
{ const behind = boxes.filter((b) => b.y0 < 0.4 && b.y1 >= 0.95 && !b.wire && b.kind !== "post"); for (let j = 0; j < DEEP; j++) for (let i = 0; i < 70; i++) { const x = i - 34.5, z = j - 126.5; let d = 9; for (const b of behind) d = min(d, hypot(max(b.x0 - x, 0, x - b.x1), max(b.z0 - z, 0, z - b.z1))); bare[j * 70 + i] = min(1, max(0, d - 1.8) / 3.5); } }
export const openAt = (x, z) => bare[min(DEEP - 1, max(0, Math.floor(z + 127))) * 70 + min(69, max(0, Math.floor(x + 35)))];
/** Where people start from when it's everybody for themselves, well away from each other. */
const APART = [[-1, -6], [-27, -11], [-15, -25], [26, -19], [-29, -42], [13, -36], [0, -55.5], [23, -51], [-21, -66], [27, -71], [-5, -79], [-27, -88], [16, -92], [-14, -106], [14, -112]];
/** Whatever there is to hang about by, and what you'd call it. */
const MARKS = [[5, -44, "under the big plane", 7.5], [WRECK.x, WRECK.z, "by the wreck", 4.5], [20.2, -56.4, "by the tanker", 4.5], [-0.5, -62, "by the luggage", 4], [14.5, -15.5, "by the fuel", 4.5], [7.4, -7.6, "by the hut", 4], [-26, -96, "in the fire shed", 6.5], [-29.5, -82, "by the drums", 4]];
const MATCH = {
  mid: -60, half: 56, ends: [-10, -106], deep: 36, back: 56, side: 30, long: [-122, -4], pull: 0.03, sight: 1.15, round: true, line: () => 0, haunts: MARKS,
  inside: (x, z) => HANGARS.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) || abs(x) > 20, within: (x, z) => abs(x) < 32.5 && z < -3 && z > -122,
  dear: Object.assign((x, z) => openAt(x, z) * (z < RUNWAY.z1 && z > RUNWAY.z0 ? 2.2 : 1.2), { bends: true }),
  /** Where the switch is worked from, and the windows up there, for whoever likes to be a long way off. */
  lever: [0, -112, TOWER.floor], perch: [[-1.7, -111.6, TOWER.floor], [1.7, -111.6, TOWER.floor], [3.2, -113, TOWER.floor], [-3.2, -112.6, TOWER.floor]],
  /** The searchlight, which isn't on anybody's side: further up and down the field than when it was only after you. */
  beam: { route: [[-27, -48], [27, -48], [27, -62], [-27, -62], [-27, -77], [27, -77]], pace: 10.5, spare: 0.35, keep: 3.6, far: 46 },
  rows: [[[-1.5, -4.4], [1.6, -5], [-3.4, -6.4], [3.6, -6.2]], [[-6.4, -101], [6.4, -102], [0, -105], [12, -108], [-12, -101]]],
  where(w, o) {
    if ((o.y ?? 0) > 1.4) return "up in the tower"; const { x, z } = o, h = HANGARS.find((one) => x > one.x0 && x < one.x1 && z > one.z0 && z < one.z1); if (h) return h.number === 1 ? "in the first hangar" : "in the second hangar"; if (abs(x) < 5.5 && z < -107.5) return "at the tower";
    const by = MARKS.map((m) => [hypot(m[0] - x, m[1] - z) - m[3], m[2]]).sort((a, b) => a[0] - b[0])[0]; if (by[0] < 0) return by[1]; if (z < RUNWAY.z1 + 1 && z > RUNWAY.z0 - 1) return "out on the runway";
    return z > w.z + 10 ? "behind us" : `${z > RUNWAY.z1 ? "this side of the runway" : "over the runway"}, on the ${x < 0 ? "left" : "right"}`;
  },
};
/** Everything the rules, the picture and the words need to know about being here. */
export const AIRFIELD = {
  id: "airfield", name: "the airfield", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes, job: JOB, glass, autos, touch, apart: APART, match: MATCH,
  strung: LINE.flatMap(([x, z], n) => (abs(x) < 42 ? [{ x, z, i: [glass.findIndex((g) => g.kind === "bulb" && g.n === n)] }] : [])), lanterns: glass.filter((g) => g.kind === "lantern"),
  upper: TOWER.floor, wells: [{ along: "x", z: -117.05, from: 3.1, last: -2.8 }],
  parts: [99, -35, -79],
  grid: { x: -35, z: -127, wide: 70, deep: 128 }, inside: (x, z) => Math.abs(x) <= EDGE - 0.3 && z <= -0.3 && z >= NORTH + 0.3, most: 70000, sky: 0.19, // nothing overhead at all
  flank: { x: 30, z: -3 }, see: "There! Out in the open!", floor: (x, z) => (z < -34 && z > -84 ? "stone" : HANGARS.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) || (Math.abs(x) < 4.6 && (z < -84 || z > -34)) ? "stone" : "grass"),
  rise: { y: 19, z: -101, late: true, look: 0.3 }, // out through the window, and up to look down on it
  words: {
    go: "Get to the control tower. Cross between the light’s passes, or shoot it out.", near: "The switch is at the top of the control tower, up the stairs.", nearAt: -80,
    safe: "the last safe spot you got to", waits: "Nothing’s taking off just yet.", title: "The airfield has its lights back", text: "The runway’s lit, and somebody up there is waggling their wings.",
  },
};
