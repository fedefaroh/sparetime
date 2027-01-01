import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasField, withinFence } from "../src/lib/night-drive-field.js";
import { CARS, CAR_LIST, createDrive, feelOf, step } from "../src/lib/night-drive.js";
import { ROADS, edgeAt, findRoad } from "../src/lib/night-drive-roads.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { Light } from "../src/lib/night-drive-light.js";
import { drawParked, drawSide } from "../src/lib/night-drive-parked.js";
import { findJob } from "../src/lib/night-drive-jobs.js";
import { createTrip } from "../src/lib/night-drive-trip.js";
import { worldOf } from "../src/lib/night-drive-sky.js";
import { paceRound } from "../src/lib/night-drive-pace.js";
import { addTime, drivesText, parseDrives } from "../src/lib/night-drive-saved.js";
import { parsePlayers } from "../src/lib/night-drive-friends.js";
import { drawWorkshop, partAt } from "../src/lib/night-drive-workshop.js";
import { drawPart } from "../src/lib/night-drive-parts.js";
import { garageText, parseGarage } from "../src/lib/night-drive-bench.js";
import { BENCH, LONGEST_CAR_NAME, LOOKS, MOST_CARS, anyPlan, buildCar, carWords, changeWords, nameFor, parsePlan, partOf, tidyCarName, tidyPlate, tryOut } from "../src/lib/night-drive-garage.js";
import { deepAt } from "../src/lib/night-drive-woods.js";

const addCar = (cars, plan = {}) => [...cars, { id: cars.length + 1, name: nameFor(cars), plan: parsePlan(plan) }];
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
  }).concat(plan.charm ? [inside(plan)] : []);
  const inside = (plan) => {
    const [p, drive, camera] = [new Light(320, 180), createDrive("coast", build(plan), 300), createCamera()];
    follow(camera, drive, true);
    drawDrive(p, drive, camera, { view: "inside", still: true });
    return p.level;
  };
  for (const part of PARTS) {
    const seen = partOf(part).options.map(([id]) => look({ [part]: id }));
    seen.forEach((one, i) => seen.slice(i + 1).forEach((other, j) => {
      const most = Math.max(...one.map((view, k) => view.reduce((sum, light, n) => sum + (Math.abs(light - other[k][n]) > 0.08 ? 1 : 0), 0)));
      assert.ok(most >= 8, `${part}: ${partOf(part).options[i][0]} and ${partOf(part).options[i + 1 + j][0]} look the same (${most})`);
    }));
  }
});

