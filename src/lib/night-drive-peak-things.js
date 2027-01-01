// What's been built on the mountain, solid and to its real size: the mast, the observatory, the hut, and the posts that show you
// the edge when it snows. Everything's measured in metres. No React.
import { Stand } from "./night-drive-field-things.js";
import { landOf, speck, spreadOut } from "./night-drive-land.js";
import { TALL } from "./night-drive-mountain.js";
import { SEG } from "./night-drive-roads.js";

const [PLAIN, STONEWORK, TILES, PLANKS, LAMP, ROCK, SKIN] = [0, 1, 2, 3, 9, 11, 12];
const TAU = Math.PI * 2;
const mix = (from, to, share) => from + (to - from) * share;
const TOP = TALL + 7; // metres to the highest lamp

/** Something round that stands up: [radius, how high] from the foot to the top. */
function round(p, list, kind, tone, { x = 0, on = 0, sides = 24, seed = 0 } = {}) {
  p.skin(list.map(([r, up]) => Array.from({ length: sides }, (_, k) => [x + Math.cos((k / sides) * TAU) * r, up, on + Math.sin((k / sides) * TAU) * r])), kind, tone, { seed });
}
/** A dish, looking out level in the direction `turn`. */
function dish(p, [x, up, on], r, turn, tone = 0.62) {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const ring = (radius, out) => Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * TAU; return [x + s * out + c * Math.cos(a) * radius, up + Math.sin(a) * radius, on + c * out - s * Math.cos(a) * radius]; });
  p.skin([ring(0.02, 0.5), ring(r * 0.55, 0.56), ring(r * 0.92, 0.78), ring(r, 0.9)], PLAIN, tone);
  p.rod([x + s * 0.5, up, on + c * 0.5], [x + s * (r * 0.9 + 0.5), up, on + c * (r * 0.9 + 0.5)], 0.04, PLAIN, 0.3, { sides: 4 });
  p.rod([x, up, on], [x + s * 0.55, up, on + c * 0.55], 0.1, PLAIN, 0.3, { sides: 5 });
}

