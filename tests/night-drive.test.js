import test from "node:test";
import assert from "node:assert/strict";
import { CARS, CAR_LIST, createDrive, milesAnHour, speedOf, step } from "../src/lib/night-drive.js";
import { HALF_ROAD, ROADS, SEG, VERGE, along, nameAt, slopeAt } from "../src/lib/night-drive-roads.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { KINDS, drawPlace } from "../src/lib/night-drive-places.js";
import { dashParts } from "../src/lib/night-drive-dash.js";
import { Light } from "../src/lib/night-drive-light.js";
import { BODY_IDS } from "../src/lib/night-drive-body.js";
import { createRecorder, ghostAt, packDrive, record, secondsTo, unpackDrive } from "../src/lib/night-drive-ghost.js";
import { drawParked, drawSide } from "../src/lib/night-drive-parked.js";
import { createTrip, gapNow, rivalOf, stepTrip } from "../src/lib/night-drive-trip.js";
import { addGhost, addTime, drivesText, findGhost, gapText, hasTime, keepDrive, keptDrive, parseDrives, timeText } from "../src/lib/night-drive-saved.js";

const [HILL] = ROADS;
const REST = { steer: 0, gas: 0, brake: 0, hand: false };
const EDGE = HALF_ROAD + VERGE - CARS.wren.half;
const at = (place, more = {}) => Object.assign(createDrive(), { at: place, moved: true, across: 0 }, more);
const run = (drive, seconds, input) => {
  for (let i = 0; i < seconds * 60; i += 1) step(drive, typeof input === "function" ? input(drive, i / 60) : input);
  return drive;
};

/** Drives with nothing but on-and-off keys, slowing for the bends it can see. `nerve` is how much grip it counts on. */
function driver(drive, nerve) {
  const speed = Math.max(3, speedOf(drive));
  let most = 60;
  for (let ahead = 0; ahead < (speed * speed) / 14 + 12; ahead += SEG) {
    const round = Math.sqrt((nerve * 9.8) / Math.max(Math.abs(along(HILL, HILL.bend, drive.at + ahead)), 0.0008));
    most = Math.min(most, Math.sqrt(round * round + 14 * ahead));
  }
  const look = 6 + speed * 0.45;
  const bend = along(HILL, HILL.bend, drive.at + look * 0.6);
  const turn = -(drive.across - Math.max(-1.6, Math.min(1.6, bend * 60))) / look - drive.facing + bend * look * 0.9 - drive.turning * 0.12;
  return { ...REST, steer: Math.abs(turn) < 0.035 ? 0 : Math.sign(turn), gas: speed < most ? 1 : 0, brake: speed > most + 1.5 ? 1 : 0 };
}
function lap(nerve, car = "wren") {
  const drive = createDrive("hill", car);
  let [knocks, broken] = [0, 0];
  for (let i = 0; i < 60 * 300 && drive.laps < 1; i += 1) {
    step(drive, driver(drive, nerve));
    if (drive.knock > 1.2) knocks += 1;
    if (drive.lamps.includes(false)) broken = 1;
  }
  return { time: drive.last, knocks, broken };
}

test("the hill road goes once round and meets itself", () => {
  const turned = HILL.bend.reduce((sum, bend) => sum + bend * SEG, 0);
  assert.ok(Math.abs(turned - Math.PI * 2) < 1e-3);
  assert.ok(Math.abs(HILL.height[0] - HILL.height.at(-1)) < 1, "no step at the join");
  for (let i = 0; i < HILL.count; i += 1) {
    assert.ok(Math.abs(slopeAt(HILL, i * SEG)) < 0.16, `too steep at ${i * SEG}`);
    assert.ok(Math.abs(HILL.bend[i]) * (HALF_ROAD + VERGE) < 0.6, `folds over itself at ${i * SEG}`);
  }
  assert.ok(HILL.boards.some((side) => side === 1) && HILL.boards.some((side) => side === -1));
});

