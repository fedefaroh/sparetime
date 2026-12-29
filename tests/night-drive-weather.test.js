import assert from "node:assert/strict";
import test from "node:test";
import { createCamera, drawDrive, follow } from "../src/lib/night-drive-draw.js";
import { Light } from "../src/lib/night-drive-light.js";
import { HALF_ROAD, ROADS, WIDER, findRoad, outBy } from "../src/lib/night-drive-roads.js";
import { WEATHERS, airOf, lightningAt, worldOf } from "../src/lib/night-drive-sky.js";
import { flashAt, windAt } from "../src/lib/night-drive-weather.js";
import { createDrive, step } from "../src/lib/night-drive.js";

const picture = (weather, { still = false, ticks = 400, road = "coast", hour = "night" } = {}) => {
  const drive = Object.assign(createDrive(road, "wren", 700, worldOf(weather)), { moved: true, ahead: 18, ticks, travelled: ticks * 0.3 });
  const camera = { ...createCamera(), air: airOf(hour, weather) };
  for (let i = 0; i < 40; i += 1) follow(camera, drive, true);
  const light = new Light(320, 180);
  drawDrive(light, drive, camera, { still, shown: "nothing" });
  return light.level;
};
const apart = (a, b) => a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length;

test("every weather looks like itself, and a storm isn't just rain", () => {
  const all = WEATHERS.map(({ id }) => [id, picture(id)]);
  for (const [id, level] of all) assert.ok(level.every(Number.isFinite), id);
  for (const [id, one] of all) for (const [other, two] of all) if (id < other) assert.ok(apart(one, two) > 0.02, `${id} and ${other}: ${apart(one, two)}`);
});

test("with reduced motion nothing falls, drifts or flashes, but it's still that weather", () => {
  const strike = Array.from({ length: 2000 }, (_, i) => i).find((tick) => lightningAt(tick)?.since === 3);
  for (const { id } of WEATHERS) assert.equal(apart(picture(id, { still: true, ticks: 400 }), picture(id, { still: true, ticks: strike })), 0, id);
  assert.ok(apart(picture("rain", { still: true }), picture("clear", { still: true })) > 0.02);
});

test("lightning comes up once and goes, never flickers, and only in a storm", () => {
  const storm = airOf("night", "storm");
  let [last, falling, strikes] = [0, false, 0];
  for (let tick = 0; tick < 20_000; tick += 1) {
    const now = flashAt(tick, storm);
    assert.ok(now >= 0 && now <= 1);
    if (now > last && last === 0) [falling, strikes] = [false, strikes + 1];
    if (now < last) falling = true;
    assert.ok(!(falling && now > last), `${tick} flickers`);
    last = now;
    assert.equal(flashAt(tick, airOf("night", "rain")), 0);
  }
  assert.ok(strikes > 20 && strikes < 20_000 / 180, `${strikes}`);
  assert.ok(windAt(400, storm) > windAt(400, airOf("night", "rain")) * 3);
});

test("the road is wider, and what stands beside it stands further out", () => {
  assert.ok(HALF_ROAD > 5.5);
  assert.deepEqual([outBy(0), outBy(5), outBy(-5)], [0, 5 + WIDER, -5 - WIDER]);
  for (let m = -30; m < 30; m += 0.25) assert.ok(outBy(m + 0.25) > outBy(m), "nothing changes places");
  assert.ok(ROADS.every(({ id }) => findRoad(id)));
});

test("a held key keeps the car turning, and it comes straight when you let go", () => {
  for (const [car, speed] of [["wren", 12], ["wren", 25], ["alderman", 20], ["magpie", 32]]) {
    const drive = Object.assign(createDrive("airfield", car, 60, worldOf("clear")), { moved: true, ahead: speed, across: 4 });
    const turned = [];
    for (let i = 0; i < 42; i += 1) {
      step(drive, { steer: -1, gas: 0.35, brake: 0, hand: false });
      turned.push(-drive.facing);
    }
    for (let i = 6; i < turned.length; i += 6) assert.ok(turned[i] > turned[i - 6], `${car} ${speed}: it stops turning`);
    const most = turned.at(-1);
    for (let i = 0; i < 75; i += 1) step(drive, { steer: 0, gas: 0.35, brake: 0, hand: false });
    assert.ok(most > 0.15 && Math.abs(drive.facing) < most * 0.12, `${car} ${speed}: ${most} then ${drive.facing}`);
  }
});
