import assert from "node:assert/strict";
import { test } from "node:test";
import { BLAZE, HOURS, ROUNDS, createDead, leftOf } from "../src/lib/blackout-dead.js";
import { AGAIN, BREATH, SMITH } from "../src/lib/blackout-callers.js";
import { PART } from "../src/lib/blackout-finds.js";
import { partAt } from "../src/lib/blackout-limbs.js";
import { BOARDS, NAIL } from "../src/lib/blackout-ways.js";
import { again, arm, clear, field, fitted, nextBy, squareOf, step } from "../src/lib/blackout-rules.js";
import { blackoutText, parseBlackout, withDead } from "../src/lib/blackout-saved.js";
import { aboutOf, actionOf, goalsOf, gunsOf, nearOf, spotOf, stoppedWords, taskOf } from "../src/lib/blackout-words.js";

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
  const { start, boxes } = night().place.dead;
  assert.ok(boxes.every(([x, y, z]) => y > 0.9 && clear(x, y + 0.3, z, x, y + 0.6, z)));
  assert.equal(start.z, -35.5);
});

/** Turns to look at a point and fires once. */
function shootAt(w, [x, y, z]) {
  Object.assign(w, { aim: 1, gap: 0, kick: 0, twist: 0, bloom: 0, vx: 0, vz: 0 });
  w.yaw = Math.atan2(-(x - w.x), -(z - w.z));
  w.pitch = Math.atan2(y - w.eye, Math.hypot(x - w.x, z - w.z));
  return run(w, 1 / 30, { aim: true }, { tap: true });
}
const hold = (w, kind = "walker", own = {}) => {
  out(w, 1);
  return Object.assign(w.crew[0], { kind, x: -2, z: -40, yaw: Math.PI, up: 1, rest: 99, at: 99, vx: 0, vz: 0, hp: 900, moving: 0, ...own });
};

test("Dead Hours: a leg shot puts one on the ground, and an arm leaves it less to grab with", () => {
  const w = night();
  Object.assign(w, { x: -2, z: -36.5 });
  const e = hold(w);
  assert.equal(partAt(e, [-2, 1.1, -39.8]), -1, "the middle of them is just the middle");
  const seen = [...shootAt(w, [-2.12, 0.5, -40]), ...shootAt(w, [-2.12, 0.5, -40])];
  assert.equal(seen.filter(({ type }) => type === "limb").length, 1);
  assert.ok(e.low && !e.dead && (e.off[2] || e.off[3]));
  run(w, 0.8);
  assert.ok(e.tall < -0.5, "down along the ground");

  const two = night();
  Object.assign(two, { x: -2, z: -36.5 });
  const f = hold(two);
  for (const x of [-2.26, -2.26, -1.74, -1.74]) shootAt(two, [x, 1.15, -40]);
  assert.ok(f.off[0] && f.off[1] && !f.low);
  const grabbed = (one) => { Object.assign(two, { hp: 100, hurtAt: -9 }); before(two, one); let t = 0; while (two.hp === 100 && t < 4) { run(two, 0.05); t += 0.05; } return [t, 100 - two.hp]; };
  const [slow, less] = grabbed(f);
  f.off = undefined;
  const [quick, more] = grabbed(f);
  assert.ok(slow > quick && less < more);

  const big = night();
  Object.assign(big, { x: -2, z: -36.5 });
  const g = hold(big, "big", { tall: 1.5, wide: 1.4 });
  for (let k = 0; k < 6; k += 1) shootAt(big, [-2.1, 0.6, -40]);
  assert.ok(!g.off && !g.low && g.limp === 1);
});

test("Dead Hours: boards go up while you hold it, stop everybody, and come off one at a time", () => {
  const w = night();
  w.hours.until = 999;
  const n = w.place.ways.findIndex((one) => one.name === "TEA" && one.climb), way = w.place.ways[n];
  Object.assign(w, { x: way.x + 0.9, z: way.z, yaw: Math.PI / 2 });
  run(w, 0.05);
  assert.deepEqual(actionOf(nearOf(w, false)), { hold: true, keys: "E", words: "Board it up" });
  assert.ok(Math.abs(spotOf(w).x - way.x) < 0.01);
  const seen = run(w, NAIL * BOARDS + 0.2, { use: true });
  assert.equal(seen.filter(({ type }) => type === "nailed").length, BOARDS);
  assert.equal(w.ways[n].up, BOARDS);
  assert.match(nearOf(w, false), /Run at it/);
  assert.ok(clear(way.x + 1, 1.5, way.z, way.x - 1, 1.5, way.z), "you can see between them");

  // Somebody outside has to get through all four before they can climb in.
  w.place.ways.forEach((one, k) => { if (k !== n) w.ways[k].up = BOARDS; });
  w.hours.phase = "out";
  w.hours.due = ["walker"];
  w.hours.all = 1;
  w.hours.next = 0;
  run(w, 0.5);
  Object.assign(w, { x: way.x + 4.2, z: way.z - 0.5 });
  Object.assign(w.crew[0], { x: way.x - 1.3, z: way.z, up: 1, roused: 99 });
  const got = [];
  for (let k = 0; k < 40 && !got.some(({ type }) => type === "climb"); k += 1) got.push(...run(w, 0.5));
  assert.equal(got.filter(({ type }) => type === "snap").length, BOARDS);
  assert.ok(got.some(({ type }) => type === "tear"));
  run(w, 2);
  assert.ok(w.crew[0].x > way.x + 0.3, "in by the window");
  assert.equal(w.crew[0].y, 0);
});

