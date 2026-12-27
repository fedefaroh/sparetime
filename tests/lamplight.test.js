import test from "node:test";
import assert from "node:assert/strict";
import { LAMP, NEXT, NONE, ROOM, emptyHouse, hintFrom, isMarks, lookAt, nextStep, openHouse, setMark, solve } from "../src/lib/lamplight.js";
import { HOUSES, PLACES, findHouse } from "../src/lib/lamplight-houses.js";
import { drawValley } from "../src/lib/lamplight-draw.js";
import { emptyValley, isBegun, isLit, keepMarks, litCount, marksOf, nextDark, parseValley } from "../src/lib/lamplight-saved.js";

const SMALL = openHouse("..#" + "1.." + "...");
const put = (house, ...lamps) => lamps.reduce((marks, at) => setMark(marks, at, LAMP), emptyHouse(house));

test("light goes along the row and the column, as far as the next wall", () => {
  assert.deepEqual([...lookAt(SMALL, put(SMALL, 0)).lit].sort(), [0, 1], "the 1 below it and the wall beside it stop the light");
  assert.deepEqual([...lookAt(SMALL, put(SMALL, 4)).lit].sort(), [1, 4, 5, 7]);
});

test("two lamps in line clash, unless a wall is between them, and a number counts only what touches it", () => {
  assert.deepEqual([...lookAt(SMALL, put(SMALL, 0, 1)).clashes].sort(), [0, 1]);
  assert.equal(lookAt(SMALL, put(SMALL, 0, 6)).clashes.size, 0);
  assert.ok(lookAt(SMALL, put(SMALL, 0)).done.has(3) && lookAt(SMALL, put(SMALL, 0, 4)).over.has(3));
  assert.equal(lookAt(SMALL, put(SMALL, 8)).done.has(3), false);
  assert.ok(lookAt(SMALL, put(SMALL, 0, 5, 7)).solved);
  assert.equal(lookAt(SMALL, emptyHouse(SMALL)).solved, false);
});

test("houses: thirty, in five places that grow, each with its own name and plan", () => {
  assert.equal(HOUSES.length, 30);
  assert.deepEqual(PLACES.map(({ size, houses }) => [size, houses.length]), [[6, 6], [7, 6], [8, 6], [9, 6], [10, 6]]);
  for (const key of ["id", "name", "plan"]) assert.equal(new Set(HOUSES.map((house) => house[key])).size, 30, key);
  for (const { plan, place } of HOUSES) assert.equal(plan.length, PLACES.find(({ id }) => id === place).size ** 2);
});

test("houses: every one can be reasoned out without a guess, and has exactly one answer", () => {
  /** Counts answers the slow way, trusting none of the solver's reasoning. */
  const answers = (house) => {
    let found = 0;
    const lamps = new Set();
    const ok = () => house.numbers.every(({ need, rooms }) => rooms.filter((at) => lamps.has(at)).length === need);
    const isLitBy = (at) => lamps.has(at) || house.sees[at].some((one) => lamps.has(one));
    const barred = new Set();
    const look = () => {
      if (found > 1) return;
      const dark = house.rooms.filter((at) => !isLitBy(at));
      if (house.numbers.some(({ need, rooms }) => rooms.filter((at) => lamps.has(at)).length > need || rooms.filter((at) => lamps.has(at) || (!barred.has(at) && !isLitBy(at))).length < need)) return;
      if (!dark.length) {
        if (ok()) found += 1;
        return;
      }
      const from = dark.map((at) => [at, ...house.sees[at]].filter((one) => !barred.has(one) && !isLitBy(one))).sort((a, b) => a.length - b.length)[0];
      const added = [];
      for (const at of from) { // each branch bars the rooms already tried, so none is counted twice
        lamps.add(at);
        look();
        lamps.delete(at);
        barred.add(at);
        added.push(at);
      }
      for (const at of added) barred.delete(at);
    };
    look();
    return found;
  };
  for (const { id, plan, place } of HOUSES) {
    const house = openHouse(plan);
    const { solved, ahead } = solve(house);
    assert.ok(solved, id);
    assert.equal(answers(house), 1, id);
    if (place === "cottages") assert.equal(ahead, 0, "the cottages never need a look ahead");
  }
});

