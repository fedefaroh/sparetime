import assert from "node:assert/strict";
import { test } from "node:test";
import { at, get, litAt, placeOf, ready, squareAt } from "../src/lib/plot-beyond.js";
import { MAST, TOWN, built, country, lie, road, trees } from "../src/lib/plot-country.js";
import { GATE, H, LAST, LEVEL, M, boxesOf, matOf } from "../src/lib/plot-land.js";
import { MAP, SCALES, bearings, mapOf, marksOf } from "../src/lib/plot-map.js";
import { meshOf } from "../src/lib/plot-mesh.js";
import { hold, newPlot, savedPlot, step, topOf, undo } from "../src/lib/plot-rules.js";
import { parsePlot, plotText } from "../src/lib/plot-saved.js";

const run = (w, seconds, doing = {}, once = {}) => {
  const heard = [];
  for (let i = 0; i < seconds * 60; i += 1) {
    step(w, { mx: 0, my: 0, dyaw: 0, dpitch: 0, ...doing, ...(i ? {} : once) }, 1 / 60);
    heard.push(...w.events.splice(0));
  }
  return heard;
};
const KEY = { quiet: "plot", survive: "survive", create: "create" };
const again = (w) => newPlot(parsePlot(plotText({ speed: 1, plot: null, [KEY[w.mode]]: savedPlot(w) }))[KEY[w.mode]], 1, w.mode);
const put = (w, x, z) => Object.assign(w, { x: x + 0.5, y: topOf(w, x, z), z: z + 0.5, vx: 0, vy: 0, vz: 0 });

test("nothing stops you flying out over the hills, whichever way you go, or up", () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.7]) {
    const w = newPlot(undefined, 1, "create");
    Object.assign(w, { fly: true, y: 125, yaw, pitch: 0 });
    const from = [w.x, w.z];
    run(w, 40, { my: 1, run: true });
    assert.ok(Math.hypot(w.x - from[0], w.z - from[1]) > 560, `${yaw}`);
    run(w, 5, { up: true });
    assert.ok(w.y > 150);
    w.y = topOf(w, Math.floor(w.x), Math.floor(w.z)) + 2;
    run(w, 3, { down: true });
    assert.ok(boxesOf(get(w, Math.floor(w.x), Math.floor(w.y - 0.1), Math.floor(w.z))).length, "there's ground to come down on");
  }
});

test("you can walk out of the gate and down the road in every way of playing", () => {
  for (const mode of ["quiet", "survive", "create"]) {
    const w = newPlot(undefined, 1, mode);
    if (mode === "survive") w.hard = 0;
    w.yaw = Math.PI;
    run(w, 12, { my: 1, hop: true });
    assert.ok(w.z > LAST + 20, `${mode} got to ${w.z}`);
  }
  // And there are ways through what's left of the wall on every side.
  const w = newPlot();
  const open = (x, z, a, b) => { const y = Math.max(topOf(w, x - a, z - b), topOf(w, x + a, z + b)); return topOf(w, x, z) <= y + 1; };
  for (const [side, a, b] of [[(i) => [23, i], 1, 0], [(i) => [104, i], 1, 0], [(i) => [i, 23], 0, 1], [(i) => [i, 104], 0, 1]]) {
    let ways = 0;
    for (let i = 26; i < 102; i += 1) if (open(...side(i), a, b)) ways += 1;
    assert.ok(ways > 25, `${ways}`);
  }
});

test("you can dig and build out there, take it back, and it's all still there next time", () => {
  for (const mode of ["quiet", "survive", "create"]) {
    const w = newPlot(undefined, 3, mode);
    w.hard = 0;
    put(w, -300, -40);
    assert.ok(lie(-300, -40) > LEVEL + 1);
    w.pitch = -1.2;
    run(w, mode === "survive" ? 6 : 1.5, { dig: 1 });
    assert.ok(w.count.dug > 0, mode);
    if (mode === "create") {
      const { dug } = w.count;
      for (let i = 0; i < dug; i += 1) undo(w);
      assert.equal(savedPlot(w).beyond, undefined, "all put back");
      hold(w, "walling");
      run(w, 0.4);
      run(w, 0.1, { lay: 1 }, { laid: true });
      assert.ok(w.count.laid > 0);
    }
    const kept = savedPlot(w), next = again(w);
    assert.ok(kept.beyond.length > 0 && kept.cells.length === 0, mode);
    assert.ok(Math.hypot(next.x - w.x, next.z - w.z) < 0.02, "and you're where you were");
    for (const [key, cells] of kept.beyond) assert.ok(key > 0 && cells.length > 0);
    assert.deepEqual(savedPlot(next).beyond, kept.beyond, "before it's been near them");
    for (let x = -306; x < -294; x += 1) for (let z = -46; z < -34; z += 1) for (let y = 10; y < 40; y += 1) assert.equal(get(next, x, y, z), get(w, x, y, z));
    assert.deepEqual(savedPlot(next).beyond, kept.beyond, "and after");
  }
});

test("a cell's number says where it is, in the field and out of it", () => {
  for (const place of [[0, 0, 0], [127, 127, 127], [-1, 5, 0], [128, 0, 40], [-31999, 90, 31999], [500, 127, -800]]) assert.deepEqual(placeOf(at(...place)), place);
});

