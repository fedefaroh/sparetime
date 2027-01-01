// The town: every building along its streets, planned once and drawn four metres at a time as you pass. Each part
// has its own kind: the square opens out, the narrows lean in, and there are houses across the canal. No React.
import { FONT } from "./night-drive-light.js";
import { TAKES } from "./night-drive-roads.js";
import { drawSprite, plant } from "./night-drive-scenery.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const speck = (x, y = 0) => {
  const h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263, 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

const BAY = 4; // metres
const LINE = 7.5; // where the fronts stand, from the middle of the road
export const [BANK, WATER, QUAY] = [26, -2.7, 0.9]; // across the canal: how far off, how low, and how high the quay is

// What each part is built of. [bays in a building, floors above the street, height of the lowest, of the rest]
const KINDS = {
  grand: { bays: [4, 5], floors: [2, 3], low: 3.7, storey: 3.1, wall: "stone", pitch: 2.5, window: [1.15, 1.9, true], below: "shop", top: ["flat"] },
  market: { bays: [2, 3], floors: [1, 2], low: 3.4, storey: 2.8, wall: "plaster", pitch: 2.1, window: [1, 1.45], below: "shop", top: ["gable", "step", "roof", "roof", "curl"] },
  old: { bays: [2, 2], floors: [1, 2], low: 2.7, storey: 2.45, wall: "timber", pitch: 1.9, window: [1.1, 1.05], below: "house", top: ["gable", "gable", "roof"], out: 0.6 },
  brick: { bays: [2, 4], floors: [1, 2], low: 3.3, storey: 2.8, wall: "brick", pitch: 2.2, window: [1.05, 1.5], below: "mixed", top: ["roof", "step", "roof"] },
  cottage: { bays: [2, 3], floors: [1, 1], low: 2.6, storey: 2.4, wall: "stone", pitch: 2.6, window: [1.15, 1.1], below: "house", top: ["roof"] },
  terrace: { bays: [2, 2], floors: [2, 2], low: 3, storey: 2.6, wall: "brick", pitch: 2.7, window: [1.05, 1.5], below: "house", top: ["roof"] },
  arcade: { bays: [40, 40], floors: [1, 1], low: 4.3, storey: 3, wall: "stone", pitch: 2, window: [0.95, 1.6, true], below: "arches", top: ["flat"] },
  mill: { bays: [40, 40], floors: [3, 3], low: 3.2, storey: 2.9, wall: "brick", pitch: 2, window: [1.1, 1.7, true], below: "works", top: ["flat"] },
  station: { bays: [40, 40], floors: [1, 1], low: 4.2, storey: 2.6, wall: "brick", pitch: 2.4, window: [1.05, 1.4, true], below: "arches", top: ["middle"] },
};
const PARTS = { "The square": "grand", "Market Street": "market", "The narrows": "old", "Station Road": "brick", "The dog-leg": "market", "Mill Lane": "cottage", "The arcade": "arcade", "Long Row": "terrace" };
// Where the buildings stand back or are something particular: [side, from and to in metres, kind, how far back].
const APART = [[-1, 32, 152, "grand", 25], [1, 540, 628, "station", 17], [-1, 1000, 1080, "mill", LINE], [-1, 1140, 1276, "market", LINE]];
export const SHOPS = Object.freeze([["BAKERY", "loaves"], ["BOOKS", "books"], ["CLOCKS", "clocks"], ["POST OFFICE", "parcels"], ["CAFE", "tables"], ["BARBER", "bottles"], ["RADIOS", "radios"], ["TAILOR", "coats"], ["GROCER", "jars"], ["RECORDS", "books"], ["CHEMIST", "bottles"], ["TOYS", "radios"], ["TEA ROOMS", "tables"], ["HATS", "loaves"]]);

const pick = (list, chance) => list[Math.min(list.length - 1, Math.floor(chance * list.length))];
export function building(kind, id, bays, line) {
  const { floors: [few, many], low, storey, top, wall, below } = KINDS[kind];
  const floors = few + Math.floor(speck(id, 2) * (many - few + 1));
  const shape = pick(top, speck(id, 3));
  const long = bays * BAY;
  const eaves = low + floors * storey + (kind === "terrace" ? 0 : speck(id, 4) * 0.6) + (shape === "flat" ? 0.7 : 0);
  return {
    ...KINDS[kind], kind, id, bays, long, line, floors, low, storey, shape, eaves,
    rise: shape === "roof" ? 2.7 : shape === "flat" ? 0 : shape === "middle" ? 3 : Math.min(3.6, long * 0.36),
    tone: (wall === "plaster" ? 0.42 : wall === "timber" ? 0.38 : wall === "stone" ? 0.4 : 0.27) + speck(id, 5) * 0.14,
    below: below === "mixed" ? (speck(id, 6) > 0.5 ? "shop" : "house") : below,
    shop: SHOPS[id % SHOPS.length], awning: speck(id, 8) > 0.35, shutters: wall === "plaster" && speck(id, 9) > 0.45,
  };
}

