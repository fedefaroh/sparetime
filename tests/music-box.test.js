import test from "node:test";
import assert from "node:assert/strict";
import { BARS, NOTES, PACES, TEETH, barSteps, copyBar, fillBar, holeAt, holesFrom, newStrip, passed, pitchOf, punch, setBars, stepsOf, teethAt } from "../src/lib/music-box.js";
import { LID, WRITTEN } from "../src/lib/music-box-tunes.js";
import { MOST_STRIPS, addStrip, emptyBox, findStrip, isLidStrip, keepStrip, parseBox, throwAway, titleOf } from "../src/lib/music-box-saved.js";

test("comb: fifteen teeth, each a white key above the last and in tune", () => {
  const above = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
  assert.equal(NOTES.length, TEETH);
  above.forEach((half, tooth) => assert.ok(Math.abs(pitchOf(tooth) - 261.626 * 2 ** (half / 12)) < 0.05, NOTES[tooth]));
});

test("strip: a hole is punched and patched, and paper added or cut", () => {
  let strip = punch(punch(newStrip("strip-1", ""), holeAt(9, 3)), holeAt(9, 0));
  assert.deepEqual(teethAt(strip, 9), [0, 3]);
  assert.deepEqual(teethAt(punch(strip, holeAt(9, 0)), 9), [3]);
  assert.equal(stepsOf(strip), 64);
  strip = punch(strip, holeAt(60, 5));
  assert.equal(setBars(strip, 6).holes.length, 2);
  assert.equal(setBars(strip, 99).bars, BARS.most);
  assert.equal(setBars(strip, 0).bars, BARS.least);
});

test("bars: one is copied onto another, and nothing else moves", () => {
  const strip = [holeAt(0, 1), holeAt(7, 14), holeAt(8, 2), holeAt(17, 4)].reduce(punch, newStrip("strip-1", ""));
  const bar = copyBar(strip, 0);
  const after = fillBar(strip, 1, bar);
  assert.deepEqual(teethAt(after, 8), [1]);
  assert.deepEqual(teethAt(after, 15), [14]);
  assert.deepEqual(teethAt(after, 17), [4]);
  assert.deepEqual(copyBar(fillBar(strip, 0, []), 0), []);
});

test("comb and paper: every step is plucked once however far the crank jumps, and none twice", () => {
  const heard = [];
  for (let at = -0.5; at < 20; at += 0.37) heard.push(...passed(at, at + 0.37));
  assert.deepEqual(heard, Array.from({ length: heard.length }, (_, step) => step));
  assert.deepEqual(passed(-0.5, 3.2), [0, 1, 2, 3]);
  assert.deepEqual(passed(3, 3), []);
  assert.deepEqual(passed(5, 2), [], "never backwards");
});

test("the lid: every voice fills its bars exactly, and fits the comb", () => {
  assert.equal(LID.length, 7);
  for (const { name, beats, voices } of WRITTEN) {
    const { lengths } = holesFrom(voices);
    const strip = LID.find((one) => one.name === name);
    assert.ok(lengths.every((steps) => steps % barSteps({ beats }) === 0), `${name}: ${lengths}`);
    if (name !== "Frère Jacques, as a round") assert.equal(new Set(lengths).size, 1, `${name}: ${lengths}`);
    assert.ok(strip.bars <= BARS.most && strip.holes.every((hole) => hole < stepsOf(strip) * TEETH), name);
  }
  assert.deepEqual(LID.find(({ id }) => id === "lid-twinkle").holes.filter((hole) => hole % TEETH >= 7).slice(0, 7).map((hole) => NOTES[hole % TEETH]).join(""), "CCGGAAG");
  assert.ok(PACES.every(([, , rate]) => rate > 2 && rate < 6));
});

test("saving: strips come back, a lid strip is copied before it's punched, and nonsense is left out", () => {
  let { box, id } = addStrip(emptyBox(), { beats: 3 });
  box = keepStrip(box, punch({ ...findStrip(box, id), name: "Rain" }, 40));
  assert.deepEqual(parseBox(JSON.stringify(box)), box);
  const copy = addStrip(box, { from: LID[0] });
  assert.equal(copy.id, "strip-2");
  assert.equal(titleOf(findStrip(copy.box, copy.id)), "Thirty Windows, copy");
  assert.ok(isLidStrip(LID[0]) && !isLidStrip(findStrip(copy.box, copy.id)));
  assert.equal(throwAway(copy.box, id).strips.length, 1);
  let full = emptyBox();
  for (let n = 0; n < MOST_STRIPS; n += 1) full = addStrip(full).box;
  assert.equal(addStrip(full), null);
  for (const raw of [null, "", "{", "7", "[]", '{"strips":7,"pace":"x"}', '{"strips":[null,7,{"id":"lid-joy"},{"id":7}]}']) assert.deepEqual(parseBox(raw), emptyBox(), String(raw));
  assert.deepEqual(parseBox('{"strips":[{"id":"strip-4","bars":400,"holes":[1,1,-3,"x",99999]}]}').strips, [{ id: "strip-4", name: "", beats: 4, bars: 8, holes: [1] }]);
});