/** Seventy-two metres of steel, held up by wires, with a pole on the top and lamps all the way down. */
export function mast(p, land, wires) {
  const half = 0.95;
  p.box([-2.1, 2.1], [-1.5, 0.7], [-2.1, 2.1], PLAIN, 0.46);
  const legs = [[-half, -half], [half, -half], [half, half], [-half, half]];
  for (let k = 0; k < TALL / 2; k += 1) {
    const [low, high] = [0.7 + k * 2, 2.7 + k * 2];
    const tone = Math.floor(k / 5) % 2 ? 0.34 : 0.72; // painted in bands, for whoever's flying
    legs.forEach(([x, on], n) => {
      const [nx, non] = legs[(n + 1) % 4];
      p.rod([x, low, on], [x, high, on], 0.085, PLAIN, tone, { sides: 4 });
      p.rod([x, high, on], [nx, high, non], 0.04, PLAIN, tone * 0.9, { sides: 3 });
      p.rod(k % 2 ? [x, low, on] : [nx, low, non], k % 2 ? [nx, high, non] : [x, high, on], 0.035, PLAIN, tone * 0.8, { sides: 3 });
    });
  }
  // A ladder up the inside of it, and two landings.
  for (const x of [-0.2, 0.2]) p.rod([x, 0.7, half - 0.12], [x, TALL + 0.7, half - 0.12], 0.025, PLAIN, 0.4, { sides: 3 });
  for (let up = 1; up < 14; up += 0.32) p.rod([-0.2, up, half - 0.12], [0.2, up, half - 0.12], 0.015, PLAIN, 0.45, { sides: 3 });
  for (const up of [TALL * 0.33, TALL * 0.66]) { p.box([-1.6, 1.6], [up + 0.6, up + 0.7], [-1.6, 1.6], PLAIN, 0.3); for (const s of [-1.6, 1.6]) { p.rod([s, up + 1.7, -1.6], [s, up + 1.7, 1.6], 0.03, PLAIN, 0.4, { sides: 3 }); p.rod([-1.6, up + 1.7, s], [1.6, up + 1.7, s], 0.03, PLAIN, 0.4, { sides: 3 }); } }
  p.rod([0, TALL + 0.7, 0], [0, TOP, 0], 0.16, PLAIN, 0.7, { sides: 6, tip: 0.06 });
  // Drums and dishes, facing every way there's somebody to hear.
  [[0.9, 0.4], [0.86, 3.4], [0.8, 1.9], [0.72, 5.2], [0.63, 2.7], [0.55, 0.1], [0.44, 4.2]].forEach(([share, turn], n) => dish(p, [Math.sin(turn) * 1.15, TALL * share, Math.cos(turn) * 1.15], n % 3 ? 0.95 : 1.35, turn));
  for (const up of [TOP, TALL * 0.66 + 1.9, TALL * 0.33 + 1.9]) for (const [x, on] of up === TOP ? [[0, 0]] : [[-1.6, -1.6], [1.6, 1.6]]) {
    p.rod([x, up - 0.2, on], [x, up + 0.2, on], 0.14, PLAIN, 0.5, { sides: 6 });
    p.runs([x, up + 0.1, on], "red", 0, up === TOP ? 5 : 3.4);
  }
  // The wires that hold it up, to blocks sunk in the hill. None of them comes down on the road.
  for (const turn of [-0.62, 0.62, -1.72, 1.72]) for (const [n, [share, far]] of [[0.94, 31], [0.62, 23], [0.32, 14]].entries()) {
    let out = far;
    let foot = null;
    for (; out > 6; out -= 1) {
      const [x, , z] = p.at([Math.sin(turn) * out, 0, Math.cos(turn) * out]);
      foot = land.groundAt(x, z);
      if (foot.out > 1.4) break;
    }
    const [x, , z] = p.at([Math.sin(turn) * out, 0, Math.cos(turn) * out]);
    const from = p.at([Math.sin(turn) * half, TALL * share, Math.cos(turn) * half]);
    for (const aside of [0, 0.04]) wires.push(...from, x + aside, foot.y + 0.35, z);
    const up = foot.y - p.y;
    p.box([Math.sin(turn) * out - 0.5, Math.sin(turn) * out + 0.5], [up - 0.6, up + 0.4], [Math.cos(turn) * out - 0.5, Math.cos(turn) * out + 0.5], PLAIN, 0.42 + n * 0.02);
  }
  // What it's all for hums away in a hut at the foot, with a lamp over the door that's never off.
  p.box([3.4, 8.2], [-1, 2.6], [-1.6, 1.8], STONEWORK, 0.5);
  p.box([3.1, 8.5], [2.6, 2.85], [-1.9, 2.1], PLAIN, 0.34);
  p.box([4.1, 5.1], [0, 2.05], [-1.66, -1.58], PLANKS, 0.24);
  p.box([6.1, 7.4], [1.1, 1.8], [-1.64, -1.6], PLAIN, 0.1);
  for (let k = 0; k < 5; k += 1) p.box([6.1, 7.4], [1.14 + k * 0.14, 1.19 + k * 0.14], [-1.68, -1.6], PLAIN, 0.4);
  p.rod([4.6, 2.3, -1.6], [4.6, 2.34, -1.95], 0.05, PLAIN, 0.3, { sides: 4 });
  p.box([4.48, 4.72], [2.2, 2.32], [-2.05, -1.85], LAMP, 1);
  p.lamp([4.6, 2.2, -1.95], 2.4, 0.5, { shines: 0.75 });
  p.rod([2.1, 0.5, 0], [3.4, 2, 0], 0.07, PLAIN, 0.3, { sides: 5 });
}

