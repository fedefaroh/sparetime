import test from "node:test";
import assert from "node:assert/strict";
import { CARS, createDrive, milesAnHour, speedOf, step } from "../src/lib/night-drive.js";
import { HALF_ROAD, ROADS, SEG, VERGE, along, nameAt, slopeAt } from "../src/lib/night-drive-roads.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { KINDS, drawPlace } from "../src/lib/night-drive-places.js";
import { dashParts } from "../src/lib/night-drive-dash.js";
import { Light } from "../src/lib/night-drive-light.js";
import { addTime, drivesText, keepDrive, keptDrive, parseDrives, timeText } from "../src/lib/night-drive-saved.js";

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
function lap(nerve) {
  const drive = createDrive();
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
  const [careful, quick, wild] = [0.5, 1, 1.4].map(lap);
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

test("times are kept when they're better, and damaged ones are left out", () => {
  const none = parseDrives(null);
  assert.deepEqual(none, { inside: false, best: { hill: null } });
  const first = addTime(none, "hill", 120_400);
  assert.equal(first.best.hill, 120_400);
  assert.equal(addTime(first, "hill", 121_000), first);
  assert.equal(addTime(first, "hill", 900), first, "nobody does it in a second");
  assert.deepEqual(parseDrives(drivesText({ ...first, inside: true })), { inside: true, best: { hill: 120_400 } });
  for (const bad of ["{", "7", '{"version":2,"best":{"hill":99999}}', '{"version":1,"best":{"hill":"fast"}}', '{"version":1,"best":{"hill":-4}}']) assert.equal(parseDrives(bad).best.hill, null, bad);
  assert.deepEqual([111_340, 59_990, 60_000].map(timeText), ["1:51.3", "0:59.9", "1:00.0"]);
});

test("closing the window keeps a drive that has begun", () => {
  keepDrive(createDrive());
  assert.equal(keptDrive(), null);
  const drive = at(100);
  keepDrive(drive);
  assert.equal(keptDrive(), drive);
  keepDrive(null);
});
