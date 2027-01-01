import assert from "node:assert/strict";
import test from "node:test";
import { CARS, createDrive, hitCar, step } from "../src/lib/night-drive.js";
import { parseDrives } from "../src/lib/night-drive-saved.js";
import { BANDS, bandsAt, engineLoop, engineOf, turnsAt } from "../src/lib/night-drive-engine.js";
import { GROUNDS, groundLoop } from "../src/lib/night-drive-ground.js";
import { nearestOf, passedOver, placeOf, spotIn } from "../src/lib/night-drive-heard.js";
import { HALF_ROAD, SEG, findRoad } from "../src/lib/night-drive-roads.js";
import { knockOf, makeDriveSound, soundOf } from "../src/lib/night-drive-sound.js";

const DRY = { rain: 0, wet: 0, snow: 0 };
const WET = { rain: 1, wet: 1, snow: 0 };
const SNOW = { rain: 0, wet: 0, snow: 1 };
const COAST = { gas: 0, brake: 0 };
const rides = (foot) => ({ ride: { ...createDrive().ride, gas: foot } });
const GO = { gas: 1, brake: 0 };
const STOP = { gas: 0, brake: 1 };
const going = (more) => ({ ...createDrive(), moved: true, ahead: 20, revs: 0.6, ...more });
const heard = (more, input = COAST, air = DRY, inside = false) => soundOf(going(more), input, air, inside, CARS.wren);

test("the engine rises with its revs, opens up on the pedal, and lets go to change gear", () => {
  assert.ok(heard({ revs: 0.9 }).engine.revs > heard({ revs: 0.3 }).engine.revs);
  const [on, off, between] = [heard(rides(1), GO), heard({}), heard({ ...rides(1), shifting: 0.1 }, GO)];
  assert.ok(on.engine.level > off.engine.level && on.engine.open > off.engine.open);
  assert.ok(between.engine.level < on.engine.level);
});

test("brakes are heard while they're slowing you, and not once you've stopped", () => {
  assert.ok(heard({}, STOP).brakes.level > 0);
  assert.equal(heard({}).brakes.level, 0);
  assert.equal(heard({ ahead: 0 }, STOP).brakes.level, 0);
  assert.equal(heard({ ahead: 0 }, STOP).squeal.level, 0);
  assert.ok(heard({ ahead: 2 }, STOP).squeal.level > 0);
  assert.equal(heard({ ahead: 2 }, STOP, WET).squeal.level, 0);
});

test("each road sounds like what it's made of, and the weather changes it", () => {
  const [tar, gravel, cobbles, puddle] = ["road", "gravel", "cobbles", "puddle"].map((surface) => heard({ surface }));
  assert.ok(gravel.gravel.level > tar.gravel.level);
  assert.ok(cobbles.cobbles.level > gravel.cobbles.level);
  assert.ok(puddle.water.level > tar.water.level);
  assert.ok(heard({}, COAST, WET).water.level > tar.water.level);
  assert.ok(heard({}, COAST, SNOW).tar.level < tar.tar.level && heard({}, COAST, SNOW).snow.level > 0);
  assert.ok(heard({}, COAST, WET, true).roof.level > heard({}, COAST, WET).roof.level);
  assert.equal(tar.rain.level + tar.roof.level, 0);
});

test("standing still, only the engine and the weather are heard", () => {
  const { engine, rain, roof, ...rest } = heard({ ahead: 0, revs: 0.14 }, COAST, WET);
  assert.ok(engine.level > 0 && rain.level > 0 && roof.level > 0);
  for (const [name, { level }] of Object.entries(rest)) assert.equal(level, 0, name);
});

test("a harder knock is louder, and a rail rings where stone doesn't", () => {
  for (const hit of ["rail", "stone", "post", "thing", "car"]) assert.ok(knockOf(hit, 1).dull.level > knockOf(hit, 0.2).dull.level);
  assert.ok(knockOf("rail", 0.5).rings.length > 0);
  assert.equal(knockOf("stone", 0.5).rings.length, 0);
  assert.deepEqual(knockOf(null, 0.5), knockOf("stone", 0.5));
  assert.deepEqual(knockOf("car", 9), knockOf("car", 1));
});

test("every engine is its own, and its loops have no join", () => {
  assert.equal(new Set(Object.values(CARS).map(engineOf)).size, 6);
  assert.equal(engineOf({ id: "own-1", plan: { engine: "diesel" } }), "diesel");
  for (const id of ["wren", "badger", "enormous", "electric"]) {
    for (const pulling of [true, false]) {
      const data = engineLoop(id, turnsAt(id, 0.4), pulling, 16_000);
      const steps = data.map((x, i) => Math.abs(x - data[(i + data.length - 1) % data.length]));
      assert.ok(data.every(Number.isFinite) && steps[0] <= Math.max(...steps.slice(1)));
      assert.deepEqual(engineLoop(id, turnsAt(id, 0.4), pulling, 16_000), data); // and it's the same every time
    }
  }
  for (const revs of [0, 0.14, 0.3, 0.77, 1, 1.3]) assert.ok(Math.abs(bandsAt(revs).reduce((a, b) => a + b) - 1) < 1e-9);
  assert.equal(bandsAt(BANDS[3])[3], 1);
});

test("the ground can all be made, and none of it is out of hand", () => {
  for (const name of GROUNDS) assert.ok(groundLoop(name, 8000).every((x) => Math.abs(x) < 6), name);
});