/** A white dome with its shutter open, looking at something a very long way off. */
function observatory(p) {
  const r = 4.3;
  const turn = 2.45; // where the gap is: you see it, and the telescope in it, as you come up
  round(p, [[r - 0.1, -1.2], [r - 0.1, 3.1]], STONEWORK, 0.62, { on: 5 });
  round(p, [[r + 0.25, 3.05], [r + 0.25, 3.4], [r, 3.42]], PLAIN, 0.6, { on: 5 });
  // The dome is ribs of white metal, with one of them slid back.
  const many = 26;
  const point = (k, up) => { const a = turn + ((k + 0.5) / many) * TAU; const lift = (up / 9) * (Math.PI / 2); return [Math.cos(a) * r * Math.cos(lift), 3.4 + Math.sin(lift) * r, 5 + Math.sin(a) * r * Math.cos(lift)]; };
  for (let k = 0; k < many; k += 1) for (let up = 0; up < 9; up += 1) {
    if ((k === many - 1 || k === many - 2) && up < 8) continue;
    p.flat([point(k, up), point(k + 1, up), point(k + 1, up + 1), point(k, up + 1)], PLAIN, 0.5 + (k % 2) * 0.09);
  }
  const way = turn - TAU / many / 2;
  const [c, s] = [Math.cos(way), Math.sin(way)];
  p.rod([c * 0.4, 4, 5 + s * 0.4], [c * 3.9, 6.9, 5 + s * 3.9], 0.42, PLAIN, 0.5, { sides: 12, ends: PLAIN, endTone: 0.06 });
  p.rod([c * -0.7, 3.1, 5 + s * -0.7], [c * 0.4, 4, 5 + s * 0.4], 0.24, PLAIN, 0.34, { sides: 8 });
  p.box([-0.5, 0.5], [0, 3.6], [4.5, 5.5], PLAIN, 0.28);
  p.glow([c * 2.4, 5.2, 5 + s * 2.4], 3.2, 0.22);
  // The door, a step, and somebody still up.
  p.box([-0.6, 0.6], [0, 2.1], [0.66, 0.84], PLANKS, 0.16);
  p.box([-0.9, 0.9], [-0.4, 0.14], [0.1, 0.9], PLAIN, 0.5);
  p.pane(2.05, 1.15, 0.9, 0.85, 1.28, true);
  p.glow([2.05, 1.6, 1.1], 2.2, 0.24);
  p.lights.push([...p.at([1.6, 2, 0]), 0.5]);
}

/** Somewhere to get out of the weather: thick walls, a stove, and the door never locked. */
function refuge(p) {
  p.box([-3.3, 3.3], [-0.8, 2.4], [0, 4.4], STONEWORK, 0.5);
  p.roof([-3.3, 3.3], [0, 4.4], 2.4, 1.9, { tone: 0.2 });
  p.box([1.7, 2.5], [2.6, 5.2], [1.8, 2.6], STONEWORK, 0.46);
  p.box([0.5, 1.5], [0, 2], [-0.05, 0.06], PLANKS, 0.2);
  p.pane(-1.5, 0.95, 1.15, 0.95, 0, true);
  p.glow([-1.5, 1.4, -0.2], 2.6, 0.3);
  p.box([-0.7, 0.1], [0.34, 0.44], [-0.5, -0.1], PLANKS, 0.5); // a bench by the door
  for (const x of [-0.62, 0]) p.box([x, x + 0.07], [0, 0.36], [-0.45, -0.15], PLAIN, 0.3);
  for (let k = 0; k < 14; k += 1) p.rod([-3.9 + (k % 5) * 0.24, 0.12 + Math.floor(k / 5) * 0.22, 0.5], [-3.9 + (k % 5) * 0.24, 0.12 + Math.floor(k / 5) * 0.22, 1.7], 0.11, PLANKS, 0.34, { sides: 7, ends: 8, endTone: 0.5 });
  p.lights.push([...p.at([-1.5, 1.8, -0.8]), 0.7]);
}

