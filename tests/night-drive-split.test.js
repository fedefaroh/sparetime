// Where the road splits, as a place: that both signs are in it, that either road can be taken, and that nobody drives through the wall.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAR_LIST } from "../src/lib/night-drive.js";
import { places } from "../src/lib/night-drive-fork.js";
import { growingOn, growingSteps } from "../src/lib/night-drive-growing.js";
import { ROADS } from "../src/lib/night-drive-roads.js";
import { COMES, WALL, atRest, createCarAt, edgesOf, groundAt, lookOn, offRoad, sheetOf, standingAt, stepCar, tarOf } from "../src/lib/night-drive-split.js";
import { standingSteps } from "../src/lib/night-drive-standing.js";

const SHAPES = [[391, 634], [196, 317], [320, 480], [500, 500], [844, 300], [1024, 680], [1440, 790], [2000, 700]];
const views = SHAPES.map(([w, h]) => [w, h, lookOn(w, h, 1.46)]);
const gone = (v, hands, way = 0, most = 6000) => {
  const car = createCarAt(v, false);
  const seen = [];
  for (let n = 0; n < most; n += 1) {
    const went = stepCar(car, v, typeof hands === "function" ? hands(car, n) : hands, way, way);
    seen.push({ ...car });
    if (went) return { went, n: n + 1, car, seen };
  }
  return { went: 0, n: most, car, seen };
};

test("both signs are whole and apart at every shape, and everything there is somewhere", () => {
  for (const [w, h, v] of views) {
    const [left, right] = places(v);
    assert.ok(left.x >= -1 && right.x + right.w <= w + 1 && left.x + left.w <= right.x + 1, `${w} by ${h}`);
    const { pile, squares, growing, lights, shines } = standingAt(v, 0.9);
    const { wall, fence } = edgesOf(v);
    for (const list of [sheetOf(v).place, tarOf(v).place, wall.place, fence.place, pile.place, squares.place, growing.flatMap(({ x, y, z, tall }) => [x, y, z, tall]), lights.flat(), shines.flat()]) assert.ok(list.length && list.every(Number.isFinite), `${w} by ${h}`);
    assert.ok(shines.length <= 12, "no more lights on the water than it can be told of");
    for (const { x, z, kind } of growing) assert.ok(offRoad(v, x, z) > 0, `${w} by ${h}: a ${kind} in the road at ${x}, ${z}`);
  }
});

test("the ground's never up through the road", () => {
  for (const [w, h, v] of views) for (let z = -400; z < 300; z += 3) for (const way of [-1, 1]) for (let x = 0; x < 90; x += 1.5) {
    if (offRoad(v, way * x, z) < 0) assert.ok(groundAt(v, way * x, z) < 0, `${w} by ${h} at ${way * x}, ${z}`);
  }
});

test("you come to a stop where the signs are in front of you, in about two seconds, and it lights up in order", () => {
  for (const { tall, id } of CAR_LIST) {
    const v = lookOn(391, 634, tall);
    const car = createCarAt(v, true);
    let n = 0;
    while (car.coming && n < 400) { assert.equal(stepCar(car, v), 0); n += 1; }
    assert.ok(n > 60 && n < 190, `${id}: ${n}`);
    assert.ok(Math.abs(car.z - v.carAt) < 1e-6 && car.speed === 0 && atRest(car, v), id);
  }
  assert.ok(COMES.lamps < COMES.sky && COMES.sky < COMES.letters && COMES.letters < COMES.board && COMES.board < COMES.done && COMES.done <= 180);
});

test("press a sign and the car goes down that road, on the road all the way", () => {
  for (const [w, h, v] of views) for (const way of [-1, 1]) {
    const { went, n, seen } = gone(v, {}, way);
    assert.equal(went, way);
    assert.ok(n <= 100, `${w} by ${h}: in ${n}`);
    assert.ok(seen.at(-1).x * way > 2, "and it's the right one");
    for (const { x, z } of seen) assert.ok(offRoad(v, x, z) < 0, `${w} by ${h}: off it at ${x}, ${z}`);
  }
});

test("driven by hand it goes wherever you steer it, and only the wall and the fence stop you", () => {
  for (const [w, h, v] of views) {
    for (const way of [-1, 1]) {
      const { went, seen } = gone(v, (car) => ({ gas: 1, steer: car.z < v.carAt + 4 ? 0 : Math.max(-1, Math.min(1, (way * 0.6 - car.yaw) * 2)) }));
      assert.equal(went, way, `${w} by ${h}`);
      for (const { x, z } of seen) assert.ok((Math.abs(x) < 40 || z > 0) && offRoad(v, x, z) < WALL + 20, `${x}, ${z}`);
    }
    // Backwards for as long as you like, full lock, flat out: still there, and still somewhere you could be.
    for (const hands of [{ brake: 1 }, { brake: 1, steer: 1 }, { gas: 1, steer: -1 }, { gas: 0.4, steer: 1 }]) {
      const { car, seen } = gone(v, hands, 0, 5000);
      assert.ok([car.x, car.z, car.yaw, car.speed].every(Number.isFinite));
      for (const { x, z } of seen) if (z < 15) assert.ok(Math.abs(x) <= 5 + WALL + 0.2, `${w} by ${h}: through it at ${x}, ${z}`);
    }
  }
});

test("nobody steers for you: left alone it goes straight on", () => {
  const v = views[0][2];
  const { seen } = gone(v, { gas: 1 }, 0, 200);
  assert.ok(seen.every(({ x, yaw }) => x === 0 && yaw === 0));
});

test("getting a road ready is done a little at a time, and comes to the same", () => {
  for (const road of ROADS) for (const steps of [growingSteps(road), standingSteps(road, 0.6)]) {
    let count = 0;
    for (let step = steps.next(); !step.done; step = steps.next()) count += 1;
    assert.ok(count > 10, `${road.id}: in ${count}`);
  }
  assert.ok(growingOn(ROADS[0]).length > 100);
});

test("the way in says how to drive it on the dashboard, never over the picture, and has a painting to fall back on", () => {
  const read = (path) => readFileSync(new URL(`../src/components/sparetime/nightdrive/${path}`, import.meta.url), "utf8");
  assert.match(read("Front.jsx"), /canDrive \? <span className="st-with-keys">/);
  assert.match(read("Fork.jsx"), /if \(failed\) return <><PaintedFork/);
  assert.match(read("GoneBy.jsx"), /aria-hidden="true"/);
});
