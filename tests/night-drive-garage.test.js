import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CARS, CAR_LIST, createDrive, step } from "../src/lib/night-drive.js";
import { ROADS } from "../src/lib/night-drive-roads.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { Light } from "../src/lib/night-drive-light.js";
import { drawParked, drawSide } from "../src/lib/night-drive-parked.js";
import { createTrip } from "../src/lib/night-drive-trip.js";
import { worldOf } from "../src/lib/night-drive-sky.js";
import { paceRound } from "../src/lib/night-drive-pace.js";
import { addTime, drivesText, parseDrives } from "../src/lib/night-drive-saved.js";
import { parsePlayers } from "../src/lib/night-drive-friends.js";
import { drawWorkshop, partAt } from "../src/lib/night-drive-workshop.js";
import { BENCH, LONGEST_CAR_NAME, MOST_CARS, MOST_EARLIER, addCar, anyPlan, buildCar, carWords, changeCar, earlierOf, garageText, nameFor, parseGarage, parsePlan, partOf, rememberCar, tidyCarName, tryOut } from "../src/lib/night-drive-garage.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const build = (part = {}) => buildCar({ id: 1, name: "The Test", plan: parsePlan(part) });
const PARTS = BENCH.flatMap(([, , parts]) => parts);
const every = PARTS.flatMap((part) => partOf(part).options.map(([id]) => ({ [part]: id })));
const chance = (seed) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 8) / 16777216;
const some = (count) => { const roll = chance(7); return Array.from({ length: count }, () => anyPlan(roll)); };
const sound = (value) => (typeof value === "number" ? Number.isFinite(value) : value && typeof value === "object" ? Object.values(value).every(sound) : true);

test("a built car has everything one of the six has, and only good numbers", () => {
  for (const plan of [...every, ...some(200)]) {
    const car = build(plan);
    for (const key of Object.keys(CARS.wren)) assert.ok(key === "about" || key in car, key);
    assert.ok(sound(car), JSON.stringify(plan));
  }
});

test("every part shows on the car", () => {
  // `rough` and the like can differ by a hair; what's drawn has to differ to the eye.
  const look = (plan) => [2.35, 2.75, Math.PI / 2, 0.75].map((turn) => {
    const p = new Light(330, 150);
    drawWorkshop(p, build(plan), { turn, still: true });
    return p.level;
  });
  for (const part of PARTS) {
    const seen = partOf(part).options.map(([id]) => look({ [part]: id }));
    seen.forEach((one, i) => seen.slice(i + 1).forEach((other, j) => {
      const most = Math.max(...one.map((view, k) => view.reduce((sum, light, n) => sum + (Math.abs(light - other[k][n]) > 0.08 ? 1 : 0), 0)));
      assert.ok(most >= 8, `${part}: ${partOf(part).options[i][0]} and ${partOf(part).options[i + 1 + j][0]} look the same (${most})`);
    }));
  }
});

test("every part but the paint changes how it drives", () => {
  for (const part of BENCH.filter(([id]) => id !== "paint").flatMap(([, , parts]) => parts)) {
    const cars = partOf(part).options.map(([id]) => { const { body: _, kind: __, ...drives } = build({ [part]: id }); return JSON.stringify(drives); });
    assert.equal(new Set(cars).size, cars.length, part);
  }
});

test("bigger engines go quicker, wide tyres hold in the dry, and rally ones in the snow", () => {
  const tops = ["small", "middling", "big", "enormous"].map((engine) => tryOut(build({ engine })).top);
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b));
  const round = (car, weather) => paceRound("hill", car, worldOf(weather), 0.6).time;
  assert.ok(round(build({ tyres: "wide" }), "clear") < round(build({ tyres: "truck" }), "clear"));
  assert.ok(round(build({ tyres: "rally" }), "snow") < round(build({ tyres: "wide" }), "snow"));
});