/** A white box on legs that's read every morning, and cups going round. */
function weather(p, n) {
  for (const x of [-0.5, 0.42]) for (const on of [0, 0.7]) p.box([x, x + 0.08], [0, 1.15], [on, on + 0.08], PLAIN, 0.7);
  p.box([-0.6, 0.6], [1.15, 2.05], [-0.06, 0.84], PLAIN, 0.34);
  for (let k = 0; k < 7; k += 1) { p.box([-0.64, 0.64], [1.18 + k * 0.125, 1.25 + k * 0.125], [-0.11, -0.06], PLAIN, 0.84); p.box([-0.64, 0.64], [1.18 + k * 0.125, 1.25 + k * 0.125], [0.84, 0.89], PLAIN, 0.84); p.box([-0.66, -0.6], [1.18 + k * 0.125, 1.25 + k * 0.125], [-0.06, 0.84], PLAIN, 0.84); p.box([0.6, 0.66], [1.18 + k * 0.125, 1.25 + k * 0.125], [-0.06, 0.84], PLAIN, 0.84); }
  p.roof([-0.66, 0.66], [-0.12, 0.9], 2.05, 0.3, { tone: 0.7, ends: PLAIN, endTone: 0.7, over: 0.1 });
  p.rod([2.3, 0, 0.3], [2.3, 5, 0.3], 0.045, PLAIN, 0.6, { sides: 5 });
  const cups = new Stand();
  for (const k of [0, 1, 2]) {
    const a = (k / 3) * TAU;
    const [x, z] = [Math.cos(a) * 0.5, Math.sin(a) * 0.5];
    cups.rod([0, 0, 0], [x, 0, z], 0.02, PLAIN, 0.6, { sides: 3 });
    cups.rod([x - Math.sin(a) * 0.1, 0, z + Math.cos(a) * 0.1], [x + Math.sin(a) * 0.1, 0, z - Math.cos(a) * 0.1], 0.13, PLAIN, 0.85, { sides: 7, tip: 0.02, ends: PLAIN, endTone: 0.2 });
  }
  const [x, y, z] = p.at([2.3, 5, 0.3]);
  p.movers.push({ pile: cups, x, y, z, kind: "cups", n });
}

/** Lumps of the mountain that have come down, or never went. */
function boulder(p, n, { x = 0, on = 0, size = 1 } = {}) {
  const sides = 9;
  const ring = (up, share, k2) => Array.from({ length: sides }, (_, k) => { const a = (k / sides) * TAU; const r = size * share * (0.74 + speck(k + n * 7, k2) * 0.5); return [x + Math.cos(a) * r * 1.9, up * size, on + Math.sin(a) * r * 1.4]; });
  const rings = [ring(-0.6, 1.1, 1), ring(0.5, 1.05, 2), ring(1.15, 0.78, 3), ring(1.6, 0.36, 4)];
  for (let row = 0; row < 3; row += 1) for (let k = 0; k < sides; k += 1) {
    const [a, b, c, d] = [rings[row][k], rings[row][(k + 1) % sides], rings[row + 1][(k + 1) % sides], rings[row + 1][k]];
    p.flat([a, b, c, c], ROCK, 0.5, null, n); p.flat([a, c, d, d], ROCK, 0.5, null, n);
  }
  const top = [x, 1.7 * size, on];
  for (let k = 0; k < sides; k += 1) p.flat([rings[3][k], rings[3][(k + 1) % sides], top, top], ROCK, 0.55, null, n);
}

/** Somebody has come up to see to the mast. The back's open. */
function van(p) {
  p.pose({ at: [0, 0, -1.9] });
  const side = [[-2.25, 0.42], [2.35, 0.42], [2.4, 0.95], [1.8, 1.28], [1.15, 2.25], [-2.25, 2.3]];
  for (const on of [0, 1.8]) for (let k = 1; k < side.length - 1; k += 1) { const [a, b, c] = [side[0], side[k], side[k + 1]].map(([x, up]) => [x, up, on]); p.flat([a, b, c, c], PLAIN, 0.52); }
  for (let k = 1; k < side.length - 1; k += 1) p.flat([[...side[k], 0], [...side[k + 1], 0], [...side[k + 1], 1.8], [...side[k], 1.8]], PLAIN, k === 3 ? 0.07 : 0.56);
  p.flat([[-2.25, 0.42, 0], [-2.25, 0.42, 1.8], [-2.25, 2.3, 1.8], [-2.25, 2.3, 0]], LAMP, 0.5);
  for (const on of [-0.03, 1.83]) p.flat([[0.55, 1.35, on], [1.55, 1.35, on], [1.1, 2.08, on], [0.55, 2.08, on]], PLAIN, 0.06);
  for (const on of [-0.55, 1.8]) p.box([-2.34, -2.27], [0.45, 2.25], [on, on + 0.55], PLAIN, 0.46); // the doors, swung back
  p.box([-2.2, 0.9], [0.95, 1.03], [-0.03, 0], PLAIN, 0.14);
  for (const on of [0.3, 1.5]) p.rod([-1.9, 2.42, on], [0.9, 2.42, on], 0.035, PLAIN, 0.5, { sides: 4 });
  for (const x of [-1.75, 0.7]) p.rod([x, 2.42, 0.2], [x, 2.42, 1.6], 0.03, PLAIN, 0.5, { sides: 4 });
  for (const x of [-1.4, 1.5]) for (const on of [0.08, 1.72]) p.wheel(x, on, 0.36, 0.2);
  p.lamp([-2.5, 1.4, 0.9], 2.6, 0.42, { shines: 0.8 });
  p.box([-3.3, -2.9], [0, 0.32], [0.5, 1], PLAIN, 0.36); // his tools
  p.pose();
}