test("every part of the road has a name, and what stands by it stands clear", () => {
  assert.equal(nameAt(HILL, 0), "The last houses");
  assert.equal(nameAt(HILL, 900), "The second hairpin");
  assert.equal(nameAt(HILL, HILL.length * 2 + 2900), "The bridge");
  assert.equal(nameAt(HILL, -5), "The last houses");
  HILL.names.forEach(([from], i) => assert.ok(from < HILL.length && (!i || from > HILL.names[i - 1][0])));
  for (const { kind, out } of Object.values(HILL.landmarks).flat()) {
    assert.ok(KINDS.includes(kind), kind);
    assert.ok(Math.abs(out) > HALF_ROAD + VERGE, `${kind} is off the road`);
  }
  // Nothing is built on a bank or over a drop.
  for (const [i, things] of Object.entries(HILL.landmarks)) for (const { kind, out } of things) assert.ok(Math.abs(HILL.land[out > 0 ? 1 : 0][i]) < 0.6, `${kind} at ${i * SEG}`);
});

test("every landmark draws, near and far", () => {
  for (const kind of KINDS) for (const scale of [0.8, 6, 40]) {
    const picture = new Light(120, 90);
    drawPlace(picture, kind, [60, 80, scale], 0.3, 90, 0.8, -1);
    assert.ok(picture.level.every(Number.isFinite) && (scale < 2 || picture.level.some((value) => value > 0)), kind);
  }
});

test("the sky turns smoothly with the road, even in a hairpin", () => {
  const facing = (at) => HILL.heading[Math.floor(at / SEG)] + HILL.bend[Math.floor(at / SEG)] * (at % SEG);
  for (let at = 680; at < 970; at += 0.25) assert.ok(Math.abs(facing(at + 0.25) - facing(at)) < 0.025, `${at}`);
});

test("nothing moves until the car does, and then the clock runs", () => {
  const drive = run(createDrive(), 5, REST);
  assert.deepEqual([drive.time, drive.at, drive.moved], [0, 0, false]);
  run(drive, 2, { ...REST, gas: 1 });
  assert.ok(drive.at > 5 && Math.abs(drive.time - 2) < 0.01);
});

test("it picks up like a small car, and stops in a fair distance", () => {
  const drive = at(1640);
  run(drive, 6, () => { drive.across = 0; drive.facing = 0; return { ...REST, gas: 1 }; });
  assert.ok(milesAnHour(drive) > 55 && milesAnHour(drive) < 80, `${milesAnHour(drive)}`);
  const from = drive.at;
  const speed = drive.ahead;
  while (drive.ahead > 0.4) { drive.across = 0; drive.facing = 0; step(drive, { ...REST, brake: 1 }); }
  assert.ok(drive.at - from > speed * 0.8 && drive.at - from < speed * 2.2);
});

test("held on the brake it backs up slowly, so you can always get out of a corner", () => {
  const drive = run(at(20), 3, { ...REST, brake: 1 });
  assert.ok(drive.ahead < -1 && drive.ahead > -6);
  assert.equal(drive.laps, 0);
});

test("the handbrake throws the tail out, and letting go brings it back", () => {
  for (const steer of [-1, 1]) {
    const drive = at(1640, { ahead: 21 });
    let most = 0;
    run(drive, 0.45, { ...REST, steer, hand: true });
    for (let i = 0; i < 150; i += 1) {
      step(drive, { ...REST, gas: 0.5 });
      most = Math.max(most, Math.abs(Math.atan2(drive.side, drive.ahead)));
    }
    assert.ok(most > 0.3, `it slides: ${most}`);
    assert.ok(Math.abs(Math.atan2(drive.side, drive.ahead)) < 0.06, "and settles by itself");
  }
});

test("a careful driver gets round clean; more nerve is quicker, until it's too much", () => {
  const [careful, quick, wild] = [0.5, 1, 1.4].map((nerve) => lap(nerve));
  assert.deepEqual([careful.knocks, quick.knocks], [0, 0]);
  assert.ok(careful.time > 125_000 && careful.time < 155_000, `${careful.time}`);
  assert.ok(quick.time < careful.time - 15_000 && quick.time > 95_000, `${quick.time}`);
  assert.ok(wild.knocks > 3 && wild.time > quick.time, "the brakes matter");
});

test("walls hold, a hard one breaks the lamp on that side, and the last houses mend it", () => {
  const drive = at(HILL.length - 60, { ahead: 30, facing: 0.5, across: 3 });
  run(drive, 1, { ...REST, gas: 1 });
  assert.deepEqual(drive.lamps, [true, false]);
  assert.ok(Math.abs(drive.across) <= EDGE + 1e-6);
  drive.laps = Math.max(drive.laps, 0);
  for (let i = 0; i < 1200 && drive.laps < 1; i += 1) step(drive, driver(drive, 0.6));
  assert.deepEqual([drive.laps, ...drive.lamps], [1, true, true]);
});

