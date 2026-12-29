import assert from "node:assert/strict";
import { test } from "node:test";
import { BLAZE, HOURS, ROUNDS, createDead, leftOf } from "../src/lib/blackout-dead.js";
import { again, arm, clear, field, nextBy, step } from "../src/lib/blackout-rules.js";
import { blackoutText, parseBlackout, withDead } from "../src/lib/blackout-saved.js";
import { DEAD_LESSONS, LESSONS, aboutOf, goalsOf, gunsOf, nearOf, stoppedWords, taskOf } from "../src/lib/blackout-words.js";

const seeded = (n) => () => {
  n = (n + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const KIT = [{ kind: "rifle", fit: "plain" }, { kind: "pistol", fit: "plain" }];
const still = { mx: 0, my: 0, dyaw: 0, dpitch: 0 };
/** Runs it for `long` seconds. `press` is for the first step only. */
function run(w, long, held = {}, press = {}) {
  const seen = [];
  for (let k = 0; k < long * 60; k += 1) {
    step(w, { ...still, ...held, ...(k ? {} : press) }, 1 / 60);
    seen.push(...w.events.splice(0));
  }
  return seen;
}
const night = (seed = 3, hard = "fair") => createDead({ random: seeded(seed), hard, kit: KIT });
/** Strikes now, and lets `many` of them out. */
function out(w, many) {
  w.hours.until = 0;
  run(w, 0.05);
  w.hours.due.length = many;
  w.hours.all = many;
  for (let k = 0; k < 60 && w.hours.due.length; k += 1) run(w, 0.5);
  assert.equal(w.crew.filter((e) => !e.dead).length, many);
}
/** Puts somebody a step in front of you, ready to grab. */
const before = (w, e, far = 1.1) => Object.assign(e, { x: w.x - Math.sin(w.yaw) * far, z: w.z - Math.cos(w.yaw) * far, up: 1, rest: 0, grab: 0, vx: 0, vz: 0, at: 0, lure: null });

test("Dead Hours: they come out where you can't see them, and find their way to you", () => {
  for (const seed of [1, 2, 3]) {
    const w = night(seed);
    w.hours.until = 0;
    for (let k = 0; k < 60 * 12; k += 1) {
      const had = w.crew.length;
      step(w, still, 1 / 60);
      w.hp = 100;
      for (const e of w.crew.slice(had)) assert.ok(Math.hypot(e.x - w.x, e.z - w.z) > 10, "never next to you");
    }
    assert.ok(w.crew.length > 4);
  }
  const by = field(0, -35.5);
  const w = night();
  for (const [x, z] of w.place.dead.doors) {
    let at = [x, z];
    for (let k = 0; k < 400 && Math.hypot(at[0], at[1] + 35.5) > 1; k += 1) at = nextBy(by, ...at) ?? [0, -35.5];
    assert.ok(Math.hypot(at[0], at[1] + 35.5) <= 1, `there's a way from ${x}, ${z}`);
  }
});

test("Dead Hours: a grab hurts, a shove stops it, and there's nowhere to stand that they can't reach", () => {
  const w = night();
  out(w, 1);
  before(w, w.crew[0]);
  run(w, 1);
  assert.ok(w.hp < 100);

  const quick = night();
  out(quick, 1);
  before(quick, quick.crew[0]);
  assert.match(nearOf(quick, false), /push them off/);
  assert.ok(run(quick, 0.6, {}, { take: true }).some(({ type }) => type === "shove"));
  assert.equal(quick.hp, 100);
  assert.ok(Math.hypot(quick.crew[0].x - quick.x, quick.crew[0].z - quick.z) > 1.6);

  const high = night();
  out(high, 1);
  Object.assign(high, { x: 0.95, z: -38.7, y: 1.15 }); // on top of the crate
  Object.assign(high.crew[0], { x: 0.95, z: -36.9, roused: 9, rest: 0, up: 1 });
  run(high, 5);
  assert.ok(high.hp < 100);
});

test("Dead Hours: rounds run out, and a box fills your pockets", () => {
  const w = night();
  assert.deepEqual(w.guns.map((g) => g.spare), [ROUNDS.rifle, ROUNDS.pistol]);
  w.hours.until = 999;
  Object.assign(w.guns[0], { ammo: 0, spare: 7 });
  run(w, 3);
  assert.deepEqual([w.guns[0].ammo, w.guns[0].spare], [7, 0]);
  w.guns[0].ammo = 0;
  run(w, 3);
  assert.equal(w.guns[0].ammo, 0, "nothing left to load");
  assert.match(nearOf(w, false), /^Nothing left in it/);
  const box = w.hours.boxes.find((b) => b.full);
  assert.ok(goalsOf(w).includes(box));
  Object.assign(w, { x: box.x, z: box.z + 1.4, bottles: 0 });
  run(w, 0.05);
  run(w, 0.05, {}, { take: true });
  assert.ok(w.guns[0].spare > 0 && !box.full);
  assert.equal(w.bottles, 3);
  assert.equal(gunsOf(w).spare, w.guns[0].spare);
  assert.equal(arm(w, [{ kind: "shotgun" }, { kind: "stub" }]).guns[0].spare, ROUNDS.shotgun);
});

test("Dead Hours: a bottle draws them off, and the big switch holds them where they are", () => {
  const w = night();
  out(w, 1);
  const [e] = w.crew;
  Object.assign(e, { x: 0, z: -44, up: 1 });
  w.pitch = 0.1;
  assert.ok(run(w, 1.6, {}, { throw: true }).some(({ type }) => type === "smash"));
  assert.ok(e.lure);

  Object.assign(w, { x: 0, z: -76.4 });
  Object.assign(e, { x: 0, z: -72.5, lure: null, roused: 9 });
  assert.ok(run(w, 1.2, { use: 1 }).some(({ type }) => type === "power"));
  run(w, 0.4);
  const at = e.z;
  run(w, 3);
  assert.ok(Math.abs(e.z - at) < 0.05, "they can't face it");
  assert.ok(run(w, BLAZE).some(({ type }) => type === "cut"));
  assert.equal(w.hours.ready, false, "once an hour");
});

test("Dead Hours: you get up when it last struck, and six o'clock ends it", () => {
  const w = night();
  w.hours.n = 2;
  w.hours.shown = 2;
  out(w, 3);
  w.guns[0].spare = 0;
  Object.assign(w, { hp: 0, state: "down" });
  assert.match(stoppedWords(w, "down").text, /two o’clock/);
  again(w);
  assert.deepEqual([w.state, w.hp, w.hours.n, w.hours.phase, w.crew.length], ["play", 100, 2, "quiet", 0]);
  assert.ok(w.guns[0].spare > 0);

  const last = night(5);
  const words = new Set();
  for (let k = 0; k < 6; k += 1) {
    assert.equal(last.hours.n, k);
    words.add(taskOf(last));
    out(last, 2);
    words.add(aboutOf(last));
    for (const e of last.crew) Object.assign(e, { dead: 1e-6, fall: [0, -1] });
    assert.equal(leftOf(last), 0);
    run(last, 0.1);
  }
  assert.equal(last.state, "done");
  assert.ok(words.has(`${HOURS[5]}, 2 about`));
  assert.equal(stoppedWords(last, "done").text, "Six hours, and they never got you once.");
  assert.equal(taskOf(last), "");
});

test("Dead Hours: the mornings are kept, and there's as much to learn as there is anywhere", () => {
  const all = parseBlackout(null);
  assert.equal(all.dead, 0);
  assert.equal(parseBlackout(blackoutText(withDead(all))).dead, 1);
  assert.equal(parseBlackout('{"version":1,"dead":"lots","mornings":2}').dead, 0);
  assert.ok(DEAD_LESSONS.length <= LESSONS.length);
  const { start, boxes } = night().place.dead;
  assert.ok(boxes.every(([x, y, z]) => y > 0.9 && clear(x, y + 0.3, z, x, y + 0.6, z)));
  assert.equal(start.z, -35.5);
});