test("the sea, the trees and the houses are heard where they are", () => {
  const [coast, forest, town, mast] = ["coast", "forest", "town", "mast"].map(findRoad);
  const at = (i, more) => ({ at: i * SEG, across: 2, facing: 0, ...more });
  const shore = coast.sea[1].findIndex((_, i) => i > 30 && coast.sea[1].slice(i - 20, i + 20).every(Boolean));
  const here = placeOf(coast, at(shore));
  assert.ok(here.sea > 0.4 && here.side > 0.9);
  assert.ok(placeOf(coast, at(shore, { facing: Math.PI })).side < -0.9); // turned round, it's on the other side
  assert.equal(placeOf(forest, at(300)).sea, 0);
  const trees = forest.beside.findIndex((_, i) => i > 30 && forest.beside.slice(i - 10, i + 10).every((kind) => kind === "wood"));
  assert.ok(placeOf(forest, at(trees)).leaves > 0.8 && placeOf(town, at(200)).close > 0.8);
  const top = mast.height.indexOf(Math.max(...mast.height));
  assert.ok(placeOf(mast, at(top)).high > placeOf(mast, at(0)).high);
  const [far, near] = [{}, { place: { ...here, close: 1 } }].map((more) => soundOf(going({}), COAST, DRY, false, CARS.wren, more));
  assert.ok(near.sea.level > far.sea.level && near.echo.level > far.echo.level);
});

test("a car coming nearer is higher, and louder, than one that's gone by", () => {
  const drive = going({ at: 100, across: 2 });
  const first = nearestOf([{ at: 140, across: -2 }], drive, null);
  assert.equal(first.comes, 0);
  const coming = nearestOf([{ at: 139.5, across: -2 }], drive, first);
  const gone = nearestOf([{ at: 60, across: -2 }], drive, nearestOf([{ at: 60.5, across: -2 }], drive, null));
  const sounds = [coming, gone].map((near) => soundOf(drive, COAST, DRY, false, CARS.wren, { near }).passing);
  assert.ok(sounds[0].rate > 1 && sounds[1].rate < 1);
  assert.equal(nearestOf([{ at: 400, across: 2 }], drive, null), null);
  assert.ok(nearestOf([{ at: 100, across: -2 }], drive, null).side < 0);
});

test("a bridge is heard under both axles, a kerb once, and a puddle as you go in", () => {
  const town = findRoad("town");
  const joint = town.beside.findIndex((kind, i) => kind !== "bridge" && town.beside[i + 1] === "bridge");
  const drive = going({ at: (joint - 1) * SEG, across: 2, ahead: 15 });
  const counts = {};
  let before = null;
  for (let i = 0; i < 60; i += 1) {
    for (const { what } of passedOver(town, before, drive)) counts[what] = (counts[what] ?? 0) + 1;
    before = spotIn(drive);
    drive.at += 0.25;
  }
  assert.deepEqual(counts, { joint: 2 });
  const over = (from, to) => passedOver(town, { at: 800, across: 2, surface: "road", ...from }, going({ at: 800.2, across: 2, surface: "road", ...to })).map(({ what }) => what);
  assert.deepEqual(over({ across: HALF_ROAD }, { across: HALF_ROAD + 0.2 }), ["kerb"]);
  assert.deepEqual(over({}, { surface: "puddle" }), ["splash"]);
  assert.deepEqual(over({ surface: "puddle" }, { surface: "puddle" }), []);
});

test("the car says what it has hit, and forgets it", () => {
  const drive = going({ facing: 0.9, across: 5.5 });
  let hit = null;
  for (let i = 0; i < 60 && !hit; i += 1) {
    step(drive, { steer: 1, gas: 1, brake: 0, hand: false });
    hit = drive.hit;
  }
  assert.ok(["rail", "stone", "post"].includes(hit));
  const other = going({});
  hitCar(other, { way: 1, speed: 2 }, 2, 0.2, 4.3);
  assert.equal(other.hit, "car");
  step(other, { steer: 0, ...COAST });
  assert.equal(other.hit, null);
});

test("when a drive stops, everything it started is told to stop, and its gate is shut", async () => {
  const param = () => ({ value: 0, setTargetAtTime(to) { this.value = to; }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const sources = [];
  const gains = [];
  const node = (more = {}) => ({ connect: (to) => to, disconnect() {}, ...more });
  const source = () => {
    const made = node({ frequency: param(), playbackRate: param(), start() {}, stop(at) { this.ends = at ?? 0; } });
    sources.push(made);
    return made;
  };
  const audio = {
    currentTime: 0, sampleRate: 8000,
    createOscillator: source, createBufferSource: source,
    createGain: () => { gains.push(node({ gain: param() })); return gains.at(-1); },
    createConvolver: node, createStereoPanner: () => node({ pan: param() }),
    createDynamicsCompressor: () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createBuffer: (_, length) => ({ duration: 3, getChannelData: () => new Float32Array(length) }),
  };
  const sound = makeDriveSound(audio, node(), CARS.magpie);
  sound.start();
  while (sources.length < 30) await new Promise((done) => setTimeout(done, 10)); // it's made a piece at a time
  sound.set(heard({}, GO, WET));
  sound.thunder(1);
  sound.pops();
  sound.gear();
  for (const what of ["joint", "kerb", "splash"]) sound.over({ what, hard: 1 });
  assert.equal(gains[0].gain.value, 1);
  sound.stop();
  assert.equal(gains[0].gain.value, 0);
  assert.ok(sources.length > 10);
  for (const each of sources) assert.ok(each.ends >= 0);
});

test("whether you've been shown how to drive is kept", () => {
  assert.equal(parseDrives(null).taught, false);
  assert.equal(parseDrives('{"version":3,"taught":true}').taught, true);
  assert.equal(parseDrives('{"version":3,"taught":"yes"}').taught, false);
});