/** The houses in the side of a gap `open` metres deep, beside the building that stands at the end of it. */
export function acrossOf(one, open) {
  const list = [];
  for (let out = 0; out < open - 2; ) {
    const wide = Math.min(open - out, 7 + Math.floor(speck(one.id, out) * 4));
    const house = building(one.kind === "station" ? "brick" : "market", one.id * 13 + out + 5, wide / BAY, one.line);
    list.push({ ...house, long: wide, out });
    out += wide;
  }
  return list;
}
/** What shows of each building at the end you come up to, once it's settled who stands before it. */
function facing(list) {
  list.forEach((one, i) => {
    if (!one || one.from !== i) return;
    const before = list[i - 1];
    // What shows at the end you come up to: the houses facing you over the square or the canal, or just a wall.
    const open = !before ? BANK - one.line : before.line > one.line + 1 ? before.line - one.line : 0;
    if (open) one.across = acrossOf(one, open); else if (before && one.eaves + one.rise > before.eaves + 0.2) one.gable = true;
  });
  return list;
}
/** One side of the streets in the other order. */
function turnedList(list, count) {
  const again = new Map();
  return list.map((_, i) => {
    const one = list[count - 1 - i];
    if (!one) return null;
    if (!again.has(one)) again.set(one, { ...one, from: count - one.from - one.bays, across: undefined, gable: undefined });
    return again.get(one);
  });
}

/** Where somebody's put something in a street of their own, the fronts go round behind it: how far back they are at a reading, if so. */
function setBack(road, i, which, kind, line) {
  let back = 0;
  for (let on = -7; on <= 7; on += 1) for (const { kind: what, out } of road.landmarks[(i + on + road.count) % road.count] ?? []) {
    if (Math.sign(out) !== (which ? 1 : -1) || Math.abs(out) < line + 1.5 || Math.abs(out) > 60) continue;
    if (["clocktower", "chimney", "mast"].includes(what) && !["grand", "mill"].includes(kind)) continue; // they stand up over the roofs
    const wide = Math.max(4, TAKES[what] ?? 2);
    const far = Math.ceil(Math.abs(out) + wide + 1);
    if (Math.abs(on + 0.5) * BAY < wide + 5 && (road.near?.[which][i] ?? 999) > far + 26) back = Math.max(back, far);
  }
  return back;
}

const planned = new WeakMap();
/** Every building in a road's streets: two lists, left and right, with what stands beside each four metres, or null. */
export function planTown(road) {
  if (planned.has(road)) return planned.get(road);
  if (road.back) {
    // The same buildings, come up to from the other end.
    const sides = planTown(road.from).map((list) => facing(turnedList(list, road.count))).reverse();
    planned.set(road, sides);
    return sides;
  }
  let id = 0;
  const sides = [-1, 1].map((side) => {
    const list = Array(road.count).fill(null);
    const about = (i) => {
      if (road.beside[i] !== "street") return null;
      if (road.streets) { const [kind, line] = road.streets[i][side > 0 ? 1 : 0]; return [kind, Math.max(line, setBack(road, i, side > 0 ? 1 : 0, kind, line))]; }
      const special = APART.find(([which, from, to]) => which === side && i * BAY >= from && i * BAY < to);
      return special ? [special[3], special[4]] : [PARTS[road.names.findLast(([at]) => at <= i * BAY)?.[1]] ?? "market", LINE];
    };
    for (let i = 0; i < road.count;) {
      const now = about(i);
      if (!now) { i += 1; continue; }
      const [kind, line] = now;
      let room = 0;
      while (i + room < road.count && String(about(i + room)) === String(now)) room += 1;
      const [few, many] = KINDS[kind].bays;
      let bays = Math.min(room, few + Math.floor(speck(id, 1) * (many - few + 1)));
      if (room - bays < few) bays = room; // no sliver left at the end
      const one = building(kind, id, bays, line);
      for (let k = 0; k < bays; k += 1) list[i + k] = one;
      one.from = i;
      id += 1;
      i += bays;
    }
    return facing(list);
  });
  planned.set(road, sides);
  return sides;
}

/** How high the front goes, `at` metres along it. */
export function topOf({ shape, eaves, rise, long }, at) {
  const share = 1 - Math.abs(at / long - 0.5) * 2; // 0 at the ends, 1 in the middle
  if (shape === "gable") return eaves + rise * share;
  if (shape === "step") return eaves + rise * Math.min(1, Math.floor(share * 5 + 0.6) / 5);
  if (shape === "curl") return eaves + rise * (share < 0.35 ? share * 0.7 : share < 0.5 ? 0.35 : 0.35 + 0.65 * Math.sin(((share - 0.5) / 0.5) * Math.PI * 0.5));
  if (shape === "middle") return eaves + (Math.abs(at - long / 2) < 5 ? rise * (1 - Math.abs(at - long / 2) / 7) : 0);
  return eaves;
}

/** What a wall is made of, before any light. Far off it's one tone, so it never shimmers. */
function made({ wall, tone, id, long, eaves }, at, up, size) {
  const near = clamp((size - 7) / 12);
  if (wall === "timber") {
    const [u, v] = [(((at + 0.1) % 1.9) + 1.9) % 1.9, (((up - 2.7) % 2.45) + 2.45) % 2.45];
    const brace = up > 2.8 && Math.floor(at / 1.9 + id) % 3 === 0 && Math.abs(u - 0.2 - v * 0.65) < 0.11;
    if (u < 0.2 || v < 0.2 || at > long - 0.15 || up > eaves - 0.05 && up < eaves + 0.15 || brace) return 0.1;
    return tone * (1 + (speck(at * 5, up * 5) - 0.5) * 0.14 * near);
  }
  if (!near) return tone * 0.94;
  if (wall === "plaster") return tone * (1 + (speck(at * 7, up * 7) - 0.5) * 0.12 * near + (speck(at * 0.8, up * 0.7) - 0.5) * 0.16);
  const [long2, tall] = wall === "brick" ? [0.42, 0.17] : [0.85, 0.42];
  const row = Math.floor(up / tall);
  const block = at / long2 + (row % 2) * 0.5;
  const joint = up / tall - row < (wall === "brick" ? 0.2 : 0.12) || block - Math.floor(block) < (wall === "brick" ? 0.1 : 0.06);
  return tone * mix(0.94, joint ? 0.68 : 0.84 + speck(Math.floor(block) + id * 31, row) * 0.34, near);
}

