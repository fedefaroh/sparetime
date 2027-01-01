import test from "node:test";
import assert from "node:assert/strict";
import { BEYOND, nearestTo } from "../src/lib/night-drive-endless.js";
import { growingOn } from "../src/lib/night-drive-growing.js";
import { landOf } from "../src/lib/night-drive-land.js";
import { ROADS, SEG, edgeAt, findRoad, outlineOf, slopeAt } from "../src/lib/night-drive-roads.js";
import { standingOn } from "../src/lib/night-drive-standing.js";
import { createTrip, stepTrip } from "../src/lib/night-drive-trip.js";

const road = findRoad("straight");
const land = landOf(road);

test("one road never bends and never ends, either way", () => {
  assert.deepEqual(ROADS.filter(({ endless }) => endless).map(({ id }) => id), ["straight"]);
  for (const way of [road, findRoad("straight-back")]) {
    assert.ok(way.bend.every((bend) => bend === 0));
    assert.ok(way.beside.every((kind) => kind === "open") && way.boards.every((board) => !board));
    for (let at = 0; at < way.length; at += SEG) {
      assert.ok(Math.abs(slopeAt(way, at)) < 0.05, `${at}`);
      for (const side of [-1, 1]) assert.ok(edgeAt(way, at, side) > 20, `wide open at ${at}`);
    }
  }
  assert.equal(new Set(outlineOf(road, 30).map(([x]) => x)).size, 1, "and on the map it's one straight line");
});

test("with nobody's hands on the wheel it goes dead straight, past one end and on into the next", () => {
  const trip = createTrip({ mode: "free", road: "straight", car: "wren", weather: "clear", rules: { grip: "usual", gravity: "earth", traffic: "none" } });
  const { drive } = trip;
  const { across } = drive;
  for (let i = 0; i < 60 * 260; i += 1) {
    stepTrip(trip, { steer: 0, gas: 1, brake: 0, hand: false });
    assert.ok(Math.abs(drive.across - across) < 1e-6 && drive.facing === 0 && !drive.hit);
  }
  assert.ok(drive.at > road.length * 1.2, `${drive.at}`);
});

test("the country meets itself: the ground, what's built and what grows are the same again beyond both ends", () => {
  for (const x of [-500, -60, -20, 0, 9, 33, 240]) {
    for (const z of [0.5, 777, 3100]) assert.ok(Math.abs(land.groundAt(x, z).y - land.groundAt(x, z + road.length).y) < 1e-6 && Math.abs(land.groundAt(x, z).y - land.groundAt(x, z - road.length).y) < 1e-6);
    assert.ok(Math.abs(land.groundAt(x, -0.01).y - land.groundAt(x, 0.01).y) < 0.01, `no step at the join, ${x}`);
  }
  assert.equal(land.placeAt(road.length + 40, 3).z, road.length + 40);
  const far = BEYOND * SEG;
  const same = (places, what) => {
    const key = ([x, y, z], by = 0) => `${x.toFixed(1)} ${y.toFixed(1)} ${(z + by).toFixed(0)}`;
    const all = new Set(places.map((place) => key(place)));
    const [first, last] = [places.filter(([, , z]) => z >= 1 && z < far - 1), places.filter(([, , z]) => z >= road.length - far + 1 && z < road.length - 1)];
    assert.ok(first.length > 3 && last.length > 3, what);
    assert.ok(first.filter((place) => !all.has(key(place, road.length))).length <= first.length * 0.02, `${what} ahead`);
    assert.ok(last.filter((place) => !all.has(key(place, -road.length))).length <= last.length * 0.02, `${what} behind`);
  };
  const { pile, wires, studs } = standingOn(road, 0.6);
  const threes = (list, step) => Array.from({ length: list.length / step }, (_, n) => list.slice(n * step, n * step + 3));
  same(threes(pile.place, 9), "what's built");
  same(threes(wires, 6), "the wires");
  same(studs, "the studs");
  assert.deepEqual([pile.normal.length, pile.lay.length, pile.sort.length], [pile.place.length, (pile.place.length / 3) * 2, pile.place.length]);
  const growing = growingOn(road);
  same(growing.map(({ x, y, z }) => [x, y, z]), "what grows");
  assert.ok(growing.every(({ x, tall, z }) => tall < 1 || Math.abs(x) > 8.5 || !Number.isFinite(z)), "nothing tall in the way");
});

test("whoever's on it is drawn where they're nearest", () => {
  assert.equal(nearestTo(road, 10, road.length - 10), road.length + 10);
  assert.equal(nearestTo(road, road.length - 10, 5), -10);
  assert.equal(nearestTo(road, road.length * 7 + 30, 20), 30);
  assert.equal(nearestTo(findRoad("hill"), 10, 3000), 10);
});