test("whatever is pressed, the car stays on the road and the numbers stay numbers", () => {
  let seed = 5;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let trip = 0; trip < 12; trip += 1) {
    const drive = at(chance() * HILL.length, { ahead: chance() * 50 });
    let input = REST;
    for (let i = 0; i < 1500; i += 1) {
      if (i % 20 === 0) input = { steer: Math.floor(chance() * 3) - 1, gas: chance() > 0.3 ? 1 : 0, brake: chance() > 0.8 ? 1 : 0, hand: chance() > 0.8 };
      step(drive, input);
      for (const part of ["at", "across", "facing", "ahead", "side", "turning", "revs"]) assert.ok(Number.isFinite(drive[part]), part);
      assert.ok(Math.abs(drive.across) <= EDGE + 1e-6 && Math.abs(drive.facing) <= 1.3 && speedOf(drive) < 70);
    }
  }
});

test("backing over the line and crossing it again isn't a time round", () => {
  const drive = at(HILL.length - 3, { ahead: 8 });
  run(drive, 1, REST);
  assert.equal(drive.laps, 1);
  drive.at = HILL.length + 1;
  drive.ahead = -4;
  run(drive, 0.6, REST);
  assert.ok(drive.at < HILL.length);
  drive.ahead = 10;
  run(drive, 1, REST);
  assert.equal(drive.laps, 1);
});

test("it can be drawn anywhere on the road, at any size, from behind and from inside", () => {
  const radio = { on: true, name: "Night Train", dial: 0.3 };
  for (const [width, height] of [[320, 180], [172, 270], [420, 130]]) {
    const picture = new Light(width, height);
    for (let place = 0; place < HILL.length; place += 212) {
      for (const inside of [false, true]) {
        const drive = at(place, { ahead: 25, facing: (place % 7) / 5 - 0.6, across: 4, slide: 1, spray: 1 });
        const camera = createCamera();
        follow(camera, drive, false);
        drawDrive(picture, drive, camera, { inside, radio });
        assert.ok(picture.level.every(Number.isFinite), `${place} ${inside}`);
      }
    }
  }
});

test("reduced motion holds everything still but the driving", () => {
  const drive = at(600, { ahead: 20, turning: 1, surface: "grass" });
  const camera = createCamera();
  for (let i = 0; i < 30; i += 1) follow(camera, drive, true);
  assert.deepEqual([camera.roll, camera.pitch, camera.shake], [0, 0, 0]);
  const frame = () => {
    const picture = new Light(160, 90);
    drawDrive(picture, drive, camera, { still: true });
    return picture.level.slice(0, 160 * 25).join();
  };
  const before = frame();
  drive.ticks += 40;
  assert.equal(frame(), before, "no rain, no blinking");
});

test("a broken headlight means less to see by", () => {
  const seen = (lamps) => {
    const drive = at(1700, { lamps });
    const camera = createCamera();
    follow(camera, drive, true);
    const picture = new Light(320, 180);
    drawDrive(picture, drive, camera, { still: true });
    return picture.level.reduce((sum, value) => sum + value, 0);
  };
  assert.ok(seen([true, true]) > seen([false, true]) && seen([false, true]) > seen([false, false]));
});

test("the radio on the dashboard is always whole, and clear of the wheel", () => {
  for (let width = 144; width < 460; width += 7) {
    const { radio, wheel, dials } = dashParts(width, 180);
    assert.ok(radio.x > wheel.x + wheel.radius && radio.x + radio.width <= width, `${width}`);
    for (const x of dials) assert.ok(x + 17 < radio.x);
  }
});

test("six cars, each with a body, and no two drive alike", () => {
  assert.deepEqual(CAR_LIST.map(({ id }) => id), BODY_IDS);
  const laps = Object.fromEntries(CAR_LIST.map(({ id }) => [id, lap(0.8, id)]));
  for (const [id, { time, knocks }] of Object.entries(laps)) assert.ok(knocks === 0 && time > 105_000 && time < 140_000, `${id} ${time}`);
  assert.equal(new Set(Object.values(laps).map(({ time }) => Math.round(time / 100))).size, 6);
  const order = Object.keys(laps).sort((a, b) => laps[a].time - laps[b].time);
  assert.deepEqual([order[0], order.at(-1)], ["magpie", "parcel"]);
});