/** What's in a shop window, `x` along and `y` up from the shelf, or null for the light behind it. */
function goods(what, x, y) {
  const [shelf, over] = [Math.floor(y / 0.62), y % 0.62];
  if (over < 0.05) return 0.2;
  if (what === "books") return over < 0.34 + speck(x / 0.09, shelf) * 0.18 && y < 1.2 ? 0.12 + speck(x / 0.09, shelf + 3) * 0.5 : null;
  if (what === "coats") {
    const u = Math.abs((x % 1.1) - 0.55);
    return y < 1.5 && u < (y > 1.25 ? 0.1 : 0.2 + (1.25 - y) * 0.12) ? 0.14 : null;
  }
  if (what === "tables") {
    const u = Math.abs((x % 1.7) - 0.85);
    return (y < 0.6 && u < 0.05) || (y > 0.55 && y < 0.63 && u < 0.45) || (y < 0.95 && u > 0.6 && u < 0.67) || (y > 1.3 && u < 0.2 - (y - 1.3) * 0.3) ? 0.16 : null;
  }
  const wide = { loaves: 0.42, clocks: 0.6, parcels: 0.5, bottles: 0.2, jars: 0.28, radios: 0.7 }[what];
  const n = Math.floor(x / wide);
  const u = Math.abs(x / wide - n - 0.5) * wide;
  if (y > 1.24 || speck(n, shelf + 11) < 0.18) return null;
  if (what === "loaves") return over < 0.26 && u < 0.17 - Math.max(0, over - 0.14) ? 0.34 : null;
  if (what === "clocks") return Math.hypot(u, over - 0.28) < 0.2 ? (Math.hypot(u, over - 0.28) < 0.14 ? 0.95 : 0.1) : null;
  if (what === "parcels") return over < 0.2 + speck(n, 4) * 0.2 && u < 0.2 ? (u < 0.03 ? 0.12 : 0.42) : null;
  if (what === "radios") return over < 0.36 && u < 0.27 ? (Math.hypot(u - 0.1, over - 0.18) < 0.09 ? 0.75 : 0.18) : null;
  return over < 0.38 && u < (over < 0.27 ? wide * 0.34 : wide * 0.14) ? 0.2 + speck(n, shelf) * 0.3 : null;
}

/** A window (u, v) from its middle, or null if this isn't it. `on` is how it's lit: 0 dark, then lamp, curtains, blind. */
function glass(u, v, [wide, tall, arched], on, wall, size, sky, snow, which) {
  const [across, half] = [Math.abs(u), wide / 2];
  if (across > half + 0.16 || v < -tall / 2 - 0.2 || v > tall / 2 + 0.2) return null;
  if (v < -tall / 2) return Math.min(0.9, wall * 1.7 + snow * 0.4);
  const head = arched ? tall / 2 - (1 - Math.sqrt(Math.max(0, 1 - (across / half) ** 2))) * half * 0.8 : tall / 2;
  if (across > half || v > head) return Math.min(0.85, wall * 1.45 + 0.04);
  if (size > 6 && (across < 0.045 || Math.abs(v - tall * 0.12) < 0.04)) return on ? 0.34 : wall * 0.9;
  if (!on) return 0.05 + sky * (0.12 + (u + v > 0.1 && u + v < 0.4 ? 0.12 : 0));
  // Somebody's cat, once in a while.
  if (which < 0.08 && Math.hypot((u - 0.18) / 0.8, v + tall / 2 - 0.14) < 0.17 + (Math.abs(Math.abs(u - 0.18) - 0.08) < 0.04 && v < 0.36 - tall / 2 ? 0.1 : 0)) return 0.05;
  if (on === 2) return across > half * 0.5 - v * 0.1 ? 0.5 + speck(u * 14, which * 99) * 0.16 : 0.97;
  if (on === 3) return v > 0 ? 0.6 : 0.95;
  return 0.98 - Math.max(0, -v) * 0.25;
}

