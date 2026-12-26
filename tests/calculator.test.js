import assert from "node:assert/strict";
import test from "node:test";
import { CALCULATOR_KEY, TAPE_LIMIT, deskText, emptyDesk, parseDesk, press } from "../src/lib/calculator-desk.js";
import { displayText, keyToAction, pendingText } from "../src/lib/calculator-engine.js";
import { UNITS, convert, daysBetween, readNumber, roughly, splitBill, unitName, weeksText } from "../src/lib/calculator-helpers.js";
import { savedWork } from "../src/lib/saved-work.js";

const OTHER = { C: { type: "clear" }, n: { type: "sign" }, M: { type: "remember" }, R: { type: "recall" }, F: { type: "forget" }, U: { type: "undo" }, "<": { type: "backspace" } };
/** Presses keys written as text: n is ±, M is M+, R recalls, F forgets, U undoes. */
const type = (keys, desk = emptyDesk()) => [...keys.replaceAll(" ", "")].reduce((now, key) => press(now, OTHER[key] ?? keyToAction(key)), desk);
const shows = (keys) => displayText(type(keys).machine);
const prints = (keys) => type(keys).tape.map(({ sum, answer }) => `${sum} = ${answer}`);

test("Calculator: everyday sums, one step at a time", () => {
  for (const [keys, shown] of [["12+7.5=", "19.5"], ["0.1+0.2=", "0.3"], ["2+3*4=", "20"], ["9/0=", "Cannot divide by zero"], ["1234567*2=", "2,469,134"], ["5+3=2", "2"], ["5+3=+2=", "10"], ["8-*2=", "16"], ["7=", "7"], ["5+=", "5"], ["12<", "1"], ["1/3=", "0.333333333333"], ["1234.50", "1,234.50"]]) assert.equal(shows(keys), shown, keys);
});

test("Calculator: percent, the sign and the memory", () => {
  for (const [keys, shown] of [["200+10%=", "220"], ["200-10%=", "180"], ["200*10%=", "20"], ["50%", "0.5"], ["50%=", "0.5"], ["5n", "−5"], ["5nn", "5"], ["0n", "0"], ["5n3", "−53"], ["9-4n=", "13"], ["5+3=n", "−8"], ["12M C 3+R=", "15"], ["5M 6M C R", "11"], ["5M F R", "5"], ["5M7", "7"], ["R", "0"], ["10%5", "5"], ["10%<", "0"]]) assert.equal(shows(keys), shown, keys);
  assert.equal(type("5M 5nM").memory, null, "nothing held is the same as empty");
});

test("Calculator: the tape prints each sum so it can't be misread", () => {
  assert.deepEqual(prints("12+7.5="), ["12 + 7.5 = 19.5"]);
  assert.deepEqual(prints("2+3*4="), ["(2 + 3) × 4 = 20"]);
  assert.deepEqual(prints("2*3+4="), ["2 × 3 + 4 = 10"]);
  assert.deepEqual(prints("2*3+4*5-1="), ["(2 × 3 + 4) × 5 − 1 = 49"]);
  assert.deepEqual(prints("200+10%="), ["200 + 10% = 220"]);
  assert.deepEqual(prints("5+3=*2="), ["5 + 3 = 8", "8 × 2 = 16"]);
  assert.deepEqual(prints("7= 5+= 9/0="), [], "nothing is printed without a sum");
  assert.equal(pendingText(type("2+3*").machine), "2 + 3 ×");
});

test("Calculator: undo takes back any press, a sum, and a torn-off roll", () => {
  assert.equal(displayText(type("12+7U8=").machine), "20");
  const two = type("1+1= 2+2=");
  const torn = press(two, { type: "tear" });
  assert.deepEqual(torn.tape, []);
  assert.deepEqual(press(torn, { type: "undo" }).tape, two.tape);
  assert.equal(type("1+1=U").tape.length, 0);
  assert.equal(type("UU").before.length, 0);
});

