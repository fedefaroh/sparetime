// The mountain as one real place: what holds it up, what's built on it, and what stops you at the edge.
import assert from "node:assert/strict";
import test from "node:test";
import { createDrive, milesAnHour, step } from "../src/lib/night-drive.js";
import { growingOn } from "../src/lib/night-drive-growing.js";
import { landOf } from "../src/lib/night-drive-land.js";
import { TALL } from "../src/lib/night-drive-mountain.js";
import { faceAt, hasPeak, peakOf } from "../src/lib/night-drive-peak.js";
import { PEAK_KINDS, peakStands } from "../src/lib/night-drive-peak-things.js";
import { ROADS, SEG, edgeAt, findRoad } from "../src/lib/night-drive-roads.js";
import { worldOf } from "../src/lib/night-drive-sky.js";

const road = findRoad("mast");
const land = landOf(road);
const { peak } = land;
const made = peakStands(road);

test("only the mast road goes up the mountain", () => {
  assert.deepEqual(ROADS.filter(({ id }) => hasPeak(findRoad(id))).map(({ id }) => id), ["mast"]);
  assert.ok(hasPeak(findRoad("mast-back")));
  assert.ok(!hasPeak({ ...road, made: true }), "a road somebody's made is never on it");
  for (const { id } of ROADS) if (id !== "mast") assert.equal(landOf(findRoad(id)).peak, null, id);
});

test("the land falls a long way from the top, and there's a tarn in the hollow", () => {
  const top = land.placeAt(2040);
  assert.ok(top.y > 110);
  let low = Infinity;
  for (let n = 0; n < 360; n += 1) for (const far of [200, 320, 440]) low = Math.min(low, land.groundAt(top.x + Math.sin(n) * far, top.z + Math.cos(n) * far).y);
  assert.ok(top.y - low > 105, `it drops ${top.y - low}`);
  assert.ok(peak.within(peak.tarn.x, peak.tarn.z) && land.groundAt(peak.tarn.x, peak.tarn.z).y < land.water - 1);
  assert.ok(peak.tarn.room > 300, "and it's nowhere near the road");
});

test("rock never comes nearer than the edge, which is what stops you", () => {
  for (let n = 0; n < 20_000; n += 1) {
    const [metres, high] = [n * 0.37, 0.5 + (n % 90) / 10];
    const back = faceAt(metres, ((n * 7) % 100) / 100 * high, high);
    assert.ok(back >= 0.04 && back < 3.4, `${back} at ${metres}`);
  }
});

test("there's always something to see at the edge: rock, a bank, a wall, a rail or the wood", () => {
  for (let i = 0; i < road.count; i += 1) for (const which of [0, 1]) {
    const beside = road.beside[i];
    assert.ok(land.banks[which][i] >= 0.4 || ["wall", "houses", "wood", "open"].includes(beside), `${i * SEG} ${which} ${beside}`);
  }
});

test("everything up there stands on the ground, whole, and clear of the road", () => {
  assert.ok(made.pile.place.every(Number.isFinite));
  for (const kind of PEAK_KINDS) assert.ok(Object.values(road.landmarks).flat().some((one) => one.kind === kind), kind);
  const { place } = made.pile;
  let high = 0;
  for (let n = 0; n < place.length; n += 3) high = Math.max(high, place[n + 1]);
  assert.ok(Math.abs(high - (land.placeAt(2108).y + TALL + 7)) < 1.5, "the mast's as tall as it says");
  for (let n = 0; n < place.length; n += 9) {
    const [x, y, z] = place.slice(n, n + 3);
    const { out, i } = land.groundAt(x, z);
    if (y < road.height[i] + 4 && y > road.height[i] - 1) assert.ok(out > -3.9, `${x} ${z} is ${out} out`);
  }
  for (let n = 0; n < made.wires.length; n += 6) assert.ok(land.groundAt(made.wires[n + 3], made.wires[n + 5]).out > 1, "no wire comes down in the road");
});

test("the red lights are a long way up it", () => {
  assert.equal(made.runners.length, 5);
  assert.ok(made.runners.some(({ at }) => at[1] > land.placeAt(2108).y + TALL));
});

test("nothing tall grows near the top, and nothing at all in the road or the tarn", () => {
  const growing = growingOn(road);
  for (const { x, y, z, tall, kind } of growing) {
    if (tall > 4) assert.ok(y < 88, `${kind} at ${y}`);
    if (tall > 1.6) { const { out, shore } = land.groundAt(x, z); assert.ok(out > 0 && shore > 0, `${kind} ${out} ${shore}`); }
  }
  assert.ok(growing.filter(({ kind }) => kind === "pine" || kind === "conifer").length > 6000);
});

test("it's the same mountain the other way", () => {
  assert.equal(peakOf(road, land.map), peak);
  const back = findRoad("mast-back");
  for (const thing of back.solid) assert.ok(road.solid.some(({ out, round, long }) => out === -thing.out && round === thing.round && long === thing.long));
});

test("the climb works the car, and the way down needs the brakes", () => {
  const held = (at, ahead, pedals, seconds) => {
    const drive = Object.assign(createDrive("mast", "alderman", at, worldOf("clear")), { ahead, moved: true });
    for (let n = 0; n < 60 * seconds; n += 1) step(Object.assign(drive, { across: 2.7, facing: 0, side: 0, turning: 0 }), { steer: 0, gas: 0, brake: 0, hand: false, ...pedals });
    return milesAnHour(drive);
  };
  assert.ok(held(1100, 0, { gas: 1 }, 9) < held(3900, 0, { gas: 1 }, 9) * 0.87);
  assert.ok(held(2900, 10, {}, 12) > 28, "it runs away with you");
  assert.ok(held(1100, 10, {}, 8) < 8, "and dies away going up");
});

test("the van stops you where it stands", () => {
  const drive = Object.assign(createDrive("mast", "wren", 2068, worldOf("clear")), { across: -11.2, ahead: 9, moved: true });
  for (let n = 0; n < 240; n += 1) step(drive, { steer: 0, gas: 0.4, brake: 0, hand: false });
  assert.ok(Math.abs(drive.across) <= edgeAt(road, drive.at, drive.across));
  assert.ok(drive.at < 2084 - 4.1 || Math.abs(drive.across) < 10, `${drive.at} ${drive.across}`);
});
