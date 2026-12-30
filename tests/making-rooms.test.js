// The art room and the print room: where everything stands at every size, and that nothing made is ever lost on the way to the line.
import test from "node:test";
import assert from "node:assert/strict";
import { drawStudio, planStudio } from "../src/lib/drawing-room.js";
import { HEAD } from "../src/lib/joinery.js";
import { densest, patternPixels, pieceOf } from "../src/lib/pattern-math.js";
import { FULL, LINE_MAX, UNSAVED, lineText, parseLine } from "../src/lib/pegged.js";
import { drawPrint, planPrint } from "../src/lib/print-room.js";
import { restoreBackup } from "../src/lib/backup.js";
import { savedWork } from "../src/lib/saved-work.js";

const SIZES = [[320, 568], [320, 640], [360, 720], [391, 806], [638, 866], [844, 390], [768, 1024], [1024, 768], [1280, 700], [1280, 800], [1920, 1080], [2560, 1300]];
const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("Pixel Draw and Pattern Maker: everything has its own place at every size, and fingers can press it", () => {
  for (const [name, planOf, main] of [["Pixel Draw", planStudio, "page"], ["Pattern Maker", planPrint, "block"]]) for (const [w, h] of SIZES) {
    const plan = planOf(w, h), size = `${name} ${w}x${h}`;
    const boxes = Object.entries({ [main]: plan[main], paper: plan.paper, line: plan.line, win: plan.win, keys: plan.keys, ...Object.fromEntries(plan.things.map((box, i) => [`thing ${i}`, box])) }).filter(([, box]) => box);
    boxes.forEach(([a, one], i) => {
      assert.ok(one.x >= 0 && one.y >= HEAD && one.x + one.w <= plan.w && one.y + one.h <= plan.h, `${size}: ${a} is in the room`);
      boxes.slice(i + 1).forEach(([b, two]) => assert.ok(!over(one, two), `${size}: ${a} and ${b}`));
    });
    for (const box of plan.things) assert.ok(box.w * plan.scale >= 44 && box.h * plan.scale >= 44, `${size}: a tool`);
    assert.ok(plan.keys.h * plan.scale >= 44 && (plan.keys.w * plan.scale) / 5 >= 44, `${size}: the keys`);
    assert.equal(plan[main].w, plan[main].h, `${size}: square`);
    assert.equal((plan[main].w * plan.scale) % (main === "page" ? 32 : 8), 0, `${size}: every cell is the same size`);
    assert.ok(plan.h * plan.scale >= h, `${size}: the window is covered`);
    if (plan.sheet) {
      assert.ok(!over(plan.sheet, plan.paper), `${size}: a piece of a drawing is seen printed beside its sheet`);
      if (plan.shape !== "narrow") for (const box of [plan.line, ...plan.things]) assert.ok(!over(plan.sheet, { ...box, y: box.y + plan.stand, h: box.h - plan.stand }), `${size}: the sheet covers no name`);
    }
  }
});

test("Pixel Draw and Pattern Maker: both rooms are only gray, at every hour", () => {
  for (const [w, h] of [[391, 806], [844, 390], [1280, 800]]) for (const part of ["morning", "day", "evening", "night"]) for (const room of [drawStudio(planStudio(w, h), part), drawPrint(planPrint(w, h), part)]) {
    const target = new Uint32Array(room.width * room.height);
    room.frame(target, 0, {});
    assert.ok(target.every((v) => v >>> 24 === 255 && (v & 255) === ((v >>> 8) & 255) && (v & 255) === ((v >>> 16) & 255)));
  }
});

// A stand-in for the device, with a store of its own each time.
let seq = 0;
async function open(module, saved = {}) {
  const data = new Map(Object.entries(saved)), dev = { data, fail: null };
  globalThis.window = {
    addEventListener() {},
    localStorage: { getItem: (key) => data.get(key) ?? null, setItem(key, value) { if (dev.fail?.(key)) throw new Error("QuotaExceededError"); data.set(key, String(value)); } },
  };
  const mod = await import(`../src/lib/${module}.js?making=${(seq += 1)}`);
  mod.loadDraft();
  return { mod, dev };
}
const dot = (i, long) => Array.from({ length: long }, (_, n) => (n === i ? "1" : "0")).join("");
const KEY = "sparetime.pixeldraw.v1", LINE = "sparetime.pixeldraw.line";
const line = (dev, key = LINE) => (dev.data.has(key) ? JSON.parse(dev.data.get(key)).pieces : []);

