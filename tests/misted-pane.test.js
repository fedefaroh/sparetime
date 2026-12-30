import test from "node:test";
import assert from "node:assert/strict";
import { cellsOf, createPane } from "../src/lib/misted-pane.js";
import { WAITING, drawShelter, planShelter } from "../src/lib/shelter-room.js";
import { LEVELS } from "../src/lib/ttt-logic.js";

const SIZES = [[320, 568], [375, 667], [391, 806], [600, 960], [768, 1024], [844, 390], [667, 375], [940, 600], [1024, 768], [1280, 700], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

test("The bus shelter: at every size everything is in it, big enough to press, and nothing is over anything else", () => {
  for (const [w, h] of SIZES) {
    const plan = planShelter(w, h), parts = { glass: plan.glass, says: plan.says, wipe: plan.wipe, score: plan.score, reset: plan.reset, sign: plan.sign, ...Object.fromEntries(plan.panes.map((pane, i) => [WAITING[i], pane])) };
    const there = Object.entries(parts).filter(([, box]) => box);
    for (const [name, box] of there) {
      assert.ok(box.x >= 0 && box.y >= 34 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${w}×${h}: ${name} is out of the shelter`);
      if (!["says", "score"].includes(name)) assert.ok(Math.min(box.w, box.h) * plan.scale >= 44, `${w}×${h}: ${name} is too small to press`);
      for (const [other, its] of there) if (other !== name) assert.ok(apart(box, its), `${w}×${h}: ${name} is over ${other}`);
    }
    const { board, glass } = plan;
    assert.ok(board.x >= 0 && board.y >= 0 && board.x + board.size <= glass.w && board.y + board.size <= glass.h, `${w}×${h}: the board is off the glass`);
    for (const cell of cellsOf(board)) assert.ok(cell.w * plan.scale >= 60, `${w}×${h}: the squares are too small`);
  }
});

test("The bus shelter: the choices are the ones the rules know", () => assert.deepEqual([...WAITING].sort(), [...Object.keys(LEVELS), "friend"].sort()));

test("The bus shelter: whoever's chosen has the light, whatever the hour", () => {
  const plan = planShelter(1280, 800);
  for (const part of ["morning", "day", "evening", "night"]) for (const id of WAITING) {
    const { pixels } = drawShelter(plan, part, id), bright = plan.panes.map(({ pic }) => pixels.pixels[(pic.y + 6) * plan.w + pic.x + 5]);
    assert.equal(bright.indexOf(Math.max(...bright)), WAITING.indexOf(id), `${part}: ${id}`);
  }
});

const W = 200, H = 200, BOARD = { x: 10, y: 10, size: 180 };
const draw = (pane, now, still = false) => { const target = new Uint32Array(W * H); pane.paint(target, now, still); return Uint8Array.from(target, (color) => color & 255); };
const X = [{ mark: "X", cell: 4 }];
/** How different two pictures are inside a square, clear of the board's own lines, where the rain shows through. */
const changed = (a, b, { x, y, w, h }) => { let n = 0; for (let j = y + 7; j < y + h - 7; j += 1) for (let i = x + 7; i < x + w - 7; i += 1) if (Math.abs(a[j * W + i] - b[j * W + i]) > 40) n += 1; return n; };

test("The misted glass: a mark is dark on the mist in its own square, at every hour, and it stays", () => {
  for (const part of ["morning", "day", "evening", "night"]) {
    const pane = createPane(W, H, BOARD, part), cells = cellsOf(BOARD), empty = draw(pane, 0, true);
    pane.show(X, null);
    const marked = draw(pane, 0, true);
    assert.ok(changed(empty, marked, cells[4]) > 80, part);
    for (const other of [0, 2, 6, 8]) assert.equal(changed(empty, marked, cells[other]), 0, `${part}: it's in another square`);
    assert.deepEqual(draw(pane, 60_000, true), marked);
  }
});

test("The misted glass: a mark is drawn a little at a time, and is finished with its sound", () => {
  const pane = createPane(W, H, BOARD, "night"), cell = cellsOf(BOARD)[4], empty = draw(pane, 1000);
  pane.show(X, null, 1000);
  assert.ok(pane.busy(1100));
  const [some, all] = [1070, 1330].map((now) => changed(empty, draw(pane, now), cell));
  assert.ok(some > 10 && some < all * 0.7, `${some} of ${all}`);
});

test("The misted glass: a finger's trail mists over again, and leaves what's drawn for the round alone", () => {
  const pane = createPane(W, H, BOARD, "evening"), cell = cellsOf(BOARD)[8];
  pane.show(X, null);
  const before = draw(pane, 0);
  pane.rub([140, 160], [180, 160]);
  assert.ok(changed(before, draw(pane, 10), cell) > 40);
  for (let now = 100; now < 9000; now += 100) draw(pane, now);
  const after = draw(pane, 9000);
  assert.ok(changed(before, after, cell) < 8);
  assert.ok(changed(before, after, cellsOf(BOARD)[4]) < 40);
});

test("The misted glass: wiped, it's clear for a moment, and then there's a new board on it", () => {
  const pane = createPane(W, H, BOARD, "night"), cell = cellsOf(BOARD)[4], empty = draw(pane, 0);
  pane.show(X, null);
  draw(pane, 100);
  pane.show([], null, 200);
  let clear = null;
  for (let now = 230; now < 4000; now += 30) { const seen = draw(pane, now); if (now === 680) clear = seen; }
  assert.ok(changed(empty, clear, cell) > cell.w * cell.h * 0.5, "the glass is wiped");
  assert.ok(changed(empty, draw(pane, 4000), cell) < 12, "the mark is gone");
});

test("The misted glass: left in the middle of a wipe, it has misted over by the time it's looked at again", () => {
  const pane = createPane(W, H, BOARD, "night"), cell = cellsOf(BOARD)[4], empty = draw(pane, 0);
  pane.show(X, null);
  draw(pane, 100);
  pane.show([], null, 200);
  draw(pane, 400);
  assert.ok(changed(empty, draw(pane, 60000), cell) < 12);
});