/** Up, for once. They put it down when the snow comes. */
function barrier(p, n) {
  const s = n * SEG < 200 ? 1 : -1;
  p.box([-0.3, 0.3], [0, 1.3], [-0.25, 0.25], PLAIN, 0.6);
  for (let k = 0; k < 9; k += 1) p.rod([s * k * 0.16, 1.1 + k * 0.62, 0], [s * (k + 1) * 0.16, 1.1 + (k + 1) * 0.62, 0], 0.075, PLAIN, k % 2 ? 0.1 : 0.92, { sides: 6 });
  p.box([-s * 0.75 - 0.28, -s * 0.75 + 0.28], [0.3, 0.9], [-0.3, 0.3], PLAIN, 0.3); // the weight on the end of it
  p.box([-1.75, -1.65], [0, 1.2], [-0.05, 0.05], PLAIN, 0.4);
  p.flat([[-2.3, 1.1, -0.08], [-1.1, 1.1, -0.08], [-1.7, 2.15, -0.08], [-1.7, 2.15, -0.08]], PLAIN, 0.9);
  p.flat([[-2.1, 1.2, -0.1], [-1.3, 1.2, -0.1], [-1.7, 1.92, -0.1], [-1.7, 1.92, -0.1]], PLAIN, 0.08);
}

/** One of the wild goats, which were here before the road was. */
function goat(p, n) {
  const way = speck(n, 3) * TAU;
  const grazing = speck(n, 6) > 0.5;
  p.pose({ turn: way });
  const coat = 0.5 + speck(n, 4) * 0.3;
  p.tube([[-0.58, 0.78, 0.02], [-0.55, 0.78, 0.2, 0.15], [-0.3, 0.76, 0.27, 0.2], [0.1, 0.77, 0.26, 0.19], [0.42, 0.84, 0.25, 0.17], [0.55, 0.9, 0.1, 0.08]], PLAIN, coat, { sides: 9 });
  for (const [x, on] of [[-0.45, -0.13], [-0.4, 0.13], [0.32, -0.12], [0.38, 0.12]]) p.rod([x, 0, on], [x + 0.02, 0.66, on], 0.032, PLAIN, coat * 0.55, { sides: 5, tip: 0.06 });
  const [hx, hy] = grazing ? [0.94, 0.34] : [0.8, 1.3];
  p.rod([0.44, 0.9, 0], [hx - 0.06, hy - 0.04, 0], 0.13, PLAIN, coat, { sides: 7, tip: 0.085 });
  p.rod([hx - 0.1, hy + 0.04, 0], [hx + 0.2, hy - 0.1, 0], 0.095, PLAIN, coat * 1.1, { sides: 7, tip: 0.05, ends: PLAIN, endTone: 0.12 });
  p.rod([hx + 0.1, hy - 0.12, 0], [hx + 0.08, hy - 0.34, 0], 0.045, PLAIN, coat * 1.25, { sides: 4, tip: 0.01 });
  for (const on of [-0.05, 0.05]) {
    p.rod([hx - 0.06, hy + 0.1, on], [hx - 0.18, hy + 0.36, on * 1.8], 0.032, PLAIN, 0.26, { sides: 5, tip: 0.026 });
    p.rod([hx - 0.18, hy + 0.36, on * 1.8], [hx - 0.42, hy + 0.44, on * 3], 0.026, PLAIN, 0.26, { sides: 5, tip: 0.008 });
    p.rod([hx - 0.08, hy + 0.04, on], [hx - 0.14, hy + 0.02, on * 3.6], 0.03, PLAIN, coat * 0.8, { sides: 4, tip: 0.01 });
    p.eyes.push(p.at([hx + 0.06, hy + 0.03, on * 1.6]));
  }
  p.rod([-0.56, 0.9, 0], [-0.68, 1, 0], 0.04, PLAIN, coat * 1.3, { sides: 4, tip: 0.015 });
  p.pose();
}
/** It watches you go by from the top of a post. */
function owl(p, n) {
  p.rod([0, 0, 0], [0, 1.25, 0], 0.09, 6, 0.4, { sides: 6, ends: 6, endTone: 0.5 });
  p.skin([[0.04, 1.25], [0.15, 1.34], [0.18, 1.5], [0.15, 1.64], [0.17, 1.74], [0.14, 1.87], [0.03, 1.93]].map(([r, up]) => Array.from({ length: 9 }, (_, k) => [Math.cos((k / 9) * TAU) * r, up, Math.sin((k / 9) * TAU) * r * 0.85])), PLAIN, 0.56 + speck(n, 2) * 0.2);
  for (const x of [-0.06, 0.06]) { p.box([x - 0.045, x + 0.045], [1.72, 1.81], [-0.155, -0.13], PLAIN, 0.9); p.box([x - 0.022, x + 0.022], [1.74, 1.79], [-0.165, -0.15], PLAIN, 0.03); p.eyes.push(p.at([x, 1.77, -0.18])); }
}

