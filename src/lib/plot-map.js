// The land from above, as somebody'd draw it, with you in the middle and as far out as you like. No React.
import { get, highAt, keyOf } from "./plot-beyond.js";
import { MAST, TOWN, built, lie, road, trees } from "./plot-country.js";
import { HOUSE, LEVEL, MATS, N, boxesOf, matOf } from "./plot-land.js";

export const MAP = 80; // dots across
/** How far a dot is, in paces, for each of the ways to look at it. */
export const SCALES = [{ id: "near", name: "Near", step: 1 }, { id: "far", name: "Further", step: 4 }, { id: "all", name: "The valley", step: 12 }];
export const TONE = { turf: 104, earth: 70, stone: 140, sand: 176, gravel: 128, clay: 150, water: 34, log: 60, leaves: 52, boards: 190, walling: 206, brick: 150, slate: 96, thatch: 200, whitewash: 238, glass: 226, lamp: 250, wool: 230, torch: 250, ember: 240, moonblock: 250, keeper: 255 };
/** The corner a map starts from. You're in the middle, but the valley stays put while you're anywhere in it, with the town at one end and the mast at the other. */
export const cornerOf = (w, step) => step === 12 && Math.max(Math.abs(w.x + 20), Math.abs(w.z + 30)) < 450 ? [-500, -510] : [Math.floor(w.x) - (MAP / 2) * step, Math.floor(w.z) - (MAP / 2) * step];
/** Its greys, a row at a time, lighter on the side the sun's on. Ground you haven't been near is drawn from the lie of the land. */
export function mapOf(w, step = 1, [X, Z] = cornerOf(w, step)) {
  const out = new Uint8Array(MAP * MAP), high = new Float32Array(MAP * MAP);
  const real = (x, z) => step < 12 && ((x >= 0 && z >= 0 && x < N && z < N) || w.squares.has(keyOf(x >> 4, z >> 4)));
  for (let b = 0; b < MAP; b++) for (let a = 0; a < MAP; a++) {
    const x = X + a * step + (step >> 1), z = Z + b * step + (step >> 1), i = b * MAP + a;
    if (real(x, z)) { for (let y = highAt(w, x, z); y > 0; y--) { const c = get(w, x, y, z), m = MATS[matOf(c)]; if (!m || (!m.wet && !m.light && !boxesOf(c).length)) continue; out[i] = TONE[m.id] ?? 160; high[i] = m.id === "water" ? LEVEL + 0.9 : y; break; } continue; }
    const y = lie(x + 0.5, z + 0.5), wet = y < LEVEL + 0.95; high[i] = wet ? LEVEL + 0.9 : step > 1 ? y : Math.floor(y); out[i] = wet ? TONE.water : road(x, z) < Math.max(1.5, step * 0.6) ? 170 : y > 62 ? TONE.stone : TONE.turf;
  }
  const dot = (x, z, wide, deep, tone) => { for (let b = Math.floor((z - Z) / step); b <= Math.floor((z + deep - 1 - Z) / step); b++) for (let a = Math.floor((x - X) / step); a <= Math.floor((x + wide - 1 - X) / step); a++) if (a >= 0 && b >= 0 && a < MAP && b < MAP && !real(X + a * step + (step >> 1), Z + b * step + (step >> 1))) out[b * MAP + a] = tone; };
  const far = MAP * step; for (const { x, z } of trees(X - 3, Z - 3, X + far + 3, Z + far + 3)) dot(x - 2, z - 2, step > 1 ? 1 : 5, step > 1 ? 1 : 5, step > 4 ? 88 : TONE.leaves);
  for (const one of built(X, Z, X + far, Z + far)) dot(one.x, one.z, one.wide ?? 7, one.deep ?? 7, 214);
  return out.map((v, i) => { const d = v === TONE.water ? 0 : high[i] - (i % MAP ? high[i - 1] : high[i]); return Math.max(16, Math.min(255, v + Math.max(-2, Math.min(2, d / (step > 1 ? step / 2 : 1))) * (step > 1 ? 11 : 15) + (v === TONE.water ? 0 : Math.max(-20, Math.min(step > 1 ? 70 : 46, (high[i] - 18) * (step > 1 ? 0.9 : 2)))))); });
}
/** What's worth finding again: { x, z, what }, in paces. The first is always the cottage, so there's a way back. */
export const marksOf = (w) => [{ x: HOUSE.x + 5, z: HOUSE.z + 9, what: "cottage" }, ...(w.home ? [{ x: w.home[0], z: w.home[2], what: "bed" }] : []), ...w.drops.filter((d) => d.pack).map((d) => ({ x: Math.floor(d.x), z: Math.floor(d.z), what: "pack" })), ...(w.flag ? [{ x: w.flag[0], z: w.flag[1], what: "flag" }] : []), { x: TOWN[0] + 8, z: TOWN[1] + 6, what: "town" }, { x: MAST[0], z: MAST[1], what: "mast" }, { x: Math.floor(w.x), z: Math.floor(w.z), what: "you", yaw: w.yaw }];
const WINDS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
/** How far something is from you and which way, in words. */
export function wayToGo(w, { x, z }) {
  const a = x + 0.5 - w.x, b = z + 0.5 - w.z, far = Math.round(Math.hypot(a, b));
  return far < 3 ? "right here" : `${far.toLocaleString("en-US")} paces ${WINDS[(Math.round(Math.atan2(a, -b) / (Math.PI / 4)) + 8) % 8]}`;
}
/** What the compass shows: the ways there are and what's marked, each with how far round from straight ahead it is, in degrees. The cottage is on it once it's out of sight. */
export function bearings(w) {
  const round = (deg) => ((((deg + (w.yaw * 180) / Math.PI) % 360) + 540) % 360) - 180;
  const marks = marksOf(w).filter(({ x, z, what }) => ["flag", "bed", "pack"].includes(what) || (what === "cottage" && Math.hypot(x - w.x, z - w.z) > 70)).map(({ x, z, what }) => ({ what, at: round((Math.atan2(x + 0.5 - w.x, -(z + 0.5 - w.z)) * 180) / Math.PI) }));
  return { ticks: Array.from({ length: 24 }, (_, i) => ({ at: round(i * 15), name: i % 6 ? "" : "NESW"[i / 6] })), marks };
}
