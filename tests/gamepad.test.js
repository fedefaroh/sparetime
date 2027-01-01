import assert from "node:assert/strict";
import test from "node:test";
import { choosesOn, holdPad, kindOf, leanOf, nextTo, padHolder, padInHand, pressOf, printedOn, readPad, wayOf } from "../src/lib/gamepad.js";
import { createDrive, step } from "../src/lib/night-drive.js";
import { feelThrough } from "../src/lib/night-drive-feel.js";

const pad = ({ axes = [0, 0, 0, 0], down = {}, id = "Xbox" } = {}) => ({ id, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: (down[i] ?? 0) > 0.1, value: down[i] ?? 0 })) });

test("a stick at rest steers nothing, and pushed over it goes all the way, gently at first", () => {
  assert.equal(leanOf(0.1), 0);
  assert.equal(leanOf(-0.1), 0);
  assert.equal(leanOf(1), 1);
  assert.equal(leanOf(-1), -1);
  assert.ok(leanOf(0.5) > 0.15 && leanOf(0.5) < 0.5);
  assert.equal(pressOf(0.03), 0);
  assert.equal(pressOf(1), 1);
});

test("the triggers count for as far as they're down", () => {
  const hands = readPad(pad({ axes: [0.5, 0, 0, 0], down: { 7: 0.5, 6: 0.02 } }));
  assert.ok(hands.gas > 0.4 && hands.gas < 0.6 && hands.brake === 0 && hands.steer > 0);
  assert.equal(readPad(pad({ down: { 14: 1 } })).steer, -1);
  assert.equal(readPad(pad({ down: { 0: 1 } })).hand, true);
  // And the car takes them that way: half a pedal is less than all of it.
  const after = (gas) => {
    const drive = createDrive("airfield", "wren", 40);
    for (let i = 0; i < 180; i += 1) step(drive, { steer: 0, gas, brake: 0, hand: false });
    return drive.ahead;
  };
  assert.ok(after(0.35) > 1 && after(0.35) < after(1) * 0.7);
});

test("buttons are called what's printed on them", () => {
  assert.equal(kindOf("Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)"), "playstation");
  assert.equal(kindOf("Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)"), "nintendo");
  assert.equal(kindOf("Xbox Wireless Controller"), "xbox");
  assert.equal(printedOn("playstation", "a"), "Cross");
  assert.equal(printedOn("nintendo", choosesOn("nintendo")[0]), "A");
});

test("the stick goes to what's next to you", () => {
  const box = (x, y, w = 10, h = 10) => ({ left: x, top: y, right: x + w, bottom: y + h });
  const grid = [box(20, 0), box(40, 0), box(0, 20), box(20, 20), box(200, 4)];
  assert.equal(nextTo(box(0, 0), grid, "right"), 0);
  assert.equal(nextTo(box(0, 0), grid, "down"), 2);
  assert.equal(nextTo(box(0, 0), grid, "left"), -1);
  assert.equal(nextTo(box(0, 0), grid, "up"), -1);
  assert.equal(nextTo(box(40, 0), grid.filter((_, i) => i !== 1), "right"), 3); // far off, but there
  assert.equal(nextTo(box(0, 0), [box(20, 40)], "right", true), -1); // not level with it
  assert.equal(wayOf([0.2, 0.3]), null);
  assert.equal(wayOf([0.2, -0.9]), "up");
});

test("only whoever's driving has the buttons, and letting go twice does nothing", () => {
  const [first, second] = [() => {}, () => {}];
  const release = holdPad(first);
  holdPad(second);
  release();
  assert.equal(padHolder(), second);
  holdPad(null);
  assert.equal(padInHand(), null); // nothing's plugged in, and nothing breaks
});

test("smooth tar is still, and cobbles and knocks come through the wheel", () => {
  const drive = (more) => ({ ...createDrive(), ahead: 15, ticks: 12, ...more });
  assert.equal(feelThrough(drive({})), null);
  assert.ok(feelThrough(drive({ surface: "cobbles" })).weak > 0.1);
  assert.equal(feelThrough(drive({ surface: "cobbles", ahead: 0 })), null);
  assert.equal(feelThrough(drive({ surface: "grass", ahead: 0.5 })), null); // too faint to tell
  assert.ok(feelThrough(drive({}), [], 1).strong > feelThrough(drive({}), [], 0.2).strong);
  assert.ok(feelThrough(drive({}), [{ what: "joint", hard: 0.5 }]).strong > 0);
});
