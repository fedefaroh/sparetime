import assert from "node:assert/strict";
import { test } from "node:test";
import { OTHERS, countOf, createEverybody, othersLeft } from "../src/lib/blackout-everybody.js";
import { clear, step } from "../src/lib/blackout-rules.js";
import { ALL_WORTH, aboutOf, freshOf, listOf, stoppedWords, taskOf } from "../src/lib/blackout-words.js";
import { parseBlackout, blackoutText, withLast } from "../src/lib/blackout-saved.js";

const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { mx: 0, my: 0, dyaw: 0, dpitch: 0 };
const round = (seed, hard = "fair", who) => createEverybody({ random: seeded(seed), hard, who, kit: [{ kind: "rifle" }, { kind: "pistol" }] });

test("everybody starts somewhere different, and nobody can shoot straight away", () => {
  for (const [hard, many] of [["easy", 1], ["fair", 7], ["hard", 10]]) for (let s = 1; s <= 10; s++) {
    const w = round(s, hard, OTHERS.map((_, n) => n).slice(0, many)), all = [w, ...w.crew];
    assert.equal(othersLeft(w), many);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 5)));
    for (let k = 0; k < 280; k++) step(w, still, 1 / 60);
    assert.ok(!w.events.some((e) => e.type === "theirs"));
  }
});
test("they go after each other, and it always comes down to one", () => {
  for (let s = 1; s <= 8; s++) {
    const w = round(s * 13);
    for (let k = 0; k < 60 * 300 && othersLeft(w) > 1; k++) { w.x = 400; w.z = 400; step(w, still, 1 / 60); w.events.length = 0; }
    assert.equal(othersLeft(w), 1); assert.equal(w.downs, 0);
  }
});
test("no two of them wear the same hat", () => {
  assert.equal(new Set(OTHERS.map((o) => o.name)).size, OTHERS.length);
  assert.equal(new Set(OTHERS.map((o) => o.hat ?? o.kind)).size, OTHERS.length);
});
test("being the last one up ends it, in words and not in points", () => {
  const w = round(3);
  assert.equal(aboutOf(w), "Seven left");
  w.crew.forEach((e) => { e.dead = 1; e.fall = [0, -1]; });
  assert.equal(countOf(othersLeft(w)), "Nobody"); assert.match(taskOf(w), /everybody/);
  for (let k = 0; k < 120; k++) step(w, still, 1 / 60);
  assert.equal(w.state, "done"); assert.match(stoppedWords(w, "done").title, /last one up/);
});
test("being caught says who by", () => {
  const w = round(4); w.by = w.crew[2]; w.state = "down";
  assert.equal(stoppedWords(w, "down").title, "Top Hat got you");
});
test("how often you've been last is kept, and older saves still open", () => {
  const all = withLast(parseBlackout(null));
  assert.equal(parseBlackout(blackoutText(all)).last, 1);
  assert.equal(parseBlackout('{"version":1,"mornings":2}').last, 0); assert.ok(clear(0, 1, -30, 0, 1, -30.5));
});
test("what there is to do can always be asked for, and somebody going down only goes on the list", () => {
  const w = round(5); w.time = 60;
  assert.equal(taskOf(w), "Seven others. Be the last one up.");
  const before = freshOf(w);
  for (let k = 0; k < 60 * 120 && !w.news.length; k++) { w.x = 400; w.z = 400; step(w, still, 1 / 60); w.events.length = 0; }
  assert.equal(freshOf(w), before); assert.match(taskOf(w), /Be the last one up/); // the job stays put
  const [got] = listOf(w); assert.ok(got.by && got.of && got.gun && !got.mine);
  w.news = []; w.crew.slice(1).forEach((e) => { e.dead = 1; e.fall = [0, -1]; }); w.crew[0].dead = 0;
  assert.match(taskOf(w), /^One left/); assert.match(freshOf(w), /one$/);
  assert.ok(ALL_WORTH.length <= 6);
});
