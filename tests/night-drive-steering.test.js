import test from "node:test";
import assert from "node:assert/strict";
import { CAR_LIST, KNOCK, carOf, createDrive, step } from "../src/lib/night-drive.js";
import { TEMPLATES, copyOf, joinUp, roadOf } from "../src/lib/night-drive-maker.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { Light } from "../src/lib/night-drive-light.js";
import { driveLike } from "../src/lib/night-drive-pace.js";
import { ROADS, along, findRoad } from "../src/lib/night-drive-roads.js";
import { airOf, worldOf } from "../src/lib/night-drive-sky.js";
import { createTrip, stepTrip } from "../src/lib/night-drive-trip.js";
import { asSeen } from "../src/lib/night-drive-turn.js";

/** Somebody on the arrow keys, who presses each one `late` steps after they should, and knows it. `nerve` is how much of the tyres they mean to use. */
function person(nerve, late) {
  const pressed = [];
  let held = 0;
  return (drive) => {
    const road = findRoad(drive.road);
    const speed = Math.max(3, drive.ahead);
    const grip = carOf(drive.car).grip * drive.world.grip * 9.8 * nerve;
    let most = 80;
    for (let ahead = 0; ahead < speed ** 2 / 10 + 20; ahead += 6) most = Math.min(most, Math.sqrt(grip / Math.max(Math.abs(along(road, road.bend, drive.at + ahead)), 0.0005) + 10 * drive.world.grip * ahead));
    // Where the car will be, and which way it'll point, by the time the key takes hold.
    const wait = late / 60;
    const facing = drive.facing + drive.turning * wait - along(road, road.bend, drive.at) * speed * wait;
    const across = drive.across + speed * wait * Math.sin((drive.facing + facing) / 2);
    const look = speed * 0.75 + 4;
    const miss = across - 1.8 + look * Math.sin(facing) - along(road, road.bend, drive.at + speed * wait + look * 0.6) * look * look * 0.5;
    const enough = held ? 0.35 : 0.9;
    held = miss > enough ? -1 : miss < -enough ? 1 : 0;
    pressed.push({ steer: held, gas: speed < most ? 1 : 0, brake: speed > most * 1.12 ? 1 : 0, hand: false });
    return pressed.length > late ? pressed.shift() : { steer: 0, gas: 1, brake: 0, hand: false };
  };
}
/** Once round: how often it touches the edge, how often while steering away from it, and how many seconds it takes. */
function round(road, car, weather, pilot) {
  const drive = createDrive(road, car, 0, worldOf(weather));
  let [knocks, quiet] = [0, 0];
  for (let i = 1; i < 60 * 300; i += 1) {
    const done = step(drive, pilot(drive));
    quiet -= 1;
    if (drive.knock > KNOCK && quiet <= 0) [knocks, quiet] = [knocks + 1, 30];
    if (done) return { knocks, time: i / 60 };
  }
  return { knocks, time: Infinity };
}
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;

const LET_GO = { steer: 0, gas: 0.4, brake: 0, hand: false };
const degrees = (radians) => (radians * 180) / Math.PI;
/** Which way it's pointing, whatever the road's doing. */
const pointing = (drive) => {
  const road = findRoad(drive.road);
  const at = ((drive.at % road.length) + road.length) % road.length;
  return drive.facing + road.heading[Math.floor(at / 4)] + road.bend[Math.floor(at / 4)] * (at % 4);
};

test("let go and it goes on the way it's pointing, in every car, at any speed, on the road and off it", () => {
  for (const { id } of CAR_LIST) for (const speed of [8, 20, 32]) for (const steer of [-1, 1]) for (const across of [0, 12]) {
    const drive = Object.assign(createDrive("airfield", id, 60, worldOf("clear")), { moved: true, ahead: speed, across });
    for (let i = 0; i < 24; i += 1) step(drive, { ...LET_GO, steer });
    for (let i = 0; i < 18; i += 1) step(drive, LET_GO); // the wheel comes back to the middle
    const left = drive.facing;
    assert.ok(degrees(left * steer) > 3, `${id} ${speed}: it turned`);
    for (let i = 0; i < 30; i += 1) step(drive, LET_GO);
    assert.ok(Math.abs(degrees(drive.facing - left)) < 0.3, `${id} ${speed}: ${degrees(left)} then ${degrees(drive.facing)}`);
  }
});