/** A front, as a tone for each place on it. `back` turns the writing round for the right-hand side. */
function front(b, { light, air, back, snow }) {
  const { long, low, storey, floors, pitch, window: size2, id, shop: [name, stock] } = b;
  const slots = Math.max(1, Math.round(long / pitch));
  const step = long / slots;
  const open = b.below === "shop" && speck(id, 12) < 0.3 + air.lit * 0.5;
  const letters = name.length * 0.52 - 0.13;
  const lit = (slot, level) => (speck(id * 31 + slot, level + 75) < air.lit * 0.42 ? 1 + Math.floor(speck(id + slot, level + 5) * 3) : 0);
  return (at, up, size) => {
    // The lamps are at the height of a door, so a wall is darker the higher it goes.
    const here = light * mix(1.15, 0.42, clamp((up - 2.5) / 7));
    const bright = made(b, at, up, size) * here;
    const wall = bright > 0.42 ? 0.42 + (bright - 0.42) * 0.4 : bright; // right under a lantern you can still see the bricks
    const top = topOf(b, at);
    if (up > top - 0.28 && b.wall !== "timber") return mix(Math.min(0.9, wall * 1.7 + 0.03), 0.85, up > top - 0.2 ? snow * 0.9 : 0);
    if (up > low) {
      const level = Math.floor((up - low) / storey);
      if (level < floors) {
        const slot = clamp(Math.floor(at / step), 0, slots - 1);
        const [u, v] = [at - (slot + 0.5) * step, up - low - (level + 0.52) * storey];
        const on = lit(slot, level);
        const pane = glass(u, v, size2, on, wall, size, air.low, snow, speck(id + slot, level + 41));
        if (pane !== null) return pane;
        const beside = Math.abs(u) - size2[0] / 2;
        if (b.shutters && beside > 0.1 && beside < 0.52 && Math.abs(v) < size2[1] / 2) return (size > 12 && (((v + 9) % 0.14) + 0.14) % 0.14 < 0.05 ? 0.1 : 0.2) * here + 0.02;
        const course = (up - low) % storey;
        if (b.wall === "stone" && course < 0.2) return wall * 1.45;
        return wall + (on ? 0.1 * Math.exp(-u * u - v * v * 0.8) : 0);
      }
      // Up in the point of the roof: one small window, or a clock over the station.
      const [u, v] = [at - long / 2, up - (top - (top - topOf(b, long / 2))) + b.rise * 0.62];
      if (b.shape === "middle" && Math.abs(u) < 2) {
        const far = Math.hypot(u, up - b.eaves - 0.7);
        if (far < 1.15) return far > 1 ? 0.1 : (Math.abs(u) < 0.07 && up > b.eaves + 0.7) || (Math.abs(up - b.eaves - 0.7) < 0.07 && u > 0) ? 0.05 : 0.95;
      }
      if (b.rise > 1.6 && b.shape !== "roof") return glass(u, v, [0.7, 0.9, true], lit(9, 9), wall, size, air.low, snow, 1) ?? wall;
      return wall;
    }
    if (b.below === "shop") {
      if (up > low - 0.14) return Math.min(0.9, wall * 1.8);
      if (up > low - 0.86) {
        // The name over the shop, in Sparetime's own small letters.
        const x = ((back ? long - at : at) - (long - letters) / 2) / 0.13;
        const row = Math.floor((low - 0.16 - up) / 0.13);
        const letter = FONT[name[Math.floor(x / 4)]];
        if (x >= 0 && x % 4 < 3 && row >= 0 && row < 5 && letter && letter[row] & (4 >> Math.floor(x % 4))) return open ? 0.96 : 0.35 + light * 0.3;
        return 0.07 + here * 0.05;
      }
      const door = at - 1.35;
      if (Math.abs(door) < 0.62) return Math.abs(door) > 0.5 || up > 2.32 ? 0.12 + here * 0.2 : up > 0.8 && up < 2.15 && Math.abs(door) < 0.36 ? (open ? 0.8 : 0.07) : 0.09 + here * 0.09;
      if (at < 2.3 || at > long - 0.35 || up < 0.5) return Math.abs((at % 0.9) - 0.45) < 0.32 && up > 0.12 && up < 0.42 ? here * 0.16 + 0.03 : here * 0.26 + 0.03;
      const run = (at - 2.3) / (long - 2.65);
      const panes = Math.max(1, Math.round((long - 2.65) / 1.8));
      if (size > 5 && Math.abs(((run * panes + 0.5) % 1) - 0.5) < 0.03) return 0.08 + here * 0.1;
      const thing = size > 7 ? goods(stock, at, up - 0.5) : null;
      if (!open) return 0.05 + here * 0.05 + (thing ?? 0) * 0.12 + air.low * 0.08;
      return thing ?? 0.5 + clamp((up - 0.5) / 2) * 0.2 + 0.24 * Math.exp((((run * panes + 9) % 1) - 0.5) ** 2 * -9 - (up - 2.1) ** 2 * 1.4);
    }
    if (b.below === "arches") {
      const u = ((at % BAY) + BAY) % BAY - BAY / 2;
      const head = 2.2 + Math.sqrt(Math.max(0, 1.5 ** 2 - u * u)) * 0.95;
      if (Math.abs(u) < 1.5 && up < head) {
        // Under the arches: lamps hanging in a row, and windows behind.
        if (Math.hypot(u, up - 2.75) < 0.17) return 1;
        if (Math.abs(u) < 0.03 && up > 2.75) return 0.1;
        const n = Math.floor(at / BAY);
        const inside = 0.24 + 0.4 * Math.exp(-((u * u) + (up - 2.6) ** 2) * 0.7);
        if (Math.abs(u) < 1 && up > 0.6 && up < 2.1) return speck(id + n, 88) < 0.35 + air.lit * 0.4 ? goods(pick(SHOPS, speck(n, 89))[1], at, up - 0.6) ?? 0.7 : up > 2 ? 0.1 : 0.1 + ((up % 0.16) < 0.05 ? 0 : 0.08);
        return inside * (up < 0.1 ? 0.5 : 1);
      }
      if (Math.abs(u) < 1.75 && up < head + 0.26 && up > 2.1) return Math.min(0.85, wall * 1.6);
      if (Math.abs(u) > 1.45 && up > 2.05 && up < 2.25) return Math.min(0.85, wall * 1.7);
      return wall * (up < 0.4 ? 0.7 : 1.1);
    }
    if (b.below === "works") {
      const u = ((at % 8) + 8) % 8 - 4;
      if (Math.abs(u) < 1.5 && up < 2.5) return Math.abs(u) > 1.36 || up > 2.36 ? wall * 1.5 : (((u + 9) % 0.3) < 0.05 ? 0.05 : 0.13) * (0.4 + here);
      return glass(Math.abs(u) - 2.75, up - 1.75, [1.1, 1.3, true], 0, wall, size, air.low, snow, 1) ?? wall;
    }
    // Somebody's front door, with a step, a lamp above it, and one window beside it.
    const door = at - 1.5;
    if (Math.abs(door) < 0.66 && up < 2.5) {
      if (up < 0.16) return Math.min(0.85, wall * 1.6);
      if (Math.abs(door) > 0.5 || (up > 2.05 && up < 2.12) || up > 2.4) return Math.min(0.8, wall * 1.6 + 0.04);
      if (up > 2.12) return speck(id, 90) < air.lit * 0.6 ? 0.9 : 0.08;
      return Math.abs(Math.abs(door) - 0.24) < 0.15 && (up % 0.95) > 0.2 && (up % 0.95) < 0.8 ? 0.07 + here * 0.06 : 0.1 + here * 0.12;
    }
    const wide = [long > 9 ? 1.5 : 1.35, 1.35];
    const count = Math.max(1, Math.round((long - 2.6) / 3.4));
    const gap = (long - 2.6) / count;
    const slot = clamp(Math.floor((at - 2.6) / gap), 0, count - 1);
    const u = at - 2.6 - (slot + 0.5) * gap;
    const on = lit(slot + 20, 0);
    const pane = glass(u, up - 1.6, wide, on, wall, size, air.low, snow, speck(id + slot, 43));
    if (pane !== null) return pane;
    if (Math.abs(u) < 0.85 && up > 0.5 && up < 0.8) return up > 0.64 ? (speck(at * 14, up * 14) > 0.6 ? 0.9 : 0.25) * (0.3 + here * 0.6) : 0.08;
    return up < 0.3 ? wall * 0.7 : wall + (Math.exp(-(door ** 2) - (up - 2.6) ** 2) * 0.16);
  };
}

