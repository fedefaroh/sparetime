// The old airfield: runways and aprons of cracked concrete, the paint that's left on them, and what marks the
// edge of the course. Every place on it is so many metres along the road and so many across. No React.
import { FONT } from "./night-drive-light.js";
import { WIDER } from "./night-drive-roads.js";
import { drawSprite, plant } from "./night-drive-scenery.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const speck = (x, y = 0) => {
  let h = Math.imul((x | 0) ^ Math.imul(y | 0, 668265263), 374761393);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const [LEFT, RIGHT, FAR] = [0, 1, 400];

// How far the concrete goes on each side, left and right, in metres from the middle of the road; what stands
// along the edge; and whether planes used to land there.
export const GROUNDS = Object.freeze({
  runway: { reach: [23, 23], edge: "rope", lights: true, painted: true },
  tower: { reach: [48, 9], edge: "tyres" },
  grass: { reach: [7.2, 7.2], edge: "tyres" },
  taxiway: { reach: [12, 12], edge: "rope", lights: true },
  hangars: { reach: [9, 70], edge: "rope" },
  barrels: { reach: [16, 16], edge: "drums" },
});
const CROSSING = 17; // half how wide the runways that cross the course are
const HOLD = 22; // and how far from the middle of one you'd wait for a plane

const laid = (road, ground) => (road.back ? { ...ground, reach: [...ground.reach].reverse() } : ground);
/** What a runway is called at each end, from which way it points: ten degrees to a number. */
const numberOf = (heading) => String((Math.round(((heading * 18) / Math.PI + 27 + 72) % 36) || 36)).padStart(2, "0");
/** The parts of the airfield by reading: its ground, the runways that cross it, and where paint begins. */
export function planField(road) {
  // A made road says which parts are airfield; the rest of it isn't.
  const grounds = road.plots ? road.plots.map(({ from, to, ground }) => ({ from, to, ...laid(road, GROUNDS[ground]) })) : road.names.map(([from, name], n) => ({ from, to: road.names[n + 1]?.[0] ?? road.length, ...laid(road, GROUNDS[road.grounds[name] ?? "grass"]) }));
  // The road comes round onto the runway it began on, and that's still called what it was.
  const firstOf = ({ from }) => (road.plots ? from : road.names.find(([, name]) => name === road.names.find(([at]) => at === from)?.[1])?.[0] ?? from);
  return Array.from({ length: road.count }, (_, i) => {
    const here = road.plots ? grounds.find(({ from, to }) => from <= i * 4 && i * 4 < to) : grounds.findLast(({ from }) => from <= i * 4);
    if (!here) return null;
    return { ...here, name: here.painted ? numberOf(road.heading[Math.min(road.count - 1, Math.round(firstOf(here) / 4) + 4)]) : null, crossing: road.crossings?.find((at) => Math.abs(i * 4 + 2 - at) < HOLD + 4) ?? null };
  });
}

const fields = new WeakMap();
/** The airfield's ground, worked out once. Other roads have none. */
export function fieldOf(road) {
  if (!road.grounds && !road.plots) return null;
  if (!fields.has(road)) fields.set(road, planField(road));
  return fields.get(road);
}
/** Whether this is concrete, beside the road. It's as good to drive on as the road is. */
export function onSlabs(road, metres, across) {
  const here = fieldOf(road)?.[Math.floor((((metres % road.length) + road.length) % road.length) / 4) % road.count];
  return Boolean(here) && Math.abs(across) - WIDER < here.reach[across > 0 ? RIGHT : LEFT];
}

/** Whether there's paint here: bars across the start, the number, and two big blocks to aim for. */
function paintOn({ from, to, name }, side, m, spot) {
  const on = spot - from - 14;
  if (side > 21.4 && side < 22) return true;
  if (on > 0 && on < 26 && side > 7.4 && side < 20.6) return ((side - 7.4) % 3.4) < 1.7;
  if (on > 36 && on < 66) {
    // A figure each side of you, tall enough to read from the air.
    const [column, row] = [Math.floor((m + (m < 0 ? 17 : -9)) / 2.7), 4 - Math.floor((on - 36) / 6)];
    return column >= 0 && column < 3 && Boolean(FONT[name[m < 0 ? 0 : 1]][row] & (4 >> column));
  }
  if (on > 110 && on < 150) return side > 9 && side < 13;
  for (const at of [82, 180, 210]) if (on > at && on < at + 18 && spot < to) return side > 9 && side < 9 + (at < 100 ? 7 : 3.4) && (side - 9) % 2.4 < 1.5;
  return false;
}

