// The town as a place you can look all round: the same buildings as ever, in the same places, with sides, backs and
// roofs, and a canal that comes from somewhere and goes somewhere. It's all in metres, and nothing here draws. No React.
import { HALF_ROAD, SEG, WIDER } from "./night-drive-roads.js";
import { BANK, QUAY, SHOPS, WATER, acrossOf, building, planTown, topOf } from "./night-drive-town.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const speck = (x, y = 0) => {
  const h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263, 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** Metres from the middle of the road to a front that was first measured at `line`. The nearest stand just behind what stops you. */
export const frontAt = (line) => line + WIDER - 0.48;
export const [KERB, LIFT] = [HALF_ROAD + 0.06, 0.13]; // where the pavement starts, and how high it is
const WALK = 3; // metres of quay between the water and the houses
const [CHANNEL, ROWS, INWARD, OUTWARD] = [9, 64, 84, 230]; // half the canal's width, how far the houses follow it, and how far it goes into the town and out of it
const DEEP = { mill: 15, station: 13, arcade: 11, grand: 10 }; // and the rest are eight
const [WALLS, BELOWS, SHAPES] = [["plaster", "timber", "stone", "brick"], ["shop", "house", "arches", "works"], ["flat", "roof", "gable", "step", "curl", "middle"]];

/** Whether a road goes through a town that's been made like this. Made roads can have streets too, but they keep the painted ones. */
export const hasStreets = (road) => !road.made && road.beside.includes("street");

/** Whether it's paved here, up a kerb, as it is all through the town. */
export const pavedAt = (road, i) => (road.made ? !road.tangled && road.beside[i] === "street" : hasStreets(road));
/** Where the canal is: how high the water lies, and how far any place is from the edge of it (less than nothing is in it). */
export function canalOf(road, placeAt) {
  const first = road.made ? road.canal?.indexOf(1) ?? -1 : road.beside.indexOf("bridge");
  const last = (road.made ? road.canal?.lastIndexOf(1) ?? -1 : road.beside.lastIndexOf("bridge")) + 1;
  if (first < 0) return null;
  if (road.made && !roomFor(road, first, last)) return null; // it's a river, then
  let low = Infinity;
  for (let i = first; i < last; i += 1) low = Math.min(low, road.height[i]);
  const level = low + WATER;
  const middle = Math.round((first + last) / 2 / 2) * 2 * SEG; // on a whole house
  const from = placeAt(middle);
  // Measured on the map, where the road's been drawn in a little to come back to where it began.
  const half = [first, last].map((i) => { const end = placeAt(i * SEG); return Math.hypot(end.x - from.x, end.z - from.z); });
  const edge = frontAt(BANK) - WALK;
  const at = (along, across, y = 0) => [from.x + along * from.sin + across * from.cos, y, from.z + along * from.cos - across * from.sin];
  const into = (x, z) => { const [dx, dz] = [x - from.x, z - from.z]; return [dx * from.sin + dz * from.cos, dx * from.cos - dz * from.sin]; };
  const outside = (v, low2, high) => Math.max(low2 - v, v - high);
  const box = (x, y) => (x > 0 && y > 0 ? Math.hypot(x, y) : Math.max(x, y));
  /** Metres from the water. */
  const shoreAt = (x, z) => {
    const [along, across] = into(x, z);
    return Math.min(box(outside(along, -half[0], half[1]), outside(across, -edge, edge)), box(Math.abs(along) - CHANNEL, outside(across, -(edge + OUTWARD), edge + INWARD)));
  };
  // On a road somebody's made there may be another part of it in the way.
  for (let i = 0; road.made && i < road.count; i += 1) {
    if (i > first - 24 && i < last + 24) continue;
    const { x, z } = placeAt(i * SEG);
    const [u, across] = into(x, z);
    const along = Math.abs(u);
    if (along < CHANNEL + WALK + 28 && across > -(edge + OUTWARD + 26) && across < edge + INWARD + 34) return null;
    if (along < Math.max(...half) + 12 && Math.abs(across) < edge + WALK + 22) return null;
  }
  return { level, quay: level + QUAY, middle, half, edge, at, into, shoreAt, h: from.h, first, last };
}
/** A canal wants one straight bridge, long enough for the quays and not so long that it's out of the town. */
function roomFor(road, first, last) {
  if ((last - first) * SEG < 56 || (last - first) * SEG > 220) return false;
  for (let i = first; i < last; i += 1) if (!road.canal[i] || road.over[i] || Math.abs(Math.sin(road.heading[i] - road.heading[first])) > 0.06) return false;
  return !road.lake && !road.sea.some((side) => side.includes(1));
}

