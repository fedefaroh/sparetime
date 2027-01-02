// Bell Row with the power off, in plain boxes. (It was the High Street once, and what's saved still calls it "street".) x is across the road, z runs north (minus), y is up. Metres.
import { auto } from "./blackout-autos.js";
import { UP, shutShop } from "./blackout-shops.js";
export const boxes = [];   // solid: they stop people and shots
export const panes = [];   // windows that light up when the power's back: { x, y, z, w, h, side }
export const START = { x: 0, z: -2.5, yaw: 0 };
export const SWITCH = { x: 0, y: 1.35, z: -77.55 };
const box = (x0, x1, y0, y1, z0, z1, tone = 0.4, kind = "") => boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), tone, kind });
const FRONT = 8, BACK = 16;
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** What each shop's built of, up the left side and then the right. */
export const BUILT = ["plaster brick plaster stone brick plaster brick", "brick plaster stone brick stone brick plaster"].map((side) => side.split(" "));
/** Glass: the shop windows that are still whole, the windows upstairs, and bottles and jars left standing. None of it stops anybody or anything. */
export const glass = [];
/** What the open ones sell, up the left side and then the right. The rest are shut. */
const SELLS = [[0, "loaf", "cheese", 0, 0, "radio", 0], [0, 0, 0, "tea", "clock", 0, 0]];
const bottle = (x, y, z, r = 0.045, tall = 0.26) => glass.push({ kind: "bottle", x0: x - r * 1.5, x1: x + r * 1.5, y0: y, y1: y + tall, z0: z - r * 1.5, z1: z + r * 1.5, x, z, r, tall });
/** A box measured in from a shop front: `a` to `b` metres behind it. */
const shopBox = (s, a, b, y0, y1, z0, z1, tone, kind) => box(s * (FRONT + a), s * (FRONT + b), y0, y1, z0, z1, tone, kind);
const lights = (s, z, w, up) => { for (const at of up) for (const off of [-w / 4, w / 4]) panes.push({ x: s * (FRONT - 0.03), y: at, z: z + off, w: 1.1, h: 1.3, side: s }); };

