import assert from "node:assert/strict";
import test from "node:test";
import { CAR_LIST, createDrive, speedOf, step } from "../src/lib/night-drive.js";
import { turnRound } from "../src/lib/night-drive-back.js";
import { landOf } from "../src/lib/night-drive-land.js";
import { ROADS, SEG, edgeAt, findRoad } from "../src/lib/night-drive-roads.js";
import { worldOf } from "../src/lib/night-drive-sky.js";
import { KINDS, LEAF_SIZE, shapesOf, sprays } from "../src/lib/night-drive-trees.js";
import { GIRTH, MANY, deepAt, hasWoods, meetsTree, woodsOf } from "../src/lib/night-drive-woods.js";

const road = findRoad("forest");
const land = landOf(road);
const { trees, under, sights } = woodsOf(road);
const chance = (seed) => { let n = seed * 7919 + 1; return () => (n = (n * 48271) % 2147483647) / 2147483647; };

test("of the valley's roads only the forest is a wood you can drive into, and a made one is where it's been given trees", () => {
  assert.deepEqual(ROADS.filter(hasWoods).map(({ id }) => id), ["forest"]);
  assert.ok(hasWoods(findRoad("forest-back")) && !hasWoods({ made: true, id: "forest", beside: ["open"] }) && hasWoods({ made: true, id: "made-1", beside: ["wood"] }));
  for (const { id } of ROADS) if (id !== "forest") assert.equal(deepAt(findRoad(id), 300, 12), 0);
});

test("it's a whole forest, of six kinds of tree, the same every night and both ways", () => {
  assert.ok(trees.length > 12_000 && under.length > 6000);
  assert.deepEqual([...new Set(trees.map(({ kind }) => kind))].sort(), ["beech", "birch", "dead", "fir", "oak", "pine"]);
  assert.equal(woodsOf(turnRound(road)).trees, trees);
  for (const { x, y, z, size, turn, r } of trees) assert.ok([x, y, z, size, turn].every(Number.isFinite) && r > 0.1);
});

test("nothing stands in the road, in a lay-by, in the stream or through what's worth seeing", () => {
  for (const { x, z, r } of trees) {
    const { out, shore } = land.groundAt(x, z);
    assert.ok(out - r > 1 && shore > 2);
  }
  for (const { kind, x, z, clear } of sights) if (kind !== "hollow") for (const one of trees) assert.ok(Math.hypot(one.x - x, one.z - z) >= clear, kind);
});

test("each part of it has its own trees", () => {
  const most = (wood) => {
    const count = {};
    for (const { kind, i, x, z } of trees) if (road.woods[i] === wood && road.beside[i] === "wood" && land.groundAt(x, z).out < 30) count[kind] = (count[kind] ?? 0) + 1;
    return Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
  };
  assert.deepEqual(["birch", "pines", "oaks"].map(most), ["birch", "pine", "oak"]);
});

test("the trunk you see is as thick as the one you hit, and every shape stands up", () => {
  const shapes = shapesOf();
  assert.equal(shapes.length, KINDS.length * MANY);
  shapes.forEach(({ place, normal, lay, sort, index, tall }, n) => {
    const kind = KINDS[Math.floor(n / MANY)];
    assert.ok([place, normal, lay, sort].every((list) => list.every(Number.isFinite)) && index.every((at) => at < place.length / 3), kind);
    if (!GIRTH[kind]) return assert.ok(tall > 0.3 && tall < 3.5, kind);
    assert.ok(tall > 8 && tall < 26, kind);
    // At the height of a bumper.
    const ring = [];
    for (let at = 0; at < place.length; at += 3) if (Math.abs(place[at + 1] - 0.45) < 0.03 && sort[at] < 10) ring.push(Math.hypot(place[at], place[at + 2]));
    const wide = ring.reduce((sum, r) => sum + r, 0) / ring.length;
    assert.ok(Math.abs(wide - GIRTH[kind]) < 0.13, `${kind} ${wide}`);
  });
});

test("there are leaves to put on them", () => {
  const { data, size, layers } = sprays();
  assert.equal(size, LEAF_SIZE);
  for (let layer = 0; layer < layers; layer += 1) {
    let there = 0;
    for (let n = 0; n < size * size; n += 1) there += data[(layer * size * size + n) * 2 + 1] > 0 ? 1 : 0;
    assert.ok(there > size * size * 0.08 && there < size * size * 0.9, `${layer}`);
  }
});

