import test from "node:test";
import assert from "node:assert/strict";
import { ALPHABET, CRATES, drawFieldRoom, drawShed, drawSlate, planField, planShed } from "../src/lib/field-room.js";
import { BOXES, WORDS } from "../src/lib/hangman-logic.js";
import { LANDS, PUTS, boardsFor, createField } from "../src/lib/scarecrow-field.js";

const SIZES = [[320, 568], [375, 667], [391, 806], [600, 960], [768, 1024], [844, 390], [667, 375], [940, 600], [1024, 768], [1280, 700], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const fits = (plan, parts, quiet, name) => {
  for (const [id, box] of Object.entries(parts)) {
    assert.ok(box.x >= 0 && box.y >= 34 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${name}: ${id} is out of it`);
    if (!quiet.includes(id)) assert.ok(Math.min(box.w, box.h) * plan.scale >= 40, `${name}: ${id} is too small to press`);
    for (const [other, its] of Object.entries(parts)) if (other !== id) assert.ok(apart(box, its), `${name}: ${id} is over ${other}`);
  }
};
const named = (list, name) => Object.fromEntries(list.map((box, i) => [`${name} ${i}`, box]));

test("The cornfield: at every size everything has its own place, big enough to press", () => {
  for (const [w, h] of SIZES) {
    const plan = planField(w, h), { scene, says, keys, foot } = plan;
    assert.equal(keys.length, ALPHABET.length);
    fits(plan, { scene, says, ...named(keys, "letter"), ...named(foot, "key") }, ["scene", "says"], `${w}×${h}`);
  }
});

test("The shed: a crate for every box of words, and nothing over anything else", () => {
  assert.deepEqual(CRATES, ["any", ...BOXES.map(({ id }) => id)]);
  for (const [w, h] of SIZES) {
    const plan = planShed(w, h), { slate } = plan;
    fits(plan, { words: plan.words, out: plan.out, ...named(plan.crates, "crate"), ...named(plan.levels, "level") }, ["words"], `${w}×${h}`);
    assert.ok(slate.x > 0 && slate.y >= 40 && slate.x + slate.w < plan.w && slate.y + slate.h + 6 <= plan.h, `${w}×${h}: the slate is out of the shed`);
  }
});

test("The fence: every word has a board for each letter, on the fence and in order, and none is broken unless it must be", () => {
  const set = ["a stitch in time saves it", "w".repeat(24), "it's a well-known tune"];
  for (const [w, h] of SIZES) {
    const { scene } = planField(w, h);
    for (const word of [...WORDS.map((one) => one.word), ...set]) {
      const { boards, y, rows, size } = boardsFor(scene, word);
      assert.equal(boards.map(({ letter }) => letter).join(""), word.replaceAll(" ", ""));
      boards.forEach((board, i) => { assert.equal(word[board.at], board.letter); assert.ok(board.x >= 1 && board.x + board.w < scene.w && board.y >= y && board.y + board.h < scene.h, `${w}×${h}: ${word}`); if (i) assert.ok(apart(boards[i - 1], board)); });
      assert.ok(rows <= 3 && size >= 8 && y > scene.h * 0.45, `${w}×${h}: ${word} leaves no field`);
    }
  }
});

const W = 320, H = 190, WORD = "kettle", FENCE = boardsFor({ w: W, h: H }, WORD);
const draw = (field, now, still) => { const target = new Uint32Array(W * H); field.paint(target, now, still); return target; };
const changed = (a, b) => a.reduce((many, value, i) => many + (value !== b[i] ? 1 : 0), 0);
const state = (misses, right = [], status = "playing") => ({ word: WORD, misses, right, status });

test("The scarecrow: each miss puts up another piece, at any hour", () => {
  for (const part of ["morning", "day", "evening", "night"]) {
    const pictures = [0, 1, 2, 3, 4, 5, 6].map((misses) => { const field = createField(W, H, FENCE, part); field.show(state(misses), null); return draw(field, 0, true); });
    for (let i = 1; i < 7; i += 1) assert.ok(changed(pictures[i - 1], pictures[i]) > 60, `${part}: piece ${i}`);
  }
});

test("The scarecrow: a piece is thrown up, and a crow flies in, and both are done when their sounds say so", () => {
  const field = createField(W, H, FENCE, "day");
  field.show(state(0), null);
  field.show(state(1, ["k"]), 1000);
  assert.ok(field.busy(1100));
  assert.ok(field.birds(1000 + LANDS / 2)[0].y < FENCE.y - 12, "it's in the air");
  const [bird] = field.birds(1000 + LANDS), board = FENCE.boards.find(({ letter }) => letter === "k");
  assert.ok(Math.abs(bird.x - board.x - board.w / 2) < 3, "it's down over its letter");
  assert.ok(PUTS <= LANDS);
  assert.equal(field.busy(1000 + 5000), false);
});

test("The crows: into the corn when the word's found, away when it isn't, and gone when there's another", () => {
  const right = ["k", "e", "t", "l"], won = createField(W, H, FENCE, "day"), lost = createField(W, H, FENCE, "day"), next = createField(W, H, FENCE, "day");
  won.show(state(1, right, "won"), null); draw(won, 0, true);
  assert.equal(won.birds(1).length, 4);
  assert.ok(won.birds(1).every(({ y }) => y < FENCE.y));
  lost.show(state(6, right, "lost"), null); draw(lost, 0, true);
  assert.equal(lost.birds(1).length, 0);
  next.follow(state(4), won.birds(1), state(0), 1000);
  assert.ok(next.busy(1100));
  for (let now = 1000; now < 5000; now += 200) draw(next, now);
  assert.equal(next.busy(5000), false);
});

test("The field answers a hand: the corn parts, a crow flutters up, and he shakes", () => {
  const field = createField(W, H, FENCE, "day");
  field.show(state(2, ["k"]), null);
  const before = draw(field, 9000);
  field.over({ x: 40, y: FENCE.y - 20 });
  assert.ok(changed(before, draw(field, 9000)) > 20);
  field.over(null);
  const [bird] = field.birds(9000);
  assert.equal(field.press(bird.x, bird.y + 3, 9000), "crow");
  assert.equal(field.press(field.hat.x, field.hat.y + 50, 9000), "him");
  assert.equal(field.press(3, 3, 9000), null);
});

test("The wood: a letter that's used looks used, and the chosen crate is in the light", () => {
  const plan = planField(1280, 800), spot = (room, { x, y, w, h }) => room.pixels.pixels[(y + (h >> 1)) * plan.w + x + (w >> 2)];
  for (const part of ["morning", "day", "evening", "night"]) {
    const room = drawFieldRoom(plan, part, { a: true, b: false }), [a, b, c] = plan.keys.map((key) => spot(room, key));
    assert.ok(a < 40 && b > a + 40 && c > b + 14, `${part}: ${[a, b, c]}`);
    const shed = planShed(1280, 800), at = CRATES.map((_, i) => spot(drawShed(shed, part, "garden"), shed.crates[i]));
    assert.ok(at[2] === Math.max(...at), part);
    drawSlate(shed, part);
  }
});
