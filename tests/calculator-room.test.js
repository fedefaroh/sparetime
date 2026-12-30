// The shop's counter: where the machine and everything beside it stand at every size, and that what's drawn tells the truth.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { drawBlocks, drawCap, drawHandle, drawWheels, wheelPlaces } from "../src/lib/calculator-pieces.js";
import { ROWS, drawCounter, planCounter } from "../src/lib/calculator-room.js";
import { formatNumber } from "../src/lib/calculator-engine.js";
import { HEAD } from "../src/lib/joinery.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const SIZES = [[320, 568], [320, 640], [360, 720], [391, 806], [638, 866], [844, 390], [768, 1024], [1024, 768], [1280, 700], [1280, 800], [1920, 1080], [2560, 1300]];
const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("Calculator: everything has its own place at every size, and fingers can press it", () => {
  for (const [w, h] of SIZES) {
    const plan = planCounter(w, h), size = `${w}x${h}`, { paper, glass, tear, memory, display, places, bench, sheet, thing } = plan;
    const boxes = Object.entries({ paper, glass, tear, memory, display, ...places }).filter(([, box]) => box);
    boxes.forEach(([a, one], i) => {
      assert.ok(one.x >= 0 && one.y >= 0 && one.x + one.w <= plan.w && one.y + one.h <= plan.h, `${size}: ${a} is in the room`);
      boxes.slice(i + 1).forEach(([b, two]) => assert.ok(!over(one, two), `${size}: ${a} and ${b}`));
      if (a !== "paper") for (const box of bench) assert.ok(!over(one, box), `${size}: ${a} and what's on the counter`);
    });
    for (const [label, box] of [...Object.entries(places), ["tear", tear], ...bench.map((box, i) => [`bench ${i}`, box])]) assert.ok(box.w * plan.scale >= 44 && box.h * plan.scale >= 43.9, `${size}: ${label} (${box.w} by ${box.h})`);
    assert.ok(paper.y >= HEAD && paper.h * plan.scale >= 110, `${size}: a sum and more can be read (${paper.h})`);
    assert.ok(sheet.y > HEAD && sheet.y + sheet.h <= plan.h && !over(sheet, bench[1]), `${size}: a helper's sheet`);
    assert.ok(sheet.y - paper.y >= 24 || !over(sheet, paper), `${size}: the paper is still seen over the sheet`);
    assert.ok(plan.h * plan.scale >= h && bench.every((box) => thing <= box.w), `${size}: the window is covered`);
  }
  for (const rows of Object.values(ROWS)) assert.equal(new Set(rows.flat()).size, 24, "every key is there");
});

test("Calculator: the room is only gray, at every hour", () => {
  for (const [w, h] of [[391, 806], [1280, 800]]) for (const part of ["morning", "day", "evening", "night"]) {
    const room = drawCounter(planCounter(w, h), part), target = new Uint32Array(room.width * room.height);
    room.frame(target, 0, {});
    assert.ok(target.every((v) => v >>> 24 === 255 && (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255)));
  }
});

test("Calculator: the longest numbers fit the wheels at every size, and nothing is left off", () => {
  for (const [w, h] of SIZES) {
    const { glass } = planCounter(w, h);
    for (const text of ["−1,234,567.89012", "−123,456,789,012", "−0.123456789012", formatNumber(-1.234567e21), formatNumber(-1.234567e-300), "0"]) {
      const places = wheelPlaces(text, glass.w);
      assert.ok(places.every(({ x }) => x >= 0), `${w}x${h}: ${text}`);
      assert.equal(places.map(({ mark }) => mark).reverse().join(""), text);
    }
  }
});

test("Calculator: wheels turn from one number to the next, and end on it", () => {
  const at = (set) => drawWheels(222, 28, { text: "42", ...set }).pixels, done = at({});
  assert.deepEqual(at({ from: "17", turn: 1 }), done);
  assert.notDeepEqual(at({ from: "17", turn: 0.4 }), done);
  for (const mark of "0123456789") assert.notDeepEqual(at({ text: mark }), at({ text: "" }), mark);
  assert.notDeepEqual(drawCap(44, 30, "op", "+").pixels, drawCap(44, 30, "op", "+", true).pixels, "the sum that's waiting is plain to see");
  assert.notDeepEqual(drawHandle(24, 128, { pull: 0 }).pixels, drawHandle(24, 128, { pull: 1 }).pixels);
  for (const size of [32, 60]) assert.notDeepEqual(drawBlocks(size, size, { month: 11, day: 30 }, "day").pixels, drawBlocks(size, size, { month: 11, day: 31 }, "day").pixels);
});

test("Calculator: it keeps still when asked, and says when it isn't saving", () => {
  assert.match(read("src/components/sparetime/calculator/Wheels.jsx"), /if \(quiet \|\| shut/);
  assert.match(read("src/components/sparetime/calculator/Tape.jsx"), /Math\.min\(all, sheet\.y - y\)/, "a helper never covers what it has just printed");
  assert.match(read("src/components/sparetime/programs/CalculatorProgram.jsx"), /onKeyDown=\{putAway\}/, "Escape puts a sheet away before it leaves");
  assert.match(read("src/components/sparetime/calculator/Handle.jsx"), /if \(!more \|\| quiet\)/);
  assert.match(read("src/index.css"), /\[data-reduce-motion="true"\] \.st-till-roll\.is-new \{ animation: none; \}/);
  assert.match(read("src/components/sparetime/programs/CalculatorProgram.jsx"), /This device isn’t saving/);
});
