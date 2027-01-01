// What grows along a road you can look all round. Beside the road it's the same trees and hedges as ever, in the same
// places; behind them the woods go on up the hill, and there are hedges down in the valley. No React.
import { fieldMap, hasField, solidsOn } from "./night-drive-field.js";
import { growOn } from "./night-drive-endless.js";
import { cragTop } from "./night-drive-mountain.js";
import { BANK, DROP, landOf, speck, spreadOut } from "./night-drive-land.js";
import { placedBy } from "./night-drive-furniture.js";
import { SEG, TAKES } from "./night-drive-roads.js";
import { lineAt, pavedAt } from "./night-drive-streets.js";
import { hasWoods } from "./night-drive-woods.js";
import { faceAt, riverAt } from "./night-drive-peak.js";
import { seeded } from "./pixel-buffer.js";

const [FULL, CLOSE] = [2.4, 0.7]; // metres: nearer than this, a tree or a tuft would only be in the way
const BUILT = { farmhouse: 9, barn: 14, chapel: 12, cabin: 8, watermill: 10 };

/** Ferns and bushes on the face of any rock, and trees along the top of it, as high as `most`. */
function onRock(road, land, put, most) {
  // Whatever's found somewhere to hold on in the rock, and along the top of it.
  for (const which of [0, 1]) for (let i = 0; i < road.count; i += 1) {
    const high = land.banks[which][i];
    if (!land.craggy[i] || high < 1.2) continue;
    for (let k = 0; k < 7; k += 1) {
      const pick = i * 7 + k + which * 9000;
      const [metres, over] = [(i + speck(pick, 3)) * SEG, k < 4];
      const bank = Math.min(high, land.banks[which][land.round(i + 1)]);
      const up = over ? bank - 0.1 : bank * (0.08 + speck(pick, 4) * 0.8);
      if (!over && speck(pick, 5) > 0.5) continue;
      const { x, y, z } = land.placeAt(metres, (which ? 1 : -1) * (land.edgeOf(which, i) + faceAt(metres + which * 900, up, bank) + (over ? 0.5 + speck(pick, 6) * 3.4 : -0.04)));
      put(speck(pick, 8) > (over ? 0.6 : 0.4) ? "fern" : over ? "grass" : "bush", pick, x, y + up - 0.12, z, 0.4 + speck(pick, 9) * (over ? 0.8 : 0.45), 0.85, CLOSE, i);
    }
    const pick = i * 3 + which;
    const { x, y, z } = land.placeAt(i * SEG, (which ? 1 : -1) * (land.edgeOf(which, i) + 4 + speck(pick, 21) * 5));
    if (!road.bare?.[i] && y + high < most && speck(pick, 22) > 0.35 && land.groundAt(x, z).out > 3.4) put(speck(pick, 23) > 0.4 ? "conifer" : "pine", pick, x, land.groundAt(x, z).y - 0.3, z, 7 + speck(pick, 24) * 8, 0.8, FULL, i);
  }
}
/** Up the mountain it's pines and firs, thinner the higher you go and none at the top; heather and ferns where there's rock; and hedges again down in the valley. */
function* peakGrowing(road, land, all) {
  const { peak } = land;
  const TREES = 84; // metres up: nothing tall grows higher
  const craggy = (x, z, i, out) => peak.craggy[i] && out < 5;
  const kept = [];
  for (let n = 0; n < all.length; n += 500) {
    yield;
    kept.push(...all.slice(n, n + 500).flatMap(asHigh));
  }
  function asHigh(one) {
    const { y, tall, kind, which } = one;
    const { i, out, which: side } = land.groundAt(one.x, one.z);
    if (tall > 1.2 && craggy(one.x, one.z, i, out) && land.banks[side][i] > 0.4 && out < 3.4) return [];
    if (tall < 4) return [one];
    if (y > TREES - speck(which, 7) * 22) return [];
    return [kind === "broadleaf" && y > 14 ? { ...one, kind: speck(which, 8) > 0.5 ? "pine" : "conifer", tall: tall * 1.15 } : one];
  }
  const put = (kind, which, x, y, z, tall, dim, near, i) => kept.push({ kind, which, x, y, z, tall, dim, near, i });
  onRock(road, land, put, TREES);
  const random = seeded(83);
  const { map } = land;
  const [left, right, near, far] = [Math.min(...map.x) - 460, Math.max(...map.x) + 460, Math.min(...map.z) - 460, Math.max(...map.z) + 460];
  yield;
  for (let n = 0; n < 60_000 && kept.length < 26_000; n += 1) {
    if (n % 250 === 0) yield;
    const [x, z, chance, size] = [left + random() * (right - left), near + random() * (far - near), random(), random()];
    const stand = Math.sin(x / 61 + Math.sin(z / 83) * 2) * Math.sin(z / 57 + Math.sin(x / 97) * 2); // where the woods are, in patches with edges
    const { y, out, shore, i } = land.groundAt(x, z);
    if (out < 11 || shore < 7 || land.homes.some((home) => Math.abs(home.x - x) < 15 && Math.abs(home.z - z) < 15)) continue;
    const inside = peak.within(x, z);
    if (!inside && y < 5) {
      // The same fields as the picture draws: a tree in a hedge, and a copse here and there.
      const [a, b] = [(x + Math.sin(z / 97) * 26 + Math.sin(z / 41) * 7) / 58, (z + Math.sin(x / 113) * 34 + Math.sin(x / 47) * 8) / 76];
      if (riverAt(x, z) < 26) continue;
      if ((a - Math.floor(a) < 0.05 || b - Math.floor(b) < 0.04) && chance < 0.8) put("broadleaf", n, x, y - 0.2, z, 5 + size * 5, 0.9, FULL, i);
      continue;
    }
    const share = (y > TREES ? 0 : Math.min(1, (TREES - y) / 34)) * (stand > 0.02 ? 1 : stand > -0.25 ? 0.07 : 0.015) * (inside ? 0.45 : 1);
    if (chance > share || (out < 26 && road.beside[i] !== "wood" && chance > share * 0.25)) continue;
    put(speck(n, 3) > 0.35 ? "conifer" : "pine", n, x, y - 0.3, z, (7 + size * 8) * Math.min(1, 0.55 + (TREES - y) / 60), 0.72, FULL, i);
  }
  return kept.sort((p, q) => p.i - q.i);
}
/** Every plant: { kind, which, x, y, z, tall, dim, near }, in the order of the road, then the ones out in the country. */
/** Nothing tall grows inside the airfield's fence, and nothing on the concrete: a bush or two that nobody's cut, thistles, and a hedge all round the outside. */
function* fieldGrowing(road, land, all) {
  const { inside, gapAt, fence } = fieldMap(road);
  const solid = solidsOn(road);
  const kept = [];
  for (let n = 0; n < all.length; n += 200) {
    yield;
    kept.push(...all.slice(n, n + 200).filter(({ x, z }) => inside(x, z) < -12));
  }
  const put = (kind, which, x, z, tall, dim, near = FULL) => { const { y, i } = land.groundAt(x, z); kept.push({ kind, which, x, y: y - 0.1, z, tall, dim, near, i }); };
  fence.forEach(([ax, az], n) => {
    const [bx, bz] = fence[(n + 1) % fence.length];
    const size = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d < size; d += 1.9) {
      const k = Math.floor(d / 1.9) + n * 400;
      const out = 2.6 + speck(k, 31) * 1.6;
      const at = (off) => [ax + ((bx - ax) * d) / size + ((bz - az) / size) * off, az + ((bz - az) * d) / size - ((bx - ax) / size) * off];
      put("bush", k, ...at(out), 1.5 + speck(k, 32) * 1.1, 0.8);
      if (speck(k, 33) > 0.9) put("broadleaf", k, ...at(out + 3), 6 + speck(k, 34) * 5, 0.85);
    }
  });
  const random = seeded(29);
  const [left, right, near, far] = [Math.min(...fence.map(([x]) => x)), Math.max(...fence.map(([x]) => x)), Math.min(...fence.map(([, z]) => z)), Math.max(...fence.map(([, z]) => z))];
  for (let n = 0; n < 5200; n += 1) {
    if (n % 50 === 0) yield;
    const [x, z] = [left + random() * (right - left), near + random() * (far - near)];
    const [a, b] = [random(), random()];
    if (inside(x, z) < 3 || gapAt(x, z) < 1.2 || land.groundAt(x, z).out < 1 || solid.near(x, z).some((one) => Math.hypot(one.x - x, one.z - z) < (one.r ?? Math.hypot(one.long, one.wide)) + 0.5)) continue;
    if (a > 0.985) put("bush", n, x, z, 1 + b * 0.5, 0.85); else put(a > 0.55 ? "flowers" : "fern", n, x, z, 0.5 + b * 0.45, 0.95, CLOSE);
  }
  return kept.sort((p, q) => p.i - q.i);
}
export function growingOn(road) {
  const steps = growingSteps(road);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
/** The same a little at a time, for something else to be got on with between. */
export function* growingSteps(road) {
  const land = landOf(road);
  const forest = hasWoods(road); // where the trees, and what's under them, are another matter
  const all = [];
  // On a road somebody's made, nothing tall grows between the road and what they've put there.
  const shown = road.made ? Object.entries(road.landmarks).flatMap(([i, list]) => list.filter(({ kind }) => kind !== "crossing" && kind !== "lake").map(({ kind, out }) => [Number(i), spreadOut(out), (TAKES[kind] ?? 2) + 1])) : [];
  const inTheWay = (at, across, tall) => tall > 0.9 && shown.some(([i, out, wide]) => {
    if (out * across <= 0) return false;
    const [off, short] = [Math.abs(((at - i + road.count * 1.5) % road.count) - road.count / 2) * SEG, Math.abs(out) - Math.abs(across)];
    return short > -wide && off < wide + Math.max(0, short) * 0.7;
  });
  const put = (kind, which, i, m, up, tall, dim, on = 0) => {
    if (road.made && ((tall > 2.9 && road.near && road.near[m > 0 ? 1 : 0][i] < 26) || land.made?.overhead((land.map.x[i]), land.map.z[i], 2))) return;
    if (forest && ((tall > 3 && (!road.made || road.beside[i] === "wood")) || (road.beside[i] === "wood" && (kind === "bush" || kind === "fern") && up === null))) return;
    const across = spreadOut(m);
    if (kind !== "deer" && kind !== "sheep" && inTheWay(i + on, across, tall)) return;
    const { x, y, z } = land.placeAt((i + on) * SEG, across);
    const beyond = Math.abs(across) - land.edgeOf(across > 0 ? 1 : 0, i);
    // Inside a tight bend, what's far enough from this part of the road could be standing on the next.
    if (beyond > 1 && road.made && land.made?.overhead(x, z)) return;
    if (kind === "sheep" && road.made && [[2, 0], [0, 2]].some(([dx, dz]) => Math.abs(land.groundAt(x + dx, z + dz).y - land.groundAt(x - dx, z - dz).y) > 2)) return; // not on the side of a cliff
    if (beyond > 1 && land.groundAt(x, z).out < Math.min(beyond * 0.7, tall > 4 ? 2.4 : 0.8)) return;
    all.push({ kind, which, x, y: up === null ? (beyond > 0.3 ? land.groundAt(x, z).y : y) - 0.12 : y + up, z, tall, dim, near: tall < 1.6 ? CLOSE : FULL, i });
  };
  // Nothing grows through a house, or in front of what's worth seeing.
  const taken = Object.entries(road.landmarks).flatMap(([i, list]) => list.filter(({ kind }) => BUILT[kind]).map(({ kind, out }) => {
    const { x, z } = land.placeAt(i * SEG, spreadOut(out) + Math.sign(out) * 5);
    return [x, z, BUILT[kind]];
  }));
  const standsBy = (i, side) => [0, 1, 2, 3, 4].some((on) => road.landmarks[i + on]?.some(({ out }) => Math.sign(out) === side));
  for (let i = 0; i < road.count; i += 1) for (const side of [-1, 1]) {
    if (side < 0 && i % 8 === 0) yield;
    const kind = road.beside[i];
    const which = side > 0 ? 1 : 0;
    const chance = speck(i, side + 5);
    const edge = 6.9 + (road.wide?.[which][i] ?? 0);
    const down = road.land[which][i];
    const bank = Math.max(0, down) * BANK;
    const held = bank > 0.8 && !land.turf?.[i] && !land.craggy?.[i];
    if (kind === "houses") {
      const bay = (i + (side > 0 ? 7 : 3)) % 9;
      if (bay === 5) put("broadleaf", i, i, side * (edge + 5 + chance * 3), null, 6 + chance * 3, 0.8);
      if (bay >= 3) put("bush", i, i, side * (edge + 1.6), null, 1.2 + chance * 0.5, 0.8);
      continue;
    }
    if (kind === "bridge") continue;
    if (pavedAt(road, i)) {
      // Only the trees in the square, and in the yard at the station.
      const line = lineAt(road, which, i);
      const clear = [-2, -1, 0, 1, 2].some((near) => road.landmarks[i + near]?.some((one) => one.kind === "fountain")) || placedBy(road, which, i, 4);
      if (line > 20 && !clear) { if (i % 5 === 1) put("broadleaf", i, i, side * 20, 0, 6.5, 0.95); else if (i % 5 === 3) put("broadleaf", i, i, side * 10.6, 0, 5.6, 0.95); }
      else if (line > 12 && line < 20 && i % 6 === 2) put("broadleaf", i, i, side * 10.4, 0, 5.4, 0.95);
      continue;
    }
    if (road.sea[which][i]) {
      // Over the edge there's only what can stand the wind, and never so tall that it hides the sea.
      if (land.shore.wall[i] > 0.5) continue;
      for (const k of [0, 1, 2]) if (speck(i * 3 + k, side + 61) > 0.3) put(speck(i + k, side + 62) > 0.3 ? "grass" : "fern", i * 3 + k, i, side * (edge + 0.5 + k * 0.9 + chance * 0.6), null, 0.4 + speck(i, k + 63) * 0.45, 0.85, speck(i + k, 24));
      if (speck(i, side + 51) > 0.5) put(speck(i, 52) > 0.82 ? "flowers" : "bush", i + 9, i, side * (edge + 1.5 + chance * 1.6), null, 0.65 + speck(i, 53) * 0.6, 0.75);
      for (const k of [0, 1, 2]) put("grass", i * 3 + k, i, side * (edge - 0.1 - speck(i, k + 82) * 1.1), 0, 0.3 + speck(i * 3 + k, 83) * 0.4, 1, speck(i + k, 85 + side));
      continue;
    }
    const pines = land.shore && !road.made && kind === "wood";
    const wood = kind === "wood";
    const thick = wood ? 0.96 : road.endless ? (road.bare[i] ? 0.01 : 0.055) : road.bare?.[i] ? 0.05 : down < DROP ? 0.16 : kind === "open" ? 0.4 : kind === "wall" ? 0.26 : 0;
    for (let k = wood ? 2 : 0; k >= 0; k -= 1) {
      const pick = i * 3 + k * 7 + (side > 0 ? 1 : 0);
      if (speck(i * 2 + k, side + 9) > thick || standsBy(i, side)) continue;
      const out = edge + (land.turf?.[i] ? 3.4 : 1.9) + bank * 0.3 + k * 4.5 + speck(i, side + k + 12) * (wood ? 2.5 : 9);
      const leafy = !pines && speck(i >> 2, side + 40) > (wood ? 0.45 : 0.3) && down >= DROP;
      if (pines && speck(pick, 14) > 0.2) { put("pine", pick, i, side * out, null, 12 + speck(pick, 2) * 6, k ? 0.66 : 0.85, speck(pick, 14)); continue; }
      put(leafy ? "broadleaf" : "conifer", pick, i, side * out, null, leafy ? 6.5 + speck(pick, 2) * 4 : 7 + speck(pick, 2) * 7, k ? 0.62 : 0.85, speck(pick, 14));
    }
    // The wood goes on, as far back as you can see into it.
    if (wood) for (let k = 0; k < 9; k += 1) {
      const pick = i * 11 + k * 5 + which;
      const leafy = speck(i >> 2, side + 40) > 0.45 !== speck(pick, 15) > 0.8;
      if (pines) { put(speck(pick, 15) > 0.16 ? "pine" : "conifer", pick, i, side * (edge + 13 + k * 8 + speck(pick, 16) * 8), null, 12 + speck(pick, 17) * 7, 0.6, speck(pick, 18)); continue; }
      put(leafy ? "broadleaf" : "conifer", pick, i, side * (edge + 15 + k * 7 + speck(pick, 16) * 7), null, 8 + speck(pick, 17) * 8, 0.56, speck(pick, 18));
    } else if (down > 0.5 && !road.bare?.[i] && speck(i, side + 19) > 0.35) {
      const pick = i * 13 + which;
      put(speck(i >> 3, side) > 0.5 ? "broadleaf" : "conifer", pick, i, side * (edge + 9 + speck(pick, 21) * 44), null, 7 + speck(pick, 22) * 6, 0.7, speck(pick, 23));
    }
    if (bank > 0.8 && kind === "open" && speck(i, 88) > 0.45) put("broadleaf", i, i, side * (edge + 1.4 + chance * 2), null, 6 + chance * 4, 0.95);
    if (bank > 0.8) {
      for (const k of [1, 0]) put(speck(i * 2 + k, side + 54) > 0.86 ? "flowers" : "bush", i * 2 + k, i, side * (edge + (land.turf?.[i] ? 3 : 0.9) + k * 1.7), null, 1.7 + speck(i + k, side + 55) * 1.3, 0.95 - k * 0.25);
    } else if (road.bare?.[i]) {
      for (const k of [6, 5, 4, 3, 2, 1, 0]) if (speck(i * 3 + k, side + 61) > 0.35) put(speck(i + k, side + 62) > 0.45 ? "grass" : speck(i, k) > 0.5 ? "flowers" : "bush", i * 3 + k, i, side * (edge + 1 + k * 3.4 + chance * 2), null, 0.45 + speck(i, k + 63) * 0.45, 0.8, speck(i + k, 24));
    } else if (wood) {
      put("bush", i, i, side * (edge + 0.7), null, 1 + chance * 0.9, 0.85);
      for (let k = 0; k < 2; k += 1) put(speck(i, k + 25) > 0.5 ? "fern" : "bush", i + k, i, side * (edge + 4 + k * 6 + speck(i + k, 26) * 6), null, 0.9 + speck(i + k, 27) * 0.9, 0.6, speck(i + k, 28));
    } else if (kind === "open" && down > DROP && chance > 0.45) put(chance > 0.9 ? "flowers" : "bush", i, i, side * (edge + 1.4 + chance * 3), null, 0.9 + chance, 0.85);
    if (road.endless) for (const k of [0, 1, 2]) put(speck(i + k, side + 91) > 0.9 ? "flowers" : speck(i + k, side + 92) > 0.8 ? "fern" : "grass", i * 3 + k, i, side * (7.2 + speck(i * 3 + k, side + 93) * 13), 0, 0.22 + speck(i * 3 + k, 94) * 0.3, 0.95, speck(i + k, side + 95)); // and here and there in the grass beside it
    if (kind === "wall" && speck(i, side + 31) > 0.84) put("sheep", chance > 0.5 ? 1 : 0, i, side * (edge + 2.5 + chance * 9), null, 1.05, 1);
    if (held) {
      // What hangs over the stone, grows out of its joints and leans out from its foot.
      const lid = bank * cragTop(i * SEG) * 0.82;
      for (let k = 0; k < 5; k += 1) {
        const [on, one] = [(4 - k) / 5, i * 5 + k];
        if (speck(one, 71) > 0.12) put("trail", one, i, side * 6.75, lid - 1.05 - speck(one, 72) * 0.8, 1.7 + speck(one, 73) * 1.1, 1.15, on);
        if (speck(one, 75) > 0.72) put("fern", one + 3, i, side * 6.7, lid * (0.2 + speck(one, 76) * 0.4), 0.7, 1, on);
        if (speck(one, 77) > 0.35) put(speck(one, 79) > 0.5 ? "bush" : "fern", one + 5, i, side * 6.55, -0.1, 0.45 + speck(one, 78) * 0.6, 1, on);
      }
    }
    for (const k of [0, 1, 2]) put(speck(i + k, 81) > 0.8 ? "fern" : "grass", i * 3 + k, i, side * (edge - 0.1 - speck(i, k + 82) * 1.1), 0, 0.3 + speck(i * 3 + k, 83) * 0.5, 1, speck(i + k, 85 + side));
    if (down < DROP && speck(i, 84) > 0.35) put("bush", i + 2, i, side * (6.9 + 1.1), null, 1.5 + chance * 1.2, 0.95);
  }
  for (const [i, list] of Object.entries(road.landmarks)) for (const { kind, out } of list) if (kind === "deer") put("deer", 0, Number(i), out, null, 2.6, 1); else if (road.made && kind === "sheep") put("sheep", Number(i) % 2, Number(i), out, null, 1.05, 1);

  if (land.made) onRock(road, land, (kind, which, x, y, z, tall, dim, near, i) => { if (!land.made.overhead(x, z) && (tall < 4 || land.groundAt(x, z).out > 3)) all.push({ kind: kind === "pine" ? "conifer" : kind, which, x, y, z, tall, dim, near, i }); }, 999);

  // Out in the country: a tree in a hedge here and there, a copse, and more of them where the hill's too steep for fields.
  const random = seeded(83);
  const { map } = land;
  const ends = road.endless ? 0 : 420;
  const [left, right, near, far] = [Math.min(...map.x) - 420, Math.max(...map.x) + 420, Math.min(...map.z) - ends, Math.max(...map.z) + ends];
  const field = (x, z) => {
    const h = Math.imul((x | 0) * 374761393 + (z | 0) * 668265263, 1274126177);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  };
  for (let n = 0; (!forest || road.made) && !land.peak && n < 26_000 && all.length < 24_000; n += 1) {
    if (n % 250 === 0) yield;
    const [x, z] = [left + random() * (right - left), near + random() * (far - near)];
    const [a, b] = [(x + Math.sin(z / 97) * 26 + Math.sin(z / 41) * 7) / 58, (z + Math.sin(x / 113) * 34 + Math.sin(x / 47) * 8) / 76];
    const [m, k] = [Math.floor(a), Math.floor(b)];
    const [copse, hedge, pick] = [field(m, k) > 0.86, a - m < 0.05 || b - k < 0.04, Math.floor(random() * 997)];
    const hill = !copse && !hedge && random() < 0.16;
    if (!copse && !(hedge && random() < 0.8) && !hill) continue;
    const { y, out, shore, i } = land.groundAt(x, z);
    if (road.made && (road.beside[i] === "wood" ? out < 110 : (road.beside[i] === "field" && out < 120) || land.made?.strips.some((one) => Math.hypot(one.x - x, one.z - z) < 190) || land.made?.overhead(x, z) || land.homes.some((home) => Math.hypot(home.x - x, home.z - z) < 15))) continue;
    if (out < 26 || shore < 5 || (land.shore && (shore < 24 || (land.shore.light && Math.hypot(x - land.shore.light.x, z - land.shore.light.z) < 60) || land.homes.some((home) => Math.hypot(home.x - x, home.z - z) < 15))) || (hill && y < 14) || (road.bare?.[i] && out < 90)) continue;
    all.push({ kind: copse && field(m + 5, k) > 0.5 ? "conifer" : "broadleaf", which: pick, x, y: y - 0.2, z, tall: 6 + random() * 6, dim: 0.9, near: FULL, i });
  }
  if (road.endless) return growOn(road, all);
  if (hasField(road)) return yield* fieldGrowing(road, land, all);
  if (land.peak) return yield* peakGrowing(road, land, all.filter(({ x, z, tall }) => tall < 1 || !taken.some(([tx, tz, r]) => Math.hypot(tx - x, tz - z) < r)));
  return all.filter(({ x, z, tall }) => tall < 1 || !taken.some(([tx, tz, r]) => Math.hypot(tx - x, tz - z) < r)).sort((p, q) => p.i - q.i);
}
