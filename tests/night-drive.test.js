import test from "node:test";
import assert from "node:assert/strict";
import { CARS, CAR_LIST, createDrive, milesAnHour, speedOf, step } from "../src/lib/night-drive.js";
import { HALF_ROAD, ROADS, SEG, VERGE, WIDER, along, edgeAt, findRoad, nameAt, outBy, slopeAt } from "../src/lib/night-drive-roads.js";
import { createCamera, dashGrain, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { KINDS, drawPlace } from "../src/lib/night-drive-places.js";
import { PLANTS, drawSprite, plant } from "../src/lib/night-drive-scenery.js";
import { GROUNDS, crossingTone, fieldTone, planField } from "../src/lib/night-drive-airfield.js";
import { cragTop, mastFrom } from "../src/lib/night-drive-mountain.js";
import { WOODS } from "../src/lib/night-drive-forest.js";
import { valleyOf } from "../src/lib/night-drive-valley.js";
import { SHOPS, planTown } from "../src/lib/night-drive-town.js";
import { COVERS, drawCover } from "../src/lib/night-drive-covers.js";
import { dashParts } from "../src/lib/night-drive-dash.js";
import { Light } from "../src/lib/night-drive-light.js";
import { BODY_IDS } from "../src/lib/night-drive-body.js";
import { createRecorder, ghostAt, packDrive, record, secondsTo, unpackDrive } from "../src/lib/night-drive-ghost.js";
import { drawParked, drawSide } from "../src/lib/night-drive-parked.js";
import { changeWorld, createTrip, gapNow, othersOf, stepTrip, toBeat } from "../src/lib/night-drive-trip.js";
import { addGhost, addTime, bestOf, drivesText, findGhost, gapText, gapTo, hasTime, keepDrive, keptDrive, matchText, parseDrives, parseMatch, quickestOn, timeText } from "../src/lib/night-drive-saved.js";
import { GRAVITIES, GRIPS, TIMES, WEATHERS, airOf, easeAir, lightningAt, worldOf } from "../src/lib/night-drive-sky.js";
import { PACERS, paceRound } from "../src/lib/night-drive-pace.js";
import { createTraffic, seeTraffic, stepTraffic } from "../src/lib/night-drive-traffic.js";
import { addTurn, createMatch, namesProblem, nextTurn, parsePlayers, rivalsIn, standings, tidyName } from "../src/lib/night-drive-friends.js";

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
    if (drive.knock > 1.6) knocks += 1; // a post is a tap
    if (drive.lamps.includes(false)) broken = 1;
  }
  return { time: drive.last, knocks, broken };
}

test("every road goes once round, meets itself, and is never too steep or too tight", () => {
  assert.deepEqual(ROADS.map(({ id }) => id), ["hill", "town", "coast", "forest", "airfield", "mast"]);
  for (const road of ROADS) {
    const turned = road.bend.reduce((sum, bend) => sum + bend * SEG, 0);
    assert.ok(Math.abs(Math.abs(turned) - Math.PI * 2) < 1e-3, `${road.id} ${turned}`);
    assert.ok(Math.abs(road.height[0] - road.height.at(-1)) < 1, `${road.id}: no step at the join`);
    for (let i = 0; i < road.count; i += 1) {
      assert.ok(Math.abs(slopeAt(road, i * SEG)) < 0.16, `${road.id}: too steep at ${i * SEG}`);
      assert.ok(Math.abs(road.bend[i]) * (HALF_ROAD + VERGE) < 0.6, `${road.id}: folds over itself at ${i * SEG}`);
    }
  }
  assert.ok(HILL.boards.some((side) => side === 1) && HILL.boards.some((side) => side === -1));
});

test("every part of every road has a name, and what stands by it stands clear", () => {
  assert.deepEqual([0, 900, HILL.length * 2 + 2900, -5].map((at) => nameAt(HILL, at)), ["The last houses", "The second hairpin", "The bridge", "The last houses"]);
  for (const road of ROADS) {
    road.names.forEach(([from], i) => assert.ok(from < road.length && (!i || from > road.names[i - 1][0]), road.id));
    assert.ok(road.checks.length === 3 && road.checks.every((at, i) => at > (road.checks[i - 1] ?? 0) && at < road.length));
    assert.equal(new Set(road.starts.map((at) => nameAt(road, at))).size, 4, `${road.id}: four different places to start`);
    // Nothing is built on a bank or over a drop, but for what stands well out in the sea. Owls aren't built: they sit on the fence.
    for (const [i, things] of Object.entries(road.landmarks)) for (const { kind, out } of things) {
      assert.ok(KINDS.includes(kind) && Math.abs(outBy(out)) > HALF_ROAD + VERGE, `${road.id}: ${kind} is off the road`);
      assert.ok(Math.abs(road.land[out > 0 ? 1 : 0][i]) < 0.6 || (road.sea[out > 0 ? 1 : 0][i] && Math.abs(out) > 30) || (kind === "owl" && road.land[out > 0 ? 1 : 0][i] < 0 && Math.abs(outBy(out)) < HALF_ROAD + VERGE + 0.1), `${road.id}: ${kind} at ${i * SEG}`);
    }
  }
});