/** How far back the fronts stand at a reading, on the left (0) or the right (1), or null where there are none. */
export const lineAt = (road, which, i) => { const b = planTown(road)[which][i]; return b ? frontAt(b.line) : null; };

/**
 * Every building, ready to be drawn: { buildings, fronts, blocks }. A front is { of, part, i, wall: [{ x, z, nx, nz, at, lit, low, high, y }] }, left to
 * right or right to left along it (`back`), and `blocks` are what's told to the pile of solid things: roofs, chimneys, awnings and signs.
 */
export function streetsOf(road, land, lamps) {
  const { placeAt, canal } = land;
  const sides = planTown(road);
  const [buildings, fronts, houses] = [[], [], []];
  const litAt = (x, z) => {
    let sum = 0;
    for (const [lx, , lz, much] of lamps) { const away = (x - lx) ** 2 + (z - lz) ** 2; if (away < 400) sum += much * Math.exp(-away / 46); }
    return Math.min(1.25, sum);
  };
  /**
   * One building. `path` is its front, as [x, z, ix, iz] from one end to the other, with (ix, iz) the way in; `y` is its doorstep, and
   * `under` how much further down its wall goes. At a `corner` it shares the end it begins at with the front of the house before it.
   */
  const raise = (b, path, y, i, { deep = 8, under = 1, corner = false } = {}) => {
    const along = [0];
    for (let n = 1; n < path.length; n += 1) along.push(along[n - 1] + Math.hypot(path[n][0] - path[n - 1][0], path[n][1] - path[n - 1][1]));
    const long = along.at(-1);
    const one = { ...b, long, rise: ["gable", "step", "curl"].includes(b.shape) ? Math.min(3.6, long * 0.36) : b.rise };
    const index = buildings.push(one) - 1;
    const point = (at) => {
      let n = 1;
      while (n < path.length - 1 && along[n] < at) n += 1;
      const t = clamp((at - along[n - 1]) / (along[n] - along[n - 1]));
      const [a, c] = [path[n - 1], path[n]];
      return [0, 1, 2, 3].map((k) => a[k] + (c[k] - a[k]) * t);
    };
    // Where the top of it turns, and no more than two metres between, for the light to fall on it smoothly.
    const cuts = [...along];
    if (one.shape === "gable") cuts.push(long / 2);
    if (one.shape === "curl") for (let n = 1; n < 16; n += 1) cuts.push((long * n) / 16);
    if (one.shape === "middle") cuts.push(long / 2 - 5, long / 2, long / 2 + 5);
    const steps = [];
    if (one.shape === "step") for (let n = 1; n <= 5; n += 1) { const share = (n - 0.6) / 5; if (share > 0) steps.push((share * long) / 2, long - (share * long) / 2); }
    cuts.push(...steps);
    for (let at = 2; at < long; at += 2) cuts.push(at);
    const list = [...new Set(cuts.map((at) => Math.round(clamp(at, 0, long) * 1000) / 1000))].sort((a, c) => a - c);
    const wall = (out, low, high) => {
      for (let n = 1; n < list.length; n += 1) {
        const [from, to] = [list[n - 1], list[n]];
        if (to - from < 0.01) continue;
        const [a, c] = [point(from), point(to)];
        const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
        const size = Math.hypot(dx, dz) || 1;
        let [nx, nz] = [-dz / size, dx / size];
        if (nx * a[2] + nz * a[3] > 0) [nx, nz] = [-nx, -nz]; // it faces out
        const turned = dx * -nz + dz * nx < 0; // it runs from right to left as you look at it
        const corner = ([x, z, ix, iz], at, near) => {
          const [px, pz] = [x - ix * out, z - iz * out];
          return { x: px, z: pz, at, lit: litAt(px - ix * 0.3, pz - iz * 0.3), high: high(at + (near - at) * 0.02) };
        };
        fronts.push({ of: index, part: 0, i, nx, nz, back: turned, y, low, ends: [corner(a, from, to), corner(c, to, from)] });
      }
    };
    const top = (at) => topOf(one, at);
    if (one.out) { wall(0, -under, () => one.low); wall(one.out, one.low, top); } else wall(0, -under, top);
    houses.push({ one, point, long, y, deep, path, under, corner });
  };

  const room = (which, i) => { const inner = road.bend[i] * (which ? 1 : -1); return inner > 0.002 ? Math.max(2.5, (1 / inner - frontAt(7.5)) * 0.72) : 99; };
  const nearest = (list, i, way) => list[(i + way + road.count) % road.count];
  for (const which of [0, 1]) {
    const side = which ? 1 : -1;
    const list = sides[which];
    list.forEach((b, i) => {
      if (!b || b.from !== i) return;
      const path = [];
      let [deep, sum] = [DEEP[b.kind] ?? 8, 0];
      for (let k = 0; k <= b.bays; k += 1) {
        const { x, y, z, sin, cos } = placeAt((i + k) * SEG, side * frontAt(b.line));
        path.push([x, z, side * cos, -side * sin]);
        sum += y;
        deep = Math.min(deep, room(which, land.round(i + k)));
      }
      const y = sum / (b.bays + 1);
      raise(road.made ? { ...b, ends: [-1, 1].map((way) => !nearest(list, i, way < 0 ? -1 : b.bays) && land.round(way < 0 ? i : i + b.bays) !== land.round((way < 0 ? canal?.last : canal?.first) ?? -99)) } : b, path, y, i, { deep });
      // The sides of a square, and of the water: more houses, looking across it.
      for (const [way, metres, next] of [[-1, i, nearest(list, i, -1)], [1, i + b.bays, nearest(list, i, b.bays)]]) {
        const byWater = canal && (!road.made || land.round(metres) === land.round(way < 0 ? canal.last : canal.first));
        const open = !next ? (byWater ? BANK - b.line : 0) : next.line > b.line + 1 ? next.line - b.line : 0;
        if (!open) continue;
        const base = placeAt(metres * SEG).y;
        for (const house of acrossOf(b, open)) { // here its `out` is how far along the row it stands
          const ends = [house.out, house.out + house.long].map((out) => { const { x, z, sin, cos } = placeAt(metres * SEG, side * (frontAt(b.line) + out)); return [x, z, -way * sin, -way * cos]; });
          raise({ ...house, out: 0 }, ends, base, land.round(metres), { deep: 6, under: next ? 1 : base - canal.level, corner: !house.out });
        }
      }
    });
  }
  if (canal) {
    // Along the quays, and the houses that follow the canal away.
    const { at, half, edge, quay } = canal;
    const line = (along, across, ix, iz) => { const [x, , z] = at(along, across); const [ox, , oz] = at(0, 0); const [px, , pz] = at(ix, iz); return [x, z, px - ox, pz - oz]; };
    const home = (n, bays) => ({ ...building("market", n * 7 + 3, bays, BANK), below: "house", out: 0 });
    for (const side of [-1, 1]) {
      const out = side * (edge + WALK);
      const seed = side > 0 ? 50 : 0;
      for (const way of [-1, 1]) {
        const gap = CHANNEL + WALK;
        const far = half[way > 0 ? 1 : 0];
        const many = Math.max(1, Math.round((far - gap) / 8));
        for (let n = 0; n < many; n += 1) {
          const [a, b] = [n, n + 1].map((k) => way * (gap + ((far - gap) * k) / many));
          raise(home(seed + n + (way > 0 ? 9 : 0), 2), [line(a, out, 0, side), line(b, out, 0, side)], quay, canal.first, {});
        }
        for (let n = 0; n < ROWS / 8; n += 1) {
          const [a, b] = [n, n + 1].map((k) => out + side * k * 8);
          raise(home(seed + 20 + n + (way > 0 ? 10 : 0), 2), [line(way * gap, a, way, 0), line(way * gap, b, way, 0)], quay, canal.first, { corner: !n });
        }
      }
    }
    // And a warehouse across the end of it, where it stops in the town.
    const end = edge + INWARD;
    raise({ ...building("mill", 71, 7, BANK), low: 3.2 }, [line(-15, end, 0, 1), line(15, end, 0, 1)], quay, canal.first, { deep: 12, under: 1.2 });
  }
  return { buildings, fronts, houses };
}

