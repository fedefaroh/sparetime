import assert from "node:assert/strict";
import { test } from "node:test";
import { boxOf, createArrival, gather, withYou } from "../src/lib/blackout-arrive.js";
import { OTHERS, createEverybody } from "../src/lib/blackout-everybody.js";
import { clear, lightAt, step } from "../src/lib/blackout-rules.js";
import { PEOPLE, blackoutText, parseBlackout } from "../src/lib/blackout-saved.js";
import { SIDES, TO, createTeams, freshSpot } from "../src/lib/blackout-teams.js";
import { aboutOf, headOf, listOf, stoppedWords, taskOf } from "../src/lib/blackout-words.js";

const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { mx: 0, my: 0, dyaw: 0, dpitch: 0 };
const kit = [{ kind: "rifle" }, { kind: "pistol" }];
const match = (seed, hard = "fair") => createTeams({ random: seeded(seed), hard, kit });
const run = (w, s, i = still) => { for (let k = 0; k < s * 60; k++) step(w, { ...i }, 1 / 60); };
const seen = (w, [x, z], foes) => foes.some((o) => !o.dead && clear(x, 1.5, z, o.x, (o.y ?? 0) + 1.5, o.z));

test("it's you and four others against five, each side at its own end", () => {
  assert.deepEqual([...SIDES.flat()].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 7, 8, 9]);
  const w = match(1), [ours, theirs] = [0, 1].map((side) => w.crew.filter((e) => e.side === side));
  assert.deepEqual([ours.length, theirs.length, w.sides], [4, 5, [0, 0]]);
  assert.ok(ours.every((e) => e.ours && e.z > -20) && theirs.every((e) => !e.ours && e.z < -55));
  assert.match(taskOf(w), /First side to 25/);
});
test("a match ends at the count, nobody hurts their own side, and it's said in words", () => {
  const w = match(5), { count } = w.game; let t = 0, downs = 0;
  w.game.count = (at, e, by) => { downs++; assert.notEqual(e.side, by.side); count(at, e, by); };
  while (!["done", "lost"].includes(w.state) && t++ < 60 * 900) {
    step(w, still, 1 / 60); w.events.length = 0;
  }
  assert.ok(downs >= TO); assert.equal(Math.max(...w.sides), TO); assert.equal(w.state, w.sides[0] === TO ? "done" : "lost");
  assert.equal(stoppedWords(w, w.state).title, w.sides[0] === TO ? "Your side wins" : "They got there first");
});
test("your shots go past your own side", () => {
  const w = match(2), mate = w.crew.find((e) => e.side === 0);
  w.crew = [mate]; Object.assign(mate, { x: 0, z: -20 }); Object.assign(w, { x: 0, z: -14, yaw: 0, pitch: 0 });
  const before = mate.hp; run(w, 1.5, { ...still, fire: 1, tap: true });
  assert.equal(mate.hp, before); assert.equal(mate.dead, 0);
});
test("whoever goes down comes back where the other side can't see them, and so do you", () => {
  for (let s = 1; s <= 12; s++) for (const side of [0, 1]) {
    const w = match(s * 7); run(w, 6);
    assert.ok(!seen(w, freshSpot(w, side), [...w.crew, w.me].filter((o) => o.side !== side)), `side ${side}, ${s}`);
  }
  const w = match(3); w.hp = 1; w.by = w.crew.find((e) => e.side === 1); w.state = "down"; w.downFor = 0;
  run(w, 0.1); assert.equal(w.sides[1], 1); assert.match(taskOf(w), /^You’re down\. Back in [1-4]\.$/); assert.match(w.news.at(-1).text, / got you\.$/);
  run(w, 4.5); assert.equal(w.state, "play"); assert.ok(w.hp > 90);
});
test("the switch lights the road for everybody, and a lantern shot out takes its light with it", () => {
  const w = match(4), lamp = w.place.lanterns[0], at = () => lightAt(w, (lamp.x0 + lamp.x1) / 2, 1.2, (lamp.z0 + lamp.z1) / 2);
  const dark = at(); w.crew = []; Object.assign(w, { x: 0, z: -76.2 }); run(w, 1.6, { ...still, use: true });
  assert.ok(w.power); const lit = at(); assert.ok(lit > dark + 0.2, `${dark} ${lit}`);
  (w.broken ??= {})[lamp.i] = true; assert.ok(at() < lit - 0.2);
});
test("one of them goes and puts the lights on, and doesn't stop for a noise", () => {
  const w = match(6), e = w.crew.find((o) => o.name === "Earmuffs");
  w.crew = [e]; w.time = 30; Object.assign(w, { x: 0, z: -4 }); Object.assign(e, { x: 9, z: -60, sent: true, noise: { x: 9, z: -20, at: 30, sure: true, new: true } });
  for (let k = 0; k < 60 * 25 && !w.power; k++) { step(w, still, 1 / 60); w.events.length = 0; }
  assert.ok(w.power); assert.equal(listOf(w).at(-1).text, "Earmuffs put the lights on."); assert.match(taskOf(w), /First side/);
});
test("with only one of them out there, you have to find them first", () => {
  const w = createEverybody({ random: seeded(1), kit, who: [9] });
  assert.equal(w.crew[0].name, "Rain Hat"); assert.equal(aboutOf(w), "One left"); assert.match(taskOf(w), /Find them first/);
  w.time = 60; assert.match(taskOf(w), /strip shows where/);
});
test("how you played it and who you sent home are kept, and older saves open as they were", () => {
  assert.equal(PEOPLE, OTHERS.length);
  const old = parseBlackout(JSON.stringify({ version: 1, lit: ["street", "orchard"], mornings: 2, last: 3 }));
  assert.deepEqual([old.lit, old.mornings, old.last, old.way, old.home], [["street", "orchard"], 2, 3, "everybody", [7, 8, 9]]);
  const kept = parseBlackout(blackoutText({ ...old, way: "teams", home: [4, 1] }));
  assert.deepEqual([kept.way, kept.home, kept.lit], ["teams", [1, 4], old.lit]);
  const broken = parseBlackout(JSON.stringify({ version: 1, way: "ranked", home: [...Array(10).keys()] }));
  assert.deepEqual([broken.way, broken.home], ["everybody", [7, 8, 9]]); // there's always somebody
});
test("everybody waiting for you is in the picture, on any shape of screen", () => {
  const w = createArrival("street");
  for (const [W, H, tall] of [[1280, 620, false], [782, 380, false], [2560, 1180, false], [844, 290, false], [391, 560, true], [320, 420, true], [768, 800, true]]) for (const teams of [false, true]) {
    const all = gather(w, { teams, home: [2], on: null, tall, aspect: W / H, dt: 0 });
    assert.equal(w.crew.length, 9); assert.ok(!teams || w.crew.every((e) => e.ours === withYou(e.n)));
    for (const { n, spot } of all) {
      const [l, t, r, b] = boxOf(spot, w, W, H);
      assert.ok(l > -12 && r < W + 12 && t > 0 && b < H, `${OTHERS[n].name} at ${W} by ${H}: ${[l, t, r, b].map(Math.round)}`);
    }
  }
});
test("how many on each side, how many it takes and the lights are yours to choose, and hold", () => {
  for (const each of [1, 2, 3, 4, 5]) {
    const w = createTeams({ random: seeded(each), kit, each, to: 10, lights: true });
    assert.deepEqual([0, 1].map((side) => w.crew.filter((e) => e.side === side).length), [each - 1, each]);
    assert.ok(w.power); run(w, 30); assert.ok(w.power && w.crew.filter((e) => !e.dead).length <= each * 2 - 1);
  }
  const w = createTeams({ random: seeded(8), kit, each: 3, to: 10 });
  for (let t = 0; t < 60 * 900 && !["done", "lost"].includes(w.state); t++) { step(w, still, 1 / 60); w.events.length = 0; }
  assert.equal(Math.max(...w.sides), 10);
  const all = parseBlackout(null), mine = parseBlackout(blackoutText({ ...all, each: 2, to: 50, lights: true }));
  assert.deepEqual([all.each, all.to, all.lights, mine.each, mine.to, mine.lights], [5, 25, false, 2, 50, true]);
  const broken = parseBlackout(JSON.stringify({ version: 1, each: 9, to: 7, lights: "yes" })); assert.deepEqual([broken.each, broken.to, broken.lights], [5, 25, false]);
});
test("what happens goes on a short list, and what to do is a few big words", () => {
  const w = match(5); let most = 0;
  for (let t = 0; t < 60 * 60; t++) { step(w, still, 1 / 60); w.events.length = 0; most = Math.max(most, listOf(w).length); }
  assert.ok(most > 1 && most <= 4, `${most}`);
  assert.deepEqual(headOf("Ten others. Be the last one up."), ["Ten others", "Be the last one up."]);
  assert.deepEqual(headOf("Somebody’s at the switch!"), ["Somebody’s at the switch!", ""]);
});