test("the rally car keeps its feet on grass, where the others lose time", () => {
  const onGrass = (id) => run(Object.assign(createDrive("hill", id, 1640), { across: 5.4, moved: true }), 5, (drive) => { drive.across = 5.4; drive.facing = 0; return { ...REST, gas: 1 }; }).ahead;
  const onRoad = (id) => run(Object.assign(createDrive("hill", id, 1640), { moved: true }), 5, (drive) => { drive.across = 0; drive.facing = 0; return { ...REST, gas: 1 }; }).ahead;
  const lost = (id) => 1 - onGrass(id) / onRoad(id);
  for (const id of ["wren", "alderman", "magpie", "parcel", "cab"]) assert.ok(lost("badger") < lost(id), id);
});

test("every car draws parked, from the side and on the road", () => {
  for (const car of CAR_LIST) {
    for (const turn of [0, 0.6, 1.57, 2.5, 3.14, 4.4]) for (const [width, height] of [[320, 130], [120, 70]]) {
      const picture = new Light(width, height);
      drawParked(picture, car, { turn, tick: 40 });
      assert.ok(picture.level.every(Number.isFinite), `${car.id} ${turn}`);
    }
    const side = new Light(100, 44);
    drawSide(side, car);
    assert.ok(side.level.some((value) => value < 0.06), car.id);
  }
});

/** Once round against the clock, as the program does it. */
function timed(nerve, more = {}) {
  const trip = createTrip({ mode: "clock", car: "wren", ...more });
  const passed = [];
  for (let i = 0; i < 60 * 300 && trip.time === null; i += 1) {
    const event = stepTrip(trip, driver(trip.drive, nerve));
    if (event.passed) passed.push(event.passed);
  }
  return { trip, passed };
}

test("a time round is read three times on the way, and ends at the houses", () => {
  const { trip, passed } = timed(0.8);
  assert.equal(trip.time, lap(0.8).time);
  assert.deepEqual(passed.map(({ metres }) => metres), HILL.checks);
  assert.deepEqual(trip.splits, passed.map(({ time }) => time));
  assert.ok(passed.every(({ gap }) => gap === null) && trip.splits.at(-1) < trip.time);
  const before = trip.drive.at;
  assert.deepEqual(stepTrip(trip, { ...REST, gas: 1 }), { round: false, passed: null });
  assert.equal(trip.drive.at, before, "and then it's over");
});

test("your best time drives beside you exactly as you drove it", () => {
  const { trip: slow } = timed(0.6);
  const text = packDrive(slow.recorder);
  assert.ok(text.length < 12_000, `${text.length}`);
  const ghost = unpackDrive(text);
  const best = { time: slow.time, splits: slow.splits };
  // Driven the same way again, they stay together.
  const same = createTrip({ mode: "clock", car: "wren", best, ghost });
  for (let i = 0; i < 60 * 60; i += 1) {
    stepTrip(same, driver(same.drive, 0.6));
    const rival = rivalOf(same);
    assert.ok(Math.abs(rival.at - same.drive.at) < 0.4 && Math.abs(rival.across - same.drive.across) < 0.3, `${i}`);
    assert.ok(Math.abs(gapNow(same)) < 60, `${gapNow(same)}`);
  }
  const { trip: quick, passed } = timed(1, { best, ghost });
  assert.ok(quick.time < best.time && passed.every(({ gap }) => gap < 0));
  assert.equal(ghostAt(ghost, best.time / 1000 + 1), null, "it's gone once it has finished");
  assert.equal(secondsTo(ghost, HILL.length * 3), null);
});

test("Just Drive sets off from anywhere, with no clock and nobody else", () => {
  const trip = createTrip({ mode: "free", car: "cab", at: 1470, best: { time: 100_000, splits: null }, ghost: [[0, 0, 0], [1, 0, 0]] });
  assert.deepEqual([trip.drive.at, trip.drive.car, rivalOf(trip), gapNow(trip)], [1470, "cab", null, null]);
  let rounds = 0;
  for (let i = 0; i < 60 * 240; i += 1) rounds += stepTrip(trip, driver(trip.drive, 0.7)).round ? 1 : 0;
  assert.ok(rounds >= 1 && trip.time === null, "it goes on for as long as you like");
});