export const MADE = { observatory, refuge, weather, boulder, van, barrier, goat, owl };
export const PEAK_KINDS = Object.freeze([...Object.keys(MADE), "mast"]);

/** All of it: { pile, lights, runners, movers, eyes, wires }. `road` is the one going the usual way. */
export function peakStands(road) {
  const land = landOf(road);
  const p = new Stand();
  const wires = [];
  for (const [i, all] of Object.entries(road.landmarks)) for (const { kind, out } of all) {
    if (kind !== "mast" && !MADE[kind]) continue;
    const across = spreadOut(out);
    const { x, y, z, h } = land.placeAt(i * SEG, across);
    const ground = Math.abs(across) > land.edgeOf(across > 0 ? 1 : 0, Number(i)) ? land.groundAt(x, z).y : y;
    p.pose().stand(x, kind === "owl" ? y - 0.1 : ground, z, h + (Math.sign(across) * Math.PI) / 2);
    if (kind === "mast") mast(p, land, wires); else MADE[kind](p, Number(i));
  }
  // Posts up both sides of the top, tall enough to find the road by when it's under the snow.
  for (let i = Math.floor(1310 / SEG); i < 2850 / SEG; i += 6) for (const side of [-1, 1]) {
    const which = side > 0 ? 1 : 0;
    if (land.banks[which][i] > 0.4) continue;
    const { x, y, z, h } = land.placeAt(i * SEG, side * (land.edgeOf(which, i) + 0.3));
    p.pose().stand(x, y, z, h);
    for (let k = 0; k < 6; k += 1) p.rod([0, k * 0.45 - 0.3, 0], [0, k * 0.45 + 0.15, 0], 0.045, PLAIN, k % 2 ? 0.08 : 0.85, { sides: 5 });
  }
  // Stones that have come off the rock and been left where they stopped, beyond the edge.
  for (let n = 0; n < 150; n += 1) {
    const i = Math.floor(speck(n, 41) * road.count);
    const side = speck(n, 42) > 0.5 ? 1 : -1;
    if (!road.bare?.[i] && road.land[side > 0 ? 1 : 0][i] > -0.3) continue;
    const { x, z } = land.placeAt(i * SEG, side * (land.edgeOf(side > 0 ? 1 : 0, i) + 3 + speck(n, 43) * 42));
    const foot = land.groundAt(x, z);
    if (foot.out < 2.6 || p.solids.some((one) => Math.hypot(one.x - x, one.z - z) < 9) || Object.entries(road.landmarks).some(([k, all]) => all.some(({ out }) => { const at = land.placeAt(k * SEG, spreadOut(out)); return Math.hypot(at.x - x, at.z - z) < 12; }))) continue;
    p.pose().stand(x, foot.y - 0.1, z, speck(n, 44) * TAU);
    boulder(p, n, { size: mix(0.3, 0.95, speck(n, 45) ** 2) });
  }
  return { land, pile: p, lights: p.lights, runners: p.runners, movers: p.movers, eyes: p.eyes, wires };
}
