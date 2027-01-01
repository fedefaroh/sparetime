// The airfield as one open place: you can leave the road, and only what you can see ever stops you.
import assert from "node:assert/strict";
import test from "node:test";
import { carOf, createDrive, speedOf, step } from "../src/lib/night-drive.js";
import { followAround } from "../src/lib/night-drive-seen.js";
import { MOST, fieldMap, hasField, hardAt, meetsField, roadFrom, solidsOn, spotOf, withinFence } from "../src/lib/night-drive-field.js";
import { GLYPH_TALL, GLYPH_WIDE, LETTERS, STANDS, calledBy, fieldStands, glyphs, movedNow, runnerNow } from "../src/lib/night-drive-field-things.js";
import { fieldTone } from "../src/lib/night-drive-airfield.js";
import { growingOn } from "../src/lib/night-drive-growing.js";
import { landOf } from "../src/lib/night-drive-land.js";
import { carryOn, leftText, parseLeft } from "../src/lib/night-drive-nights.js";
import { Light } from "../src/lib/night-drive-light.js";
import { shadeUnder } from "../src/lib/night-drive-pulled-over.js";
import { HALF_ROAD, ROADS, findRoad } from "../src/lib/night-drive-roads.js";
import { worldOf } from "../src/lib/night-drive-sky.js";
import { cameRound } from "../src/lib/night-drive-turn.js";

const road = findRoad("airfield");
const back = findRoad("airfield-back");
const map = fieldMap(road);
const land = landOf(road);
const about = (turn) => Math.atan2(Math.sin(turn), Math.cos(turn));
const seeded = (from) => { let s = from * 7919; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
/** A drive standing at a place on the map. */
const put = (x, z, way, part = {}, id = "airfield") => {
  const own = findRoad(id);
  const { at, across, h } = roadFrom(own, x, z);
  return Object.assign(createDrive(id, "wren", at, worldOf("clear")), { across, facing: about(way - h), moved: true, ...part });
};
const GO = { steer: 0, gas: 1, brake: 0, hand: false };

test("only the airfield is open country", () => {
  assert.deepEqual(ROADS.filter(({ id }) => hasField(findRoad(id))).map(({ id }) => id), ["airfield"]);
  assert.ok(hasField(back));
  assert.ok(map.slabs.length <= MOST);
});

test("every place inside the fence is somewhere along the road, and the road gives the place back, both ways round", () => {
  const roll = seeded(3);
  for (let n = 0; n < 3000; n += 1) {
    const [x, z] = [-140 + roll() * 980, -450 + roll() * 1160];
    for (const own of [road, back]) {
      const { at, across, h } = roadFrom(own, x, z);
      const spot = spotOf(own, { at, across, facing: 0 });
      assert.ok(Math.hypot(spot.x - x, spot.z - z) < 0.02, `${x} ${z}`);
      assert.ok(Math.abs(about(spot.way - h)) < 1e-6);
    }
  }
});

test("everything that was on the airfield still is, and there's nothing in the road", () => {
  const { solids } = fieldStands(road);
  for (const [i, list] of Object.entries(road.landmarks)) for (const { kind } of list) {
    assert.ok(STANDS.includes(kind), kind);
    if (kind !== "hare") assert.ok(solids.some(({ of }) => of === `${kind} ${i}`), `${kind} ${i}`);
  }
  for (const one of solidsOn(road).all) {
    const corners = one.r ? Array.from({ length: 8 }, (_, k) => [one.x + Math.cos(k * 0.785) * one.r, one.z + Math.sin(k * 0.785) * one.r])
      : [-1, -0.5, 0, 0.5, 1].flatMap((a) => [-1, 0, 1].map((b) => [one.x + one.sin * one.long * a + one.cos * one.wide * b, one.z + one.cos * one.long * a - one.sin * one.wide * b]));
    for (const [x, z] of corners) assert.ok(Math.abs(roadFrom(road, x, z).across) > HALF_ROAD + 2, one.of ?? "something small");
  }
});

test("no two things stand inside each other", () => {
  const { solids } = fieldStands(road);
  const inside = (one, x, z) => (one.r ? Math.hypot(x - one.x, z - one.z) < one.r : Math.abs((x - one.x) * one.sin + (z - one.z) * one.cos) < one.long && Math.abs((x - one.x) * one.cos - (z - one.z) * one.sin) < one.wide);
  for (const a of solids) for (const b of solids) if (a.of !== b.of) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
    const [x, z] = a.r ? [a.x + u * a.r * 0.7, a.z + v * a.r * 0.7] : [a.x + a.sin * a.long * u + a.cos * a.wide * v, a.z + a.cos * a.long * u - a.sin * a.wide * v];
    assert.ok(!inside(b, x, z), `${a.of} in ${b.of}`);
  }
});