/** What the surface of a front needs to know about its building, sixteen numbers each. */
export function dataOf(buildings) {
  const data = new Float32Array(buildings.length * 16);
  buildings.forEach((b, n) => {
    const [wide, tall, arched] = b.window;
    data.set([
      b.long, b.eaves, b.low, b.storey,
      b.floors, Math.max(1, Math.round(b.long / b.pitch)), b.tone, b.id,
      WALLS.indexOf(b.wall), BELOWS.indexOf(b.below), SHAPES.indexOf(b.shape), (b.shutters ? 2 : 0) + (arched ? 4 : 0),
      wide, tall, b.rise, b.id % SHOPS.length,
    ], n * 16);
  });
  return data;
}

/** Puts up everything about the buildings that isn't the front of one: `p` is the pile, and `kinds` what things can be made of. */
export function* roofsOn(p, { houses }, { PLAIN, STONEWORK, TILES, WEATHERED, LAMP }, lit) {
  for (const { one, point, long, y, deep, path, under, corner } of houses) {
    yield;
    const { shape, eaves, rise, id, tone, kind } = one;
    const wallOf = one.wall === "plaster" || one.wall === "timber" ? WEATHERED : STONEWORK;
    p.stand(0, 0, 0, 0);
    const spot = (at, into, up) => { const [x, z, ix, iz] = point(at); return [x + ix * into, y + up, z + iz * into]; };
    // Its two sides, and the back. The sides are set in by a hand, so a front that turns the corner is never in the same place as one.
    const peak = shape === "roof" || shape === "middle" ? rise : 0;
    for (const at of corner ? [long - 0.12] : [0.12, long - 0.12]) {
      p.flat([spot(at, 0, -under), spot(at, deep, -under), spot(at, deep, eaves), spot(at, 0, eaves)], wallOf, tone * 0.95, [[0, 0], [deep, 0], [deep, eaves + 1], [0, eaves + 1]], id % 50);
      if (peak) p.flat([spot(at, 0, eaves), spot(at, deep, eaves), spot(at, deep / 2, eaves + peak), spot(at, deep / 2, eaves + peak)], wallOf, tone * 0.95, [[0, eaves], [deep, eaves], [deep / 2, eaves + peak], [deep / 2, eaves + peak]], id % 50);
    }
    // At the end of a street there's nothing next door, so it has windows that way.
    one.ends?.forEach((bare, end) => {
      if (!bare || deep < 5) return;
      const at = end ? long - 0.12 : 0.12;
      const [ax, az, ix, iz] = point(at);
      const [bx, bz] = point(end ? long - 1 : 1);
      const away = Math.hypot(ax - bx, az - bz) || 1;
      const [nx, nz] = [((ax - bx) / away) * 0.03, ((az - bz) / away) * 0.03];
      const pane = (into, up, wide, tall, kind, shade, out = 1) => p.flat([[into - wide / 2, up], [into + wide / 2, up], [into + wide / 2, up + tall], [into - wide / 2, up + tall]].map(([k, h]) => [ax + ix * k + nx * out, y + h, az + iz * k + nz * out]), kind, shade, [[0, 0], [1, 0], [1, 1], [0, 1]], id % 50);
      const floors = Math.max(1, Math.floor((eaves - 1) / 3));
      for (let f = 0; f < floors; f += 1) for (const share of deep > 7 ? [0.28, 0.72] : [0.5]) {
        const up = 1.1 + f * ((eaves - 0.9) / floors);
        const on = speck(id, 70 + f * 4 + Math.round(share * 10) + end) < lit * 0.45;
        pane(deep * share, up - 0.12, 1.24, 1.74, PLAIN, 0.62, 1);
        pane(deep * share, up, 1, 1.5, on ? LAMP : PLAIN, on ? 0.62 : 0.06, 2);
        pane(deep * share, up, 0.06, 1.5, PLAIN, 0.5, 3);
        pane(deep * share, up + 0.74, 1, 0.06, PLAIN, 0.5, 3);
      }
    });
    // What's over it.
    const slate = 0.2 + speck(id, 21) * 0.09;
    for (let n = 1; n < path.length; n += 1) {
      const [a, c] = [corner && n === 1 ? 0.5 : ((n - 1) / (path.length - 1)) * long, (n / (path.length - 1)) * long];
      p.flat([spot(a, deep, -under), spot(c, deep, -under), spot(c, deep, eaves), spot(a, deep, eaves)], wallOf, tone * 0.9, null, id % 50);
      if (peak) {
        p.flat([spot(a, -0.28, eaves - 0.16), spot(c, -0.28, eaves - 0.16), spot(c, deep / 2, eaves + peak), spot(a, deep / 2, eaves + peak)], TILES, slate, null, id % 50);
        p.flat([spot(a, deep + 0.2, eaves - 0.1), spot(c, deep + 0.2, eaves - 0.1), spot(c, deep / 2, eaves + peak), spot(a, deep / 2, eaves + peak)], TILES, slate, null, id % 50);
        p.flat([spot(a, -0.3, eaves - 0.3), spot(c, -0.3, eaves - 0.3), spot(c, -0.3, eaves - 0.15), spot(a, -0.3, eaves - 0.15)], PLAIN, 0.5); // the gutter
        p.flat([spot(a, 0, eaves - 0.3), spot(c, 0, eaves - 0.3), spot(c, -0.3, eaves - 0.3), spot(a, -0.3, eaves - 0.3)], PLAIN, 0.16);
      } else if (shape === "flat") {
        p.flat([spot(a, 0, eaves - 0.5), spot(c, 0, eaves - 0.5), spot(c, deep, eaves - 0.5), spot(a, deep, eaves - 0.5)], PLAIN, 0.16);
        // A cornice that stands out from it.
        for (const [up, tall, out] of [[eaves - 0.62, 0.34, 0.34], [eaves - 0.95, 0.16, 0.14]]) {
          p.flat([spot(a, -out, up), spot(c, -out, up), spot(c, -out, up + tall), spot(a, -out, up + tall)], PLAIN, tone * 1.5);
          p.flat([spot(a, 0, up), spot(c, 0, up), spot(c, -out, up), spot(a, -out, up)], PLAIN, tone * 0.5);
          p.flat([spot(a, 0, up + tall), spot(c, 0, up + tall), spot(c, -out, up + tall), spot(a, -out, up + tall)], PLAIN, tone * 1.5);
        }
        for (const at of [a, c]) if (at === 0 || at === long) p.flat([spot(at, 0, eaves - 0.62), spot(at, -0.34, eaves - 0.62), spot(at, -0.34, eaves - 0.28), spot(at, 0, eaves - 0.28)], PLAIN, tone * 1.2);
      }
    }
    if (["gable", "step", "curl"].includes(shape)) {
      // Its ridge runs back from the street, a little lower than the front of it.
      const high = eaves + rise * 0.84;
      for (const at of [0, long]) p.flat([spot(at, 0.1, eaves - 0.05), spot(at, deep, eaves - 0.05), spot(long / 2, deep, high), spot(long / 2, 0.1, high)], TILES, slate, null, id % 50);
      p.flat([spot(0, deep, eaves), spot(long, deep, eaves), spot(long / 2, deep, high), spot(long / 2, deep, high)], wallOf, tone * 0.9);
    }
    // Chimneys, at one end or the other, with their pots.
    if (shape !== "flat" && long > 4.5) {
      const over = eaves + (peak || rise * 0.84);
      const at = (kind === "terrace" ? 0.55 : speck(id, 22) > 0.5 ? 0.7 : long - 0.7);
      const [x, z, ix, iz] = point(at);
      const into = peak ? deep / 2 : 2.6;
      p.stand(x + ix * into, y, z + iz * into, Math.atan2(ix, iz));
      const foot = peak ? over - 1 : eaves - 0.3;
      p.box([-0.45, 0.45], [foot, over + 1.15], [-0.36, 0.36], STONEWORK, 0.3);
      p.box([-0.54, 0.54], [over + 1.15, over + 1.32], [-0.45, 0.45], PLAIN, 0.42);
      for (const pot of [-0.24, 0.22]) p.rod([pot, over + 1.32, 0], [pot, over + 1.78, 0], 0.13, PLAIN, 0.36, { sides: 6, tip: 0.1 });
    }
    // A shop's awning, and the sign hung out over the pavement.
    if (one.below === "shop" && long > 5) {
      if (one.awning) {
        const from = 2.3;
        const many = Math.round((long - from - 0.3) / 0.5);
        for (let k = 0; k < many; k += 1) {
          const [a, c] = [k, k + 1].map((n) => from + ((long - from - 0.3) * n) / many);
          const cloth = k % 2 ? 0.8 : 0.24;
          p.stand(0, 0, 0, 0);
          p.flat([spot(a, -1, one.low - 1.3), spot(c, -1, one.low - 1.3), spot(c, -0.02, one.low - 0.9), spot(a, -0.02, one.low - 0.9)], PLAIN, cloth);
          p.flat([spot(a, -1, one.low - 1.5), spot(c, -1, one.low - 1.5), spot(c, -1, one.low - 1.3), spot(a, -1, one.low - 1.3)], PLAIN, cloth * 0.75);
        }
      }
      const [x, z, ix, iz] = point(0.45);
      p.stand(x, y, z, Math.atan2(ix, iz));
      p.box([-0.03, 0.03], [one.low + 0.72, one.low + 0.78], [-0.95, 0], PLAIN, 0.24);
      p.box([-0.05, 0.05], [one.low + 0.08, one.low + 0.66], [-0.86, -0.28], PLAIN, 0.42);
      for (const s of [-1, 1]) p.flat([[s * 0.06, one.low + 0.14, -0.8], [s * 0.06, one.low + 0.14, -0.34], [s * 0.06, one.low + 0.6, -0.34], [s * 0.06, one.low + 0.6, -0.8]], PLAIN, 0.1);
      for (const s of [-1, 1]) p.flat([[s * 0.07, one.low + 0.26, -0.68], [s * 0.07, one.low + 0.26, -0.46], [s * 0.07, one.low + 0.48, -0.46], [s * 0.07, one.low + 0.48, -0.68]], PLAIN, 0.75);
    }
    // A lamp over somebody's door.
    if (one.below === "house" && speck(id, 90) < lit * 0.6 && long > 4.5) {
      const [x, z, ix, iz] = point(1.5);
      p.stand(x, y, z, Math.atan2(ix, iz));
      p.box([-0.1, 0.1], [2.56, 2.8], [-0.2, -0.02], LAMP, 0.95);
      p.glow([0, 2.66, -0.2], 1.3, 0.22, 34);
    }
    if (one.out) {
      // Upstairs leans out over the street, on the ends of its beams.
      p.stand(0, 0, 0, 0);
      p.flat([spot(0, 0, one.low), spot(long, 0, one.low), spot(long, -one.out, one.low), spot(0, -one.out, one.low)], PLAIN, 0.1);
      for (const at of [0, long]) p.flat([spot(at, 0, one.low), spot(at, -one.out, one.low), spot(at, -one.out, eaves), spot(at, 0, eaves)], wallOf, tone * 0.8);
      for (let at = 0.4; at < long; at += 0.8) {
        const [x, z, ix, iz] = point(at);
        p.stand(x, y, z, Math.atan2(ix, iz));
        p.box([-0.09, 0.09], [one.low - 0.2, one.low], [-one.out - 0.06, 0], PLAIN, 0.13);
      }
    }
  }
}

