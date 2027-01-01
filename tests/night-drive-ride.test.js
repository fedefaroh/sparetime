import test from "node:test";
import assert from "node:assert/strict";
import { CAR_LIST, createDrive, speedOf, step } from "../src/lib/night-drive.js";
import { createCamera } from "../src/lib/night-drive-draw.js";
import { isRidden } from "../src/lib/night-drive-ride.js";
import { goOn, noteOf } from "../src/lib/night-drive-onward.js";
import { driveLike } from "../src/lib/night-drive-pace.js";
import { HALF_ROAD, ROADS, VERGE } from "../src/lib/night-drive-roads.js";
import { followAround } from "../src/lib/night-drive-seen.js";
import { airOf, worldOf } from "../src/lib/night-drive-sky.js";
import { soundOf } from "../src/lib/night-drive-sound.js";
import { createTrip, stepTrip } from "../src/lib/night-drive-trip.js";

const REST = { steer: 0, gas: 0, brake: 0, hand: false };
const out = (car, part, weather = "clear", at = 1500) => Object.assign(createDrive("hill", car, at, worldOf(weather)), { moved: true, across: 1.8 }, part);
/** How many metres it takes to stop from 45 miles an hour, kept straight. */
function stops(car, weather, across = 1.8) {
  const drive = out(car, { ahead: 20, across }, weather, 0);
  let metres = 0;
  for (let i = 0; i < 900 && drive.ahead > 0.3; i += 1) {
    step(drive, { ...REST, brake: 1 });
    Object.assign(drive, { across, facing: 0, side: 0, turning: 0 });
    metres += drive.ahead / 60;
  }
  return metres;
}

test("the hill, the coast, the town, the forest, the airfield and the mast have springs, both ways, and a road somebody's made drives as it did", () => {
  for (const id of ["hill", "hill-back", "coast", "coast-back", "town", "town-back", "forest", "forest-back", "airfield", "airfield-back", "mast", "mast-back"]) assert.ok(createDrive(id).ride, id);
  for (const { id } of ROADS) assert.ok(isRidden(id), id);
  assert.ok(!isRidden("made-1"));
});

test("wet, grass and snow each take longer to stop on than a dry road", () => {
  for (const { id, rough } of CAR_LIST) {
    const [dry, wet, grass, snow] = [stops(id, "clear"), stops(id, "rain"), stops(id, "clear", 7.2), stops(id, "snow")];
    assert.ok(dry * 1.04 < wet && wet < snow && dry < grass, `${id}: ${[dry, wet, grass, snow].map((m) => m.toFixed(1))}`);
    if (rough < 0.7) assert.ok(grass > dry * 1.15, id);
  }
});

test("letting go slows it, and a hill takes over: up it dies away, and down it runs on until you brake", () => {
  const after = (at, seconds) => {
    const drive = out("wren", { ahead: 14 }, "clear", at);
    for (let i = 0; i < seconds * 60; i += 1) {
      step(drive, REST);
      Object.assign(drive, { across: 1.8, facing: 0, side: 0, turning: 0, at });
    }
    return drive.ahead;
  };
  const places = Array.from({ length: 80 }, (_, i) => after(i * 40, 3));
  const [least, most] = [Math.min(...places), Math.max(...places)];
  assert.ok(least < 9 && most > 14 && most < 17, `${least} ${most}`);
});

test("the nose dips when it brakes and lifts when it pulls away, and it leans out of a turn, a soft car most", () => {
  const most = (car, part, input, key) => {
    const drive = out(car, part);
    let far = 0;
    for (let i = 0; i < 50; i += 1) {
      step(drive, { ...REST, ...input });
      if (Math.abs(drive.ride[key]) > Math.abs(far)) far = drive.ride[key];
    }
    return far;
  };
  for (const { id } of CAR_LIST) {
    assert.ok(most(id, { ahead: 25 }, { brake: 1 }, "pitch") < -0.03 && most(id, {}, { gas: 1 }, "pitch") > 0.015, id);
    const [left, right] = [-1, 1].map((steer) => most(id, { ahead: 20, across: 0 }, { steer, gas: 0.4 }, "roll"));
    assert.ok(left > 0.03 && right < -0.03 && left < 0.2 && right > -0.2, `${id} ${left} ${right}`);
  }
  assert.ok(most("parcel", { ahead: 20 }, { steer: -1 }, "roll") > most("magpie", { ahead: 20 }, { steer: -1 }, "roll") * 2);
});