/** The doors that open, the furniture behind them, every room there is to be in, and the stairs up. */
export const doors = [], fittings = [], rooms = [];
const wells = [], NAMES = [["HATS", "", "", "CHEMIST", "POST", "", "IRON"], ["BARBER", "HONEY", "BOOKS", "", "", "FINCH", "REGAL"]];
/** A shut shop, which you can get into if you want to enough. */
function shut(s, z, tone, h) {
  const i = (-6 - z) / 8; box.last = () => boxes.at(-1);
  shutShop({ box, glass, doors, fittings, rooms, wells, bottle }, { s, i, z, tone, h, name: NAMES[s < 0 ? 0 : 1][i] });
  if (!fittings.some((f) => f.s === s && f.z === z && f.floor)) lights(s, z - 4, 8, [4.2]);
  else for (const off of [-2, 2]) panes.push({ x: s * (FRONT - 0.03), y: 4.2, z: z - 4 + off, w: 1.1, h: 1.3, side: s, real: true });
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
    else if (way === "door") { shopBox(s, 0.3, 4.75, 0, 3, at, at + 0.15, tone); shopBox(s, 5.95, BACK - FRONT, 0, 3, at, at + 0.15, tone); shopBox(s, 4.75, 5.95, 2.2, 3, at, at + 0.15, tone); }
    else {
      shopBox(s, 0.3, 4.6, 0, 3, at, at + 0.15, tone);
      shopBox(s, 6.1, BACK - FRONT, 0, 3, at, at + 0.15, tone);
      shopBox(s, 4.6, 6.1, 2.3, 3, at, at + 0.15, tone);
    }
  }
  shopBox(s, 3, 3.6, 0, 1.05, far + 1.4, far + 5, 0.5, "wood");
  shopBox(s, 6.6, 7.6, 0, 2, far + 2.4, far + 5.2, 0.42, "wood");
  for (const [u, r, tall] of [[2.36, 0.06, 0.2], [2.53, 0.045, 0.28], [2.68, 0.04, 0.24], [4.83, 0.06, 0.18]]) bottle(s * 11.48, 1.06, far + u, r, tall);
  lights(s, z - 4, 8, [4.2]);
  shopBox(s, -0.12, 0, 2.75, 3.3, far + 0.3, near - 0.3, tone * 1.5, "sign");
}
box(-BACK, BACK, 0, 5, 0, 1, 0.36);
for (const s of [-1, 1]) { box(s * FRONT, s * BACK, 0, 6, -6, 0, 0.34); for (const z of [-1.6, -4.4]) for (const y of [1.8, 4.25]) panes.push({ x: s * (FRONT - 0.03), y, z, w: 1.1, h: 1.3, side: s }); } // the two old houses
shut(-1, -6, 0.4, 6.2); open(-1, -14, 0.36, 5.6, { on: true, back: "door" }); open(-1, -22, 0.44, 6.4, { back: true });
shut(-1, -30, 0.34, 5.8); shut(-1, -38, 0.42, 6.6); open(-1, -46, 0.38, 5.7, { on: "door" }); shut(-1, -54, 0.4, 6.1);
shut(1, -6, 0.37, 5.7); shut(1, -14, 0.43, 6.5); shut(1, -22, 0.35, 5.9); open(1, -30, 0.41, 6.3, { on: true });
open(1, -38, 0.37, 5.6, { back: true }); shut(1, -46, 0.44, 6.4); shut(1, -54, 0.36, 5.8);
const OPEN = [[-1, 1, "BAKERY"], [-1, 2, "CHEESE"], [-1, 5, "RADIOS"], [1, 3, "TEA"], [1, 4, "CLOCKS"]];
for (const [s, i, name] of OPEN) { const z = -6 - i * 8, X = (d) => s * (FRONT + d); rooms.push({ id: rooms.length, name, s, i, x0: Math.min(X(0), X(8)), x1: Math.max(X(0), X(8)), z0: z - 8, z1: z, door: [X(0.9), z - 1.7], out: [X(-0.9), z - 1.7], up: false, corners: [[1.6, 6.9], [5, 1.2], [5.2, 6.8]].map(([d, u]) => [X(d), z - u]), loft: null }); }
// What's been left in the road.
export const autos = [];
const car = (x0, x1, z0, z1, along = true, own = {}) => {
  const from = boxes.length;
  box(x0, x1, 0.25, 0.95, z0, z1, 0.5, "car");
  if (along) box(x0 + 0.12, x1 - 0.12, 0.95, 1.42, z0 + 1, z1 - 0.8, 0.3, "car"); else box(x0 + 1, x1 - 0.8, 0.95, 1.42, z0 + 0.12, z1 - 0.12, 0.3, "car");
  box(x0 + 0.1, x1 - 0.1, 0, 0.25, z0 + 0.1, z1 - 0.1, 0.1, "car");
  autos.push(auto(autos.length, { x0, x1, z0, z1, along, ...own }, boxes.slice(from), boxes[from + 1]));
};
car(2.1, 3.9, -16.2, -12, true, { tone: 0.55, alarm: true });
box(-6.7, -5.3, 0, 1.15, -20.4, -19, 0.55, "wood"); box(-6.4, -5.6, 1.15, 1.75, -20.1, -19.3, 0.5, "wood");
box(-3.6, -1.5, 0.2, 2.35, -32.2, -27, 0.6, "van"); box(-3.5, -1.6, 0, 0.2, -32, -27.2, 0.1, "van"); autos.push(auto(autos.length, { x0: -3.6, x1: -1.5, z0: -32.2, z1: -27, kind: "van", tone: 0.78 }, boxes.slice(-2), boxes.at(-2)));
box(3.6, 6.2, 0, 1.05, -31.3, -30.1, 0.5, "wood");
box(0.2, 1.7, 0, 1.15, -39.4, -38, 0.55, "wood"); box(4.9, 6.3, 0, 1.15, -44.4, -43, 0.5, "wood");
car(-5, -0.8, -48.8, -47, false, { tone: 0.34 });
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
for (const p of panes) glass.push({ kind: "pane", x0: Math.min(p.x, p.side * 8.02), x1: Math.max(p.x, p.side * 8.02), y0: p.y - p.h / 2, y1: p.y + p.h / 2, z0: p.z - p.w / 2, z1: p.z + p.w / 2, s: p.side, real: p.real });
for (const [x, y, z, r, tall] of [[-6.1, 1.75, -19.55, 0.045, 0.28], [-5.85, 1.75, -19.7, 0.04, 0.24], [4.1, 1.05, -30.6, 0.06, 0.2], [4.3, 1.05, -30.75, 0.06, 0.2], [4.55, 1.05, -30.55, 0.045, 0.28], [5.5, 1.05, -30.7, 0.06, 0.18], [5.25, 1.15, -43.6, 0.045, 0.28], [5.45, 1.15, -43.75, 0.04, 0.24], [-5.7, 1.2, -56.5, 0.045, 0.28]]) bottle(x, y, z, r, tall);
// The lanterns on the posts, and the clock.
for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
  const z = -6 - i * 8, near = (n) => speck(z * 3 + n, s * 7), sells = SELLS[s < 0 ? 0 : 1][i], across = (a, b) => ({ x0: Math.min(s * a, s * b), x1: Math.max(s * a, s * b) });
  // What's on the shelves of the ones that were open. (blackout-shops.js does the rest.)
  if (sells) for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const u = 2.56 + k * 0.29 + (r % 2) * 0.05, luck = speck(k + r * 9, z), y = [0.08, 0.6, 1.1, 1.6][r]; if (luck < 0.22 || (sells === "radio" && !(k % 2))) continue; glass.push({ kind: "goods", what: sells, set: `shelf${s * (i + 1)}`, ...across(14.55, 15.2), y0: y, y1: y + 0.27, z0: z - 8 + u - 0.03, z1: z - 8 + u + (sells === "radio" ? 0.43 : 0.24), s, y, at: z - 8 + u, tone: 0.25 + speck(k, r + z) * 0.65, luck }); }
  for (const u of [2, 6]) if (near(u) > 0.46) glass.push({ kind: "flowers", set: "flowers", ...across(7.58, 7.85), y0: 3.46, y1: 3.84, z0: z - u - 0.56, z1: z - u + 0.56, s, z, u });
  if (near(1) > 0.35) glass.push({ kind: "hanging", ...across(7.08, 7.76), y0: 3.46, y1: 3.9, z0: z - 7.33, z1: z - 7.27, s, lot: z });
}
posts.forEach(({ x, z }, n) => glass.push({ kind: "lantern", n, x0: x - 0.16, x1: x + 0.16, y0: 4.09, y1: 4.5, z0: z - 0.16, z1: z + 0.16 }));
for (const [x, z, r] of [[-1.05, -27.9, 0.24], [-1.15, -28.5, 0.2], [-4.05, -26.75, 0.23], [-3.2, -26.45, 0.19], [6.9, -70.4, 0.24], [7.4, -70.1, 0.2]]) glass.push({ kind: "sack", set: "sacks", x0: x - r, x1: x + r, y0: 0, y1: r * 1.3, z0: z - r, z1: z + r, x, z, r });
glass.push({ kind: "clock", x0: -1.15, x1: 1.15, y0: 13.45, y1: 15.75, z0: -85.57, z1: -85.55 });
for (const one of autos) glass.push(...one.glass);
glass.forEach((g, i) => { g.i = i; });
/** What you'd be touching on the front of a shop, which stands out from the wall that stops a shot; and what the walls are, in and out. */
function touch([x, y, z], n, b) {
  if (!b) return Math.abs(x) > 8 && z > -62 ? { stuff: "wood", out: 0 } : null;
  if (b.kind === "door") return { stuff: "wood", out: 0.035 };
  if (b.kind && b.kind !== "sign") return null;
  if (Math.abs(x) > 8.22 && y < 5.36 && z > -62) return { stuff: y < 1.02 ? "wood" : "plaster", out: 0 }; // indoors, up or down
  const s = Math.sign(x), i = Math.floor((-6 - z) / 8), u = -6 - z - i * 8; if (i < 0 || i > 6) return null;
  const built = BUILT[s < 0 ? 0 : 1][i];
  if (Math.abs(n[0]) !== 1 || Math.sign(n[0]) === s || Math.abs(x) > 8.02) return Math.abs(x) > 8.06 && y < 3 ? { stuff: y < 1.02 ? "wood" : "plaster", out: 0 } : { stuff: built, out: 0 };
  if (b.kind === "sign") return { stuff: "wood", out: y < 2.75 || y > 3.3 ? 0.012 : 0.025 };
  if (y > 3.47) return { stuff: built, out: 0 };
  if (u < 0.3 || u > 7.7) return { stuff: "wood", out: y > 2.62 ? 0.25 : 0.1 };
  return { stuff: "wood", out: y > 2.62 ? 0.13 : y > 0.62 ? 0.05 : 0.072 };
}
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
  // One stands guard in each lit shop, with their back to the way through from next door. `y` is somebody at an upstairs window, who you can go up behind.
  more: [
    { kind: "steady", x: -10.6, z: -23.9, face: -Math.PI / 2, part: 0 },
    { kind: "steady", x: 10.4, z: -45.2, face: Math.PI / 2, part: 1 },
    { kind: "steady", x: 8.55, y: UP, z: -48, part: 1, from: 1 },
    { kind: "steady", x: -8.55, y: UP, z: -36, part: 1, from: 2 },
    { kind: "steady", x: 8.55, y: UP, z: -20, part: 0, from: 2 },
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
  // The open shops have no glass and no doors, so there are two ways into each: [the doorway, and the window you can climb in by].
  gaps: OPEN.flatMap(([s, i, name]) => { const z = -6 - i * 8; return [{ name, x: s * 8.15, z: z - 1.7, along: "z", wide: 2, y0: 0, y1: 2.5 }, { name, x: s * 8.15, z: z - 5.225, along: "z", wide: 4.35, y0: 0.85, y1: 2.5, climb: true }]; }),
  // Where something can have been left: on the counters of the shut shops, at the other end from the till.
  finds: NAMES.flat().filter((name) => name && !["POST", "REGAL"].includes(name)).map((name) => { const f = fittings.find((o) => o.name === name && o.look === "counter"); return { shop: name, s: f.s, x: (f.x0 + f.x1) / 2, y: f.high + 0.05, z: f.z0 + (f.z1 - f.z0) * 0.8, front: f.z }; }),
  begun: [1, 9], // somebody had made a start on these
  boxes: [[-11.3, 1.05, -18.8], [-11.3, 1.05, -50.8], [11.3, 1.05, -34.8], [0, 1.15, -70.7], [0.95, 1.15, -38.7]],
};
/** For Last One Up: places to begin, well away from each other. */
const APART = [[0, -2.5], [-8.6, -34.5], [8.6, -57.1], [-11.5, -16.2], [12.5, -43.5], [-12.8, -48.4], [0, -76], [12, -69], [-11, -64], [8.6, -17.1], [12.5, -32]];
/** Guns lying about, on the counters of the open shops. */
export const LOOSE = [{ kind: "shotgun", x: -11.3, y: 1.1, z: -26.6 }, { kind: "smg", x: 11.3, y: 1.1, z: -42.6 }, { kind: "long", x: -11.55, y: UP + 0.83, z: -37.3 }];
/** Doorways to start again from, once you've got that far. */
export const STARTS = [START, { x: -8.6, z: -35.2, yaw: -Math.PI / 2 }, { x: 8.6, z: -57.1, yaw: Math.PI / 2 }];
/** Everything the rules, the picture and the words need to know about being here. */
/**
 * What the two ways of playing need to know: the middle of it and how far that is from either end, where each side comes from and how far round there
 * they can start, how far back from the other side's end somebody turns, how far across and along it goes, which way's indoors, and where the road is.
 */