test("a bend never turns the car: with your hands off it goes straight on, and off the road", () => {
  const road = findRoad("hill");
  const drive = Object.assign(createDrive("hill", "wren", 1108, worldOf("clear")), { moved: true, ahead: 22, across: 0 });
  assert.ok(Math.abs(along(road, road.bend, 1140)) < 0.02);
  const from = pointing(drive);
  while (Math.abs(drive.across) < 6.5) step(drive, LET_GO);
  assert.ok(Math.abs(degrees(pointing(drive) - from)) < 2.5, `${degrees(pointing(drive) - from)}`);
  assert.equal(drive.surface, "grass");
});

test("the same key does the same thing wherever the car is, and whichever way the road goes", () => {
  // Beside the edge or in the middle, before a bend or on a straight, it turns by as much.
  const turned = (road, at, across, steer) => {
    const drive = Object.assign(createDrive(road, "wren", at, worldOf("clear")), { moved: true, ahead: 14, across });
    let sum = 0;
    for (let i = 0; i < 24; i += 1) {
      step(drive, { ...LET_GO, steer });
      sum += drive.turning / 60;
    }
    return degrees(sum * steer);
  };
  const all = [["airfield", 60, 0], ["airfield", 60, 8], ["hill", 1150, 0], ["hill", 710, 0], ["coast", 420, -4]].flatMap(([road, at, across]) => [-1, 1].map((steer) => turned(road, at, across, steer)));
  assert.ok(Math.max(...all) - Math.min(...all) < 1.5, all.map((one) => one.toFixed(1)).join());
});

test("there's open ground to drive on where nothing stands in the way, and something to see wherever you're stopped", () => {
  const drive = Object.assign(createDrive("hill", "wren", 1500, worldOf("clear")), { moved: true, ahead: 14, across: 2.7, facing: 0.5 });
  let most = 0;
  for (let i = 0; i < 60; i += 1) {
    step(drive, LET_GO);
    most = Math.max(most, drive.across);
    assert.equal(drive.knock, 0);
  }
  assert.ok(most > 9.4 && drive.surface === "grass", `${most}`);
  for (const { id } of ROADS) for (const road of [findRoad(id), findRoad(`${id}-back`)]) for (const which of [0, 1]) for (let i = 0; i < road.count; i += 1) {
    if (!road.back && road.grassy[which][i]) assert.ok(["open", "field"].includes(road.beside[i]) && Math.abs(road.land[which][i]) < 0.2 && !road.sea[which][i], `${road.id} ${i * 4}`);
    const on = Math.abs(road.wide[which][i] - road.wide[which][(i + 1) % road.count]);
    if (road.grassy[which][i] && road.grassy[which][(i + 1) % road.count]) assert.ok(on < 1.7, `${road.id} ${i * 4}: it opens gently`);
  }
  // The runway's as good as the road.
  const slab = Object.assign(createDrive("airfield", "wren", 100, worldOf("clear")), { moved: true, ahead: 20, across: 16 });
  step(slab, LET_GO);
  assert.equal(slab.surface, "road");
});

test("you can turn right round and drive back, on Night Shift too, and the picture's good all the way", () => {
  for (const mode of ["free", "clock"]) for (const view of ["behind", "bonnet", "inside"]) {
    const trip = createTrip({ mode, road: "airfield", car: "wren", at: 60, weather: "clear" });
    const { drive } = trip;
    const camera = { ...createCamera(), air: airOf("night", "clear") };
    const picture = new Light(160, 90);
    Object.assign(drive, { moved: true, ahead: 6, across: -6, at: 60 });
    let seen = null;
    for (let i = 0; i < 60 * 8 && (seen === null || i < seen + 40); i += 1) {
      const back = asSeen(drive).road === "airfield-back";
      if (back && seen === null) seen = i;
      stepTrip(trip, { ...LET_GO, steer: drive.road === "airfield" && Math.abs(drive.facing) < 3 ? 1 : 0, gas: 0.3 });
      follow(camera, drive, false);
      if (i % 8 === 0 || (seen !== null && i < seen + 3)) drawDrive(picture, drive, camera, { view, others: [{ car: "cab", at: drive.at + 12, across: 0, facing: 0 }] });
      assert.ok(picture.level.every(Number.isFinite), `${mode} ${view} ${i}`);
    }
    assert.ok(seen !== null, `${mode} ${view}: it came round`);
    assert.equal(drive.road, mode === "free" ? "airfield-back" : "airfield");
    const before = drive.at;
    for (let i = 0; i < 60; i += 1) stepTrip(trip, LET_GO);
    assert.ok(mode === "free" ? drive.at > before : drive.at < before, "and goes back the way it came");
  }
});