test("every landmark draws, near and far", () => {
  for (const kind of KINDS) for (const scale of [0.8, 6, 40]) {
    const picture = new Light(120, 90);
    drawPlace(picture, kind, [60, 80, scale], 0.3, 90, 0.8, -1, 40);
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
    const drive = at(1500, { ahead: 21 }); // clear of the lay-by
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
  const [careful, quick, wild] = [0.5, 1, 2.2].map((nerve) => lap(nerve));
  assert.deepEqual([careful.knocks, quick.knocks], [0, 0]);
  assert.ok(careful.time > 125_000 && careful.time < 155_000, `${careful.time}`);
  assert.ok(quick.time < careful.time - 15_000 && quick.time > 95_000, `${quick.time}`);
  assert.ok(wild.knocks > 3 && wild.time > quick.time, "the brakes matter");
});

/** An ordinary person on the arrow keys: a quarter of a second late, never quite sure where they are, and correcting too much. */
function person(road, car, seed) {
  const drive = createDrive(road.id, car, 0, worldOf("clear"));
  const pressed = [];
  let [chance, knocks, last] = [seed, 0, -99];
  const about = () => (chance = (chance * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60 * 400 && drive.laps < 1; i += 1) {
    if (i % 6 === 0) {
      const speed = Math.max(3, speedOf(drive));
      let most = 60;
      for (let ahead = 0; ahead < (speed * speed) / 14 + 8; ahead += SEG) most = Math.min(most, Math.sqrt((0.75 * 9.8) / Math.max(Math.abs(along(road, road.bend, drive.at + ahead)), 0.0008) + 12 * ahead));
      const look = speed * 0.7;
      const miss = drive.across - 1.2 + look * Math.sin(drive.facing) - along(road, road.bend, drive.at + look * 0.6) * look * look * 0.5 + (about() - 0.5) * 0.9;
      pressed.push({ ...REST, steer: Math.abs(miss) < 0.7 ? 0 : -Math.sign(miss), gas: speed < most * (0.95 + about() * 0.15) ? 1 : 0, brake: speed > most * 1.12 ? 1 : 0 });
    }
    step(drive, pressed[Math.max(0, pressed.length - 3)]);
    if (drive.knock > 1.2 && i - last > 30) [knocks, last] = [knocks + 1, i];
  }
  return { knocks, round: drive.laps };
}

test("an ordinary person on the arrow keys gets round every road without crashing all the time", () => {
  for (const road of ROADS) for (const car of ["wren", "badger", "cab"]) {
    const goes = [77, 154, 231].map((seed) => person(road, car, seed));
    assert.ok(goes.every(({ round }) => round === 1), `${road.id} ${car}`);
    const knocks = goes.reduce((sum, go) => sum + go.knocks, 0) / 3;
    assert.ok(knocks <= 6, `${road.id} ${car}: ${knocks} knocks`);
  }
});

test("a tap moves you over and it settles straight, but nothing drives for you", () => {
  for (const speed of [10, 20, 30]) {
    const drive = Object.assign(createDrive("airfield", "wren", 60, worldOf("clear")), { moved: true, ahead: speed, across: 0 });
    run(drive, 0.3, { ...REST, steer: 1, gas: 0.4 });
    run(drive, 1.5, { ...REST, gas: 0.4 });
    assert.ok(drive.across > 0.6 && drive.across < 2.4 && Math.abs(drive.facing) < 0.04, `${speed}: ${drive.across} ${drive.facing}`);
  }
  // Hands off and flat out, the first real bend has you.
  const drive = createDrive("hill", "wren", 0, worldOf("clear"));
  let off = 0;
  run(drive, 60, () => {
    if (Math.abs(drive.across) > HALF_ROAD) off += 1;
    return { ...REST, gas: 1 };
  });
  assert.ok(off > 600);
});

test("walls hold, a hard one breaks the lamp on that side, and the last houses mend it", () => {
  const drive = at(HILL.length - 60, { ahead: 30, facing: 0.5, across: 3 + WIDER });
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
      assert.ok(Math.abs(drive.across) <= edgeAt(HILL, drive.at, drive.across) - CARS.wren.half + 0.3 && Math.abs(drive.facing) <= 1.3 && speedOf(drive) < 70);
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

test("it can be drawn anywhere on the road, at any size, from behind, over the bonnet and from inside", () => {
  const radio = { on: true, name: "Night Train", dial: 0.3 };
  for (const [width, height] of [[320, 180], [172, 270], [420, 130]]) {
    const picture = new Light(width, height);
    for (let place = 0; place < HILL.length; place += 212) {
      for (const view of ["behind", "bonnet", "inside"]) {
        const drive = at(place, { ahead: 25, facing: (place % 7) / 5 - 0.6, across: 4, slide: 1, spray: 1 });
        const camera = createCamera();
        follow(camera, drive, false);
        drawDrive(picture, drive, camera, { view, radio });
        assert.ok(picture.level.every(Number.isFinite), `${place} ${view}`);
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

test("the road can be read at night, with or without lamps", () => {
  // Down the middle of your own lane and along the painted edge, near and far, on every road.
  for (const road of ROADS) for (const time of ["night", "late"]) {
    let [lane, count] = [0, 0];
    for (let place = 40; place < road.length; place += 260) {
      const drive = Object.assign(createDrive(road.id, "wren", place, worldOf("clear")), { moved: true, ahead: 15 });
      const camera = { ...createCamera(), air: airOf(time, "clear") };
      follow(camera, drive, true);
      const picture = new Light(320, 180);
      drawDrive(picture, drive, camera, { still: true, shown: "nothing" });
      for (const row of [92, 100, 110]) for (let x = 130; x < 190; x += 1) [lane, count] = [lane + Math.min(1, picture.level[row * 320 + x]), count + 1];
    }
    assert.ok(lane / count > 0.2, `${road.id} ${time}: ${lane / count}`);
  }
});

test("there are street lamps to find your way by, and what they stand beside isn't the sea", () => {
  for (const road of ROADS) {
    const lamps = [...road.lamps];
    assert.ok(road.id === "airfield" || lamps.filter(Boolean).length > 8, road.id);
    lamps.forEach((lamp, i) => assert.ok(!lamp || road.beside[i] === "bridge" || !road.sea[lamp - 1][i], `${road.id} ${i * SEG}`));
  }
});

test("every plant and rock draws at any size, and never below the ground in front of it", () => {
  for (const kind of PLANTS) for (const tall of [2, 30, 400]) {
    const picture = new Light(100, 80);
    drawSprite(picture, plant(kind, 6), 50, 70, tall, 1, 0.2, 0.1, 60);
    assert.ok(picture.level.every(Number.isFinite), kind);
    assert.ok(picture.level.slice(60 * 100).every((value) => value === 0), kind);
    assert.ok(tall < 30 || picture.level.some((value) => value > 0.2), kind);
  }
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
  const onGrass = (id) => run(Object.assign(createDrive("hill", id, 1640), { across: 7, moved: true }), 5, (drive) => { drive.across = 7; drive.facing = 0; return { ...REST, gas: 1 }; }).ahead;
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
  const rivals = [{ ...best, notes: ghost, car: "wren", name: "Your best", who: "your best" }];
  const same = createTrip({ mode: "clock", car: "wren", best, rivals });
  for (let i = 0; i < 60 * 60; i += 1) {
    stepTrip(same, driver(same.drive, 0.6));
    const [rival] = othersOf(same);
    assert.ok(Math.abs(rival.at - same.drive.at) < 0.4 && Math.abs(rival.across - same.drive.across) < 0.3, `${i}`);
    assert.ok(Math.abs(gapNow(same)) < 60, `${gapNow(same)}`);
  }
  const { trip: quick, passed } = timed(1, { best, rivals });
  assert.ok(quick.time < best.time && passed.every(({ gap }) => gap < 0));
  assert.equal(ghostAt(ghost, best.time / 1000 + 1), null, "it's gone once it has finished");
  assert.equal(secondsTo(ghost, HILL.length * 3), null);
});

test("Just Drive sets off from anywhere, with no clock and nobody else", () => {
  const trip = createTrip({ mode: "free", car: "cab", at: 1470, best: { time: 100_000, splits: null }, rivals: [{ name: "Sam", notes: [[0, 0, 0], [1, 0, 0]] }] });
  assert.deepEqual([trip.drive.at, trip.drive.car, othersOf(trip).length, gapNow(trip), toBeat(trip)], [1470, "cab", 0, null, null]);
  let rounds = 0;
  for (let i = 0; i < 60 * 240; i += 1) rounds += stepTrip(trip, driver(trip.drive, 0.7)).round ? 1 : 0;
  assert.ok(rounds >= 1 && trip.time === null, "it goes on for as long as you like");
});

test("the other car is drawn, hidden by what's in the way, and never when it's behind you", () => {
  const drive = at(1700, { ahead: 20 });
  const camera = createCamera();
  follow(camera, drive, true);
  const light = (...others) => {
    const picture = new Light(320, 180);
    drawDrive(picture, drive, camera, { still: true, others });
    assert.ok(picture.level.every(Number.isFinite));
    return picture.level.join();
  };
  const without = light();
  assert.notEqual(light({ car: "wren", at: 1715, across: -1.5, facing: 0.1 }), without);
  assert.equal(light({ car: "wren", at: 1600, across: 0, facing: 0 }), without);
  for (let place = 0; place < HILL.length; place += 97) {
    const here = at(place, { ahead: 10 });
    const eye = createCamera();
    follow(eye, here, true);
    for (const view of ["behind", "bonnet", "inside"]) {
      const picture = new Light(160, 90);
      drawDrive(picture, here, eye, { still: true, view, others: [{ car: "parcel", at: place + (place % 61), across: 1, facing: 0, name: "Sam" }, { car: "cab", at: place + 3, across: -2, facing: Math.PI }] });
      assert.ok(picture.level.every(Number.isFinite), `${place}`);
    }
  }
});

test("times are kept for each road, car and weather when they're better, and damaged ones are left out", () => {
  const none = parseDrives(null);
  assert.deepEqual([none.view, none.car, none.road, none.time, none.weather, none.beside, hasTime(none)], ["behind", "wren", "hill", "night", "rain", "best", false]);
  const first = addTime(none, "hill", "cab", "snow", 120_400, [30_000, 60_000, 90_000]);
  assert.deepEqual(bestOf(first, "hill", "cab", "snow"), { time: 120_400, splits: [30_000, 60_000, 90_000] });
  assert.deepEqual([bestOf(first, "hill", "cab", "rain"), bestOf(first, "town", "cab", "snow")], [null, null]);
  assert.equal(addTime(first, "hill", "cab", "snow", 121_000), first);
  assert.equal(addTime(first, "hill", "wren", "rain", 900), first, "nobody does it in a second");
  const more = { ...addTime(first, "hill", "wren", "clear", 110_000), view: "bonnet", shown: "speed", road: "coast", weather: "fog", rules: { ...none.rules, gravity: "moon", passing: true }, rounds: 3 };
  assert.deepEqual(parseDrives(drivesText(more)), more);
  assert.deepEqual(quickestOn(more, "hill"), { road: "hill", car: "wren", weather: "clear", time: 110_000 });
  const damaged = parseDrives('{"version":3,"car":"toString","road":"moon","time":7,"weather":"constructor","beside":"x","rules":{"grip":"toString"},"players":7,"rounds":9,"best":{"hill/cab/rain":{"time":99999,"splits":[9,5,7]},"hill/cab/x":{"time":99999},"hill/wren/rain/x":{"time":99999},"town/wren/fog":{"time":-4}}}');
  assert.deepEqual(damaged, { ...none, best: { "hill/cab/rain": { time: 99_999, splits: null } } });
  for (const bad of ["{", "7", "null", '{"version":1,"best":{"hill":"fast"}}', '{"version":2,"best":{"hill":{"wren":{"time":-4}}}}', '{"version":4,"best":{"hill/wren/rain":{"time":99999}}}']) assert.equal(hasTime(parseDrives(bad)), false, bad);
  assert.deepEqual([111_340, 59_990, 60_000].map(timeText), ["1:51.3", "0:59.9", "1:00.0"]);
  assert.deepEqual([-420, 1200, 20].map(gapText), ["0.4 ahead", "1.2 behind", "level"]);
  assert.deepEqual([-420, 1200, 20].map((gap) => gapTo(gap, "Sam")), ["0.4 ahead of Sam", "1.2 behind Sam", "level with Sam"]);
});

test("times from before are still yours: they were all in the rain", () => {
  assert.deepEqual(parseDrives('{"version":1,"inside":true,"best":{"hill":119567}}').best, { "hill/wren/rain": { time: 119_567, splits: null } });
  assert.deepEqual(['{"version":3,"inside":true}', '{"version":3,"inside":false}', '{"version":3,"inside":true,"view":"bonnet"}', '{"version":3,"view":"moon","shown":7}'].map((raw) => parseDrives(raw).view), ["inside", "behind", "bonnet", "behind"]);
  const two = parseDrives('{"version":2,"car":"cab","alone":true,"best":{"hill":{"cab":{"time":120400,"splits":[30000,60000,90000]},"wren":null}}}');
  assert.deepEqual([two.car, two.beside, two.best], ["cab", "nobody", { "hill/cab/rain": { time: 120_400, splits: [30_000, 60_000, 90_000] } }]);
});

test("a remembered drive belongs to its time, and a damaged one is no drive", () => {
  const recorder = createRecorder();
  for (let i = 0; i < 60; i += 1) record(recorder, { at: i * 0.4, across: -1.25, facing: 0.03 });
  const text = packDrive(recorder);
  assert.deepEqual(unpackDrive(text).at(-1), [19.2, -1.2, 0.03]);
  const raw = addGhost(addGhost(JSON.stringify({ version: 1, drives: { "hill/wren": { time: 100_000, drive: text } } }), "hill/cab/snow", 110_000, text), "town/cab/fog", 60_000, text);
  assert.ok(findGhost(raw, "hill/wren/rain", 100_000) && findGhost(raw, "hill/cab/snow", 110_000));
  assert.equal(findGhost(raw, "hill/wren/rain", 99_000), null);
  let many = raw;
  for (let i = 0; i < 60; i += 1) many = addGhost(many, `hill/wren/${i}`, 100_000, text);
  assert.equal(Object.keys(JSON.parse(many).drives).length, 40, "it never fills the device up");
  for (const bad of [null, "", "1,2", "1,2,x 3,4,5", "5,5,5"]) assert.equal(unpackDrive(bad), null, `${bad}`);
});

test("closing the window keeps a drive that has begun and isn't over", () => {
  const out = { mode: "free", trip: createTrip({ mode: "free", car: "wren" }) };
  keepDrive(out);
  assert.equal(keptDrive(), null);
  out.trip.drive.moved = true;
  keepDrive(out);
  assert.equal(keptDrive(), out);
  out.trip.time = 100_000;
  keepDrive(out);
  assert.equal(keptDrive(), null);
});

test("every road under every sky can be drawn", () => {
  const picture = new Light(200, 120);
  for (const road of ROADS) for (const { id: time } of TIMES) for (const { id: weather } of WEATHERS) {
    for (let place = 0; place < road.length; place += 331) {
      const drive = Object.assign(createDrive(road.id, "badger", place), { moved: true, ahead: 20, ticks: place * 3, spray: 1 });
      const camera = { ...createCamera(), air: airOf(time, weather) };
      follow(camera, drive, false);
      drawDrive(picture, drive, camera, { view: place % 2 === 1 ? "inside" : "behind", shown: "nothing" });
      assert.ok(picture.level.every(Number.isFinite), `${road.id} ${time} ${weather} ${place}`);
    }
  }
  for (const { id: weather } of WEATHERS) {
    drawParked(picture, CARS.cab, { tick: 9, air: airOf("dawn", weather) });
    assert.ok(picture.level.every(Number.isFinite), weather);
  }
});

test("the weather comes in, not on, and lightning stays where it struck", () => {
  const air = airOf("night", "clear");
  const goal = airOf("dawn", "snow");
  easeAir(air, goal);
  assert.ok(air.snow > 0 && air.snow < 0.05);
  for (let i = 0; i < 600; i += 1) easeAir(air, goal);
  for (const key of Object.keys(goal)) assert.ok(Math.abs(air[key] - goal[key]) < 0.01 * Math.max(1, goal[key]), key);
  const strikes = Array.from({ length: 60 * 60 }, (_, tick) => lightningAt(tick)).filter((bolt) => bolt?.since === 0).length;
  assert.ok(strikes >= 5 && strikes <= 14, `${strikes} in a minute`);
});

test("wet, snow, ice and the Moon all take longer to stop on, and the dry less", () => {
  const stops = (world) => {
    const drive = Object.assign(createDrive("airfield", "wren", 100, world), { moved: true, across: 0, ahead: 25 });
    const from = drive.at;
    for (let i = 0; i < 6000 && drive.ahead > 0.4; i += 1) { drive.across = 0; drive.facing = 0; step(drive, { ...REST, brake: 1 }); }
    return drive.at - from;
  };
  const [dry, wet, storm, snow] = ["clear", "rain", "storm", "snow"].map((weather) => stops(worldOf(weather)));
  assert.ok(dry < wet && wet < storm && storm < snow, `${[dry, wet, storm, snow]}`);
  assert.ok(stops(worldOf("rain", { grip: "ice" })) > snow && stops(worldOf("rain", { gravity: "moon" })) > wet);
  assert.equal(worldOf("clear").puddles, false);
});

test("whatever the rules, the car stays on the road and the numbers stay numbers", () => {
  for (const road of ROADS) for (const [grip] of GRIPS) for (const [gravity] of GRAVITIES) {
    const trip = createTrip({ mode: "free", road: road.id, car: "magpie", at: 200, weather: "snow", rules: { grip, gravity, traffic: "busy" } });
    for (let i = 0; i < 900; i += 1) {
      stepTrip(trip, { steer: Math.sin(i / 25), gas: 1, brake: 0, hand: i % 200 < 20 });
      assert.ok(Math.abs(trip.drive.across) < edgeAt(findRoad(trip.drive.road), trip.drive.at, trip.drive.across) + 1 && Math.abs(trip.drive.ahead) < 90 && Number.isFinite(trip.drive.at + trip.drive.facing + trip.drive.side), `${road.id} ${grip} ${gravity}`);
    }
  }
});

test("the drivers beside you get round every road in any weather, clean, and the quick one is quicker", () => {
  for (const road of ROADS) for (const weather of ["clear", "snow"]) {
    const [steady, quick] = PACERS.map(({ nerve }) => paceRound(road.id, "wren", worldOf(weather), nerve));
    assert.ok(quick.time < steady.time - 5000, `${road.id} ${weather}`);
    assert.equal(quick.splits.length, 3);
    assert.ok(unpackDrive(packDrive(quick)));
  }
  assert.deepEqual(paceRound("town", "cab", worldOf(), 0.5), paceRound("town", "cab", worldOf(), 0.5));
});

test("the other cars keep to their side, keep apart, and can be hit", () => {
  const drive = Object.assign(createDrive("coast", "wren", 0), { moved: false });
  const traffic = createTraffic("coast", 14);
  assert.equal(new Set(traffic.map(({ way }) => way)).size, 2);
  drive.across = 6; // out of their way
  for (let i = 0; i < 60 * 90; i += 1) stepTraffic(traffic, drive);
  for (const [i, one] of traffic.entries()) {
    assert.ok(one.across * one.way > 0 && Number.isFinite(one.place));
    for (const other of traffic.slice(i + 1)) if (other.way === one.way) {
      const apart = (((one.place - other.place) % 3592) + 3592) % 3592;
      assert.ok(Math.min(apart, 3592 - apart) > 3, "not inside one another");
    }
  }
  const trip = createTrip({ mode: "free", car: "wren", road: "airfield", at: 100, rules: { traffic: "some" } });
  Object.assign(trip.drive, { moved: true, ahead: 25, across: -2.1 });
  Object.assign(trip.traffic[0], { place: 116, way: -1, speed: 12, across: -2.1 });
  let hardest = 0;
  for (let i = 0; i < 60; i += 1) { stepTrip(trip, REST); hardest = Math.max(hardest, trip.drive.knock); }
  assert.ok(hardest > 10 && trip.drive.ahead < 5 && trip.drive.lamps.includes(false), `${hardest} ${trip.drive.ahead}`);
  assert.ok(seeTraffic(trip.traffic, trip.drive).every(({ at: place }) => Math.abs(place - trip.drive.at) <= 1530));
  changeWorld(trip, "snow", { grip: "ice", gravity: "usual", traffic: "none" });
  assert.deepEqual([trip.traffic.length, trip.drive.world.puddles], [0, false]);
});

test("friends take turns, everyone who's been stays out there, and the best go counts", () => {
  const players = [{ name: "  Ana  ", car: "wren" }, { name: "Sam", car: "cab" }, { name: "Jo", car: "badger" }];
  let match = createMatch({ players, rounds: 2, road: "town", time: "dusk", weather: "fog" });
  assert.deepEqual([match.players[0].name, nextTurn(match), rivalsIn(match)], ["Ana", { player: 0, round: 0 }, []]);
  const notes = [[0, 0, 0], [5, 0.5, 0.01], [9, 0, 0]];
  const splits = [20_000, 40_000, 60_000];
  const go = (time) => { match = addTurn(match, time === null ? { time, splits: [], notes: null } : { time, splits, notes }); };
  [80_000, 75_000, null].forEach(go);
  assert.deepEqual(standings(match).map(({ name, time }) => [name, time]), [["Sam", 75_000], ["Ana", 80_000], ["Jo", null]]);
  assert.deepEqual(rivalsIn(match).map(({ name }) => name), ["Sam", "Ana"]);
  assert.deepEqual(nextTurn(match), { player: 0, round: 1 });
  assert.deepEqual(parseMatch(matchText(match)), match, "a closed window keeps the match");
  assert.equal(toBeat(createTrip({ mode: "friends", road: "town", car: "wren", rivals: rivalsIn(match) })).who, "Sam");
  [70_000, 90_000, 72_000].forEach(go);
  assert.equal(nextTurn(match), null);
  assert.equal(addTurn(match, { time: 30_000 }), match);
  assert.deepEqual(standings(match).map(({ name }) => name), ["Ana", "Jo", "Sam"]);
  for (const over of [matchText(match), null, "{", '{"version":1,"road":"town","turns":7}']) assert.equal(parseMatch(over), null);
});

test("names are tidied, and there are always two to four drivers", () => {
  assert.equal(tidyName("  a   very long name indeed "), "a very long");
  assert.equal(parsePlayers(null).length, 2);
  assert.deepEqual(parsePlayers([{ name: 7, car: "toString" }, {}, {}, {}, {}]).map(({ car }) => car), ["wren", "alderman", "magpie", "parcel"]);
  assert.match(namesProblem(parsePlayers(null)), /needs a name/);
  assert.match(namesProblem([{ name: "Sam" }, { name: " sam " }]), /same name/);
  assert.equal(namesProblem([{ name: "Sam" }, { name: "Ana" }]), null);
});

test("the pictures for the front draw at any shape, with any car, and are always the same", () => {
  assert.deepEqual(COVERS, ["town", "coast", "valley"]);
  for (const which of COVERS) {
    for (const [width, height] of [[380, 214], [170, 96], [120, 200]]) {
      const picture = new Light(width, height);
      drawCover(picture, which, "wren");
      assert.ok(picture.level.every(Number.isFinite), `${which} ${width}`);
    }
    const [one, two, other] = ["wren", "wren", "parcel"].map((car) => {
      const picture = new Light(320, 180);
      drawCover(picture, which, car);
      return picture.level.join();
    });
    assert.equal(one, two);
    assert.notEqual(one, other, `${which}: your own car is in it`);
  }
});

test("the town is planned once: every street is built, each part its own way, and the square opens out", () => {
  const road = findRoad("town");
  const plan = planTown(road);
  assert.equal(planTown(road), plan);
  for (const [which, side] of plan.entries()) {
    for (let i = 0; i < road.count; i += 1) assert.equal(Boolean(side[i]), road.beside[i] === "street", `${which} ${i}`);
    const buildings = [...new Set(side.filter(Boolean))];
    assert.ok(buildings.length > 30, `${buildings.length}`);
    for (const { from, bays, eaves, line } of buildings) {
      assert.ok(from + bays <= road.count && eaves > 4 && eaves < 16 && line > 7);
      for (let k = 0; k < bays; k += 1) assert.equal(side[from + k].from, from);
    }
  }
  const at = (metres, which) => plan[which][Math.floor(metres / 4)];
  assert.deepEqual([at(90, 0).kind, at(420, 0).kind, at(580, 1).kind, at(1040, 0).kind, at(1200, 1).kind, at(1400, 0).kind], ["grand", "old", "station", "mill", "arcade", "terrace"]);
  assert.ok(at(90, 0).line > 20 && at(240, 0).line < 8);
  for (const [name] of SHOPS) assert.match(name, /^[A-Z ]{4,11}$/);
});

test("the town draws the same way twice, everywhere along it", () => {
  for (const [time, weather] of [["night", "clear"], ["dawn", "snow"], ["dusk", "fog"]]) {
    for (let at = 0; at < 1620; at += 45) {
      const [one, two] = [0, 1].map(() => {
        const picture = new Light(200, 112);
        const drive = createDrive("town", "wren", at);
        const camera = { ...createCamera(), air: airOf(time, weather) };
        follow(camera, drive, true);
        drawDrive(picture, drive, camera, { still: true, shown: "nothing" });
        return picture.level;
      });
      assert.ok(one.every(Number.isFinite), `${time} ${weather} ${at}`);
      assert.deepEqual(one, two);
    }
  }
});

test("the valley is a real place under the hill: the road closes on the map, and nobody lives on it", () => {
  const road = findRoad("hill");
  const { x, z, homes, bridge, floor } = valleyOf(road);
  assert.ok(Math.hypot(x[road.count] - x[0], z[road.count] - z[0]) < 0.1);
  // Sharing out what was left over must not stretch the road anywhere you'd notice.
  for (let i = 0; i < road.count; i += 1) assert.ok(Math.abs(Math.hypot(x[i + 1] - x[i], z[i + 1] - z[i]) - SEG) < 1.6, `${i}`);
  assert.ok(floor < road.low && bridge.floor < road.height[Math.floor(2930 / SEG)]);
  assert.equal(homes.filter(({ kind }) => kind === "church").length, 1);
  assert.ok(homes.length > 50);
  for (const home of homes) for (let i = 0; i < road.count; i += 3) assert.ok(Math.hypot(x[i] - home.x, z[i] - home.z) >= 55);
  assert.ok(road.turf[Math.floor(600 / SEG)] && !road.turf[Math.floor(1100 / SEG)] && road.bare[Math.floor(1550 / SEG)]);
});

test("the hill draws the same way twice, everywhere along it", () => {
  for (const [time, weather] of [["night", "clear"], ["dawn", "snow"], ["late", "fog"]]) {
    for (let at = 0; at < 3500; at += 90) {
      const [one, two] = [0, 1].map(() => {
        const picture = new Light(200, 112);
        const drive = createDrive("hill", "wren", at);
        const camera = { ...createCamera(), air: airOf(time, weather) };
        follow(camera, drive, true);
        drawDrive(picture, drive, camera, { still: true, shown: "nothing" });
        return picture.level;
      });
      assert.ok(one.every(Number.isFinite), `${time} ${weather} ${at}`);
      assert.deepEqual(one, two);
    }
  }
});

test("the forest has different woods, and no branch hides the road", () => {
  const road = findRoad("forest");
  assert.ok(new Set(road.woods).size >= 5);
  for (const wood of road.woods) assert.ok(WOODS[wood], wood);
  for (const { trees } of Object.values(WOODS)) {
    assert.ok(Math.abs(trees.reduce((sum, [, share]) => sum + share, 0) - 1) < 1e-9);
    for (const [kind] of trees) assert.ok(PLANTS.includes(kind), kind);
  }
  // Drawn with the branches and again without them, the lower half, where the road is, comes out the same.
  const { roof } = WOODS.oaks;
  const drawn = (at, time, weather, cover) => {
    WOODS.oaks.roof = cover;
    const picture = new Light(320, 180);
    const drive = createDrive("forest", "wren", at);
    const camera = { ...createCamera(), air: airOf(time, weather) };
    follow(camera, drive, true);
    drawDrive(picture, drive, camera, { still: true, shown: "nothing" });
    assert.ok(picture.level.every(Number.isFinite), `${time} ${weather} ${at}`);
    return picture.level;
  };
  let changed = 0;
  try {
    for (const [time, weather] of [["night", "clear"], ["dusk", "snow"], ["late", "fog"]]) for (let at = 700; at < 1150; at += 45) {
      const [open, covered] = [drawn(at, time, weather, 0), drawn(at, time, weather, roof)];
      covered.forEach((value, n) => {
        if (value === open[n]) return;
        changed += 1;
        assert.ok(n < 320 * 90, `${time} ${weather} ${at}: row ${Math.floor(n / 320)}`);
      });
    }
  } finally {
    WOODS.oaks.roof = roof;
  }
  assert.ok(changed > 5000, "the branches are there");
});

test("the airfield has runways with paint on them, and something to see at the edge of the course", () => {
  const road = findRoad("airfield");
  const plan = planField(road);
  assert.equal(plan.length, road.count);
  assert.equal(new Set(plan.map(({ from }) => road.grounds[nameAt(road, from + 1)] ?? "grass")).size, Object.keys(GROUNDS).length);
  for (const here of plan) assert.ok(["rope", "tyres", "drums"].includes(here.edge));
  // A course only crosses another runway where it's straight, or the two wouldn't meet square.
  for (const at of road.crossings) for (let i = Math.floor((at - 40) / SEG); i < (at + 40) / SEG; i += 1) assert.ok(Math.abs(road.bend[i]) < 0.002, `${at}`);
  // The two ends of one runway are eighteen apart; these two aren't the same one.
  const names = [...new Set(plan.map(({ name }) => name).filter(Boolean))];
  assert.equal(names.length, 2);
  for (const name of names) assert.match(name, /^(0[1-9]|[12][0-9]|3[0-6])$/);
  // Paint and lights never lie on the course itself, where they'd be taken for its own lines.
  let painted = 0;
  plan.forEach((here, i) => {
    for (let m = -30; m <= 30; m += 0.7) {
      const [tone, paint] = fieldTone(here, m, i * SEG + 1, 20);
      assert.ok(tone > 0 && tone < 1);
      if (paint) { painted += 1; assert.ok(Math.abs(outBy(m)) > HALF_ROAD + VERGE); }
    }
  });
  assert.ok(painted > 500);
});

test("everything on the airfield stands clear of the course", () => {
  const road = findRoad("airfield");
  const half = { hangar: 12, airliner: 11, bomber: 15.1, tower: 7.2, huts: 9.8, biplane: 4.6, engine: 4, bowser: 3.4, caravan: 3, radar: 3.6, tail: 5, lights: 2.7, tank: 3, sock: 3.8, searchlight: 1.5, hare: 0.3 };
  for (const list of Object.values(road.landmarks)) for (const { kind, out } of list) assert.ok(Math.abs(outBy(out)) - half[kind] > HALF_ROAD + VERGE, `${kind} ${out}`);
});

test("the mast stays put: it never jumps as you drive, and it's where the road brings you", () => {
  const road = findRoad("mast");
  const [index] = Object.entries(road.landmarks).find(([, list]) => list.some(({ kind }) => kind === "mast"));
  const { out } = road.landmarks[index].find(({ kind }) => kind === "mast");
  // Which way it is and how far, from every metre of the road, turning with the road in the bends.
  let last = null;
  for (let at = 0; at <= road.length; at += 1) {
    const start = at % road.length;
    const i = Math.floor(start / SEG);
    const [side, deep] = mastFrom(road, { start, across: 0, facing: road.heading[i] + road.bend[i] * (start % SEG) });
    const now = { away: Math.hypot(side, deep), way: Math.atan2(side, deep) + road.heading[i] + road.bend[i] * (start % SEG) };
    if (last) assert.ok(Math.abs(now.away - last.away) < 1.6, `${at} m: ${last.away} to ${now.away}`);
    if (last && now.away > 60) assert.ok(Math.abs(Math.sin(now.way - last.way)) < 0.03, `${at} m turns`);
    last = now;
  }
  const [side, deep] = mastFrom(road, { start: index * SEG, across: 0, facing: road.heading[index] });
  assert.ok(Math.abs(side - outBy(out)) < 0.01 && Math.abs(deep) < 0.01);
});

test("the mountain is high: cliffs over the road, and a valley with a lake a long way under it", () => {
  const road = findRoad("mast");
  assert.ok(road.high - road.low > 100);
  const map = valleyOf(road);
  assert.ok(map.lake && map.homes.length > 60);
  for (const { x, z } of map.homes) assert.ok(Math.hypot(x - map.lake.x, z - map.lake.z) > map.lake.wide);
  for (let at = 0; at < road.length; at += 1) {
    assert.ok(cragTop(at) >= 1 && cragTop(at) < 2.5);
    assert.ok(Math.abs(cragTop(at) - cragTop(at + 1)) < 0.4);
  }
  // Water comes down where there's a cliff for it to come down.
  for (const at of road.falls) {
    const i = Math.floor(at / SEG);
    assert.ok([0, 1].some((which) => road.land[which][i] > 0.9) && !road.turf[i], `${at}`);
  }
  const places = Object.values(road.landmarks).flat();
  for (const kind of ["observatory", "refuge", "weather", "owl", "goat", "barrier"]) assert.ok(places.some((one) => one.kind === kind), kind);
});

test("you can see a runway coming before you cross it, and nowhere else is the road marked like one", () => {
  const road = findRoad("airfield");
  const plan = planField(road);
  for (const at of road.crossings) {
    const here = plan[Math.floor(at / SEG)];
    assert.ok(crossingTone(here, 1, at + 8), "its own surface, right across the road");
    const bars = Array.from({ length: 40 }, (_, i) => crossingTone(plan[Math.floor((at - 20.85) / SEG)], i / 10, at - 20.85)).filter(Boolean);
    assert.ok(bars.length > 30, `bars to wait at, before ${at}`);
    assert.equal(crossingTone(here, 1, at + 40), null);
  }
  const plain = plan.filter(({ crossing }) => crossing === null);
  assert.ok(plain.length > plan.length * 0.8);
  assert.equal(crossingTone(plain[0], 0, 100), null);
});
