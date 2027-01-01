// The airfield, put into the place: its concrete, its grass, what stands on it and what moves. See night-drive-around. No React.
import * as T from "three";
import { calledBy, fieldStands, glyphs, GLYPH_TALL, GLYPH_WIDE, LETTERS, looseOn, movedNow, runnerNow } from "./night-drive-field-things.js";
import { ACROSS, GRASS, SHAFT } from "./night-drive-field-grass.js";
import { fieldMap } from "./night-drive-field.js";

const CELL = 5; // metres to a dot, in the map of how high the ground is
export async function createField({ road, land, u, add, dress, keep, plain, solid, shapeOf, manyOf, looks, breathe, wires, studs }) {
  const map = fieldMap(road);
  const made = fieldStands(road);
  await breathe();
  u.paved.value = map.slabs.length;
  map.slabs.forEach(({ x, z, sin, cos, long, wide, round }, n) => { u.slabAt.value[n].set(x, z, sin, cos); u.slabIs.value[n].set(long, wide, round, 0); });
  map.runways.forEach(({ h }, n) => { const [near, far] = calledBy(h); u.calledAs.value[n].set(...[...near, ...far].map(Number)); });
  u.glyphs.value = keep(plain(glyphs(), LETTERS.length * GLYPH_WIDE, GLYPH_TALL, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, unpackAlignment: 1 }));

  // How high the ground is, and how far it is from the road, for the grass to stand on.
  const [left, right, near, far] = [0, 1].flatMap((axis) => [Math.min(...map.fence.map((p) => p[axis])) - 20, Math.max(...map.fence.map((p) => p[axis])) + 20]);
  const [wide, deep] = [Math.ceil((right - left) / CELL), Math.ceil((far - near) / CELL)];
  const lies = new Uint16Array(wide * deep * 2);
  const { x: xs, z: zs } = land.map;
  for (let b = 0; b < deep; b += 1) {
    if (b % 5 === 4) await breathe();
    for (let a = 0; a < wide; a += 1) {
      const [x, z] = [left + (a + 0.5) * CELL, near + (b + 0.5) * CELL];
      const { y, i } = land.groundAt(x, z);
      let least = Infinity;
      for (const k of [i - 1, i]) {
        const [m, n] = [land.round(k), land.round(k + 1)];
        const [dx, dz] = [xs[n] - xs[m], zs[n] - zs[m]];
        const t = Math.max(0, Math.min(1, ((x - xs[m]) * dx + (z - zs[m]) * dz) / (dx * dx + dz * dz)));
        least = Math.min(least, Math.hypot(x - xs[m] - dx * t, z - zs[m] - dz * t));
      }
      lies[(b * wide + a) * 2] = T.DataUtils.toHalfFloat(y);
      lies[(b * wide + a) * 2 + 1] = T.DataUtils.toHalfFloat(Math.min(99, least));
    }
  }
  const own = {
    lies: { value: keep(Object.assign(new T.DataTexture(lies, wide, deep, T.RGFormat, T.HalfFloatType), { minFilter: T.LinearFilter, magFilter: T.LinearFilter, needsUpdate: true })) },
    liesAt: { value: new T.Vector4(left, near, wide * CELL, deep * CELL) }, shaft: { value: new T.Vector3() }, aim: { value: new T.Vector3(0, 1, 0) },
  };
  const spots = [];
  const half = ACROSS / 2;
  for (let a = -half; a < half; a += 1) for (let b = -half; b < half; b += 1) if (Math.hypot(a, b) < half) spots.push(a, b);
  const uniforms = { ...u, ...own };
  add(manyOf([-0.5, 0, 0.5, 0, 0.5, 1, -0.5, 1], { spot: [spots, 2] }), dress(GRASS, { uniforms }), 0);

  await breathe();
  add(solid(made.pile), looks.made);
  const drums = add(solid(looseOn(made.loose, [])), looks.made);
  let fallen = "";
  const movers = made.movers.map(({ pile, ...at }) => ({ ...at, mesh: add(solid(pile), looks.made), from: { place: Float32Array.from(pile.place), normal: Float32Array.from(pile.normal) } }));
  wires.geometry.dispose();
  wires.geometry = shapeOf({ place: [made.wires, 3] });
  const eyes = studs.geometry.getAttribute("root");
  studs.geometry.dispose();
  studs.geometry = shapeOf({ root: [[...eyes.array, ...made.eyes.flatMap((at) => [...at, 10])], 4] });
  studs.geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);

  const { runners } = made;
  const running = add(manyOf([-1, -1, 1, -1, 1, 1, -1, 1], { root: [runners.flatMap(({ at, size }) => [...at, size]), 4], sort: [runners.flatMap(() => [0.5, 150]), 2] }), looks.glow, 6);
  const beam = runners.find(({ kind }) => kind === "beam");
  let shaft = null;
  if (beam) {
    own.shaft.value.set(...beam.at);
    const steps = 24;
    const corner = Array.from({ length: steps + 1 }, (_, n) => [-1, n / steps, 0, n / steps, 1, n / steps]).flat();
    const index = Array.from({ length: steps }, (_, n) => [0, 1].flatMap((k) => { const a = n * 3 + k; return [a, a + 1, a + 4, a, a + 4, a + 3]; })).flat();
    shaft = add(shapeOf({ corner: [corner, 2] }, index), dress(SHAFT, { uniforms, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }), 6);
  }

  /** As it all is at this moment. */
  function now({ tick, down, x, z }) {
    const gone = down.filter((id) => id >= 20_000).join();
    if (gone !== fallen) {
      fallen = gone;
      drums.geometry.dispose();
      drums.geometry = solid(looseOn(made.loose, down));
    }
    const [root, sort] = [running.geometry.getAttribute("root"), running.geometry.getAttribute("sort")];
    runners.forEach((one, n) => { const [much, size] = runnerNow(one, tick, [x - one.at[0], z - one.at[2]]); sort.array[n * 2] = much; root.array[n * 4 + 3] = size; });
    root.needsUpdate = sort.needsUpdate = true;
    if (shaft) own.aim.value.set(Math.sin(tick * 0.004) * 0.42, 1, Math.cos(tick * 0.0027) * 0.34).normalize();
    for (const one of movers) {
      const { mesh, from, x: mx, y: my, z: mz } = one;
      mesh.visible = Math.hypot(mx - x, mz - z) < 700;
      if (!mesh.visible) continue;
      const turn = movedNow(one, tick);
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
  return { lights: made.lights, glows: made.pile.glows, now };
}