const MATCH = {
  mid: -38, half: 38, ends: [-4, -76], deep: 34, back: 50, side: 7, long: [-76, -2], pull: 0, inside: (x, z) => Math.abs(x) > 9 && z > -62, line: () => 0,
  rows: [[[-3.4, -4], [3.2, -5.2], [-6.4, -5.5], [6.4, -3.4]], [[-9, -69.5], [8.2, -69], [-4, -75.5], [3.5, -74.8], [12, -69]]],
};
export const STREET = {
  id: "street", name: "Bell Row", START, SWITCH, STARTS, CREW, LAMPS, LOOSE, boxes, doors, rooms, wells, upper: UP, glass, autos, touch,
  parts: [99, -21, -50], // how far up you have to be before each part of the crew minds you
  grid: { x: -17, z: -79.5, wide: 34, deep: 80 }, inside: (x, z) => Math.abs(x) <= 15.9 && z <= -0.3 && z >= -78, most: 14000, sky: 0.05,
  flank: { x: 7, z: -3 }, see: "There! By the shops!",
  rise: { y: 3.1, z: -62.6 }, job: JOB, dead: DEAD, apart: APART, match: MATCH, lanterns: glass.filter((g) => g.kind === "lantern"),
  words: {
    go: "Go up the street and put the power back on.", near: "The switch is in the yard, against the far wall.", nearAt: -60,
    safe: "the last doorway that’s safe", waits: "The street waits for you.", title: "Bell Row has its lights back", text: "Everybody’s at the window to see who did it.",
  },
};