/** The road where a runway crosses it: null anywhere else. Pale slabs, with the runway's own lines going straight over the top of yours, and bars where you'd wait. */
export function crossingTone({ crossing }, m, spot) {
  if (crossing === null) return null;
  const off = Math.abs(spot - crossing);
  const worn = speck(Math.floor(m * 3), Math.floor(spot * 2)) > 0.9;
  if (off > HOLD - 1.3 && off < HOLD + 0.6) {
    const bar = off - HOLD + 1.3;
    if (!worn && (bar < 0.35 || (bar > 0.95 && bar < 1.35 && ((m % 1.8) + 1.8) % 1.8 < 1.1))) return [0.86, 0.6];
  }
  if (off > CROSSING) return null;
  if (!worn && (off < 0.35 || (off > CROSSING - 1.2 && off < CROSSING - 0.6))) return [0.86, 0.6];
  return [0.36 + speck(Math.floor(spot / 6), Math.floor(m / 6)) * 0.09 + speck(Math.floor(m * 20), Math.floor(spot * 6)) * 0.07 - ((((spot % 6) + 6) % 6) < 0.2 ? 0.2 : 0), 0];
}

/** The board beside the road before a runway: its number that way, black on white, with a lamp behind it. */
function board(p, [x, y, s], words, fog, haze, floor) {
  if (s < 1.2) return;
  const [wide, tall, up] = [1.9 * s, 1.15 * s, 0.95 * s];
  const at = (tone) => mix(tone, haze, fog);
  for (const leg of [-0.7, 0.7]) p.rect(x + leg * s, y - up, Math.max(1, 0.1 * s), up, at(0.2), floor);
  p.rect(x - wide / 2 - Math.max(1, 0.08 * s), y - up - tall - Math.max(1, 0.08 * s), wide + 2 * Math.max(1, 0.08 * s), tall + 2 * Math.max(1, 0.08 * s), at(0.06), floor);
  p.rect(x - wide / 2, y - up - tall, wide, tall, at(0.92), floor);
  const size = Math.floor(Math.min(wide / 8.5, tall / 6.5));
  if (size >= 1 && y - up < floor) p.text(Math.round(x - 3.5 * size), Math.round(y - up - tall / 2 - 2.5 * size), words, 0.04, size);
}

/** The ground at `m` across and `spot` along: [how light it is, how much of it is paint]. `metre` is how many pixels a metre is there. */
export function fieldTone(here, m, spot, metre) {
  const side = Math.abs(m);
  const across = here.crossing !== null && Math.abs(spot - here.crossing) < CROSSING;
  if (side >= here.reach[m > 0 ? RIGHT : LEFT] && !(across && side < FAR)) {
    // Long grass, lying the way the wind blows, with the light on some of it.
    const lies = Math.sin(m / 9 + Math.sin(spot / 23) * 2) * Math.sin(spot / 14 + m / 31);
    return [0.13 + speck(Math.floor(m * 5), Math.floor(spot * 2.4)) * 0.13 + lies * 0.045, 0];
  }
  // Slabs, each poured on its own day, with weeds in the joints between them.
  const [a, b] = across ? [spot / 6, m / 6] : [m / 6, spot / 6];
  const [p, q] = [Math.floor(a), Math.floor(b)];
  let tone = 0.25 + speck(p, q) * 0.075 + (metre > 9 ? speck(Math.floor(m * 9), Math.floor(spot * 6)) * 0.05 : 0.025);
  if (metre > 5) {
    const joint = Math.min(a - p, b - q) * 6;
    if (joint < 0.12 + 0.4 / metre) tone = speck(Math.floor(m * 3), Math.floor(spot * 3)) > 0.62 ? 0.36 : 0.14;
    else if (speck(p + 7, q) > 0.8 && Math.abs((a - p) - 0.5 - Math.sin((b - q) * 7 + p) * 0.2) < 0.014) tone = 0.12;
    else if (speck(p, q + 9) > 0.93 && (a - p - 0.5) ** 2 + (b - q - 0.5) ** 2 < 0.07) tone *= 0.68; // oil
  }
  // Paint: worn away in places, but still brighter than anything else here.
  const worn = speck(Math.floor(m * 2), Math.floor(spot * 0.9)) > 0.86;
  if (!worn && across && side > 7.4) {
    const off = Math.abs(spot - here.crossing);
    if (off < 0.35 && (side % 30) < 18) return [0.68, 0.3];
    if (off > CROSSING - 1.2 && off < CROSSING - 0.7) return [0.68, 0.3];
  } else if (!worn && here.painted && !across && paintOn(here, side, m, spot)) return [0.68, 0.3];
  return [tone, 0];
}

