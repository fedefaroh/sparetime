import assert from "node:assert/strict";
import { test } from "node:test";
import { homeward, landOf, sheetOf } from "../src/lib/night-drive-land.js";
import { growingOn } from "../src/lib/night-drive-growing.js";
import { HALF_ROAD, SEG, findRoad } from "../src/lib/night-drive-roads.js";
import { followAround, isAround } from "../src/lib/night-drive-seen.js";
import { standingOn } from "../src/lib/night-drive-standing.js";
import { createDrive } from "../src/lib/night-drive.js";
import { cameRound } from "../src/lib/night-drive-turn.js";
import { createCamera } from "../src/lib/night-drive-draw.js";

const road = findRoad("hill");
const land = landOf(road);
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const about = (turn) => Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));

test("only the hill road is a place you can look all round, both ways", () => {
  assert.deepEqual(["hill", "hill-back", "town", "coast", "forest", "airfield"].map(isAround), [true, true, false, false, false, false]);
});

test("the road comes back to where it began, with no step in it", () => {
  assert.ok(apart(land.placeAt(0), land.placeAt(road.length)) < 0.01);
  for (let at = 0; at < road.length; at += SEG) assert.ok(apart(land.placeAt(at), land.placeAt(at + SEG)) < SEG * 1.2, `at ${at}`);
});

test("the ground is whole, and never comes up through the road", () => {
  const { place, index } = sheetOf(land);
  assert.ok(place.every(Number.isFinite));
  assert.ok(index.every((n) => n < place.length / 3));
  for (let n = 0; n < place.length; n += 3) {
    const { out, i } = land.groundAt(place[n], place[n + 2]);
    if (out < 0) assert.ok(place[n + 1] < road.height[i] - 1, `under the road at ${i}`);
  }
});

test("nothing that's been made or grown is missing a place or a side it faces", () => {
  const { pile, lights, studs } = standingOn(road, 0.6);
  assert.ok(pile.place.length > 1000 && pile.place.every(Number.isFinite) && pile.normal.every(Number.isFinite));
  for (let n = 0; n < pile.normal.length; n += 3) assert.ok(Math.hypot(pile.normal[n], pile.normal[n + 1], pile.normal[n + 2]) > 0.9, `side ${n / 3}`);
  assert.ok(lights.flat().every(Number.isFinite) && studs.flat().every(Number.isFinite));
});

test("nothing grows on the road", () => {
  const { x: xs, z: zs } = land.map;
  const least = (HALF_ROAD + 0.8) ** 2;
  for (const { x, y, z, kind } of growingOn(road)) {
    assert.ok([x, y, z].every(Number.isFinite));
    for (let i = 0; i < road.count; i += 1) if ((xs[i] - x) ** 2 + (zs[i] - z) ** 2 < least) assert.fail(`${kind} on the road at ${i}`);
  }
});

test("turning right round never moves the car or the view, though the road's name changes", () => {
  const drive = Object.assign(createDrive("hill", "wren", 850), { moved: true, across: 1.5, facing: 0 });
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