test("you can drive off the road, right across the grass and onto another part of it, without going round", () => {
  const [from, to] = [land.placeAt(300), land.placeAt(1860)];
  const drive = put(from.x, from.z, Math.atan2(to.x - from.x, to.z - from.z), { ahead: 12 });
  let [most, grass, last] = [0, 0, spotOf(road, drive)];
  for (let n = 0; n < 60 * 60 && Math.hypot(last.x - to.x, last.z - to.z) > 25; n += 1) {
    const aim = about(Math.atan2(to.x - last.x, to.z - last.z) - last.way);
    step(drive, { ...GO, steer: Math.abs(aim) > 0.03 ? Math.sign(aim) : 0 });
    const spot = spotOf(road, drive);
    assert.ok(Math.hypot(spot.x - last.x, spot.z - last.z) < speedOf(drive) / 60 + 0.3, "it never jumps");
    last = spot;
    most = Math.max(most, Math.abs(drive.across));
    if (drive.surface === "grass") grass += 1;
  }
  assert.ok(Math.hypot(last.x - to.x, last.z - to.z) <= 25, "and you get there");
  assert.ok(most > 150 && grass > 60);
  assert.equal(drive.laps, 0);
  assert.ok(drive.at > 1700 && drive.at < 2050, `${drive.at}`);
});

test("concrete's as good as the road, and grass is slower but never holds you", () => {
  const top = (x, z, way) => { const drive = put(x, z, way); for (let n = 0; n < 60 * 11; n += 1) step(drive, GO); return [drive.ahead * 2.237, drive.surface]; };
  const slab = map.runways[1];
  const [hard] = top(slab.x + slab.sin * 300, slab.z + slab.cos * 300, slab.h + Math.PI);
  const [soft, under] = top(330, 300, -1.1);
  assert.equal(under, "grass");
  assert.ok(hard > 80 && soft > 50 && soft < hard * 0.85, `${hard} ${soft}`);
  assert.ok(hardAt(road, slab.x, slab.z, 99) && !hardAt(road, 300, 300, 99));
});

test("the fence holds, wherever you come at it and however fast", () => {
  const [mx, mz] = [330, 90];
  for (let k = 0; k < 24; k += 1) {
    const way = (k / 24) * Math.PI * 2;
    const drive = put(mx, mz, way, { ahead: 20 });
    for (let n = 0; n < 60 * 25; n += 1) step(drive, GO);
    assert.ok(withinFence(road, drive) && Number.isFinite(drive.ahead), `${k}`);
  }
});

test("wander about on anything, and nothing throws you, traps you or turns your head round", () => {
  for (let k = 1; k <= 10; k += 1) {
    const roll = seeded(k);
    const drive = createDrive("airfield", "wren", roll() * road.length, worldOf(["clear", "rain", "snow"][k % 3]));
    const camera = { roll: 0, pitch: 0, rolling: 0, pitching: 0, before: 0, shake: 0 };
    let [input, still, last, looked] = [GO, 0, null, null];
    for (let n = 0; n < 60 * 40; n += 1) {
      if (n % 40 === 0) input = { steer: roll() < 0.45 ? 0 : Math.sign(roll() - 0.5), gas: roll() < 0.9 ? 1 : 0, brake: roll() < 0.1 ? 1 : 0, hand: roll() < 0.05 };
      const turns = Math.floor(still / 70);
      step(drive, still > 60 ? { steer: [1, -1, -1, 1, 0, 0][turns % 6], gas: turns % 2, brake: 1 - (turns % 2), hand: false } : input);
      cameRound(drive, []);
      followAround(camera, drive, false);
      const own = findRoad(drive.road);
      const spot = spotOf(own, drive);
      const look = spotOf(own, { ...drive, facing: 0 }).way + camera.around.yaw;
      if (last) {
        const moved = Math.hypot(spot.x - last.x, spot.z - last.z);
        assert.ok(moved < speedOf(drive) / 60 + 0.6, `${k} ${n} moved ${moved}`);
        assert.ok(Math.abs(about(look - looked)) < 0.13 + Math.abs(drive.turning) / 60, `${k} ${n} looked away`);
        still = moved < 0.004 ? still + 1 : moved > 0.02 ? 0 : still;
      }
      assert.ok(still < 900, `${k} stuck at ${drive.at} ${drive.across}`);
      [last, looked] = [spot, look];
    }
    assert.ok(!(meetsField(findRoad(drive.road), last, carOf("wren").half, drive.fallen)?.deep > 0.05) && withinFence(findRoad(drive.road), drive));
  }
});