/** One flat stretch of wall, a column at a time. `ends` are [column, foot row, pixels to a metre, , , share of the way along]. */
function panel(p, ends, long, from, top, paint, haze, fog, floor, base = 0, water = false, shore = null) {
  const [[x, y, s], [nx, ny, ns]] = ends;
  const [a, b] = [ends[0][5] ?? 0, ends[1][5] ?? 1];
  const [left, right] = [Math.max(p.left, Math.round(Math.min(x, nx))), Math.min(p.right, Math.round(Math.max(x, nx)))];
  if (right <= left || s <= 0 || ns <= 0) return;
  for (let cx = left; cx < right; cx += 1) {
    const share = clamp((cx + 0.5 - x) / (nx - x));
    const size = mix(s, ns, share);
    const at = from + mix(a, b, (share * ns) / size) * long;
    const foot = mix(y, ny, share);
    const high = top(at);
    const last = Math.min(p.height, floor, Math.round(foot - base * size));
    for (let cy = Math.max(0, Math.round(foot - high * size)); cy < last; cy += 1) if (!shore?.[cy * p.width + cx]) p.level[cy * p.width + cx] = mix(paint(at, Math.max(base, (foot - cy - 0.5) / size), size), haze, fog);
    // And the same again upside down in the water, broken up by it.
    if (water !== false) for (let k = 1; k < 5.8 * size; k += 1) {
      const cy = Math.round(foot + k);
      if (cy < 0 || cy >= p.height || shore?.[cy * p.width + cx]) continue;
      const up = k / size;
      const shake = (speck(cx >> 2, cy + (water >> 4)) - 0.5) * 0.5 + (speck(cy, water >> 4) - 0.5) * 0.5;
      const seen = up + 0.05 < topOf(ends.of, clamp(at + shake, 0.1, ends.of.long - 0.1)) ? paint(clamp(at + shake, 0.1, ends.of.long - 0.1), up, 5) : 0;
      const spot = cy * p.width + cx;
      p.level[spot] = p.level[spot] * 0.7 + mix(seen, haze, fog) * 1.05 * Math.exp(-up / 7) * (speck(cy, (water >> 4) + 5) > 0.2 ? 1 : 0.55);
    }
  }
}

/** Slates from the gutter to the ridge, when the ridge can be seen over it. */
function slates(p, eaves, ridge, { tone, snow, haze, fog }, floor) {
  const [[x, y], [nx, ny]] = eaves;
  const [[rx, ry, rs], [fx, fy]] = ridge;
  if (ry >= y && fy >= ny) return;
  p.shape([[x, y], [rx, Math.min(ry, y)], [fx, Math.min(fy, ny)], [nx, ny]], (cx, cy) => {
    const row = Math.floor(((cy - ry) / rs) * 3.2);
    return mix(mix(tone * (0.8 + speck((cx / rs) * 2.4 + row * 9, row) * 0.45) * (((cy - ry) / rs) * 3.2 - row < 0.25 ? 0.6 : 1), 0.62 * (0.35 + tone * 2), snow * 0.9), haze, fog);
  }, floor);
}