test("any car can be driven round any road, and stays on it with its numbers good", () => {
  some(24).forEach((plan, i) => {
    const car = build(plan);
    const { id } = ROADS[i % ROADS.length];
    assert.ok(paceRound(id, car, worldOf(["clear", "rain", "snow"][i % 3]), 0.45), `${id} ${JSON.stringify(plan)}`);
    // And with somebody leaning on everything.
    const drive = createDrive(id, car, 300, worldOf("rain"));
    const roll = chance(i + 1);
    for (let k = 0, input; k < 60 * 40; k += 1) {
      if (k % 25 === 0) input = { steer: Math.round(roll() * 2 - 1), gas: roll() > 0.25 ? 1 : 0, brake: roll() > 0.8 ? 1 : 0, hand: roll() > 0.85 };
      step(drive, input);
    }
    assert.ok(sound([drive.at, drive.across, drive.ahead, drive.side, drive.turning]) && Math.abs(drive.across) < 8, JSON.stringify(plan));
  });
});

test("it draws in the Garage from every side, parked, from the side, and from behind and inside", () => {
  some(16).forEach((plan, i) => {
    const car = build(plan);
    for (const [width, height] of [[330, 150], [200, 110], [120, 80]]) {
      const p = new Light(width, height);
      drawWorkshop(p, car, { turn: i * 0.7, tick: i * 31 });
      assert.ok(p.level.every(Number.isFinite), JSON.stringify(plan));
    }
    const [p, small] = [new Light(320, 180), new Light(112, 48)];
    drawParked(p, car, { tick: 3 });
    drawSide(small, car);
    const drive = Object.assign(createDrive("coast", car, i * 90), { moved: true, ahead: 20, ticks: 60 });
    const camera = createCamera();
    follow(camera, drive, false);
    for (const view of ["behind", "bonnet", "inside"]) drawDrive(p, drive, camera, { view, radio: { on: false, name: "", dial: 0 } });
    assert.ok(p.level.every(Number.isFinite) && small.level.every(Number.isFinite), JSON.stringify(plan));
  });
});

test("pressing a wheel, the bonnet or the roof goes to that part of the bench", () => {
  const picture = { width: 330, height: 150, turn: Math.PI / 2 };
  const found = new Set();
  for (let y = 0; y < 150; y += 3) for (let x = 0; x < 330; x += 3) found.add(partAt(build(), picture, x, y));
  assert.deepEqual([...found].map(String).sort(), ["body", "engine", "null", "paint", "wheels"]);
  assert.equal(partAt(build(), picture, 2, 2), null);
});

test("built cars are only for Just Drive", () => {
  const car = build({ engine: "enormous" });
  assert.equal(createTrip({ mode: "free", road: "hill", car }).drive.car, car);
  assert.equal(createTrip({ mode: "clock", road: "hill", car }).drive.car, "wren");
  assert.equal(createTrip({ mode: "friends", road: "hill", car, rivals: [] }).drive.car, "wren");
  assert.ok(parsePlayers([{ name: "Ada", car }, { name: "Bo", car: 1 }]).every((player) => Object.hasOwn(CARS, player.car)));
  assert.equal(parseDrives(JSON.stringify({ version: 3, car: 1, built: 1 })).car, "wren");
  assert.equal(CAR_LIST.length, 6);
  assert.match(read("src/components/sparetime/programs/NightDriveProgram.jsx"), /car: clock \? now\.car : car \?\? now\.car/);
  // Which one you last took out is remembered, beside the six and not instead of them.
  const kept = parseDrives(drivesText({ ...parseDrives(null), car: "cab", built: 4 }));
  assert.deepEqual([kept.car, kept.built], ["cab", 4]);
  assert.equal(parseDrives('{"version":3,"built":"x"}').built, null);
  assert.equal(addTime(kept, "hill", "cab", "rain", 99000, []).built, 4);
});