test("grass shakes the car and a road hardly does, and the springs always settle", () => {
  const moves = (across) => {
    const drive = out("wren", { ahead: 15, across });
    let far = 0;
    for (let i = 0; i < 120; i += 1) {
      step(drive, { ...REST, gas: 0.5 });
      Object.assign(drive, { across, facing: 0 });
      far = Math.max(far, Math.abs(drive.ride.up));
    }
    for (let i = 0; i < 600; i += 1) step(drive, { ...REST, brake: drive.ahead > 0.3 ? 1 : 0 });
    assert.ok(Math.abs(drive.ride.rising) < 0.001 && Math.abs(drive.ride.pitching) < 0.001 && Math.abs(drive.ride.up) < 0.05, `${across}: still`);
    return far;
  };
  assert.ok(moves(7) > moves(1.8) * 2.5);
});

test("you hear the tyres before they let go, and nothing of them going straight", () => {
  const air = airOf("night", "clear");
  const heard = (steer) => {
    const drive = out("magpie", { ahead: 24, across: 0 });
    const list = [];
    for (let i = 0; i < 40; i += 1) {
      step(drive, { ...REST, steer, gas: 0.4 });
      list.push([soundOf(drive, REST, air, false, CAR_LIST[2]).slide.level, drive.slide]);
    }
    return list;
  };
  assert.ok(heard(0).every(([level]) => level < 0.001));
  assert.ok(heard(1).some(([level, slide]) => level > 0.01 && slide < 0.05));
});

test("pushed at a wall from any slant it comes round and drives on, with nobody steering, even in snow", () => {
  for (const { id } of CAR_LIST) for (const weather of ["clear", "snow"]) for (const at of [60, 800, 2600]) for (const side of [-1, 1]) for (const slant of [0.3, 0.7, 1.1]) {
    const drive = out(id, { ahead: 8, across: side * 6, facing: side * slant }, weather, at);
    let steps = 0;
    while (steps < 480 && !(steps > 60 && Math.abs(drive.facing) < 0.25 && speedOf(drive) > 1.5)) {
      step(drive, { ...REST, gas: 1 });
      steps += 1;
    }
    assert.ok(steps < 480, `${id} ${weather} ${at} ${side} ${slant}`);
  }
});

test("a car can always pull away: on the verge, in snow, facing up the steepest of the hill", () => {
  for (const { id } of CAR_LIST) for (const road of ["hill", "hill-back"]) for (let at = 0; at < 3500; at += 100) {
    const drive = Object.assign(createDrive(road, id, at, worldOf("snow")), { moved: true, across: 7, ahead: 0 });
    for (let i = 0; i < 180; i += 1) {
      step(drive, { ...REST, gas: 1 });
      Object.assign(drive, { across: 7, facing: 0, side: 0, turning: 0 });
    }
    assert.ok(drive.ahead > 1.5, `${road} ${id} ${at}: ${drive.ahead}`);
  }
});

test("between two steps it's drawn where it's about to be, and then put back exactly", () => {
  const trip = createTrip({ mode: "free", road: "hill", car: "wren", weather: "clear", rules: { grip: "usual", gravity: "usual", traffic: "busy" } });
  const camera = createCamera();
  let guess = null;
  for (let i = 0; i < 60 * 40; i += 1) {
    const note = noteOf(trip, camera);
    stepTrip(trip, driveLike(trip.drive, 0.8));
    followAround(camera, trip.drive, false);
    const all = () => JSON.stringify([trip.drive.at, trip.drive.across, trip.drive.facing, camera.around.yaw, camera.roll, trip.traffic]);
    if (guess && trip.drive.knock === 0) assert.ok(Math.abs(guess.at - trip.drive.at) < 0.02 && Math.abs(guess.yaw - camera.around.yaw) < 0.01, `${i}`);
    const before = all();
    const putBack = goOn(trip, camera, note, 1);
    guess = trip.drive.knock > 0 ? null : { at: trip.drive.at, yaw: camera.around.yaw };
    putBack();
    assert.equal(all(), before);
  }
});

test("in town it's flagstones either side, as good to drive on as the road, and grass everywhere else", () => {
  const beside = (road) => { const drive = Object.assign(createDrive(road, "wren", 600), { moved: true, ahead: 8, across: 7 }); step(drive, { gas: 0, brake: 0, steer: 0, hand: false }); return drive.surface; };
  assert.deepEqual(["town", "town-back", "hill", "forest"].map(beside), ["pavement", "pavement", "grass", "grass"]);
});

test("the telephone box in town is solid, and so are the walls", () => {
  const drive = Object.assign(createDrive("town", "wren", 50), { moved: true, ahead: 6, across: 7.5 });
  let met = false;
  for (let i = 0; i < 240; i += 1) { step(drive, { gas: 0.5, brake: 0, steer: 0, hand: false }); met ||= drive.hit === "thing"; assert.ok(Math.abs(drive.across) < HALF_ROAD + VERGE); }
  assert.ok(met);
});