test("you can go in among the trees, and there are trees where it stops you", () => {
  let [deep, closed] = [0, 0];
  for (let i = 0; i < road.count; i += 1) for (const side of [-1, 1]) {
    const more = deepAt(road, i * SEG, side);
    assert.ok(more >= 0 && more <= 6.5);
    assert.ok(Math.abs(deepAt(findRoad("forest-back"), road.length - i * SEG, -side) - more) < 1e-4);
    if (more < 5) continue;
    deep += 1;
    const { x, z } = land.placeAt(i * SEG, side * (edgeAt(road, i * SEG, side) + more + 1));
    if (trees.some((one) => Math.hypot(one.x - x, one.z - z) < 3.2)) closed += 1;
  }
  assert.ok(deep > road.count * 0.5 && closed > deep * 0.97, `${closed} of ${deep}`);
});

test("a trunk stops you dead square on, and turns you when it only catches a corner", () => {
  // One with a clear run up to it.
  const spot = ({ x, z }) => {
    const { i } = land.groundAt(x, z);
    let near = { gap: 99 };
    for (let metres = i * SEG - 5; metres < i * SEG + 9; metres += 0.1) for (const side of [-1, 1]) for (let out = 8; out < 15; out += 0.1) {
      const p = land.placeAt(metres, side * out);
      const gap = Math.hypot(p.x - x, p.z - z);
      if (gap < near.gap) near = { gap, metres, across: side * out };
    }
    return near;
  };
  const clear = (one, at) => [3, 4, 5, 6, 7, 8].every((back) => {
    const p = land.placeAt(at.metres - back, at.across);
    return trees.every((other) => other === one || Math.hypot(other.x - p.x, other.z - p.z) > 2.6);
  });
  const at = trees.filter(({ x, z, kind }) => kind === "pine" && land.groundAt(x, z).out < 4.5 && Math.abs(road.bend[land.groundAt(x, z).i]) < 0.006)
    .map((one) => [one, spot(one)]).find(([one, near]) => near.gap < 0.2 && clear(one, near))[1];
  const hit = (aside) => {
    const drive = Object.assign(createDrive("forest", "wren", at.metres - 4, worldOf()), { moved: true, ahead: 12, across: at.across - aside });
    let knock = 0;
    for (let n = 0; n < 40; n += 1) { step(drive, { steer: 0, gas: 0, brake: 0, hand: false }); knock = Math.max(knock, drive.knock); }
    return { drive, knock };
  };
  const [square, left, right] = [hit(0), hit(-0.5), hit(0.5)];
  assert.ok(square.knock > 8 && square.drive.ahead < 2 && square.drive.at < at.metres - 1.8);
  assert.ok(left.knock > 3 && right.knock > 3 && left.drive.facing < square.drive.facing - 0.05 && right.drive.facing > square.drive.facing + 0.05, `${left.drive.facing} ${square.drive.facing} ${right.drive.facing}`);
});

test("drive anywhere you like: never through a tree, never beyond them, and never stuck", () => {
  for (const id of ["forest", "forest-back"]) for (let n = 0; n < 12; n += 1) {
    const drive = Object.assign(createDrive(id, CAR_LIST[n % 6].id, n * 210, worldOf(["clear", "rain", "snow"][n % 3])), { moved: true, ahead: 12 });
    const roll = chance(n + 3);
    let [steer, still, backing, longest, through] = [0, 0, 0, 0, 0];
    for (let i = 0; i < 2400; i += 1) {
      if (i % 45 === 0) steer = Math.round(roll() * 2 - 1);
      step(drive, { steer, gas: backing ? 0 : 1, brake: backing ? 1 : 0, hand: false });
      backing = Math.max(0, backing - 1);
      still = speedOf(drive) < 0.4 ? still + 1 : 0;
      longest = Math.max(longest, still);
      if (still > 90 && !backing) backing = 100;
      const own = findRoad(drive.road);
      if ((meetsTree(own, drive, 0.78)?.deep ?? 0) > 0.3) through += 1;
      assert.ok(Math.abs(drive.across) <= edgeAt(own, drive.at, drive.across) + deepAt(own, drive.at, drive.across));
    }
    assert.ok(longest < 420 && through < 12, `${id} ${n}: ${longest} ${through}`);
  }
});
