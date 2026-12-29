import test from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS, EXTRA_TIME, LAST, extraKick, findChapter } from "../src/lib/penalties-chapters.js";
import { LIVES, ballsLeft, createRun, kick, planShot, setAim, setBend, startCharge, step, windAt } from "../src/lib/penalties-engine.js";
import { addRun, isDone, lockedBy, parseRecords, recordLine, recordsText } from "../src/lib/penalties-records.js";

const label = (id, shot) => planShot(findChapter(id), { aim: 0, bend: 0, power: 0.6, clock: 0, ...shot }).label;

/** A kick that scores right now, or null. */
function scoring({ spec, clock }) {
  for (const bend of spec.bend ? [0, -1, 1] : [0]) for (let aim = -20; aim <= 20; aim += 1) for (let power = 0.25; power < 1; power += 0.05) {
    if (planShot(spec, { aim: aim / 20, bend, power, clock }).goal) return { aim: aim / 20, bend, power };
  }
  return null;
}

/** Plays one ball through the real controls. */
function play(run, shot) {
  setAim(run, shot.aim);
  setBend(run, shot.bend);
  startCharge(run);
  run.charge = shot.power;
  kick(run);
  while (run.phase === "flight" || run.phase === "result") step(run, () => 0.9);
}

test("every place can be finished without a miss, at any moment", () => {
  for (const { id, need } of CHAPTERS) {
    for (let start = 0; start < 6; start += 1.5) {
      const run = createRun(id);
      run.clock = start;
      while (run.phase === "aim") play(run, scoring(run));
      assert.deepEqual([run.phase, run.goals, run.kicks.length], ["complete", need, need], id);
    }
  }
});

test("a kick can be short, over, wide, off the post, blocked or saved", () => {
  assert.equal(label("yard", { power: 0.1 }), "Short");
  assert.equal(label("yard", {}), "Goal");
  assert.equal(label("yard", { power: 1 }), "Over the bar");
  assert.equal(label("yard", { aim: 1 }), "Wide");
  assert.equal(label("yard", { aim: 26 / 33 }), "Off the post");
  assert.equal(label("yard", { aim: 24.5 / 33 }), "In off the post");
  assert.equal(label("ground", { power: 0.5 }), "Blocked");
  assert.equal(label("snow", { clock: 0.85 }), "Saved");
});

test("the wall can be beaten by bending the ball, and by lifting it", () => {
  const corner = { aim: 0.6, power: 0.55 };
  assert.equal(label("ground", corner), "Blocked");
  assert.equal(label("ground", { ...corner, bend: 1 }), "Goal");
  assert.equal(label("ground", { ...corner, power: 0.88 }), "Goal");
});

test("the wind changes where the ball ends up, and drops to nothing", () => {
  const hill = findChapter("hill");
  assert.equal(windAt(hill, 0), 0);
  assert.ok(windAt(hill, 1.75) > 13);
  assert.equal(label("hill", { aim: 0.6, clock: 1.75 }), "Wide");
  assert.equal(label("hill", { aim: -0.4, clock: 1.75 }), "Goal");
});

test("a place ends when it can no longer be finished, and extra time after three misses", () => {
  const miss = { aim: 1, bend: 0, power: 0.6 };
  const run = createRun("yard");
  for (let i = 0; i < 4; i += 1) play(run, miss);
  assert.equal(run.phase, "over", "one ball left cannot score two");
  const extra = createRun(EXTRA_TIME, () => 0.9);
  for (let i = 0; i < 5; i += 1) play(extra, scoring(extra));
  assert.equal(ballsLeft(extra), LIVES);
  for (let i = 0; i < LIVES; i += 1) play(extra, miss);
  assert.deepEqual([extra.phase, extra.goals], ["over", 5]);
});

test("extra time can always be scored in, however long it lasts", () => {
  for (let goals = 0; goals < 60; goals += 1) for (const kind of [0.1, 0.4, 0.7, 0.9]) {
    const spec = extraKick(goals, () => kind);
    assert.ok([0, 1.1, 2.3].every((clock) => scoring({ spec, clock })), `${goals} ${kind}`);
  }
});

test("records keep the best, open places in turn, and survive damage", () => {
  const none = parseRecords(null);
  assert.equal(lockedBy(none, "yard"), null);
  assert.equal(lockedBy(none, "field").id, "yard");
  assert.equal(lockedBy(none, EXTRA_TIME).id, "court");
  const done = (id, balls, goals = 2) => ({ id, phase: "complete", goals, kicks: Array(balls).fill(true) });
  const four = addRun(none, done("yard", 4));
  assert.equal(recordLine(four, "yard"), "Finished in 4 balls");
  assert.equal(lockedBy(four, "field"), null);
  assert.equal(addRun(four, done("yard", 5)), four);
  assert.equal(addRun(four, { ...done("yard", 2), phase: "over" }), four);
  assert.equal(addRun(four, done("yard", 2)).balls.yard, 2);
  const last = addRun(addRun(four, done(LAST, 1, 1)), done(LAST, 1, 0));
  assert.ok(isDone(last, LAST));
  assert.equal(recordLine(last, LAST), "1 scored, 1 missed");
  assert.equal(addRun(last, { id: EXTRA_TIME, phase: "result", goals: 7, kicks: [] }).extra, 7);
  assert.deepEqual(parseRecords(recordsText(last)), last);
  for (const bad of ["{", "7", '{"version":1,"balls":{"yard":99},"extra":-2}', '{"version":2}']) assert.deepEqual(parseRecords(bad), none);
});