test("the other car is drawn, hidden by what's in the way, and never when it's behind you", () => {
  const drive = at(1700, { ahead: 20 });
  const camera = createCamera();
  follow(camera, drive, true);
  const light = (ghost) => {
    const picture = new Light(320, 180);
    drawDrive(picture, drive, camera, { still: true, ghost });
    assert.ok(picture.level.every(Number.isFinite));
    return picture.level.join();
  };
  const without = light(null);
  assert.notEqual(light({ car: "wren", at: 1715, across: -1.5, facing: 0.1 }), without);
  assert.equal(light({ car: "wren", at: 1600, across: 0, facing: 0 }), without);
  for (let place = 0; place < HILL.length; place += 97) {
    const here = at(place, { ahead: 10 });
    const eye = createCamera();
    follow(eye, here, true);
    for (const inside of [false, true]) {
      const picture = new Light(160, 90);
      drawDrive(picture, here, eye, { still: true, inside, ghost: { car: "parcel", at: place + (place % 61), across: 1, facing: 0 } });
      assert.ok(picture.level.every(Number.isFinite), `${place}`);
    }
  }
});

test("times are kept for each car when they're better, and damaged ones are left out", () => {
  const none = parseDrives(null);
  assert.deepEqual([none.inside, none.car, none.alone, hasTime(none)], [false, "wren", false, false]);
  const first = addTime(none, "hill", "cab", 120_400, [30_000, 60_000, 90_000]);
  assert.deepEqual(first.best.hill.cab, { time: 120_400, splits: [30_000, 60_000, 90_000] });
  assert.equal(first.best.hill.wren, null);
  assert.equal(addTime(first, "hill", "cab", 121_000), first);
  assert.equal(addTime(first, "hill", "wren", 900), first, "nobody does it in a second");
  assert.deepEqual(parseDrives(drivesText({ ...first, inside: true, car: "cab" })), { ...first, inside: true, car: "cab" });
  assert.equal(parseDrives(JSON.stringify({ version: 2, car: "toString", best: { hill: { cab: { time: 99_999, splits: [9, 5, 7] } } } })).best.hill.cab.splits, null);
  for (const bad of ["{", "7", '{"version":3,"best":{"hill":{"wren":{"time":99999}}}}', '{"version":1,"best":{"hill":"fast"}}', '{"version":2,"best":{"hill":{"wren":{"time":-4}}}}']) assert.equal(hasTime(parseDrives(bad)), false, bad);
  assert.equal(parseDrives('{"version":2,"car":"toString"}').car, "wren");
  assert.deepEqual([111_340, 59_990, 60_000].map(timeText), ["1:51.3", "0:59.9", "1:00.0"]);
  assert.deepEqual([-420, 1200, 20].map(gapText), ["0.4 ahead", "1.2 behind", "level"]);
});

test("times from before there were six cars are still yours, in the Wren", () => {
  const old = parseDrives('{"version":1,"inside":true,"best":{"hill":119567}}');
  assert.deepEqual([old.inside, old.best.hill.wren], [true, { time: 119_567, splits: null }]);
});

test("a remembered drive belongs to its time, and a damaged one is no drive", () => {
  const recorder = createRecorder();
  for (let i = 0; i < 60; i += 1) record(recorder, { at: i * 0.4, across: -1.25, facing: 0.03 });
  const text = packDrive(recorder);
  assert.deepEqual(unpackDrive(text).at(-1), [19.2, -1.2, 0.03]);
  const raw = addGhost(addGhost("{", "hill", "wren", 100_000, text), "hill", "cab", 110_000, text);
  assert.ok(findGhost(raw, "hill", "wren", 100_000) && findGhost(raw, "hill", "cab", 110_000));
  assert.equal(findGhost(raw, "hill", "wren", 99_000), null);
  for (const bad of [null, "", "1,2", "1,2,x 3,4,5", "5,5,5"]) assert.equal(unpackDrive(bad), null, `${bad}`);
});

test("closing the window keeps a drive that has begun", () => {
  const trip = createTrip({ mode: "free", car: "wren" });
  keepDrive(trip);
  assert.equal(keptDrive(), null);
  trip.drive.moved = true;
  keepDrive(trip);
  assert.equal(keptDrive(), trip);
  keepDrive(null);
});