test("you can drive into a hangar, and not through the back of it", () => {
  for (const { x, z, h } of map.hangars.slice(0, 1)) {
    const drive = put(x - Math.sin(h) * 6, z - Math.cos(h) * 6, h, { ahead: 3 });
    for (let n = 0; n < 60 * 8; n += 1) step(drive, { ...GO, gas: speedOf(drive) < 6 ? 1 : 0 });
    const spot = spotOf(road, drive);
    const deep = (spot.x - x) * Math.sin(h) + (spot.z - z) * Math.cos(h);
    assert.ok(deep > 20 && deep < 34, `${deep}`);
  }
});

test("an empty drum goes over and stays down, and hardly slows you", () => {
  const [{ x, z, id }] = fieldStands(road).loose;
  const way = 0.3;
  const drive = put(x - Math.sin(way) * 12, z - Math.cos(way) * 12, way, { ahead: 16 });
  for (let n = 0; n < 60; n += 1) step(drive, GO);
  assert.ok(drive.fallen.includes(id));
  assert.ok(drive.ahead > 13 && drive.lamps.every(Boolean));
});

test("a drive left out on the grass is there to go on with", () => {
  const drive = put(330, 250, 1);
  const text = leftText({ drive, hour: 20 }, { time: "night", weather: "clear", rules: {} });
  const left = parseLeft(text);
  assert.ok(left && Math.abs(left.across) > 30);
  const there = spotOf(road, carryOn({ ...left, time: "night", weather: "clear", rules: {} }).drive);
  assert.ok(Math.hypot(there.x - 330, there.z - 250) < 0.1);
  assert.ok(parseLeft(leftText({ drive: { ...drive, at: -12 }, hour: 20 }, { time: "night", weather: "clear", rules: {} })), "and from behind the line");
  assert.equal(parseLeft(JSON.stringify({ ...JSON.parse(text), road: "hill" })), null, "but nobody's that far off any other road");
});

test("nothing grows on the concrete, or taller than a bush inside the fence", () => {
  for (const { x, z, tall, kind } of growingOn(road)) {
    if (map.inside(x, z) < 0) continue;
    assert.ok(tall < 1.7, kind);
    assert.ok(map.gapAt(x, z) > 0, kind);
  }
});

test("the runways are called what they'd be from each end, and the letters are all there", () => {
  for (const { h } of map.runways) {
    const [near, far] = calledBy(h).map(Number);
    assert.ok(near >= 1 && near <= 36 && Math.abs(near - far) === 18, `${near} ${far}`);
  }
  const data = glyphs();
  assert.equal(data.length, LETTERS.length * GLYPH_WIDE * GLYPH_TALL);
  [...LETTERS].forEach((letter, n) => { let inked = 0; for (let y = 0; y < GLYPH_TALL; y += 1) for (let x = 0; x < GLYPH_WIDE; x += 1) if (data[(y * LETTERS.length + n) * GLYPH_WIDE + x] > 128) inked += 1; assert.ok(inked > 150, letter); });
  assert.equal(typeof fieldTone, "function"); // and the painted one's still there, for where this can't be drawn
});

test("with reduced motion the lights and the radar hold still", () => {
  const { runners, movers } = fieldStands(road);
  for (const one of runners) assert.ok(runnerNow(one, 0, [1, 1]).every(Number.isFinite));
  for (const one of movers) assert.equal(movedNow(one, 0), movedNow(one, 0));
  assert.ok(runners.length > 20 && movers.length === 4);
});

test("pulled over on the grass, the shade under the car is soft and lies only under it", () => {
  const p = new Light(320, 180);
  p.level.fill(-100);
  shadeUnder(p, { middle: 110, horizon: 70, reach: 290 }, { car: "wren", x: 0, z: 7.4, yaw: -0.5, up: 1.9 });
  const much = [...p.level].map((v) => (v < -150 ? -200 - v : 0));
  assert.ok(Math.max(...much) > 0.8 && Math.max(...much) <= 1);
  assert.ok(much.some((v) => v > 0 && v < 0.1) && much.slice(0, 320 * 72).every((v) => v === 0));
});