test("hints: each is true, says why, and following them lights every house", () => {
  for (const { id, plan } of HOUSES) {
    const house = openHouse(plan);
    const answer = solve(house).marks;
    let marks = emptyHouse(house);
    for (let step = 0; step < 200 && !lookAt(house, marks).solved; step += 1) {
      const hint = hintFrom(house, answer, marks);
      assert.ok(hint, `${id} ran out of hints`);
      for (const at of hint.squares) {
        assert.equal(hint.mark === LAMP, answer[at] === LAMP, `${id} was told something untrue`);
        marks = setMark(marks, at, hint.mark);
      }
    }
    assert.ok(lookAt(house, marks).solved, id);
  }
});

test("hints: a lamp that can't be right is pointed out first, and a wrong mark doesn't mislead", () => {
  const house = openHouse(HOUSES[0].plan);
  const answer = solve(house).marks;
  const [right, wrong] = [LAMP, ROOM].map((want) => house.rooms.find((at) => (want === LAMP) === (answer[at] === LAMP)));
  assert.deepEqual(hintFrom(house, answer, setMark(emptyHouse(house), wrong, LAMP)), { squares: [wrong], mark: ROOM, why: "wrong", at: wrong });
  let marks = setMark(emptyHouse(house), right, NONE);
  for (let hint = hintFrom(house, answer, marks); hint; hint = hintFrom(house, answer, marks)) for (const at of hint.squares) marks = setMark(marks, at, hint.mark);
  assert.ok(lookAt(house, marks).solved);
  assert.equal(nextStep(SMALL, put(SMALL, 0, 1, 4)), null, "nothing follows from what can't be");
});

test("saving: lamps and lit houses come back, and nonsense is left out", () => {
  const house = HOUSES[0];
  const answer = solve(openHouse(house.plan)).marks;
  let valley = keepMarks(emptyValley(), house, answer, true);
  valley = keepMarks(valley, HOUSES[3], setMark(emptyHouse(HOUSES[3]), openHouse(HOUSES[3].plan).rooms[0], NEXT[ROOM]), false);
  assert.deepEqual(parseValley(JSON.stringify(valley)), valley);
  assert.ok(isLit(valley, house.id) && isBegun(valley, HOUSES[3]) && litCount(valley) === 1);
  assert.equal(nextDark(valley, house.id), HOUSES[1]);
  assert.equal(nextDark(valley, HOUSES[29].id), HOUSES[1], "round to the first still dark");
  const again = keepMarks(valley, house, emptyHouse(house), false);
  assert.ok(isLit(parseValley(JSON.stringify(again)), house.id), "a lit house stays lit while it's done again");
  assert.equal(marksOf(again, house), emptyHouse(house));
  for (const raw of [null, "", "{", "7", "[]", '{"at":"toString","houses":7}', '{"houses":{"cottages-1":{"marks":"oo"},"nowhere":{"marks":""},"cottages-2":{"marks":4,"lit":true}}}']) assert.deepEqual(parseValley(raw), emptyValley(), String(raw));
  const wall = house.plan.search(/[^.]/);
  assert.equal(isMarks(house, setMark(emptyHouse(house), wall, LAMP)), false, "no lamps in walls");
  assert.equal(findHouse("nowhere"), null);
});

test("the valley: each house lights its own windows and nobody else's", () => {
  const dark = drawValley(() => false).pixels;
  const changed = HOUSES.map(({ id }) => {
    const { pixels } = drawValley((place, n) => `${place}-${n + 1}` === id);
    return pixels.reduce((count, gray, at) => count + (gray !== dark[at] ? 1 : 0), 0);
  });
  assert.ok(Math.min(...changed) > 12, changed.join(" "));
});