/** Four metres of one side of a street, with whatever stands in front of it. `see` is how the road is looked at: see drawBeside. */
export function drawStreet(p, road, { post, next, side, which, floor, air, tick, see }) {
  const { i } = post;
  const b = planTown(road)[which][i];
  if (!b || !next) return;
  const { stretch, seen, glowing, fogAt } = see;
  const { snow, haze } = air;
  const back = side > 0;
  const k = i - b.from;
  const lamp = (spot, dim = 1) => Math.min(1.3, glowing(spot[3], spot[4], i, which)) * dim;
  const ends = stretch(post, next, side * b.line);
  const middle = seen(post, side * b.line, 0);
  if (!ends) return;
  const [light, fog] = [lamp(ends[0]) * (b.line > 12 ? 1.15 : 1), fogAt(ends[0][4])];
  const look = { light, air, back, snow };
  // The roof behind the front, and the chimneys on it.
  if (b.shape !== "flat" && ends[1][2] > 1.1) {
    const top = b.shape === "roof" || b.shape === "middle" ? b.eaves : b.eaves + b.rise * 0.1;
    const high = b.shape === "roof" || b.shape === "middle" ? b.rise : b.rise * 0.7;
    const [gutter, ridge] = [stretch(post, next, side * b.line, top), stretch(post, next, side * (b.line + 4), top + high)];
    if (gutter && ridge) slates(p, gutter, ridge, { tone: 0.1 + light * 0.12, snow, haze, fog }, floor);
    if (k === (b.kind === "terrace" ? 0 : b.id % b.bays)) {
      const [x, y, s] = seen(post, side * (b.line + 3.4), top + high - 0.5);
      if (s) {
        const stack = mix(0.12 + light * 0.16, haze, fog);
        p.rect(x - 0.55 * s, y - 1.6 * s, 1.1 * s, 1.7 * s, (cx) => (cx < x - 0.2 * s ? stack * 1.4 : stack), floor);
        p.rect(x - 0.68 * s, y - 1.7 * s, 1.36 * s, Math.max(1, 0.2 * s), mix(stack * 1.7, 0.8, snow * 0.8), floor);
        for (const pot of [-0.4, 0.06]) p.rect(x + pot * s, y - 2.1 * s, Math.max(1, 0.3 * s), 0.42 * s, stack * 1.2, floor);
      }
    }
  }
  // The end you come up to.
  if (!k && middle[2]) {
    for (const house of b.across ? [...b.across].reverse() : []) {
      const [near, far] = [house.out, house.out + house.long].map((out) => seen(post, side * (b.line + out), 0));
      panel(p, [near, far], house.long, 0, (at) => topOf(house, at), front(house, { ...look, light: light * 0.9, back: !back }), haze, fog, floor);
    }
    if (b.gable) {
      const deep = 8;
      const high = (at) => b.eaves + (b.shape === "roof" ? b.rise * (1 - Math.abs(at / deep - 0.5) * 2) : 0);
      panel(p, [middle, seen(post, side * (b.line + deep), 0)], deep, 0, high, (at, up, size) => (up > high(at) - 0.18 ? light * 0.5 : 0.05 + made(b, at, up, size) * light * mix(0.85, 0.42, clamp((up - 3) / 6))), haze, fog, floor);
    }
  }
  const paint = front(b, look);
  const top = (at) => topOf(b, at);
  const open = b.below === "shop" && speck(b.id, 12) < 0.3 + air.lit * 0.5;
  // What comes out of an open shop's window onto the pavement.
  if (open && middle[2] > 3) {
    const kerb = stretch(post, next, side * (b.line - 2.6));
    if (kerb) p.shape([ends[0], ends[1], kerb[1], kerb[0]], (cx, cy) => p.level[cy * p.width + cx] + 0.13 * (1 - fog), floor);
  }
  if (b.out) {
    // Upstairs leans out over the street.
    panel(p, ends, BAY, k * BAY, () => b.low, paint, haze, fog, floor);
    const upper = stretch(post, next, side * (b.line - b.out));
    const [under, lip] = [stretch(post, next, side * b.line, b.low), stretch(post, next, side * (b.line - b.out), b.low)];
    if (under && lip) p.shape([under[0], under[1], lip[1], lip[0]].map(([x, y]) => [x, y]), mix(0.05, haze, fog), floor);
    if (upper) panel(p, upper, BAY, k * BAY, top, paint, haze, fog, floor, b.low);
    if (k === 0) {
      const [inner, outer] = [seen(post, side * b.line, 0), seen(post, side * (b.line - b.out), 0)];
      if (outer[2]) panel(p, [outer, inner], b.out, 0, () => b.eaves, (at, up, size) => made(b, at + 0.4, up, size) * light * 0.5, haze, fog, floor, b.low);
    }
  } else panel(p, ends, BAY, k * BAY, top, paint, haze, fog, floor);

  if (b.below === "shop" && b.awning && (k > 0 || b.bays === 1) && middle[2] > 1.5) {
    const [inner, outer] = [stretch(post, next, side * b.line, b.low - 0.9), stretch(post, next, side * (b.line - 1.25), b.low - 1.45)];
    if (inner && outer) {
      const cloth = (at, dim) => mix(mix(((at / 0.5) & 1 ? 0.8 : 0.24) * (0.25 + light * 0.75) * dim, 0.85 * (0.3 + light * 0.6), snow * 0.8), haze, fog);
      const across = (cx) => {
        const share = clamp((cx - outer[0][0]) / (outer[1][0] - outer[0][0] || 1));
        return mix(outer[0][5], outer[1][5], (share * outer[1][2]) / mix(outer[0][2], outer[1][2], share)) * BAY;
      };
      p.shape([inner[0], inner[1], outer[1], outer[0]].map(([x, y]) => [x, y]), (cx) => cloth(across(cx), 1), floor);
      p.shape([outer[0], outer[1], [outer[1][0], outer[1][1] + 0.24 * outer[1][2]], [outer[0][0], outer[0][1] + 0.24 * outer[0][2]]], (cx) => cloth(across(cx), 0.7), floor);
    }
  }
  // A sign on a bracket, hung out over the pavement.
  if (b.below === "shop" && k === 0) {
    const [x, y, s] = seen(post, side * (b.line - 0.75), b.low + 0.75);
    if (s > 3) {
      const tone = mix(0.2 + light * 0.5, haze, fog);
      p.rect(Math.min(x, x + side * 0.75 * s), y - 0.08 * s, 0.75 * s, Math.max(1, 0.06 * s), tone * 0.5, floor);
      p.shape([[x - 0.34 * s, y + 0.06 * s], [x + 0.34 * s, y + 0.06 * s], [x + 0.34 * s, y + 0.5 * s], [x, y + 0.86 * s], [x - 0.34 * s, y + 0.5 * s]], tone * 0.8, floor);
      p.shape([[x - 0.27 * s, y + 0.13 * s], [x + 0.27 * s, y + 0.13 * s], [x + 0.27 * s, y + 0.47 * s], [x, y + 0.76 * s], [x - 0.27 * s, y + 0.47 * s]], 0.07, floor);
      if (s > 9) p.rect(x - 0.12 * s, y + 0.24 * s, 0.24 * s, 0.24 * s, tone, floor);
    }
  }
  const stands = (kind, n, out, tall, up = 0) => {
    const [x, y, s, wx, wz] = seen(post, side * out, up);
    if (s) drawSprite(p, plant(kind, n), x, y, tall * s, glowing(wx, wz, i, which), haze, fogAt(wz), floor, n % 2 === 1);
  };
  const clear = [-2, -1, 0, 1, 2].some((near) => road.landmarks[i + near]?.some(({ kind }) => kind === "fountain"));
  if (b.line > 20 && !clear) {
    if (i % 5 === 1) stands("broadleaf", i, b.line - 5, 6.5);
    if (i % 5 === 3) stands("broadleaf", i, LINE + 2.5, 5.6);
    if (i % 5 === 4 || i % 5 === 0) drawStall(p, seen(post, side * (LINE + 7 + (i % 3)), 0), light, haze, fog, floor, i);
  } else if (b.line > 12 && b.line < 20 && i % 6 === 2) stands("broadleaf", i, LINE + 2, 5.4);
  else if (b.below === "house" && b.line === LINE && k === b.bays - 1 && speck(b.id, 14) > 0.35) stands("bush", i, LINE - 0.55, 1.1);
}

