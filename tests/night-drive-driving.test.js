import test from "node:test";
import assert from "node:assert/strict";
import { CARS, createDrive } from "../src/lib/night-drive.js";
import { seatOver } from "../src/lib/night-drive-body.js";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { Light } from "../src/lib/night-drive-light.js";
import { SHOWN, VIEWS, drivesText, nextOf, parseDrives } from "../src/lib/night-drive-saved.js";
import { LAST_HOUR, TIMES, WEATHERS, airOf, hourOf, later, timeAt } from "../src/lib/night-drive-sky.js";
import { createTrip, passTime, stepTrip } from "../src/lib/night-drive-trip.js";

const GO = { steer: 0, gas: 1, brake: 0, hand: false };
const PASSING = { ...parseDrives(null).rules, passing: true };
const [WIDTH, HEIGHT] = [320, 180];
/** A picture of a car on the coast road. */
function frame(car, look = {}, part = {}) {
  const drive = Object.assign(createDrive("coast", car, 300), { moved: true, ahead: 20 }, part);
  const camera = { ...createCamera(), air: airOf("night", "clear") };
  follow(camera, drive, true);
  const picture = new Light(WIDTH, HEIGHT);
  drawDrive(picture, drive, camera, { still: true, ...look });
  return picture.level;
}

test("the night goes by without a jump, from any hour to first light, and stays there", () => {
  for (const { id, name } of TIMES) assert.deepEqual([timeAt(hourOf(id)), airOf(hourOf(id), "rain")], [id, airOf(id, "rain")], name);
  for (const { id } of WEATHERS) for (let hour = 0; hour < LAST_HOUR; hour += 0.01) {
    const [now, next] = [airOf(hour, id), airOf(Math.min(LAST_HOUR, hour + 0.01), id)];
    for (const key of Object.keys(now)) if (key !== "sunAt") assert.ok(Number.isFinite(now[key]) && Math.abs(next[key] - now[key]) < 0.02, `${id} ${hour} ${key}`);
    if (now.sunAt !== next.sunAt) assert.ok(now.sun < 0.001 && next.sun < 0.001, "the sun only moves round while it's down");
  }
  let [hour, steps] = [0, 0];
  for (; hour < LAST_HOUR; steps += 1) hour = later(hour);
  assert.ok(Math.abs(steps / 3600 - 12) < 0.1, `${steps / 3600} minutes`);
  assert.deepEqual([later(hour), timeAt(hour)], [LAST_HOUR, "dawn"]);
});

test("time only passes in Just Drive, when you've let it, and once you've set off", () => {
  const out = (mode, rules, moved = true) => {
    const trip = createTrip({ mode, time: "dusk", rules });
    trip.drive.moved = moved;
    for (let i = 0; i < 600; i += 1) passTime(trip, rules);
    return trip.hour;
  };
  assert.ok(out("free", PASSING) > 0.04);
  assert.deepEqual([out("clock", PASSING), out("friends", PASSING), out("free", { ...PASSING, passing: false }), out("free", PASSING, false)], [0, 0, 0, 0]);
  // It changes how things look, and nothing about how the car drives.
  const [still, going] = [false, true].map((passing) => {
    const trip = createTrip({ mode: "free", road: "town", car: "wren", time: "dusk", rules: { ...PASSING, passing } });
    for (let i = 0; i < 900; i += 1) {
      stepTrip(trip, GO);
      passTime(trip, { ...PASSING, passing });
    }
    return trip.drive;
  });
  assert.deepEqual([still.at, still.across, still.ahead], [going.at, going.across, going.ahead]);
});

test("over the bonnet you see your own car, and the road is clear of it", () => {
  const seen = Object.keys(CARS).map((car) => {
    const { back, up } = seatOver(car);
    assert.ok(back < 1.4 && up > 1.2 && up < 1.8, car);
    const [here, turned] = [frame(car, { view: "bonnet", shown: "nothing" }), frame(car, { view: "bonnet", shown: "nothing" }, { facing: 0.2 })];
    const row = (HEIGHT - 6) * WIDTH;
    assert.deepEqual(here.slice(row + 130, row + 190), turned.slice(row + 130, row + 190), `${car}: it stays put as the road swings`);
    assert.notDeepEqual(here.slice(100 * WIDTH, 105 * WIDTH), turned.slice(100 * WIDTH, 105 * WIDTH));
    return here.slice(row, row + WIDTH).join();
  });
  assert.equal(new Set(seen).size, seen.length, "each its own");
});

test("the screen shows everything, just the speed, or nothing", () => {
  for (const view of ["behind", "bonnet"]) {
    const [all, speed, nothing] = SHOWN.map(([shown]) => frame("wren", { view, shown }));
    const differ = (a, b, left, right) => a.some((value, i) => i >= (HEIGHT - 30) * WIDTH && i % WIDTH >= left && i % WIDTH < right && value !== b[i]);
    assert.deepEqual([differ(all, speed, 0, 110), differ(all, speed, 270, 320), differ(speed, nothing, 270, 320), differ(speed, nothing, 0, 110)], [true, false, true, false], view);
  }
  assert.deepEqual(frame("wren", { view: "inside", shown: "all" }), frame("wren", { view: "inside", shown: "nothing" }), "the dashboard is part of the car");
});

test("the view and what's shown go round, are kept, and are put right when they're damaged", () => {
  assert.deepEqual(VIEWS.map(([id]) => nextOf(VIEWS, id)), ["bonnet", "inside", "behind"]);
  assert.deepEqual(SHOWN.map(([id]) => nextOf(SHOWN, id)), ["speed", "nothing", "all"]);
  const usual = parseDrives(null);
  const kept = parseDrives(drivesText({ ...usual, view: "bonnet", shown: "nothing" }));
  assert.deepEqual([kept.view, kept.shown], ["bonnet", "nothing"]);
  const damaged = parseDrives('{"version":3,"view":"toString","shown":{}}');
  assert.deepEqual([damaged.view, damaged.shown], ["behind", "all"]);
});
