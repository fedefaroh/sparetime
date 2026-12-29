import assert from "node:assert/strict";
import test from "node:test";
import { GUNS, MAPS, arm, cast, createNight, fitted, step } from "../src/lib/blackout-rules.js";
import { WALL, fitsFor } from "../src/lib/blackout-saved.js";
import { BOARDS, COVER, YARD, createYard } from "../src/lib/blackout-yard.js";
import { goalsOf, gunsOf, nearOf, taskOf } from "../src/lib/blackout-words.js";

const STILL = { mx: 0, my: 0, dyaw: 0, dpitch: 0 };
const seeded = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const wait = (w, seconds, doing = STILL) => { for (let k = 0; k < seconds * 120; k += 1) step(w, doing, 1 / 120); };
/** One shot at a board, `over` to the right of its middle and `up` off the ground. */
const shootAt = (w, e, over, up) => {
  wait(w, 1, { ...STILL, aim: 1 });
  Object.assign(w, { yaw: Math.atan2(-(e.x + over - w.x), -(e.z - w.z)), pitch: Math.atan2(up - w.eye, Math.hypot(e.x + over - w.x, e.z - w.z)), kick: 0, twist: 0, lean: 0 });
  step(w, { ...STILL, aim: 1, tap: true }, 1 / 120);
  return w.yard.note;
};
const yard = (kind = "rifle", fit = "plain") => createYard({ random: seeded(), kit: [{ kind, fit }, { kind: "pistol" }] });

test("the yard isn't one of the places to light, and has nobody in it", () => {
  assert.equal(MAPS.yard, undefined);
  assert.equal(createNight({ place: YARD }).crew.length, 0);
  const w = yard();
  wait(w, 60);
  assert.equal(w.state, "play");
  assert.equal(w.hp, 100);
  assert.deepEqual(goalsOf(w), []);
  assert.equal(gunsOf(w).bottles, null);
  assert.match(taskOf(w), /shoots back/);
});

test("there are near ones, far ones, ones that move and ones that pop up", () => {
  const w = yard();
  assert.ok(w.crew.some((e) => e.z > -10) && w.crew.some((e) => e.z < -50));
  const rail = w.crew.filter((e) => e.rail);
  const from = rail.map((e) => e.x);
  wait(w, 2);
  rail.forEach((e, i) => assert.ok(Math.abs(e.x - from[i]) > 1));
  const seen = new Set();
  for (let k = 0; k < 120 * 60; k += 1) {
    step(w, STILL, 1 / 120);
    w.crew.forEach((e, i) => { if (e.pop && !e.dead) seen.add(i); });
    for (const e of rail) assert.ok(Math.abs(e.x) <= e.rail[0] + 1e-9);
  }
  assert.equal(seen.size, BOARDS.filter((e) => e.pop).length);
  assert.equal(COVER.length, seen.size);
});

test("every board can be hit in the head from the line, or from a step along it", () => {
  for (const { x, z } of BOARDS) assert.ok([-6, -3, 0, 3, 6].some((from) => {
    const [dx, dy, dz] = [x - from, 1.59 - 1.62, z], far = Math.hypot(dx, dy, dz);
    return !cast(from, 1.62, 0, dx / far, dy / far, dz / far, far - 0.2);
  }), `${x},${z}`);
});

test("it says where a shot landed, and which way one missed", () => {
  const w = yard();
  const e = w.crew[1];
  assert.match(shootAt(w, e, 0, 1.21).title, /Middle of the body/);
  assert.match(shootAt(w, e, 0.18, 1.35).title, /Body, high and to the right/);
  assert.match(shootAt(w, e, 0.42, 1.21).title, /Just past the right side/);
  assert.match(shootAt(w, e, -0.7, 1.21).title, /Past the left side/);
  assert.match(shootAt(w, e, 0, 1.9).title, /over the top/i);
  assert.equal(w.yard.note.holes.length, 2);
  const last = shootAt(w, e, 0, 1.59);
  assert.equal(last.title, "Down in 3 shots");
  assert.match(last.line, /head.*11.m away. 3 went wide/);
});

test("a board that's down gets up again, clean", () => {
  const w = yard();
  const e = w.crew[1];
  shootAt(w, e, 0, 1.59);
  assert.ok(e.dead);
  wait(w, 1);
  assert.ok(e.dead && e.up < 0.05);
  wait(w, 3);
  assert.ok(!e.dead && e.hp === 100 && e.up === 1);
  assert.equal(e.holes.length, 0);
  assert.equal(shootAt(w, e, 0, 1.21).title, "Middle of the body");
});

test("the boards take what somebody out there would, from every gun with anything on it", () => {
  for (const kind of WALL.flat()) for (const [fit] of fitsFor(kind)) {
    const w = yard(kind, fit);
    const g = fitted(kind, fit);
    const e = w.crew[1];
    w.z = -5.5;
    let n = 0;
    while (!e.dead && n < 20) { shootAt(w, e, 0, 1.21); n += 1; }
    const near = Math.ceil(100 / (g.damage * (g.shots ?? 1) * 1.35));
    assert.ok(n >= near && n <= Math.ceil(100 / (g.damage * (g.shots ?? 1))) + (g.shots ? 2 : 1), `${kind} ${fit} took ${n}`);
    assert.ok(w.yard.note.down);
    if (g.shots) assert.match(w.yard.note.line, /of 9 landed/);
  }
});

test("the guns are never far off, and the rounds don't run out", () => {
  const w = yard();
  w.z = -30;
  w.events.length = 0;
  step(w, { ...STILL, take: true }, 1 / 120);
  assert.ok(w.events.some((e) => e.type === "rack"));
  Object.assign(w, { x: -6, z: -1 });
  wait(w, 0.1);
  assert.match(nearOf(w, false), /E to change guns/);
  arm(w, [{ kind: "stub", fit: "quiet" }, { kind: "revolver", fit: "steady" }]);
  assert.equal(w.guns[0].spare, undefined);
  assert.equal(w.guns[1].ammo, GUNS.revolver.mag);
});

test("a lamp that's been shot out comes back", () => {
  const w = yard();
  w.lamps[3].on = false;
  wait(w, 9);
  assert.ok(w.lamps[3].on);
});
