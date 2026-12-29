import assert from "node:assert/strict";
import test from "node:test";
import { CARS, createDrive, hitCar, step } from "../src/lib/night-drive.js";
import { parseDrives } from "../src/lib/night-drive-saved.js";
import { knockOf, makeDriveSound, soundOf } from "../src/lib/night-drive-sound.js";

const DRY = { rain: 0, wet: 0, snow: 0 };
const WET = { rain: 1, wet: 1, snow: 0 };
const SNOW = { rain: 0, wet: 0, snow: 1 };
const COAST = { gas: 0, brake: 0 };
const GO = { gas: 1, brake: 0 };
const STOP = { gas: 0, brake: 1 };
const going = (more) => ({ ...createDrive(), moved: true, ahead: 20, revs: 0.6, ...more });
const heard = (more, input = COAST, air = DRY, inside = false) => soundOf(going(more), input, air, inside, CARS.wren);

test("the engine rises with its revs, opens up on the pedal, and lets go to change gear", () => {
  assert.ok(heard({ revs: 0.9 }).engine.pitch > heard({ revs: 0.3 }).engine.pitch);
  const [on, off, between] = [heard({}, GO), heard({}), heard({ shifting: 0.1 }, GO)];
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
  assert.ok(gravel.grit.level > tar.grit.level);
  assert.ok(cobbles.thump.level > gravel.thump.level);
  assert.ok(puddle.water.level > tar.water.level);
  assert.ok(heard({}, COAST, WET).water.level > tar.water.level);
  assert.ok(heard({}, COAST, SNOW).hiss.pitch < tar.hiss.pitch);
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

test("when a drive stops, everything it started is told to stop, and its gate is shut", () => {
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
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createBuffer: (_, length) => ({ duration: 3, getChannelData: () => new Float32Array(length) }),
  };
  const sound = makeDriveSound(audio, node());
  sound.start();
  sound.set(heard({}, GO, WET));
  sound.thunder(1);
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