test("Dead Hours: you can run out through your own boards, and what's up is as it was when you get up", () => {
  const w = night();
  w.hours.until = 999;
  const n = w.place.ways.findIndex((one) => one.name === "CLOCKS" && !one.climb), way = w.place.ways[n];
  w.ways[n].up = 2;
  Object.assign(w, { x: way.x + 1.2, z: way.z, yaw: Math.PI / 2 });
  run(w, 0.8, { my: 1 });
  assert.ok(w.x > way.x, "walking doesn't do it");
  assert.equal(run(w, 1.6, { my: 1, run: true }).filter(({ type }) => type === "kicked").length, 2);
  assert.ok(w.x < way.x);
  const other = night();
  assert.equal(other.place, w.place);
  const begun = other.ways.map((one) => one.up);
  other.ways.forEach((one) => { one.up = 0; });
  again(other);
  assert.deepEqual(other.ways.map((one) => one.up), begun);
});

test("Dead Hours: there's nowhere on Bell Row to stand that they can't make out a way to", () => {
  const w = night();
  w.hours.until = 1e9;
  for (const [x, z] of [[-15.4, -6.45], [-15.4, -34.86], [13, -41.5], [-11.3, -18], [0, -76]]) {
    Object.assign(w, { x, z, y: 0, vx: 0, vz: 0 });
    w.hours.found = -9;
    run(w, 1 / 60);
    for (const [a, b] of w.place.dead.doors) assert.ok(nextBy(w.hours.by, a, b, 0, w.hours.gates), `from ${a}, ${b} to ${x}, ${z}`);
    assert.ok(w.hours.by[squareOf(-0.75, -35.25)] < 1e9);
  }
});

/** Stands you at what's been left, looking at it. */
const at = (w) => { const { x, z } = w.hours.find; Object.assign(w, { x: x - 1.2 * Math.sign(x), z, y: 0, yaw: x > 0 ? -Math.PI / 2 : Math.PI / 2, pitch: -0.3, vx: 0, vz: 0 }); run(w, 0.05); };
/** Sees this hour off, and on to the next quiet. */
const next = (w) => { out(w, 1); for (const e of w.crew) e.dead = 1; run(w, 0.2); assert.equal(w.hours.phase, "quiet"); };

test("Dead Hours: something's left in a different shop each hour, a part and then a gun, and you can always get to it", () => {
  for (const seed of [1, 2, 3, 4]) {
    const w = night(seed), shops = [];
    for (let n = 0; n < 5; n += 1) {
      const { find } = w.hours, lying = w.loose.at(-1);
      assert.notEqual(find.shop, shops.at(-1));
      shops.push(find.shop);
      assert.ok(n % 2 ? find.kind && !find.part : find.part in PART);
      if (find.kind) {
        assert.ok(!w.guns.some(({ kind }) => kind === find.kind));
        assert.ok(find.fit.split("+").length > 1);
        assert.equal(lying.ammo, fitted(find.kind, find.fit).mag);
      }
      const by = field(find.x - 1.2 * Math.sign(find.x), find.z, 0);
      assert.ok(nextBy(by, 0, -40), find.shop);
      assert.ok(!goalsOf(w).includes(find), "it's never pointed out");
      if (n < 4) next(w);
    }
  }
});

test("Dead Hours: a part goes on the gun you're holding, as well as whatever's on it", () => {
  const w = night();
  w.hours.until = 1e9;
  Object.assign(w.hours.find, { part: "steady" });
  w.guns[0].fit = "more";
  at(w);
  assert.equal(nearOf(w), "E to fit a steady grip");
  assert.deepEqual(run(w, 0.1, {}, { take: true }).map(({ type }) => type), ["fit"]);
  assert.equal(w.guns[0].fit, "more+steady");
  assert.equal(fitted("rifle", "more+steady").mag, fitted("rifle", "more").mag);
  assert.ok(fitted("rifle", "more+steady").up < fitted("rifle", "more").up);
  assert.equal(nearOf(w), "");
  again(w);
  assert.equal(w.guns[0].fit, "plain");
  assert.equal(w.hours.find.got, false);
  arm(w, [{ kind: "revolver" }, { kind: "rifle" }]);
  w.hours.find.part = "more";
  at(w);
  assert.match(nearOf(w), /^That won’t go on the revolver$/);
  run(w, 0.1, {}, { take: true });
  assert.equal(w.guns[0].fit, "plain");
});