test("the country's the same however you come to it, and joins on to the field", () => {
  const one = country(-3, 9, 5), two = country(-3, 9, 5);
  assert.deepEqual(one.cells, two.cells);
  for (const mode of ["quiet", "create"]) {
    const w = newPlot(undefined, 5, mode);
    for (let i = 4; i < 124; i += 1) for (const [a, b] of [[[-1, i], [0, i]], [[128, i], [127, i]], [[i, -1], [i, 0]], [[i, 128], [i, 127]]]) {
      const ground = ([x, z]) => { for (let y = H - 1; y > 0; y -= 1) if ([M.turf, M.stone, M.earth, M.sand, M.gravel, M.clay].includes(matOf(get(w, x, y, z)))) return y; return 0; };
      assert.ok(Math.abs(ground(a) - ground(b)) < (mode === "quiet" ? 4 : 6), `${a} ${b}`);
    }
  }
  // Light comes out the same whichever square's lit first.
  const [w, v] = [newPlot(undefined, 5, "create"), newPlot(undefined, 5, "create")], all = [[-3, 4], [-2, 4], [-3, 5], [-2, 5]];
  for (const [a, b] of all) ready(w, a, b, () => true);
  for (const [a, b] of [...all].reverse()) ready(v, a, b, () => true);
  for (const [a, b] of all) { assert.deepEqual(squareAt(w, a, b).sky, squareAt(v, a, b).sky); assert.deepEqual(squareAt(w, a, b).lamp, squareAt(v, a, b).lamp); }
  assert.ok(meshOf(w, -3, 4).solid.ix.length > 0);
});

test("what can be seen from the hill is there when you get to it: the road, the town, the farms, the woods and the mast", () => {
  const w = newPlot(undefined, 1, "survive");
  assert.ok(road(GATE + 0.5, 106) < 2 && road(TOWN[0], 298) < 3);
  const near = built(TOWN[0] - 80, TOWN[1] - 60, TOWN[0] + 80, TOWN[1] + 60), farms = built(-500, -500, 600, 600).filter(({ kind }) => kind === "farm");
  assert.ok(near.length > 20 && farms.length > 15);
  for (const b of [...near.filter(({ kind }) => kind === "house").slice(0, 5), ...farms.slice(0, 5)]) {
    let doors = 0, lamps = 0, ladders = 0;
    for (let x = b.x - 1; x <= b.x + b.wide; x += 1) for (let z = b.z - 1; z <= b.z + b.deep; z += 1) for (let y = b.y; y < b.y + 14; y += 1) { const m = matOf(get(w, x, y, z)); doors += m === M.door; lamps += m === M.lamp; ladders += m === M.ladder; }
    assert.ok(doors === 2 && lamps >= b.floors && (b.floors === 1 || ladders > 3), `${b.kind} ${doors} ${lamps}`);
  }
  for (const { x, y, z, tall } of trees(-200, -100, -120, -20).slice(0, 6)) assert.equal(matOf(get(w, x, y + tall - 1, z)), M.log);
  // Up the mast by its ladder, all the way.
  Object.assign(w, { x: MAST[0] + 0.5, z: MAST[1] + 1.5, y: topOf(w, MAST[0], MAST[1] + 2) - 1, yaw: 0, pitch: 0 });
  w.hard = 0;
  w.y = lie(...MAST) + 1.2;
  run(w, 34, { my: 1, up: true });
  assert.ok(w.y > lie(...MAST) + 70, `${w.y}`);
  assert.ok(Object.keys(w.chests).length > 4, "there's something in some of them");
});

test("the road's dry, and never too steep to walk, all the way from the gate to the town", () => {
  const w = newPlot();
  let [x, y] = [GATE, topOf(w, GATE, 106)], paces = 0;
  for (let z = 106; z < 296; z += 1) {
    const across = Array.from({ length: 41 }, (_, i) => x - 20 + i).filter((a) => a <= x + 1).sort((a, b) => road(a + 0.5, z + 0.5) - road(b + 0.5, z + 0.5));
    const to = across[0], dir = Math.sign(to - x) || 1;
    for (let a = x; a !== to + dir; a += dir) { // along to it, and then on
      const here = topOf(w, a, z);
      assert.notEqual(matOf(get(w, a, here, z)), M.water, `wet at ${a}, ${z}`);
      assert.ok(Math.abs(here - y) <= 1.01, `a step of ${here - y} at ${a}, ${z}`);
      y = here;
      paces += 1;
    }
    x = to;
  }
  assert.ok(paces > 250 && Math.abs(x - TOWN[0]) < 12, `${x}`);
});

test("a lamp out there lights what's round it, and the map and the compass know where you are", () => {
  const w = newPlot(undefined, 1, "create");
  put(w, -300, -40);
  const { x, z } = w;
  ready(w, -300 >> 4, -40 >> 4, () => true);
  w.pitch = -1.1;
  hold(w, "lamp");
  run(w, 0.2);
  run(w, 0.1, { lay: 1 }, { laid: true });
  assert.ok(litAt(w, "lamp", Math.floor(x), Math.floor(w.y) + 1, Math.floor(z)) > 9);
  for (const { step: far } of SCALES) assert.equal(mapOf(w, far).length, MAP * MAP);
  assert.deepEqual(marksOf(w).at(-1).what, "you");
  assert.ok(bearings(w).marks.some(({ what }) => what === "cottage"));
  assert.ok(!bearings(newPlot()).marks.length);
});

test("damaged country is noticed, and doesn't take the other plots with it", () => {
  const good = { cells: "", seed: 1, day: 0 };
  for (const bad of [{ x: "1:2" }, { 5: "?" }, { 5: "zzzz:1" }, { 5: 7 }]) {
    const read = parsePlot(JSON.stringify({ version: 1, speed: 1, plot: good, create: { ...good, beyond: bad } }));
    assert.ok(read.broken && read.plot && !read.create, JSON.stringify(bad));
  }
});
