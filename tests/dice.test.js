import test from "node:test";
import assert from "node:assert/strict";
import { HISTORY_LIMIT, MAX_DICE, clearRolls, emptyDice, parseDice, roll, rollDie, setCount, total } from "../src/lib/dice-logic.js";

const bytes = (...values) => () => values.shift();

test("Dice: every face is equally likely and leftover bytes are drawn again", () => {
  const counts = [0, 0, 0, 0, 0, 0];
  for (let byte = 0; byte < 252; byte += 1) counts[rollDie(bytes(byte)) - 1] += 1;
  assert.deepEqual(counts, [42, 42, 42, 42, 42, 42]);
  assert.equal(rollDie(bytes(255, 252, 5)), 6);
});

test("Dice: rolls the chosen number of dice, newest first, up to the limit", () => {
  let state = roll(setCount(emptyDice(), 3), bytes(0, 1, 2));
  assert.deepEqual(state.rolls, [[1, 2, 3]]);
  assert.equal(total(state.rolls[0]), 6);
  state = roll(setCount(state, 1), bytes(4));
  assert.deepEqual(state.rolls, [[5], [1, 2, 3]]);
  for (let i = 0; i < 20; i += 1) state = roll(state);
  assert.equal(state.rolls.length, HISTORY_LIMIT);
  assert.ok(state.rolls.flat().every((face) => face >= 1 && face <= 6));
  assert.deepEqual(clearRolls(state), { count: 1, rolls: [] });
});

test("Dice: only one to six dice can be chosen", () => {
  for (const bad of [0, MAX_DICE + 1, 2.5, "3", null]) assert.equal(setCount(emptyDice(), bad).count, 2, String(bad));
});

test("Dice: saved rolls come back; missing or damaged data starts clean", () => {
  const state = roll(setCount(emptyDice(), 4));
  assert.deepEqual(parseDice(JSON.stringify(state)), state);
  for (const raw of [null, "", "{", "null", "[]", "7"]) assert.deepEqual(parseDice(raw), emptyDice(), String(raw));
  assert.deepEqual(parseDice('{"count":9,"rolls":[[1,2],[7],[],"x",[1,1,1,1,1,1,1]]}'), { count: 2, rolls: [[1, 2]] });
});
