// A road from the Road Maker, put into the place: its rivers, its rock, whatever's been stood beside it, and any runway that goes
// across it. The rest is drawn as it is on every road. See night-drive-around. No React.
import * as T from "three";
import { movedNow, runnerNow } from "./night-drive-field-things.js";
import { rocksOn } from "./night-drive-around-peak.js";
import { madeStands } from "./night-drive-made-things.js";

const LAID = ["tar", "cobbles", "gravel", "dirt"];
const GROUNDS = ["runway", "taxiway", "grass", "tower", "hangars", "barrels"];
/** What the road's laid with, and which part of the airfield it's in, as one number for what draws it. */
export function groundCode(road, i) {
  const metres = i * 4;
  const part = road.beside[i] === "field" ? road.plots?.find(({ from, to }) => metres >= from && metres < to)?.ground ?? "grass" : null;
  return LAID.indexOf(road.laid?.[i] ?? "tar") + (part ? GROUNDS.indexOf(part) + 1 : 0) * 10;
}

export async function createMade({ road, land, u, add, dress, solid, shapeOf, manyOf, bounded, looks, breathe, wires, studs }) {
  const { made } = land;
  // The rivers, each lying as high as its own valley.
  for (const { points } of made.waters) {
    const [place, index] = [[], []];
    points.forEach(([x, z, y, half], n) => {
      const [[ax, az], [bx, bz]] = [points[Math.max(0, n - 1)], points[Math.min(points.length - 1, n + 1)]];
      const size = Math.hypot(bx - ax, bz - az) || 1;
      const [sx, sz] = [((bz - az) / size) * (half + 4), (-(bx - ax) / size) * (half + 4)]; // a little way into the bank, which hides the edge of it
      place.push(x - sx, y, z - sz, x + sx, y, z + sz);
      if (n) index.push(n * 2 - 2, n * 2 - 1, n * 2 + 1, n * 2 - 2, n * 2 + 1, n * 2);
    });
    if (index.length) add(bounded(shapeOf({ place: [place, 3], wild: [Array(place.length / 3).fill(0), 1], normal: [place.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3] }, index), place), looks.river, 2, true);
  }
  // Runways across it, laid over the grass as far as they go.
  for (const { metres, reach } of made.strips) for (const side of [-1, 1]) {
    const far = reach[side > 0 ? 1 : 0];
    const { x, y, z, sin, cos } = land.placeAt(metres);
    const from = land.edgeOf(side > 0 ? 1 : 0, land.round(Math.floor(metres / 4))) + 0.5;
    if (far < from + 8) continue;
    const row = { place: [], spotM: [], kinds: [], bays: [], index: [] };
    const many = Math.ceil((far - from) / 6);
    for (let n = 0; n <= many; n += 1) for (let k = 0; k <= 6; k += 1) {
      const [out, on] = [side * (from + ((far - from) * n) / many), -made.runway + (made.runway * k) / 3];
      const [px, pz] = [x + cos * out + sin * on, z - sin * out + cos * on];
      row.place.push(px, Math.max(land.groundAt(px, pz).y, y - 0.06) + 0.05, pz);
      row.spotM.push(out + 2000, on + 60); // well off to the side, so that none of it's taken for the road itself
      row.kinds.push(0, 0, 0, 70);
      row.bays.push(0, 0, 1, 1);
      if (n && k) { const a = n * 7 + k; row.index.push(a - 8, a - 7, a, a - 8, a, a - 1); }
    }
    add(bounded(shapeOf({ place: [row.place, 3], spotM: [row.spotM, 2], kinds: [row.kinds, 4], bays: [row.bays, 4] }, row.index), row.place), looks.road, 1, true);
  }
  await breathe();
  await rocksOn({ road, land, add, dress, shapeOf, manyOf, bounded, looks, breathe });

  const stands = madeStands(road);
  await breathe();
  add(solid(stands.pile), looks.made);
  const had = wires.geometry.getAttribute("place").array;
  wires.geometry.dispose();
  wires.geometry = shapeOf({ place: [Float32Array.from([...had, ...stands.wires]), 3] });
  const eyes = studs.geometry.getAttribute("root").array;
  studs.geometry.dispose();
  studs.geometry = shapeOf({ root: [[...eyes, ...stands.eyes.flatMap((at) => [...at, 10])], 4] });
  studs.geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);

  const { runners } = stands;
  const running = runners.length ? add(manyOf([-1, -1, 1, -1, 1, 1, -1, 1], { root: [runners.flatMap(({ at, size }) => [...at, size]), 4], sort: [runners.flatMap(() => [0.5, 150]), 2] }), looks.glow, 6) : null;
  const movers = stands.movers.map(({ pile, ...at }) => ({ ...at, mesh: add(solid(pile), looks.made), from: { place: Float32Array.from(pile.place), normal: Float32Array.from(pile.normal) } }));

  /** As it all is at this moment. */
  function now({ tick, still, unlit, x, z }) {
    if (running) {
      const [root, sort] = [running.geometry.getAttribute("root"), running.geometry.getAttribute("sort")];
      runners.forEach((one, n) => {
        const beat = tick % 110;
        const [much, size] = one.kind === "red" ? [unlit ? 0 : still ? 0.9 : Math.max(0.07, Math.min(0.9, beat / 12, (72 - beat) / 20)), one.size] : runnerNow(one, still ? 0 : tick, [x - one.at[0], z - one.at[2]]);
        sort.array[n * 2] = much;
        root.array[n * 4 + 3] = size;
      });
      root.needsUpdate = sort.needsUpdate = true;
    }
    for (const one of movers) {
      const { mesh, from, x: mx, y: my, z: mz } = one;
      mesh.visible = Math.hypot(mx - x, mz - z) < 500;
      if (!mesh.visible) continue;
      const turn = one.kind === "cups" ? tick * 0.075 : movedNow(one, tick);
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      const [place, normal] = [mesh.geometry.getAttribute("place"), mesh.geometry.getAttribute("normal")];
      for (const [to, list, moved] of [[place, from.place, 1], [normal, from.normal, 0]]) for (let n = 0; n < list.length; n += 3) {
        to.array[n] = list[n] * c + list[n + 2] * s + mx * moved;
        to.array[n + 1] = list[n + 1] + my * moved;
        to.array[n + 2] = -list[n] * s + list[n + 2] * c + mz * moved;
      }
      place.needsUpdate = normal.needsUpdate = true;
    }
  }
  return { lights: stands.lights, glows: stands.pile.glows, now };
}
