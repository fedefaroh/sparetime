// What there is to hear in each Blackout place when nobody's shooting: the wind, the leaves, whatever's running, and the small noises the place makes by
// itself. Only what's asked for, as numbers and names; blackout-sound.js plays them. Nothing here ever sounds like somebody's feet. No React.
import { HANGARS, TOWER } from "./blackout-airfield.js";
import { MAST, SHED } from "./blackout-mast.js";
import { heightOf, spaceAt } from "./blackout-heard.js";
const { max, min, sin } = Math;

// How much of each: wind is [how loud, how low], leaves are whatever the wind has to go through, and whistle is wire or an edge.
const AIR = Object.freeze({
  street: { wind: [0.17, 360], leaves: [0, 2000], whistle: [0.01, 760] },
  orchard: { wind: [0.17, 312], leaves: [0.095, 3000], whistle: [0, 700] },
  hotel: { wind: [0.17, 336], leaves: [0.034, 2600], whistle: [0.024, 540] },
  airfield: { wind: [0.26, 396], leaves: [0.051, 2400], whistle: [0.02, 690] },
  forest: { wind: [0.187, 276], leaves: [0.1, 1300], whistle: [0, 600] },
  mast: { wind: [0.26, 360], leaves: [0.024, 1900], whistle: [0.034, 820] },
  yard: { wind: [0.17, 336], leaves: [0.076, 2700], whistle: [0, 700] },
});
/** The wind getting up and dropping again, 0 to 1. `k` is which of the things it blows: they don't all go at once. */
export const gust = (t, k = 0) => 0.5 + 0.28 * sin(t * 0.31 + k * 2.1) + 0.22 * sin(t * 0.113 + 1.7 + k);

/** What's running, and where: the lamps' own generator on Bell Row, and wherever the power comes in once it's on. Each is { x, y, z, pitch, level, chug }. */
export function runningIn(w) {
  const all = [];
  if (w.place.id === "street" && w.lamps.some((l) => l.on)) all.push({ id: "set", x: 10.3, y: 0.8, z: -72, pitch: 46, level: 0.5, chug: 13 });
  if (w.place.id === "mast" && w.power) all.push({ id: "set", x: (SHED.x0 + SHED.x1) / 2, y: 1, z: (SHED.z0 + SHED.z1) / 2, pitch: 40, level: 0.6, chug: 11 });
  if (w.power && w.place.SWITCH) all.push({ id: "box", x: w.place.SWITCH.x, y: 1.4, z: w.place.SWITCH.z, pitch: 100, level: 0.12, chug: 0 });
  return all;
}

/** Everything that goes on all the time, as it is this moment: { wind, leaves, whistle }, each { level, pitch }. Indoors it's outside. */
export function airOf(w) {
  const one = AIR[w.place.id] ?? AIR.yard, { roof, kind } = spaceAt(w.place, w.x, w.z, w.y), up = w.place.id === "mast" ? heightOf(w) : 0;
  const in0 = roof ? (kind === "hangar" ? 0.6 : 0.34) : 1, dull = roof ? 0.62 : 1, [a, b] = [gust(w.time), gust(w.time, 1)];
  return {
    wind: { level: one.wind[0] * (0.45 + a * 0.75) * (1 + up * 1.2) * in0, pitch: one.wind[1] * (0.8 + a * 0.5) * (1 + up * 0.35) * dull },
    leaves: { level: one.leaves[0] * (0.25 + b * b * 1.5) * in0 * (roof ? 0.5 : 1), pitch: one.leaves[1] * (0.85 + b * 0.3) * dull },
    whistle: { level: one.whistle[0] * max(0, a - 0.35) * 1.6 * (1 + up * 2.4) * (roof && w.place.id !== "hotel" ? 0.4 : 1), pitch: one.whistle[1] * (0.86 + a * 0.3) },
  };
}

// The noises a place makes by itself: how long between them in seconds, and each one's name, how likely it is and where it is, from where you are.
const round = (w, chance, near, far, y) => { const a = chance() * 6.283, d = near + chance() * (far - near); return [w.x + sin(a) * d, y, w.z + Math.cos(a) * d]; };
const STIRS = Object.freeze({
  street: [[1.6, 4.2], [["drip", 6, (w, c) => [(c() < 0.5 ? -1 : 1) * 7.7, 0.1, max(-60, min(-6, w.z + (c() - 0.5) * 22))]], ["sign", 1, (w, c) => [(c() < 0.5 ? -1 : 1) * 7.2, 2.9, max(-60, min(-8, w.z + (c() - 0.5) * 30))]]]],
  orchard: [[3, 8], [["cricket", 4, (w, c) => round(w, c, 7, 20, 0.1)], ["owl", 1, (w, c) => round(w, c, 30, 50, 6)]]],
  hotel: [[3.5, 9], [["pipe", 2, (w, c) => [(c() < 0.5 ? -1 : 1) * 19.5, 2.6, w.z + (c() - 0.5) * 24]], ["timber", 2, (w, c) => round(w, c, 4, 12, 3.3)], ["drip", 1, (w, c) => round(w, c, 6, 14, 0.5)]]],
  airfield: [[3, 8], [["sheet", 3, (w, c) => { const h = HANGARS[c() < 0.5 ? 0 : 1]; return [(h.x0 + h.x1) / 2, 6, (h.z0 + h.z1) / 2]; }], ["rope", 4, () => [0, TOWER.top + 1.5, (TOWER.front + TOWER.back) / 2]]]],
  forest: [[4, 11], [["timber", 3, (w, c) => round(w, c, 9, 24, 5)], ["slump", 3, (w, c) => round(w, c, 9, 22, 1)], ["owl", 1, (w, c) => round(w, c, 30, 50, 7)]]],
  mast: [[3, 8], [["cable", 3, () => [0, 9, MAST.z]], ["sheet", 1, () => [-6, 3.6, -53]], ["rope", 2, () => [2, 8, MAST.z]]]],
  yard: [[6, 14], [["cricket", 2, (w, c) => round(w, c, 9, 20, 0.1)], ["timber", 1, (w, c) => round(w, c, 5, 9, 3)]]],
});
/** The next of them, when `due` has come: { what, at, next }, or null. */
export function stirring(w, due, chance = Math.random) {
  const all = STIRS[w.place.id]; if (!all || w.time < due) return null;
  const [[from, to], list] = all; let n = chance() * list.reduce((sum, [, much]) => sum + much, 0);
  const [what, , where] = list.find(([, much]) => (n -= much) <= 0) ?? list[0];
  return { what, at: where(w, chance), next: w.time + from + chance() * (to - from) };
}