test("Dead Hours: a gun you've found puts its lantern out, and one nobody took is gone by the next quiet", () => {
  const w = night();
  next(w);
  w.hours.until = 1e9;
  const { kind, fit } = w.hours.find;
  assert.match(taskOf(w).line ?? JSON.stringify(taskOf(w)), /lantern/);
  at(w);
  assert.match(nearOf(w), /^E to take the .+ with a /);
  run(w, 0.5, {}, { take: true });
  assert.deepEqual([w.guns[0].kind, w.guns[0].fit, w.hours.find.got], [kind, fit, true]);
  assert.equal(w.loose.at(-1).kind, "rifle");
  next(w);
  assert.equal(w.loose.at(-1).kind, "rifle", "what you left there is still there");
  next(w);
  next(w);
  assert.ok(Math.abs(w.loose.at(-1).x) > 900, "nobody took that one");
});

/** Somebody in the street with you, already up. */
const comes = (w, kind, far, more = {}) => {
  const e = { kind, look: 0, x: w.x, z: w.z - far, part: 0, state: "up", hp: 80, tall: 1.12, wide: 0.9, yaw: Math.PI, stride: 0, moving: 0, dead: 0, hurt: 0, flash: 0, aim: 0, shots: 0, gap: 0, up: 1, roused: 0, grab: 0, rest: 0, vx: 0, vz: 0, blind: 0, sees: false, at: 0, way: 0, slow: 1, ...more };
  w.crew.push(e);
  return e;
};
/** In the middle of the street, in an hour that won't end or send anybody else. */
const middle = () => { const w = night(); Object.assign(w, { x: 0, z: -28, yaw: 0 }); Object.assign(w.hours, { phase: "out", due: ["walker"], all: 9, next: 1e9 }); return w; };

test("Dead Hours: the singer breathes in and then calls everybody, keeps back, and a shot in time stops it", () => {
  const w = middle(), e = comes(w, "singer", 12), far = comes(w, "walker", 30, { hp: 100, tall: 1, wide: 1 });
  w.hours.next = 1e8;
  assert.ok(run(w, 0.4).some(({ type }) => type === "breath"));
  assert.ok(far.roused < 1);
  assert.ok(run(w, BREATH).some(({ type }) => type === "cry"));
  assert.ok(far.roused > 7);
  assert.ok(w.hours.next < 1e7, "the next one doesn't wait");
  const { x, z } = e;
  Object.assign(w, { x: e.x, z: e.z + 4, hp: 100 });
  run(w, 3);
  assert.ok(Math.hypot(e.x - w.x, e.z - w.z) > 5 && Math.hypot(e.x - x, e.z - z) > 1, "backs off");

  const other = middle(), one = comes(other, "singer", 12);
  comes(other, "walker", 40, { hp: 100 });
  run(other, 0.4);
  one.hurt = 1;
  const after = run(other, 1.5).map(({ type }) => type);
  assert.ok(after.includes("hushed") && !after.includes("cry"));
  assert.ok(AGAIN > 5);
});

test("Dead Hours: with nobody left to call, the singer comes for you", () => {
  const w = middle(), e = comes(w, "singer", 10);
  w.hours.due = [];
  comes(w, "singer", 11, { x: 2 });
  const seen = run(w, 6).map(({ type }) => type);
  assert.ok(!seen.includes("cry"));
  assert.ok(Math.hypot(e.x - w.x, e.z - w.z) < 4);
});

test("Dead Hours: the smith comes once, at five, goes through boards two at a time, ducks, and is slower than you", () => {
  const w = night();
  w.hours.n = 5;
  w.hours.until = 0;
  run(w, 0.05);
  assert.equal(w.hours.due.filter((kind) => kind === "smith").length, 1);
  assert.ok(w.hours.due.includes("singer"));
  for (const level of ["easy", "fair", "hard"]) assert.ok(SMITH[level] > 900);
  Object.assign(w.hours, { due: ["walker"], next: 1e9 });
  const n = w.place.ways.findIndex((one) => one.name === "CLOCKS" && !one.climb), way = w.place.ways[n];
  w.ways[n].up = BOARDS; // and the window beside it's open, but the smith doesn't go round
  Object.assign(w, { x: way.x + 3.2, z: way.z, hp: 1e6 });
  const e = comes(w, "smith", 0, { x: way.x - 1.6, z: way.z, hp: 1400, tall: 2.6, wide: 1.9 });
  const seen = run(w, 3.2).map(({ type }) => type);
  assert.equal(seen.filter((type) => type === "pound").length, 2);
  assert.equal(w.ways[n].up, 0);
  assert.ok(e.tall < 1.7, "under the doorway");
  assert.match(taskOf(w), /smith/);
  const open = middle(), big = comes(open, "smith", 9, { hp: 1400, tall: 2.6, wide: 1.9 });
  run(open, 2, { my: -1 });
  assert.ok(Math.hypot(big.x - open.x, big.z - open.z) > 9, "walking away does it");
});
