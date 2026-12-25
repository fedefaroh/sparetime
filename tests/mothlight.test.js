import test from "node:test";
import assert from "node:assert/strict";
import { createRun, isMiddle, lightY, press, release, step } from "../src/lib/mothlight-engine.js";
import { ENDLESS, NIGHTS, START, extendRoute } from "../src/lib/mothlight-nights.js";
import { addFlight, lockedBy, parseRecords, recordLine, recordsText } from "../src/lib/mothlight-records.js";

const copy = (run) => ({ ...run, bright: [...run.bright], route: { ...run.route, lights: [...run.route.lights], bats: [...run.route.bats], breezes: [...run.route.breezes] } });

/** Whether some timing of the wings reaches the next light: tries many, and keeps the best positions. */
function reach(run) {
  const goal = run.score + 1;
  for (let wait = 0; wait < 30; wait += 1) {
    const start = copy(run);
    for (let i = 0; i < wait * 8; i += 1) step(start, () => 0.5);
    press(start);
    let states = [start];
    while (states.length) {
      const next = new Map();
      for (const state of states) {
        for (const hold of [true, false]) {
          const run2 = copy(state);
          if (hold) press(run2);
          else release(run2);
          for (let i = 0; i < 6 && run2.phase === "flying"; i += 1) step(run2, () => 0.5);
          if (run2.score === goal) return run2;
          if (run2.phase === "flying") next.set(`${Math.round(run2.y)}/${Math.round(run2.vy / 8)}`, run2);
        }
      }
      states = [...next.values()];
    }
  }
  return null;
}

test("every night can be finished", () => {
  for (const { id, lights } of NIGHTS) {
    let run = createRun(id);
    while (run && run.phase !== "complete") run = reach(run);
    assert.equal(run?.score, lights.length, id);
  }
});

test("the first night is the original route", () => {
  assert.deepEqual(NIGHTS[0].lights.map(({ x, y, w }) => [x, y, w]), [[58, 66, 28], [110, 58, 22], [168, 70, 18], [230, 52, 16], [298, 68, 14], [372, 56, 14]]);
});

test("the endless route always keeps lights ahead, within reach of each other", () => {
  const route = { lights: [], breezes: [], bats: [] };
  for (let i = 0; i < 300; i += 1) extendRoute(route);
  let last = START;
  for (const light of route.lights) {
    assert.ok(light.x - last.x >= 50 && light.x - last.x <= 77, `${light.x - last.x}`);
    assert.ok(light.y >= 44 && light.y <= 74 && light.w >= 15);
    last = light;
  }
  let run = createRun(ENDLESS);
  for (let i = 0; i < 6; i += 1) run = reach(run);
  assert.equal(run.score, 6);
  assert.ok(run.route.lights.length > run.score + 2);
});

test("a flight ends on the ground, and a landing in the middle is bright", () => {
  const run = createRun("porch");
  for (let i = 0; i < 60; i += 1) step(run);
  assert.equal(run.phase, "perched", "nothing happens before the first press");
  press(run);
  release(run);
  for (let i = 0; i < 300; i += 1) step(run);
  assert.deepEqual([run.phase, run.score], ["over", 0]);
  const light = NIGHTS[0].lights[0];
  assert.equal(isMiddle(light, light.x + 2), true);
  assert.equal(isMiddle(light, light.x + light.w / 2), false);
  assert.equal(lightY(light, 9), light.y);
});

test("records keep the best of each, open nights in turn, and survive damage", () => {
  const none = parseRecords(null);
  assert.equal(lockedBy(none, "porch"), null);
  assert.equal(lockedBy(none, "lane").id, "porch");
  assert.equal(lockedBy(none, ENDLESS).id, "porch");
  const first = addFlight(none, { night: "porch", score: 6, bright: [0], phase: "complete" });
  assert.equal(lockedBy(first, "lane"), null);
  assert.equal(lockedBy(first, ENDLESS), null);
  assert.equal(addFlight(first, { night: "porch", score: 2, bright: [1], phase: "over" }), first);
  assert.equal(recordLine(addFlight(first, { night: "porch", score: 3, bright: [0, 1, 2], phase: "over" }), "porch"), "Finished · 3 of 6 bright");
  assert.deepEqual(parseRecords(recordsText(first)), first);
  for (const bad of ["{", "7", '{"version":1,"nights":{"porch":{"lights":-4,"bright":"x"}}}', '{"version":2}']) assert.deepEqual(parseRecords(bad), none);
});