test("every part changes how it drives, but the ones that are only for looks", () => {
  for (const part of PARTS) {
    const cars = partOf(part).options.map(([id]) => { const { body: _, kind: __, plan: ___, ...drives } = build({ [part]: id }); return JSON.stringify(drives); });
    assert.equal(new Set(cars).size, LOOKS.includes(part) ? 1 : cars.length, part);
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
    assert.ok(sound([drive.at, drive.across, drive.ahead, drive.side, drive.turning]) && (hasField(findRoad(id)) ? withinFence(findRoad(id), drive) : Math.abs(drive.across) <= edgeAt(findRoad(id), drive.at, drive.across) + deepAt(findRoad(id), drive.at, drive.across)), JSON.stringify(plan));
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

test("pressing a part of the car goes to that part", () => {
  const found = (plan, turn) => {
    const parts = new Set();
    for (let y = 0; y < 150; y += 3) for (let x = 0; x < 330; x += 3) parts.add(String(partAt(build(plan), { width: 330, height: 150, turn }, x, y)));
    return parts;
  };
  const [side, face, tail] = [Math.PI / 2, 2.6, 0.5].map((turn) => found({}, turn));
  for (const part of ["tyres", "shade", "shape", "null"]) assert.ok(side.has(part), part);
  for (const part of ["lights", "engine", "bumper", "tyres"]) assert.ok(face.has(part), part);
  for (const part of ["tails", "pipes", "behind"]) assert.ok(tail.has(part), part);
  assert.ok(!face.has("tails") && !tail.has("bumper"), "nothing through the car");
  assert.ok(found({ top: "tent" }, Math.PI / 2).has("top"));
  for (const part of [...side, ...face, ...tail]) assert.ok(part === "null" || PARTS.includes(part), part);
  assert.equal(partAt(build(), { width: 330, height: 150, turn: Math.PI / 2 }, 2, 2), null);
});

test("fitting something says what it did, and only what the engine measures", () => {
  assert.match(changeWords(build(), build({ engine: "enormous" })), /quicker to 60/);
  assert.match(changeWords(build(), build({ tyres: "chains" })), /snow|kilos|60/);
  for (const part of LOOKS) assert.equal(changeWords(build(), build({ [part]: partOf(part).options.at(-1)[0] })), "", part);
  for (const part of PARTS.filter((one) => !LOOKS.includes(one))) for (const [id] of partOf(part).options) {
    if (id !== parsePlan(null)[part]) assert.match(changeWords(build(), build({ [part]: id })), /^[A-Z0-9].+\.$/, `${part} ${id}`);
  }
});

test("every part has a picture of its own to choose it from", () => {
  for (const part of PARTS) {
    const seen = partOf(part).options.map(([id]) => {
      const p = new Light(118, 66);
      drawPart(p, build({ [part]: id }), part);
      assert.ok(p.level.every(Number.isFinite), `${part} ${id}`);
      return p.tones().join("");
    });
    assert.equal(new Set(seen).size, seen.length, part);
  }
});

test("built cars are only for Just Drive", () => {
  const car = build({ engine: "enormous" });
  assert.equal(createTrip({ mode: "free", road: "hill", car }).drive.car, car);
  assert.equal(createTrip({ mode: "clock", road: "hill", car }).drive.car, "wren");
  assert.equal(createTrip({ mode: "friends", road: "hill", car, rivals: [] }).drive.car, "wren");
  assert.ok(parsePlayers([{ name: "Ada", car }, { name: "Bo", car: 1 }]).every((player) => Object.hasOwn(CARS, player.car)));
  assert.equal(parseDrives(JSON.stringify({ version: 3, car: 1, built: 1 })).car, "wren");
  assert.equal(CAR_LIST.length, 6);
  assert.match(read("src/components/sparetime/programs/NightDriveProgram.jsx"), /mode: "job", job, car: carFor\(job, car \?\? \(id && kept\?\.car\) \?\? drives\.car\)/);
  assert.equal(createTrip({ mode: "job", job: findJob("bulb"), car }).drive.car, "wren");
  // Which one you last took out is remembered, beside the six and not instead of them.
  const kept = parseDrives(drivesText({ ...parseDrives(null), car: "cab", built: 4 }));
  assert.deepEqual([kept.car, kept.built], ["cab", 4]);
  assert.equal(parseDrives('{"version":3,"built":"x"}').built, null);
  assert.equal(addTime(kept, "hill", "cab", "rain", 99000, []).built, 4);
});

test("the Garage is kept, and damage is put right", () => {
  let cars = addCar([]);
  cars = addCar(cars, { ...cars[0].plan, shape: "van", number: 42 });
  cars = cars.map((car) => (car.id === 2 ? { ...car, name: "The Bread" } : car));
  assert.deepEqual(parseGarage(garageText(cars)), cars);
  for (const raw of [null, "", "{", "[]", '{"version":1}', '{"version":9,"cars":[]}', '{"version":1,"cars":[null,1,{"id":0,"plan":{}},{"id":3}]}']) assert.deepEqual(parseGarage(raw), [], String(raw));
  const [mended, ...rest] = parseGarage('{"version":1,"cars":[{"id":3,"name":"   ","plan":{"shape":"toString","engine":"big","number":900}},{"id":3,"plan":{}}]}');
  assert.equal(rest.length, 0);
  assert.deepEqual([mended.plan.shape, mended.plan.engine, mended.plan.number], ["saloon", "big", 7]);
  assert.ok(mended.name && sound(buildCar(mended)));
});

test("names never clash, and number plates take what fits on one", () => {
  let cars = [];
  for (let i = 0; i < 20; i += 1) cars = addCar(cars);
  assert.equal(new Set(cars.map(({ name }) => name)).size, 20);
  assert.equal(tidyCarName("  a   very long name for a car "), "a very long name".slice(0, LONGEST_CAR_NAME));
  assert.equal(tidyPlate(" moth-12 34"), "MOTH12");
  assert.equal(parsePlan({ plate: { toString: null } }).plate, "");
});

test("soft springs lean and forgive the grass, firm ones answer sooner, and usual ones change nothing", () => {
  for (const shape of ["small", "saloon", "van"]) {
    const [soft, usual, firm] = ["soft", "usual", "firm"].map((springs) => build({ shape, springs }));
    const [, , bare] = feelOf({ ...usual, plan: { ...usual.plan, springs: undefined } });
    assert.equal(feelOf(usual)[2], bare, "as it was before there were any to choose");
    assert.ok(feelOf(soft)[1] < feelOf(usual)[1] && feelOf(usual)[1] < feelOf(firm)[1], shape);
    assert.ok(soft.rough > usual.rough && usual.rough > firm.rough, shape);
    // Round a long bend, which is where you'd see it.
    const lean = (car) => {
      const [drive, camera] = [Object.assign(createDrive("mast", car, 60), { ride: null }), createCamera()]; // as a road from the Road Maker drives
      for (let i = 0; i < 180; i += 1) follow(camera, Object.assign(drive, { turning: -0.25, ahead: 20 }), false);
      return camera.roll;
    };
    assert.ok(lean(soft) > lean(usual) * 1.2 && lean(usual) > lean(firm) * 1.2, `${shape} ${[soft, usual, firm].map(lean)}`);
  }
  assert.match(changeWords(build(), build({ springs: "firm" })), /answers sooner.*leans less/i);
  assert.match(changeWords(build(), build({ springs: "soft" })), /leans more/i);
});

test("a car from before there were more parts looks and drives as it always has", () => {
  const old = { shape: "estate", height: "high", bumper: "bars", top: "canoe", engine: "big", driven: "all", pipes: "twin", tyres: "rally", lights: "four", shade: "coal", roof: "white", mark: "stripe", number: 12 };
  const [car] = parseGarage(JSON.stringify({ version: 1, cars: [{ id: 1, name: "Old", plan: old }] }));
  assert.deepEqual(car.plan, { ...old, springs: "usual", behind: "nothing", aerial: "usual", charm: "nothing", fogs: "none", tails: "square", panel: "same", plate: "" });
  const { weight, power, drag, beam, spread, tall } = buildCar(car);
  assert.deepEqual([weight, power, drag, beam, spread, tall].map((n) => Math.round(n * 1000) / 1000), [1500, 180250, 0.9, 1.35, 1.05, 2.03]);
});

test("there are words for every car, and no sound button in the Garage", () => {
  for (const plan of [...every.map(parsePlan), ...some(60)]) {
    const car = build(plan);
    assert.match(carWords(car, plan, tryOut(car)), /^[A-Z].+\.$/);
  }
  assert.doesNotMatch(read("src/components/sparetime/nightdrive/Garage.jsx") + read("src/components/sparetime/nightdrive/Workshop.jsx"), /[Ss]ound|border-2 |gradient/);
});