/** A small light on the ground, and its glow, if you can see it from here. */
function lamp(p, [x, y, s, , z], g, clear, floor, bright = 1) {
  if (!s) return;
  const seen = Math.exp(-z / clear) * bright;
  p.glow(x, y - 0.2 * s, clamp(0.6 * s, 2 * g, 16 * g), 0.5 * seen, floor);
  p.rect(x - 0.08 * s, y - 0.32 * s, Math.max(1, 0.18 * s), Math.max(1, 0.18 * s), Math.min(1, 0.25 + seen), floor);
}

/** A stack of tyres, painted white and black in turn. */
function tyres(p, x, y, s, light, white, haze, fog, floor) {
  for (let k = 0; k < 3; k += 1) {
    const top = y - (k + 1) * 0.28 * s;
    const tone = (white ? 0.68 : 0.24) * light;
    // Round at the sides, with a tread, and dark where one sits on the next.
    const paint = (cx, cy) => {
      const [u, v] = [(cx - x) / s, (cy - top) / s];
      return mix(Math.min(0.95, tone * (v < 0.07 ? 1.35 : v > 0.21 ? 0.4 : 1) * (1.05 - Math.abs(u + 0.1) * 0.9) * (s > 14 && ((u + 9) % 0.12) < 0.035 ? 0.75 : 1)), haze, fog);
    };
    p.rect(x - 0.38 * s, top + 0.05 * s, 0.76 * s, Math.max(1, 0.18 * s), paint, floor);
    if (s > 5) p.rect(x - 0.33 * s, top, 0.66 * s, 0.28 * s, paint, floor);
  }
  if (s > 8) p.rect(x - 0.17 * s, y - 0.86 * s, 0.34 * s, Math.max(1, 0.05 * s), 0.03, floor);
}
/** An oil drum: a dark lid, two ribs, and a white band so you see it coming. */
function drum(p, x, y, s, light, haze, fog, floor) {
  const at = (tone) => mix(Math.min(0.95, tone * light), haze, fog);
  p.rect(x - 0.3 * s, y - 0.92 * s, Math.max(1, 0.6 * s), 0.92 * s, at(0.34), floor);
  p.rect(x - 0.3 * s, y - 0.64 * s, Math.max(1, 0.6 * s), Math.max(1, 0.3 * s), at(0.8), floor);
  if (s < 6) return;
  p.rect(x + 0.14 * s, y - 0.92 * s, 0.16 * s, 0.92 * s, at(0.16), floor);
  p.rect(x + 0.14 * s, y - 0.64 * s, 0.16 * s, 0.3 * s, at(0.46), floor);
  for (const up of [0.66, 0.34]) p.rect(x - 0.33 * s, y - up * s, 0.66 * s, Math.max(1, 0.05 * s), at(0.12), floor);
  p.rect(x - 0.32 * s, y - 0.96 * s, 0.64 * s, Math.max(1, 0.08 * s), at(0.62), floor);
  p.rect(x - 0.22 * s, y - 0.94 * s, 0.4 * s, Math.max(1, 0.04 * s), at(0.05), floor);
}