test("the Garage is kept, and damage is put right", () => {
  let cars = addCar([]);
  cars = addCar(cars, { ...cars[0].plan, shape: "van", number: 42 });
  cars = changeCar(cars, 2, { name: "The Bread" });
  assert.deepEqual(parseGarage(garageText(cars)), cars);
  for (const raw of [null, "", "{", "[]", '{"version":1}', '{"version":9,"cars":[]}', '{"version":1,"cars":[null,1,{"id":0,"plan":{}},{"id":3}]}']) assert.deepEqual(parseGarage(raw), [], String(raw));
  const [mended, ...rest] = parseGarage('{"version":1,"cars":[{"id":3,"name":"   ","plan":{"shape":"toString","engine":"big","number":900}},{"id":3,"plan":{}}]}');
  assert.equal(rest.length, 0);
  assert.deepEqual([mended.plan.shape, mended.plan.engine, mended.plan.number], ["saloon", "big", 7]);
  assert.ok(mended.name && sound(buildCar(mended)));
});

test("it holds twelve, names never clash, and a number is never used twice in a row", () => {
  let cars = [];
  for (let i = 0; i < 20; i += 1) cars = addCar(cars);
  assert.equal(cars.length, MOST_CARS);
  assert.equal(new Set(cars.map(({ name }) => name)).size, MOST_CARS);
  assert.equal(new Set(cars.map(({ id }) => id)).size, MOST_CARS);
  assert.equal(addCar(cars), cars);
  assert.ok(nameFor(cars));
  assert.equal(tidyCarName("  a   very long name for a car "), "a very long name".slice(0, LONGEST_CAR_NAME));
});

test("there are words for every car, and no sound button in the Garage", () => {
  for (const plan of [...every.map(parsePlan), ...some(60)]) {
    const car = build(plan);
    assert.match(carWords(car, plan, tryOut(car)), /^[A-Z].+\.$/);
  }
  assert.doesNotMatch(read("src/components/sparetime/nightdrive/Garage.jsx") + read("src/components/sparetime/nightdrive/Workshop.jsx"), /[Ss]ound|border-2 |gradient/);
});

test("a car is kept as it was each time it's changed and taken out", () => {
  let cars = addCar([]);
  assert.deepEqual(earlierOf(cars[0]), []);
  cars = rememberCar(cars, 1, 1000);
  assert.deepEqual(earlierOf(cars[0]), [], "it's still that car");
  assert.equal(rememberCar(cars, 1, 2000), cars, "nothing new to keep");
  assert.equal(rememberCar(cars, 9, 2000), cars);
  const first = cars[0].plan;
  cars = changeCar(cars, 1, { plan: { ...first, engine: "enormous" } });
  assert.deepEqual(earlierOf(cars[0]), [{ at: 1000, plan: first }]);
  cars = rememberCar(cars, 1, 3000);
  cars = changeCar(cars, 1, { plan: first });
  assert.deepEqual(earlierOf(cars[0]).map(({ at }) => at), [3000], "back to the first, and the other is still there");
  cars = rememberCar(cars, 1, 4000);
  assert.deepEqual(cars[0].earlier.map(({ at }) => at), [3000, 4000], "never the same car twice");
  for (let number = 1; number <= 20; number += 1) cars = rememberCar(changeCar(cars, 1, { plan: { ...first, number: number + 20 } }), 1, 5000 + number);
  assert.equal(cars[0].earlier.length, MOST_EARLIER);
  assert.deepEqual(parseGarage(garageText(cars)), cars);
  assert.equal(addCar(cars, cars[0].plan)[1].earlier, undefined, "a copy starts its own");
  const [mended] = parseGarage('{"version":1,"cars":[{"id":1,"name":"A","plan":{},"earlier":[null,{"at":5},{"at":-1,"plan":{}},{"at":7,"plan":{"engine":"nope"}}]}]}');
  assert.deepEqual(mended.earlier, [{ at: 7, plan: parsePlan({}) }]);
});
