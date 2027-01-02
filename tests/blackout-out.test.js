import assert from "node:assert/strict";
import test from "node:test";
import { createEverybody } from "../src/lib/blackout-everybody.js";
import { DOOR_AT, OUT, WIDE, heardOut, openWay, outAt } from "../src/lib/blackout-out.js";
import { clear } from "../src/lib/blackout-rules.js";
import { LESSONS, PAD, YARD_LESSONS, capOn, readOn, usesHere } from "../src/lib/blackout-words.js";
import { createYard } from "../src/lib/blackout-yard.js";
import { pushOf } from "../src/lib/gamepad.js";

test("you go out through the door, once it's open, and never jump", () => {
  let before = outAt(0);
  assert.equal(before.open, 0);
  for (let t = 1 / 120; t <= OUT + 0.01; t += 1 / 120) {
    const at = outAt(t);
    assert.ok(at.z <= before.z + 1e-9 && before.z - at.z < 0.04 && Math.abs(at.yaw - before.yaw) < 0.04, `at ${t}`);
    if (at.z < DOOR_AT + 0.75) assert.ok(at.open > 0.9 && Math.abs(at.x) < WIDE / 2 - 0.3 && Math.abs(at.yaw) < 0.01, `through it at ${t}`);
    before = at;
  }
  // And it ends exactly where the night begins: nothing left to put right.
  const end = outAt(OUT);
  for (const one of ["x", "yaw", "pitch", "up", "roll", "low"]) assert.ok(Math.abs(end[one]) < 1e-6, one);
  assert.equal(end.z, outAt(99).z);
});

test("each thing on the way out is heard once, and boards before the ground outside", () => {
  const all = [];
  for (let t = 0; t < OUT; t += 0.011) all.push(...heardOut(t, t + 0.011));
  assert.equal(all.filter((one) => one === "latch").length, 1);
  assert.equal(all.filter((one) => one === "door").length, 1);
  assert.ok(all.includes("board") && all.includes("foot") && all.lastIndexOf("board") < all.indexOf("foot"));
  assert.ok(all.indexOf("latch") < all.indexOf("door"));
});

test("you don't come out facing a wall", () => {
  for (const place of ["street", "orchard", "hotel", "airfield", "forest", "mast"]) {
    for (let n = 0; n < 12; n += 1) {
      const w = createEverybody({ hard: "fair", place }), yaw = openWay(w);
      assert.ok(Number.isFinite(yaw));
      assert.ok(clear(w.x, 1.3, w.z, w.x - Math.sin(yaw) * 4, 1.3, w.z - Math.cos(yaw) * 4), `${place} ${w.x} ${w.z}`);
    }
  }
});

test("a controller's buttons go wherever a key was written", () => {
  assert.equal(capOn(null, "E"), "E");
  assert.equal(capOn("xbox", "E"), "X");
  assert.equal(capOn("playstation", "E"), "Square");
  assert.equal(capOn("nintendo", "Q"), "X");
  assert.equal(capOn("xbox", "Left stick"), "Left stick");
  assert.equal(readOn("xbox", "Hold E to throw the switch"), "Hold X: Throw the switch");
  assert.equal(readOn(null, "Hold E to throw the switch"), "Hold E to throw the switch");
  for (const one of [...LESSONS, ...YARD_LESSONS]) assert.equal(Boolean(one.pad), Boolean(one.keys));
  assert.equal(new Set(PAD.map(([, , at]) => at)).size, PAD.length);
});

test("one button uses what's in front of you, and loads your gun when nothing is", () => {
  const w = createYard({ kit: [{ kind: "rifle", fit: "plain" }, { kind: "pistol", fit: "plain" }] });
  w.yard.byGuns = false;
  assert.equal(usesHere(w), false);
  w.yard.byGuns = true;
  assert.equal(usesHere(w), true);
});

test("a whole stick at once is as quick slantwise as straight, and nothing at rest", () => {
  assert.deepEqual(pushOf([0.08, 0.08]), [0, 0]);
  assert.equal(Math.hypot(...pushOf([0, 1])), 1);
  assert.ok(Math.abs(Math.hypot(...pushOf([0.8, 0.8])) - 1) < 1e-9);
  assert.ok(Math.hypot(...pushOf([0.5, 0], 1.9)) < Math.hypot(...pushOf([0.5, 0])));
});
