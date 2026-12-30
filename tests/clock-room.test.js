// Vera's bench: where everything stands at every size, and that what's drawn tells the truth.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { drawAlarmClock, drawSandglass, drawShelfClock, drawStopwatch, drawWallClock } from "../src/lib/clock-pieces.js";
import { LIP, drawClockRoom, fitShelves, planClock } from "../src/lib/clock-room.js";
import { HEAD } from "../src/lib/joinery.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SIZES = [[320, 568], [320, 640], [360, 720], [391, 806], [638, 866], [844, 390], [768, 1024], [1024, 768], [1280, 700], [1280, 800], [1920, 1080], [2560, 1300]];
const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("Clock: everything has its own place at every size, and fingers can press it", () => {
  for (const [w, h] of SIZES) {
    const plan = planClock(w, h), size = `${w}x${h}`, { held, plate, shelf, foot, bench, display, hours } = plan;
    const boxes = Object.entries({ held, plate, shelf, foot, display, hours, ...bench }).filter(([, box]) => box);
    boxes.forEach(([a, one], i) => {
      assert.ok(one.x >= 0 && one.y >= 0 && one.x + one.w <= plan.w && one.y + one.h <= plan.h, `${size}: ${a} is in the room`);
      boxes.slice(i + 1).forEach(([b, two]) => assert.ok(!over(one, two), `${size}: ${a} and ${b}`));
    });
    assert.ok(held.y >= HEAD && held.h >= 60, `${size}: what's held can be seen (${held.h})`);
    assert.ok(plate.h * plan.scale >= 118 && foot.h * plan.scale >= 44, `${size}: the plate holds its words and keys`);
    for (const box of bench) assert.ok(box.w * plan.scale >= 44 && box.h * plan.scale >= 44, `${size}: the bench`);
    assert.ok(plan.h * plan.scale >= h, `${size}: the window is covered`);
    for (const count of [0, 1, 3, 7, 12, 25]) {
      const fit = fitShelves(plan, count), rows = shelf.h / fit.row, need = Math.ceil(count / plan.columns);
      assert.ok(rows >= 1 && fit.item.h >= 30 && fit.item.w >= 30, `${size}: a whole shelf (${rows})`);
      assert.equal(fit.above + fit.item.h + LIP, fit.row, `${size}: things stand on their shelf`);
      if (need > rows) assert.ok(rows % 1 > 0.2, `${size}: part of the next shelf shows there's more (${rows})`);
    }
  }
});

test("Clock: the room is only gray, at every hour", () => {
  for (const [w, h] of [[391, 806], [1280, 800]]) for (const part of ["morning", "day", "evening", "night"]) {
    const room = drawClockRoom(planClock(w, h), part), target = new Uint32Array(room.width * room.height);
    room.frame(target, 0, {});
    assert.ok(target.every((v) => v >>> 24 === 255 && (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255)));
  }
});

test("Clock: hands, faces and pendulum show what they're told", () => {
  const wall = (set) => drawWallClock(170, 200, { minutes: 610, second: 5, swing: 0, part: "day", ...set }).pixels, usual = wall({});
  assert.deepEqual(wall({ minutes: 610 + 720 }), usual, "twelve hours on, the hands are where they were");
  for (const other of [{ minutes: 640 }, { second: 6 }, { swing: 1 }, { dark: true }]) assert.notDeepEqual(wall(other), usual, JSON.stringify(other));
  const alarm = (set) => drawAlarmClock(170, 200, { minutes: 610, ...set }).pixels;
  assert.notDeepEqual(alarm({ set: 420 }), alarm({ set: 450 }));
  assert.notDeepEqual(alarm({ ring: 1 }), alarm({}));
  assert.notDeepEqual(drawShelfClock(40, 40, { minutes: 60, part: "day" }).pixels, drawShelfClock(40, 40, { minutes: 240, part: "day" }).pixels);
  assert.notDeepEqual(drawStopwatch(170, 200, { ms: 0 }).pixels, drawStopwatch(170, 200, { ms: 0, down: true }).pixels);
  assert.deepEqual(drawStopwatch(40, 40, { ms: 1000 }).pixels, drawStopwatch(40, 40, { ms: 61_000 }).pixels);
});

test("Clock: the sand above only ever goes down, and the sand below only ever comes up", () => {
  const w = 150, h = 200, sand = (left) => { const { pixels } = drawSandglass(w, h, { left, part: "day" }), count = (from, to) => pixels.slice(from * w, to * w).filter((v) => v === 232 || v === 178).length; return [count(20, 98), count(102, 184)]; };
  let [above, below] = sand(1);
  const empty = sand(0)[0];
  for (let left = 0.95; left >= 0; left -= 0.05) { const [a, b] = sand(left); assert.ok(a <= above && b >= below, `${left}`); [above, below] = [a, b]; }
  assert.ok(sand(1)[0] > empty * 3 + 100 && sand(0)[1] > sand(1)[1] + 100);
});

test("Clock: it keeps time with reduced motion, stops drawing while hidden, and keeps every warning", () => {
  assert.match(read("src/components/sparetime/clock/ClockFace.jsx"), /every=\{quiet \? 1000 : 100\}/);
  assert.match(read("src/components/sparetime/clock/Instrument.jsx"), /!document\.hidden && paint\(\)/);
  assert.match(read("src/components/sparetime/clock/AlarmView.jsx"), /Alarms ring only while Sparetime is open in a tab and this device is awake/);
  assert.match(read("src/components/sparetime/programs/ClockProgram.jsx"), /This browser isn’t keeping what you set/);
});

test("Clock: what rings is stopped where it is, never by accident twice, and shares no name with Roundhouse's ring", () => {
  assert.match(read("src/components/sparetime/clock/Held.jsx"), /event\.detail > 1 && performance\.now\(\) - changed\.current < SETTLE/);
  assert.match(read("src/components/sparetime/clock/AlarmView.jsx"), /guard=\{ringing\}/);
  assert.match(read("src/components/sparetime/clock/ClockWatch.jsx"), /className="st-chime"/);
  assert.doesNotMatch(read("src/components/sparetime/clock/ClockWatch.jsx"), /st-ring/);
  assert.equal(read("src/index.css").match(/^\.st-ring \{/gm).length, 1, "the ring's own rules, and no others");
});