test("The line: a new page pegs the drawing up, and taking one down pegs up what was on the easel", async () => {
  const [a, b, blank] = [dot(1, 1024), dot(2, 1024), "0".repeat(1024)], { mod, dev } = await open("pixel-draw-store", { [KEY]: a });
  assert.equal(mod.newPage(), "");
  assert.deepEqual([dev.data.get(KEY), line(dev)], [blank, [a]]);
  assert.equal(mod.newPage(), "");
  assert.deepEqual(line(dev), [a], "a clean page isn't pegged");
  mod.beginStroke(); mod.paintCells([{ x: 2, y: 0 }], 1); mod.endStroke();
  assert.equal(mod.takeDown(a), "");
  assert.deepEqual([dev.data.get(KEY), line(dev)], [a, [b]]);
  mod.clearDrawing();
  assert.equal(mod.takeDown(b), "");
  assert.deepEqual([dev.data.get(KEY), line(dev)], [b, []]);
});

test("The line: when the device can't save, or it's full, nothing is lost", async () => {
  const [a, b] = [dot(1, 1024), dot(2, 1024)], { mod, dev } = await open("pixel-draw-store", { [KEY]: a, [LINE]: lineText([b]) });
  for (const stuck of [LINE, KEY]) {
    dev.fail = (key) => key === stuck;
    assert.equal(mod.takeDown(b), UNSAVED);
    assert.deepEqual([dev.data.get(KEY), line(dev)], [a, [b]], stuck);
  }
  dev.fail = (key) => key === LINE;
  assert.equal(mod.newPage(), UNSAVED);
  assert.deepEqual([dev.data.get(KEY), line(dev)], [a, [b]]);
  const full = Array.from({ length: LINE_MAX }, (_, i) => dot(i + 10, 1024)), packed = await open("pixel-draw-store", { [KEY]: a, [LINE]: lineText(full) });
  assert.equal(packed.mod.newPage(), FULL);
  assert.deepEqual([packed.dev.data.get(KEY), line(packed.dev)], [a, full]);
});

test("The line: one that can't be read is set aside before it's written over", async () => {
  const { mod, dev } = await open("pixel-draw-store", { [KEY]: dot(1, 1024), [LINE]: "torn" });
  assert.match(savedWork((key) => dev.data.get(key) ?? null).find(({ program }) => program.id === "pixel-draw").line, /can’t be read/);
  assert.equal(mod.newPage(), "");
  const aside = [...dev.data.keys()].find((key) => key.startsWith(`${KEY}.backup.`));
  assert.equal(dev.data.get(aside), "torn");
  assert.equal(parseLine('{"v":1,"pieces":["2"]}', (text) => text === "1"), null);
});

test("Pattern Maker: the line keeps a pattern's arrangement, and Undo takes back a piece that was cut", async () => {
  const PATTERN = "sparetime.patternmaker.v1", { mod, dev } = await open("pattern-store", { [PATTERN]: JSON.stringify({ v: 1, mode: "mirror", cells: dot(3, 64) }) });
  const now = () => { const { mode, cells } = JSON.parse(dev.data.get(PATTERN)); return `${mode}:${cells}`; };
  assert.equal(mod.newBlock(), "");
  mod.setMode("rotate");
  mod.cutTile(Uint8Array.from(dot(5, 64), Number));
  assert.equal(now(), `rotate:${dot(5, 64)}`);
  mod.undo(); assert.equal(now(), `rotate:${"0".repeat(64)}`);
  mod.redo(); assert.equal(now(), `rotate:${dot(5, 64)}`);
  assert.equal(mod.takeDown(`mirror:${dot(3, 64)}`), "");
  assert.equal(now(), `mirror:${dot(3, 64)}`);
  assert.deepEqual(line(dev, "sparetime.patternmaker.line"), [`rotate:${dot(5, 64)}`]);
});

test("Pattern Maker: a piece of a drawing is exactly what's in the square", () => {
  const drawing = Uint8Array.from({ length: 1024 }, (_, i) => (i % 32 >= 20 && i % 32 < 28 && i >= 32 * 9 && i < 32 * 17 && (i + (i >> 5)) % 2 ? 1 : 0));
  assert.deepEqual(densest(drawing), { x: 20, y: 9 });
  const piece = pieceOf(drawing, { x: 20, y: 9 });
  assert.equal(piece.length, 64);
  assert.deepEqual([...patternPixels(piece, "repeat").slice(0, 8)], [...drawing.slice(9 * 32 + 20, 9 * 32 + 28)]);
});

test("The line: a backup made before there was one leaves it alone, and one that has it brings it back", () => {
  const data = new Map([[KEY, dot(1, 1024)], [LINE, lineText([dot(2, 1024)])]]);
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: (key) => data.delete(key) };
  assert.equal(restoreBackup({ [KEY]: dot(3, 1024) }, ["pixel-draw"], storage), true);
  assert.deepEqual([data.get(KEY), data.get(LINE)], [dot(3, 1024), lineText([dot(2, 1024)])]);
  assert.equal(restoreBackup({ [KEY]: dot(3, 1024), [LINE]: lineText([dot(4, 1024)]) }, ["pixel-draw"], storage), true);
  assert.equal(data.get(LINE), lineText([dot(4, 1024)]));
});