/** A market stall, put away for the night but for its lamp. */
function drawStall(p, [x, y, s], light, haze, fog, floor, which) {
  if (!s) return;
  const airy = (tone) => mix(tone, haze, fog);
  p.rect(x - 1.5 * s, y - 0.95 * s, 3 * s, 0.95 * s, (cx) => airy((((cx - x) / s + 9) % 0.4 < 0.06 ? 0.08 : 0.22) * (0.4 + light * 0.7)), floor);
  for (const post of [-1.5, 1.42]) p.rect(x + post * s, y - 2.3 * s, Math.max(1, 0.09 * s), 1.5 * s, airy(0.1 + light * 0.2), floor);
  p.shape([[x - 1.8 * s, y - 2.05 * s], [x - 1.4 * s, y - 2.75 * s], [x + 1.4 * s, y - 2.75 * s], [x + 1.8 * s, y - 2.05 * s]], (cx) => airy((Math.floor(((cx - x) / s + 9) / 0.42) % 2 ? 0.82 : 0.2) * (0.3 + light * 0.6)), floor);
  for (let k = 0; k < 6; k += 1) p.rect(x + (-1.25 + k * 0.42) * s, y - (1.1 + speck(which, k) * 0.2) * s, 0.32 * s, 0.2 * s, airy(0.25 + speck(k, which) * 0.45), floor);
  if (which % 2) {
    p.glow(x, y - 1.8 * s, Math.min(40, 1.8 * s), 0.4 * (1 - fog), floor);
    p.rect(x - 0.1 * s, y - 1.95 * s, Math.max(1, 0.2 * s), Math.max(1, 0.26 * s), 1, floor);
  }
}

/** Where the road crosses the canal: the houses on the far bank, their lights in the water, and a boat or two. */
export function drawCanal(p, road, { post, next, side, which, air, tick, see }) {
  const { i } = post;
  if (!next) return;
  const { stretch, seen, fogAt } = see;
  const ends = stretch(post, next, side * BANK, WATER);
  if (!ends) return;
  const [n, k] = [Math.floor(i / 2), i % 2];
  const house = quayside(n * 2 + which);
  ends.of = house;
  const [light, fog] = [0.5 + air.dark * 1.2 + (i % 4 < 2 ? 0.22 : 0) + air.snow * 0.2, fogAt(ends[0][4])];
  panel(p, ends, BAY, k * BAY, (at) => topOf(house, at), (at, up, size) => (up < QUAY ? made({ wall: "stone", tone: 0.4, id: n }, at, up, size) * light * (up > QUAY - 0.2 ? 1.5 : 0.8) : front(house, { light, air, back: side > 0, snow: air.snow })(at, up, size)), air.haze, fog, Infinity, 0, tick, see.shore);
  if (i % 4 === 1) {
    // A lantern on the quay, and the long shake of it in the water.
    const [x, y, s] = seen(post, side * (BANK - 0.8), WATER + QUAY);
    if (s) {
      drawLantern(p, [x, y, s], air, fog);
      for (let j = 1; j < 9 * s; j += 1) {
        const wide = (0.1 + speck(j, tick >> 3) * 0.35) * s;
        for (let c = -wide; c <= wide; c += 1) if (!see.shore?.[Math.floor(y + QUAY * s + j) * p.width + Math.floor(x + c)]) p.add(x + c, y + QUAY * s + j, 0.4 * (1 - fog) * Math.exp(-j / (4.5 * s)) * (0.4 + speck(j, 7)));
      }
    }
  }
  if ((i + which * 5) % 9 === 4) drawBarge(p, seen(post, side * (BANK - 9), WATER), light, air, fog, Infinity, tick, i);
}
const quays = new Map();
function quayside(n) {
  if (!quays.has(n)) quays.set(n, { ...building("market", n * 7 + 3, 2, BANK), below: "house", out: 0 });
  return quays.get(n);
}