test("nose to a wall, holding a direction works it free, whichever way you'd like to go", () => {
  for (const { id } of CAR_LIST) for (const [road, at] of [["town", 1060], ["hill", 60], ["coast", 420]]) for (const side of [-1, 1]) for (const steer of [-1, 1]) {
    const drive = Object.assign(createDrive(road, id, at, worldOf("clear")), { moved: true, ahead: 5, across: side * 6, facing: side * 1.5 });
    let steps = 0;
    while (steps < 300 && Math.abs(Math.sin(drive.facing)) > 0.25) {
      step(drive, { steer, gas: 1, brake: 0, hand: false });
      steps += 1;
    }
    assert.ok(steps < 150, `${road} ${id} ${side} ${steer}: ${steps}`);
  }
});

test("somebody who slows for the bends gets round clean on the arrow keys, on any road, in any car or weather", () => {
  for (const { id } of ROADS) {
    const all = ["clear", "snow"].flatMap((weather) => CAR_LIST.map((car) => round(id, car.id, weather, person(0.6, 12)).knocks));
    assert.ok(mean(all) < 0.3, `${id}: ${all}`);
  }
});

test("the roads people make drive the same way as the valley's", () => {
  const plans = [...TEMPLATES.filter(({ id }) => id !== "blank").map((one) => one.plan()), copyOf("coast"), copyOf("hill")];
  for (const [i, plan] of plans.entries()) {
    const { id } = roadOf({ name: `One ${i}`, plan: joinUp(plan) });
    const all = ["wren", "magpie", "parcel"].map((car) => round(id, car, "clear", person(0.6, 12)).knocks);
    assert.ok(mean(all) < 1, `${i}: ${all}`);
  }
});

test("it doesn't drive for you, and the brakes matter", () => {
  for (const { id } of ROADS.filter((road) => road.id !== "airfield" && !road.endless)) {
    const held = round(id, "wren", "clear", () => ({ steer: 0, gas: 1, brake: 0, hand: false }));
    assert.ok(held.time === Infinity || held.knocks > 4, `${id}, never steered: ${held.knocks}`);
    const [good, wild] = [1, 2.2].map((nerve) => ["wren", "magpie", "alderman"].map((car) => round(id, car, "clear", (drive) => driveLike(drive, nerve))));
    assert.ok(mean(good.map(({ knocks }) => knocks)) < 0.5, id);
    assert.ok(mean(wild.map(({ knocks }) => knocks)) > 5 && mean(wild.map(({ time }) => time)) > mean(good.map(({ time }) => time)), `${id}, never braked`);
  }
});

test("the handbrake still throws the tail out, and a quicker car is still quicker to answer", () => {
  for (const { id } of CAR_LIST) {
    const drive = Object.assign(createDrive("airfield", id, 60, worldOf("clear")), { moved: true, ahead: 22 });
    let slide = 0;
    for (let i = 0; i < 100; i += 1) {
      step(drive, { steer: -1, gas: 0.6, brake: 0, hand: i > 10 && i < 45 });
      slide = Math.max(slide, drive.slide);
    }
    assert.ok(slide > 0.8, `${id} ${slide}`);
  }
  const across = (car) => {
    const drive = Object.assign(createDrive("airfield", car, 60, worldOf("clear")), { moved: true, ahead: 22 });
    const from = drive.across;
    for (let i = 0; i < 40; i += 1) step(drive, { steer: -1, gas: 0.5, brake: 0, hand: false });
    return from - drive.across;
  };
  assert.ok(across("magpie") > across("wren") && across("wren") > across("alderman"));
});
