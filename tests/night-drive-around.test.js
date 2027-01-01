import assert from "node:assert/strict";
import { test } from "node:test";
import { homeward, landOf, sheetOf } from "../src/lib/night-drive-land.js";
import { growingOn } from "../src/lib/night-drive-growing.js";
import { HALF_ROAD, SEG, findRoad } from "../src/lib/night-drive-roads.js";
import { followAround, isAround } from "../src/lib/night-drive-seen.js";
import { SEA, depthsOf } from "../src/lib/night-drive-shore.js";
import { standingOn } from "../src/lib/night-drive-standing.js";
import { createDrive } from "../src/lib/night-drive.js";
import { cameRound } from "../src/lib/night-drive-turn.js";
import { createCamera } from "../src/lib/night-drive-draw.js";
import { dataOf, hasStreets, lineAt, streetsOf } from "../src/lib/night-drive-streets.js";
import { planTown } from "../src/lib/night-drive-town.js";

const PLACES = ["hill", "coast", "town", "forest", "mast"].map((id) => ({ id, road: findRoad(id), land: landOf(findRoad(id)) }));
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const about = (turn) => Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));

test("the hill road, the coast road, the town, the forest, the airfield and the mast are places you can look all round, both ways", () => {
  assert.deepEqual(["hill", "hill-back", "coast", "coast-back", "town", "town-back", "forest", "airfield", "airfield-back", "mast", "mast-back", "made-1"].map(isAround), [true, true, true, true, true, true, true, true, true, true, true, false]);
});

for (const { id, road, land } of PLACES) test(`${id}: the road comes back to where it began, with no step in it`, () => {
  assert.ok(apart(land.placeAt(0), land.placeAt(road.length)) < 0.01);
  for (let at = 0; at < road.length; at += SEG) assert.ok(apart(land.placeAt(at), land.placeAt(at + SEG)) < SEG * 1.2, `at ${at}`);
});

for (const { id, road, land } of PLACES) test(`${id}: the ground is whole, and never comes up through the road`, () => {
  const { place, index } = sheetOf(land);
  assert.ok(place.every(Number.isFinite));
  assert.ok(index.every((n) => n < place.length / 3));
  for (let n = 0; n < place.length; n += 3) {
    const { out, i } = land.groundAt(place[n], place[n + 2]);
    if (out < 0) assert.ok(place[n + 1] < road.height[i] - 1, `under the road at ${i}`);
  }
});

for (const { id, road, land } of PLACES) test(`${id}: nothing that's been made or grown is missing a place or a side it faces`, () => {
  const { pile, lights, studs } = standingOn(road, 0.6);
  assert.ok(pile.place.length > 1000 && pile.place.every(Number.isFinite) && pile.normal.every(Number.isFinite));
  for (let n = 0; n < pile.normal.length; n += 3) assert.ok(Math.hypot(pile.normal[n], pile.normal[n + 1], pile.normal[n + 2]) > 0.9, `side ${n / 3}`);
  assert.ok(lights.flat().every(Number.isFinite) && studs.flat().every(Number.isFinite));
});

for (const { id, road, land } of PLACES) test(`${id}: nothing grows on the road`, () => {
  const { x: xs, z: zs } = land.map;
  const least = (HALF_ROAD + 0.8) ** 2;
  for (const { x, y, z, kind } of growingOn(road)) {
    assert.ok([x, y, z].every(Number.isFinite));
    for (let i = 0; i < road.count; i += 1) if ((xs[i] - x) ** 2 + (zs[i] - z) ** 2 < least) assert.fail(`${kind} on the road at ${i}`);
  }
});

for (const { id, road, land } of PLACES) test(`${id}: turning right round never moves the car or the view, though the road's name changes`, () => {
  const drive = Object.assign(createDrive(id, "wren", 850), { moved: true, across: 1.5, facing: 0 });
  const camera = createCamera();
  const seen = () => {
    const now = findRoad(drive.road);
    const spot = homeward(now, drive);
    const place = land.placeAt(spot.at, spot.across);
    return { place, heading: place.h + spot.facing, looking: place.h + (now.back ? Math.PI : 0) + camera.around.yaw };
  };
  followAround(camera, drive, false);
  let [before, names] = [seen(), new Set([drive.road])];
  for (let step = 0; step < 900; step += 1) {
    drive.facing += 0.012;
    cameRound(drive, []);
    followAround(camera, drive, false);
    names.add(drive.road);
    const now = seen();
    assert.ok(apart(now.place, before.place) < 0.01, `the car jumped at ${step}`);
    assert.ok(about(now.heading - before.heading) < 0.02, `the car swung at ${step}`);
    assert.ok(about(now.looking - before.looking) < 0.05, `the view swung at ${step}: ${about(now.looking - before.looking)}`);
    before = now;
  }
  assert.equal(names.size, 2);
});

// ---- the coast road
const { road, land } = PLACES[1];
const across = (i, out) => { const { x, z } = land.placeAt(i * SEG, out); return land.groundAt(x, z).y; };

