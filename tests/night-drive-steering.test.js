import test from "node:test";
import assert from "node:assert/strict";
import { CAR_LIST, KNOCK, carOf, createDrive, step } from "../src/lib/night-drive.js";
import { TEMPLATES, copyOf, joinUp, roadOf } from "../src/lib/night-drive-maker.js";
import { driveLike } from "../src/lib/night-drive-pace.js";
import { ROADS, along, findRoad } from "../src/lib/night-drive-roads.js";
import { worldOf } from "../src/lib/night-drive-sky.js";

/** Somebody quick on the arrow keys, who presses each one `late` steps after they should. `nerve` is how much of the tyres they mean to use. */
function person(nerve, late) {
  const pressed = [];
  let held = 0;
  return (drive) => {
    const road = findRoad(drive.road);
    const speed = Math.max(3, drive.ahead);
    const grip = carOf(drive.car).grip * drive.world.grip * 9.8 * nerve;
    let most = 80;
    for (let ahead = 0; ahead < speed ** 2 / 10 + 20; ahead += 6) most = Math.min(most, Math.sqrt(grip / Math.max(Math.abs(along(road, road.bend, drive.at + ahead)), 0.0005) + 10 * drive.world.grip * ahead));
    const look = speed * 0.75 + 4;
    const miss = drive.across - 1.8 + look * Math.sin(drive.facing) - along(road, road.bend, drive.at + look * 0.6) * look * look * 0.5;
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

test("somebody quick and late on the keys hardly ever touches the edge, on any road, in any car or weather", () => {
  for (const { id } of ROADS) {
    const all = ["clear", "snow"].flatMap((weather) => CAR_LIST.map((car) => round(id, car.id, weather, person(0.85, 18)).knocks));
    assert.ok(mean(all) < 1.5, `${id}: ${all}`);
  }
});

test("the roads people make drive the same way as the valley's", () => {
  const plans = [...TEMPLATES.filter(({ id }) => id !== "blank").map((one) => one.plan()), copyOf("coast"), copyOf("hill")];
  for (const [i, plan] of plans.entries()) {
    const { id } = roadOf({ name: `One ${i}`, plan: joinUp(plan) });
    const all = ["wren", "magpie", "parcel"].map((car) => round(id, car, "clear", person(0.85, 18)).knocks);
    assert.ok(mean(all) < 2, `${i}: ${all}`);
  }
});

test("it doesn't drive for you, and the brakes matter", () => {
  for (const { id } of ROADS.filter((road) => road.id !== "airfield")) {
    const held = round(id, "wren", "clear", () => ({ steer: 0, gas: 1, brake: 0, hand: false }));
    assert.ok(held.knocks > 4, `${id}, never steered: ${held.knocks}`);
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