/** Four metres of airfield on one side: what grows there, its lights, and what keeps you on the course. */
export function drawField(p, here, { post, next, side, which, edge, nextEdge = edge, bend, heading, floor, air, g, see }) {
  const { seen, stretch, glowing, fogAt } = see;
  const { i } = post;
  const reach = here.reach[which];
  const across = here.crossing !== null && Math.abs(i * 4 + 2 - here.crossing) < CROSSING;
  if (!across && reach < 60) for (let k = 2; k >= 0; k -= 1) {
    const n = i * 7 + k * 3 + which;
    if (speck(n, 41) > (reach < 10 ? 0.62 : 0.4)) continue;
    const [x, y, s, wx, wz] = seen(post, side * (reach + 0.8 + k * 5 + speck(n, 42) * 4), 0);
    const kind = speck(n, 43) > 0.93 ? "bush" : speck(n, 43) > 0.86 ? "fern" : "grass";
    if (s) drawSprite(p, plant(kind, n), x, y, (kind === "grass" ? 0.55 + speck(n, 44) * 0.55 : 1.1) * s, glowing(wx, wz, i, which) * 0.8, air.haze, fogAt(wz), floor, n % 2 === 1);
  }
  // Lights down both sides of a runway, and away along the ones that cross. Some have gone out.
  if (here.lights && i % 5 === 0 && !across && speck(i, side + 45) > 0.14) lamp(p, seen(post, side * (reach - 0.4), 0), g, air.clear, floor);
  if (here.crossing !== null && Math.floor((here.crossing - HOLD) / 4) === i) {
    const spot = seen(post, side * (edge + 1.5), 0);
    board(p, spot, numberOf(heading + (side * Math.PI) / 2), fogAt(spot[4]), air.haze, floor);
  }
  if (here.crossing !== null) for (const from of [-CROSSING, CROSSING]) if (Math.floor((here.crossing + from) / 4) === i) {
    for (let k = 9; k >= 0; k -= 1) if (speck(i + k, side + 46) > 0.12) lamp(p, seen(post, side * (13 + k * 26), 0), g, air.clear, floor);
  }
  if (!next) return;
  // The edge of the course.
  const kind = here.edge === "rope" && Math.abs(bend) > 1 / 190 ? "tyres" : here.edge;
  if (kind === "tyres" || kind === "drums") {
    const gaps = kind === "tyres" ? 4 : 1;
    for (let k = gaps - 1; k >= 0; k -= 1) {
      const between = Object.fromEntries(["x", "y", "z", "angle"].map((part) => [part, mix(post[part], next[part], k / gaps)]));
      const [cx, cy, s, x, z] = seen(between, side * mix(edge, nextEdge, k / gaps), 0);
      if (z < 1.2) continue;
      const light = Math.min(1.1, glowing(x, z, i, which));
      if (kind === "tyres") tyres(p, cx, cy, s, light, (i + k) % 2 === 0, air.haze, fogAt(z), floor);
      else drum(p, cx, cy, s, light, air.haze, fogAt(z), floor);
    }
    return;
  }
  const ends = stretch(post, next, side * edge, 0.62, 0.62, side * nextEdge);
  if (!ends) return;
  // A rope between iron pins, with a rag tied on it here and there.
  const [[x, y, s, wx, wz], [nx, ny, ns]] = ends;
  const tone = mix(Math.min(0.9, glowing(wx, wz, i, which) * 0.6), air.haze, fogAt(wz));
  const sag = (t) => Math.sin(t * Math.PI) * 0.12;
  for (let k = 0; k < 6; k += 1) {
    const [t, u] = [k / 6, (k + 1) / 6];
    p.shape([[mix(x, nx, t), mix(y, ny, t) + sag(t) * s], [mix(x, nx, u), mix(y, ny, u) + sag(u) * s], [mix(x, nx, u), mix(y, ny, u) + sag(u) * s + Math.max(1, 0.05 * mix(s, ns, u))], [mix(x, nx, t), mix(y, ny, t) + sag(t) * s + Math.max(1, 0.05 * mix(s, ns, t))]], tone, floor);
  }
  const [px, py, ps] = seen(post, side * edge, 0);
  if (!ps) return;
  p.rect(px - 0.05 * ps, py - 0.75 * ps, Math.max(1, 0.1 * ps), 0.75 * ps, tone * 0.9, floor);
  p.rect(px - 0.07 * ps, py - 0.8 * ps, Math.max(1, 0.14 * ps), Math.max(1, 0.2 * ps), Math.min(0.95, tone * 1.6), floor);
  if (i % 3 === which) p.shape([[mix(x, nx, 0.35), mix(y, ny, 0.35) + 0.1 * s], [mix(x, nx, 0.6), mix(y, ny, 0.6) + 0.1 * s], [mix(x, nx, 0.5), mix(y, ny, 0.5) + 0.42 * s]], Math.min(0.95, tone * 1.7), floor);
}