test("Calculator: the tape and choices are kept; damage costs only what is damaged", () => {
  let desk = press(type("1+1= 5M"), { type: "word", id: 1, word: "Groceries" });
  desk = press(desk, { type: "choose", choice: { sound: false, people: 4, tip: 18, kind: "weight", units: { weight: ["g", "oz"] } } });
  const back = parseDesk(deskText(desk));
  assert.deepEqual({ ...back, before: [], machine: null }, { ...desk, before: [], machine: null });
  assert.equal(displayText(back.machine), "0", "the display starts fresh");
  for (const raw of [null, "", "{", "[]", "7", '"x"']) assert.deepEqual(parseDesk(raw), emptyDesk());
  const line = { id: 3, sum: "1 + 1", answer: 2, word: "" };
  const mended = parseDesk(JSON.stringify({ tape: [line, { ...line }, { id: 4 }, null, { ...line, id: 5, answer: "2" }], memory: "9", people: 0, tip: 400, kind: "toString", units: { weight: ["g", "stone"] } }));
  assert.deepEqual(mended, { ...emptyDesk(), tape: [line] });
  let long = emptyDesk();
  for (let i = 0; i < TAPE_LIMIT + 5; i += 1) long = type("1+1=", long);
  assert.deepEqual([long.tape.length, long.tape.at(-1).id], [TAPE_LIMIT, TAPE_LIMIT + 5]);
  assert.deepEqual(savedWork((key) => (key === CALCULATOR_KEY ? deskText(desk) : null)).map(({ line }) => line), ["1 sum on the tape and a number in memory"]);
  assert.deepEqual(savedWork((key) => (key === CALCULATOR_KEY ? deskText(emptyDesk()) : null)), []);
});

test("Split a bill: everyone pays the same, and it always covers the bill", () => {
  assert.deepEqual(splitBill(48.2, 0, 3), { tip: 0, total: 48.2, each: 16.07, over: 1 });
  assert.deepEqual(splitBill(100, 18, 4), { tip: 18, total: 118, each: 29.5, over: 0 });
  assert.equal(splitBill(1.005, 0, 1).total, 1.01);
  for (let bill = 1; bill < 90; bill += 7.13) for (let people = 1; people < 9; people += 1) {
    const { each, total, over } = splitBill(bill, 15, people);
    assert.ok(over >= 0 && over < people && Math.abs(each * people - total - over / 100) < 1e-6);
  }
});

test("Convert: known amounts, there and back", () => {
  for (const [kind, value, from, to, result] of [["cooking", 1, "cup", "ml", 236.59], ["cooking", 1, "tbsp", "tsp", 3], ["weight", 1, "lb", "kg", 0.454], ["distance", 26.2, "mi", "km", 42.16], ["heat", 350, "f", "c", 176.67], ["heat", -40, "c", "f", -40]]) assert.equal(roughly(convert(kind, value, from, to)), result);
  for (const [kind, { units, start }] of Object.entries(UNITS)) {
    assert.ok(start.every((unit) => units[unit]));
    for (const from of Object.keys(units)) for (const to of Object.keys(units)) assert.ok(Math.abs(convert(kind, convert(kind, 7, from, to), to, from) - 7) < 1e-9);
  }
  assert.deepEqual([unitName("cooking", "cup", 1), unitName("distance", "ft", 1), unitName("distance", "in", 2), unitName("heat", "f", 1)], ["cup", "foot", "inches", "°F"]);
});

test("Days between: whole days, across leap years and clock changes", () => {
  assert.equal(daysBetween("2026-12-26", "2027-01-01"), 6);
  assert.equal(daysBetween("2028-02-28", "2028-03-01"), 2);
  assert.equal(daysBetween("2026-03-01", "2026-04-01"), 31);
  assert.equal(daysBetween("2027-01-01", "2026-12-26"), -6);
  assert.equal(daysBetween("2026-02-30", "2026-03-01"), null);
  assert.deepEqual([weeksText(6), weeksText(7), weeksText(-15), weeksText(9)], ["", "1 week", "2 weeks and 1 day", "1 week and 2 days"]);
});

test("the helpers read numbers as people write them", () => {
  for (const [text, value] of [["1,234.5", 1234.5], [" 12 ", 12], [".5", 0.5], ["7.", 7], ["", null], ["abc", null], ["1.2.3", null], ["-4", -4]]) assert.equal(readNumber(text), value, text);
});