test("there's sea wherever the road says there is, and never on the road", () => {
  for (let i = 0; i < road.count; i += 3) {
    assert.ok(road.height[i] > SEA + 1, `the road's dry at ${i}`);
    for (const which of [0, 1]) if ([-7, 0, 7].every((near) => road.sea[which][land.round(i + near)])) {
      const out = [20, 30, 40, 50, 60].map((metres) => across(i, (which ? 1 : -1) * metres));
      if (land.shore.light && Math.hypot(land.placeAt(i * SEG, 40).x - land.shore.light.x, land.placeAt(i * SEG, 40).z - land.shore.light.z) < 45) continue; // out to the lighthouse
      assert.ok(out.some((y) => y < SEA), `water beside ${i} on ${which ? "the right" : "the left"}`);
    }
  }
});

test("it goes round a bay, with the harbour on one side and the open sea outside the causeway", () => {
  const { x, z } = land.placeAt(1880, 0);
  assert.ok(land.groundAt(x, z + 400).y < SEA - 3 && land.groundAt(x, z + 900).y < SEA - 3, "nothing but water to the north of it");
  assert.ok(land.groundAt(400, 250).y < SEA - 3, "and water in the middle");
  const pier = land.placeAt(96, 8.5 + land.shore.quay + 40);
  assert.ok(land.groundAt(pier.x, pier.z).y < SEA - 1, "deep enough for a boat at the end of the pier");
  assert.ok(land.homes.length > 12 && land.homes.every(({ x: hx, z: hz }) => land.groundAt(hx, hz).out > 15), "and nobody's house is on the road");
});

test("the depth of the water is the same as the ground it lies on", () => {
  const sheet = sheetOf(land);
  const { data, wide, left, near, step } = depthsOf(sheet);
  for (let n = 0; n < sheet.place.length; n += 3 * 97) {
    const [x, y, z] = sheet.place.subarray(n, n + 3);
    const read = SEA + 3 - (data[Math.round((z - near) / step) * wide + Math.round((x - left) / step)] / 255) * 14;
    assert.ok(Math.abs(read - Math.max(SEA - 11, Math.min(SEA + 3, y))) < 0.1, `at ${x} ${z}`);
  }
});

test("the lighthouse stands on dry land, and its lamp is above the road", () => {
  const { beacon } = standingOn(road, 0.6);
  assert.ok(land.groundAt(beacon.x, beacon.z).y > SEA + 8);
  assert.ok(beacon.y > road.height[260]);
});

// ---- the town
const town = PLACES[2];
const lamps = standingOn(town.road, 0.6).lights;
const streets = streetsOf(town.road, town.land, lamps);

test("every building in the plan of the town is there, in its place, and none of it's on the road", () => {
  const ids = new Set(streets.buildings.map(({ id }) => id));
  for (const side of planTown(town.road)) for (const one of side) if (one) assert.ok(ids.has(one.id), `${one.kind} ${one.id}`);
  const fine = (n) => Number.isFinite(n);
  assert.ok(streets.buildings.every(({ out }) => (out ?? 0) < 1), "upstairs never leans out further than in the narrows");
  for (const { ends, nx, nz, low } of streets.fronts) {
    assert.ok(Math.abs(Math.hypot(nx, nz) - 1) < 1e-6);
    for (const { x, z, at, high, lit } of ends) {
      assert.ok([x, z, at, high, lit].every(fine) && high > low);
      assert.ok(town.land.groundAt(x, z).out > -0.8, "nothing leans out further than upstairs in the narrows");
    }
  }
  assert.ok(dataOf(streets.buildings).every(fine));
});

test("every front faces whoever's in the street", () => {
  for (const { i, ends: [{ x, z }], nx, nz } of streets.fronts) {
    if (town.road.beside[i] !== "street" || lineAt(town.road, 0, i) === null) continue;
    const ground = town.land.groundAt(x, z);
    if (ground.out > 1 || ground.out < -0.7) continue;
    const { sin, cos } = town.land.placeAt(ground.i * SEG);
    const side = ground.which ? 1 : -1;
    if (Math.abs(nx * sin + nz * cos) > 0.5) continue; // one that looks across the square, or the water
    assert.ok((nx * cos - nz * sin) * side < 0, `at ${ground.i}`);
  }
});

test("there's water in the canal and nowhere on the road, with a wall down to it", () => {
  const { canal, groundAt, placeAt } = town.land;
  for (let i = canal.first + 2; i < canal.last - 2; i += 1) {
    assert.ok(town.road.height[i] > canal.level + 1.5);
    for (const side of [-1, 1]) { const { x, z } = placeAt(i * SEG, side * 15); assert.ok(groundAt(x, z).y < canal.level - 1, `water beside ${i}`); }
  }
  for (let i = 0; i < town.road.count; i += 1) if (i < canal.first - 1 || i > canal.last + 1) assert.ok(canal.shoreAt(placeAt(i * SEG).x, placeAt(i * SEG).z) > 4, `dry at ${i}`);
});

test("only the town itself is streets from end to end: on a made road they're where they've been put", () => {
  assert.deepEqual(["hill", "coast", "town", "forest"].map((id) => hasStreets(findRoad(id))), [false, false, true, false]);
  assert.equal(hasStreets({ made: true, beside: ["street"] }), false);
});