/** A narrow boat asleep, with a light in one end. */
function drawBarge(p, [x, y, s], light, air, fog, floor, tick, which) {
  if (!s) return;
  const airy = (tone) => mix(tone, air.haze, fog);
  const rock = Math.sin(tick * 0.02 + which) * 0.04 * s;
  p.shape([[x - 5 * s, y - 0.9 * s + rock], [x - 4.2 * s, y + rock], [x + 4.4 * s, y + rock], [x + 5.2 * s, y - 1 * s + rock]], airy(0.07 + light * 0.08), floor);
  p.rect(x - 5 * s, y - 0.98 * s + rock, 10.2 * s, Math.max(1, 0.12 * s), airy(0.3 + light * 0.4), floor);
  p.rect(x - 3.4 * s, y - 1.9 * s + rock, 6.4 * s, 0.95 * s, airy(0.16 + light * 0.2), floor);
  p.rect(x - 3.6 * s, y - 2 * s + rock, 6.8 * s, Math.max(1, 0.14 * s), airy(mix(0.3 + light * 0.4, 0.85, air.snow)), floor);
  for (let k = 0; k < 5; k += 1) p.rect(x + (-2.9 + k * 1.2) * s, y - 1.65 * s + rock, 0.6 * s, 0.42 * s, airy(k === which % 5 || k === 1 ? 0.95 : 0.05), floor);
  p.rect(x + 2.4 * s, y - 2.7 * s + rock, Math.max(1, 0.2 * s), 0.8 * s, airy(0.12), floor);
}

/** An iron street lantern: a post, a cross-bar and four panes of glass with a light in. */
export function drawLantern(p, [x, y, s], air, fog, floor = Infinity) {
  if (!s) return;
  const iron = mix(0.07 + air.dark * 0.3, air.haze, fog);
  const bright = mix(1.1, air.haze, fog);
  const g = Math.max(1, Math.sqrt((p.width * p.height) / 57600));
  p.rect(x - 0.16 * s, y - 0.7 * s, Math.max(1, 0.32 * s), 0.7 * s, iron, floor);
  p.rect(x - 0.07 * s, y - 3.7 * s, Math.max(1, 0.14 * s), 3.7 * s, iron, floor);
  p.rect(x - 0.07 * s, y - 3.7 * s, Math.max(1, 0.05 * s), 3.7 * s, iron * 2.6, floor);
  p.rect(x - 0.42 * s, y - 3.2 * s, 0.84 * s, Math.max(1, 0.07 * s), iron * 1.6, floor);
  p.glow(x, y - 4.1 * s, Math.min(80 * g, Math.max(3 * g, 3.4 * s)), 0.66 * (1 - fog), floor);
  p.shape([[x - 0.32 * s, y - 4.5 * s], [x + 0.32 * s, y - 4.5 * s], [x + 0.2 * s, y - 3.72 * s], [x - 0.2 * s, y - 3.72 * s]], bright, floor);
  p.rect(x - 0.3 * s, y - 4.5 * s, Math.max(1, 0.6 * s), Math.max(1, 0.8 * s), (cx, cy) => (s < 9 ? bright : Math.abs(Math.abs(cx + 0.5 - x) - mix(0.18, 0.3, clamp((y - 3.72 * s - cy) / (0.78 * s))) * s) < Math.max(0.6, 0.035 * s) || Math.abs(cx + 0.5 - x) < 0.02 * s ? iron : p.level[cy * p.width + cx]), floor);
  p.shape([[x - 0.42 * s, y - 4.48 * s], [x - 0.12 * s, y - 4.86 * s], [x + 0.12 * s, y - 4.86 * s], [x + 0.42 * s, y - 4.48 * s]], mix(iron * 1.5, 0.85, air.snow * 0.8), floor);
  p.rect(x - 0.05 * s, y - 5.08 * s, Math.max(1, 0.1 * s), 0.24 * s, iron * 1.5, floor);
}

/** Lights on a wire from one side of the narrows to the other. */
export function drawString(p, left, right, fog, floor) {
  if (!left[2] || !right[2]) return;
  const at = (share) => [mix(left[0], right[0], share), mix(left[1], right[1], share) + Math.sin(share * Math.PI) * 0.8 * left[2]];
  for (let k = 0; k < 10; k += 1) p.line(...at(k / 10), ...at((k + 1) / 10), 0.05);
  for (let k = 1; k < 8; k += 1) {
    const [x, y] = at(k / 8);
    const s = left[2];
    p.glow(x, y + 0.2 * s, Math.max(2, 0.9 * s), 0.35 * (1 - fog), floor);
    p.rect(x - 0.06 * s, y + 0.05 * s, Math.max(1, 0.12 * s), Math.max(1, 0.16 * s), 1 - fog * 0.6, floor);
  }
}