/** The quays, the footbridges and the boats, and lanterns along the water. */
export function canalOn(p, canal, { PLAIN, STONEWORK, PLANKS, LAMP }, lights, lantern, afloat) {
  const { at, half, edge, quay, level, h } = canal;
  const wall = (a, b, c, d, top = quay, kind = STONEWORK, tone = 0.4) => { p.stand(0, 0, 0, 0); p.flat([at(a, b, level - 0.02), at(c, d, level - 0.02), at(c, d, top), at(a, b, top)], kind, tone, [[0, 0], [Math.hypot(c - a, d - b), 0], [Math.hypot(c - a, d - b), top - level], [0, top - level]]); };
  const floor = (a, b, c, d, tone = 0.3) => { p.stand(0, 0, 0, 0); p.flat([at(a, b, quay), at(c, b, quay), at(c, d, quay), at(a, d, quay)], STONEWORK, tone, [[0, 0], [Math.abs(c - a), 0], [Math.abs(c - a), Math.abs(d - b)], [0, Math.abs(d - b)]]); };
  const light = (along, across, turn = 0) => {
    const [x, y, z] = at(along, across, quay);
    lantern(p.stand(x, y, z, h + turn), 0, 0);
    lights.push([x, y + 3.6, z, 0.85]);
  };
  for (const side of [-1, 1]) {
    const [near, far] = [side * edge, side * (edge + (side > 0 ? INWARD : OUTWARD))];
    for (const way of [-1, 1]) {
      const [a, b] = [way * CHANNEL, way * half[way > 0 ? 1 : 0]];
      wall(a, near, b, near);
      wall(a, near, a, far);
      floor(a, near, b, near + side * WALK);
      floor(a, near, a + way * WALK, side * (edge + WALK + ROWS));
      const beyond = side * (edge + WALK + ROWS);
      if (Math.abs(far) > Math.abs(beyond)) floor(a, beyond, a + way * 8, far, 0.2);
      // A coping along the edge.
      for (const [c, d, e, f] of [[a, near, b, near + side * 0.4], [a, near, a + way * 0.4, far]]) {
        p.stand(0, 0, 0, 0);
        p.flat([at(c, d, quay + 0.08), at(e, d, quay + 0.08), at(e, f, quay + 0.08), at(c, f, quay + 0.08)], PLAIN, 0.55);
        p.flat([at(c, d, quay - 0.16), ...(Math.abs(e - c) > Math.abs(f - d) ? [at(e, d, quay - 0.16), at(e, d, quay + 0.08)] : [at(c, f, quay - 0.16), at(c, f, quay + 0.08)]), at(c, d, quay + 0.08)], PLAIN, 0.5);
      }
      for (const along of [16, 32]) if (along < Math.abs(b) - 3) light(way * along, near + side * 0.5);
      for (let out = 10; out < ROWS; out += 18) light(a + way * 0.5, side * (edge + out + (way > 0 ? 0 : 9)));
    }
    if (side > 0) { wall(-CHANNEL - WALK, far, CHANNEL + WALK, far); floor(-CHANNEL - WALK, far, CHANNEL + WALK, far + WALK); }
    // A footbridge over it, with a hump.
    const out = side * (edge + 40);
    const hump = (share) => 2.5 * Math.sin(Math.PI * clamp(share)) ** 0.8;
    for (let k = 0; k < 14; k += 1) {
      const [s, t] = [k / 14, (k + 1) / 14];
      const [a, b] = [s, t].map((share) => (share - 0.5) * 2 * (CHANNEL + 2.6));
      const [u, v] = [s, t].map((share) => quay + hump(share));
      const arch = (along) => level + 3.1 * Math.sqrt(Math.max(0, 1 - (along / CHANNEL) ** 2));
      p.stand(0, 0, 0, 0);
      p.flat([at(a, out - 1.2, u), at(b, out - 1.2, v), at(b, out + 1.2, v), at(a, out + 1.2, u)], PLAIN, 0.34);
      for (const over of [-1.2, 1.2]) {
        p.flat([at(a, out + over, Math.min(u, arch(a))), at(b, out + over, Math.min(v, arch(b))), at(b, out + over, v), at(a, out + over, u)], STONEWORK, 0.42, [[a, arch(a)], [b, arch(b)], [b, v], [a, u]]);
        p.flat([at(a, out + over, u), at(b, out + over, v), at(b, out + over, v + 0.95), at(a, out + over, u + 0.95)], STONEWORK, 0.46, [[a, u], [b, v], [b, v + 0.95], [a, u + 0.95]]);
        p.flat([at(a, out + over - 0.16, u + 0.96), at(b, out + over - 0.16, v + 0.96), at(b, out + over + 0.16, v + 0.96), at(a, out + over + 0.16, u + 0.96)], PLAIN, 0.6);
      }
      p.flat([at(a, out - 1.2, arch(a)), at(b, out - 1.2, arch(b)), at(b, out + 1.2, arch(b)), at(a, out + 1.2, arch(a))], STONEWORK, 0.2);
    }
  }
  // Narrow boats asleep along the quay, with a light in one end.
  const boat = (along, across, turn, n) => {
    const [x, y, z] = at(along, across, level);
    p.stand(x, y, z, h + turn);
    const box = ([l, r], [low, high], [a, b], kind, tone) => p.box([l, r], [low, high], [a, b], kind + afloat, tone, n);
    box([-6, 5.6], [-0.05, 0.72], [-1, 1], PLAIN, 0.13 + (n % 3) * 0.05);
    for (const s of [-1, 1]) p.flat([[5.6, 0, s], [6.9, 0.5, 0], [6.9, 1, 0], [5.6, 0.72, s]], PLAIN + afloat, 0.16, null, n);
    box([-6.02, 5.62], [0.62, 0.74], [-1.04, 1.04], PLAIN, 0.5);
    box([-4.6, 3.6], [0.72, 1.62], [-0.84, 0.84], PLANKS, 0.26 + (n % 2) * 0.12);
    box([-4.8, 3.8], [1.62, 1.74], [-0.96, 0.96], PLAIN, 0.46);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k += 1) {
      const u = -3.8 + k * 1.6;
      const on = k === n % 5 || k === 1;
      p.flat([[u - 0.32, 0.98, s * 0.87], [u + 0.32, 0.98, s * 0.87], [u + 0.32, 1.42, s * 0.87], [u - 0.32, 1.42, s * 0.87]], (on ? LAMP : PLAIN) + afloat, on ? 0.9 : 0.05, null, n);
    }
    p.rod([2.5, 1.74, 0.3], [2.5, 2.5, 0.3], 0.09, PLAIN + afloat, 0.14, { sides: 6 });
    p.rod([-5.4, 0.9, 0], [-6.5, 1.25, 0], 0.05, PLAIN + afloat, 0.4, { sides: 5 });
    for (const u of [-2.6, 0.6]) box([u, u + 0.5], [1.74, 1.98], [-0.3, 0.1], PLAIN, 0.3);
  };
  boat(-31, -(edge - 1.25), 0, 1);
  boat(28, -(edge - 1.25), 0, 2);
  boat(-22, edge - 1.25, 0, 3);
  boat(36, edge - 1.25, 0, 4);
  boat(CHANNEL - 1.25, -(edge + 21), Math.PI / 2, 5);
  boat(-(CHANNEL - 1.25), edge + 24, Math.PI / 2, 6);
  boat(CHANNEL - 1.25, edge + 62, Math.PI / 2, 7);
}
/** The water itself, as corners three by three. */
export function waterOf({ at, half, edge, level }) {
  const place = [];
  for (const [a, b, c, d] of [[-half[0], -edge, half[1], edge], [-CHANNEL, -(edge + OUTWARD), CHANNEL, -edge], [-CHANNEL, edge, CHANNEL, edge + INWARD]]) {
    const corners = [at(a, b, level), at(c, b, level), at(c, d, level), at(a, d, level)];
    for (const n of [0, 1, 2, 0, 2, 3]) place.push(...corners[n]);
  }
  return place;
}
/** Where houses stand behind the streets, for the roofs of a town to go on past the first row of them. */
export function behindTown(road, map, canal) {
  const homes = [];
  const clear = (x, z, least) => { for (let i = 0; i < road.count; i += 2) if ((map.x[i] - x) ** 2 + (map.z[i] - z) ** 2 < least * least) return false; return true; };
  const [left, right, near, far] = [Math.min(...map.x) - 110, Math.max(...map.x) + 110, Math.min(...map.z) - 110, Math.max(...map.z) + 110];
  for (let n = 0; n < 900 && homes.length < 130; n += 1) {
    const [x, z] = [left + speck(n, 31) * (right - left), near + speck(n, 32) * (far - near)];
    if (!clear(x, z, 44) || clear(x, z, 120) || canal?.shoreAt(x, z) < 26 || homes.some((one) => Math.hypot(one.x - x, one.z - z) < 17)) continue;
    homes.push({ x, z, kind: homes.length === 3 ? "church" : "house", n: homes.length + 300 });
  }
  return homes;
}
/** How much light comes out of the windows onto the pavement, at any reading or part of one, and how lit the town has to be for there to be any. */
export function spillAt(road, which, on) {
  const i = ((Math.floor(on) % road.count) + road.count) % road.count;
  const b = planTown(road)[which][i];
  if (b?.line < 12 && b.below === "arches") return [0.34, 0];
  if (b?.line < 12 && b.below === "shop") return [0.5 * clamp(0.45 + Math.sin(((on - b.from) / b.bays) * Math.PI)), (speck(b.id, 12) - 0.3) * 2];
  return [0, 9];
}
