import test from "node:test";
import assert from "node:assert/strict";
import { applyMove, fromFen, legalMoves, newGame, play } from "../src/lib/chess-logic.js";
import { MEN, drawMan, followMen, manBox, waysOf } from "../src/lib/chess-men.js";
import { createFire } from "../src/lib/hearth-fire.js";
import { drawHearth, planHearth } from "../src/lib/hearth-room.js";
import { HOUR } from "../src/lib/wood.js";

const SIZES = [[320, 568], [375, 667], [391, 806], [600, 960], [768, 1024], [844, 390], [667, 375], [940, 600], [1024, 768], [1280, 700], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

test("The table by the fire: at every size everything has a place of its own, big enough to press", () => {
  for (const [w, h] of SIZES) for (const choosing of [false, true]) {
    const plan = planHearth(w, h, { choosing }), name = `${choosing ? "The box" : "The board"} at ${w}×${h}`, parts = {};
    for (const [list, box] of [["key", plan.keys], ["step", plan.steps], ["man", plan.men?.each ?? []]]) box.forEach((one, i) => { parts[`${list} ${i}`] = one; });
    for (const part of ["board", "fire", "says", "moves", "who", "level", "side", "title", "ways"]) if (plan[part]) parts[part] = plan[part];
    for (const [part, box] of Object.entries(parts)) {
      assert.ok(box.x >= 0 && box.y >= 34 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${name}: ${part} is off the table ${JSON.stringify(box)}`);
      if (/key|step|who|level|side|moves/.test(part)) assert.ok(Math.min(box.w, box.h) * plan.scale >= 40, `${name}: ${part} is too small to press ${JSON.stringify(box)}`);
      for (const [other, its] of Object.entries(parts)) if (other !== part) assert.ok(apart(box, its), `${name}: ${part} is over ${other}`);
    }
    if (!choosing) assert.ok(plan.sq * plan.scale >= 32, `${name}: the squares are too small: ${plan.sq * plan.scale}`);
  }
});

test("The room draws at every hour, and the fire burns within its grate", () => {
  for (const part of Object.keys(HOUR)) for (const choosing of [false, true]) {
    const plan = planHearth(1280, 800, { choosing }), room = drawHearth(plan, part), target = new Uint32Array(room.width * room.height);
    room.frame(target);
    assert.ok(target.every(Boolean), part);
  }
  const fire = createFire(154, 28), low = new Uint32Array(154 * 28), high = new Uint32Array(154 * 28), bright = (picture) => picture.filter((value) => (value & 255) > 200).length;
  fire.paint(low, 2, 0); fire.paint(high, 2, 1);
  assert.ok(low.every(Boolean) && bright(high) > bright(low), "a new log burns higher");
});

test("The men: each is whole on its square, and tells apart from the others at the smallest size", () => {
  for (const size of [16, 18, 23, 40, 48]) {
    const shapes = MEN.flatMap((type) => ["w", "b"].map((color) => { const { w, h } = manBox(size), man = drawMan(type, color, size), ink = man.filter(Boolean).length; assert.equal(man.length, w * h); assert.ok(ink > size * size * 0.12, `${type} at ${size}`); return man.join(); }));
    assert.equal(new Set(shapes).size, 12, `two men look the same at ${size}`);
  }
});

test("How each goes is what the rules say", () => {
  for (const [type, fen] of [["r", "R"], ["n", "N"], ["b", "B"], ["q", "Q"], ["k", "K"]]) {
    const position = fromFen(`8/8/8/8/3${fen}4/8/8/${type === "k" ? "7k" : "K6k"} w - - 0 1`), goes = legalMoves(position).filter(({ from }) => from === 35).map(({ to }) => [(to % 8) - 3, Math.floor(to / 8) - 4]).filter(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= 2);
    assert.deepEqual(new Set(waysOf(type).goes.map(String)), new Set(goes.map(String)), type);
  }
});

test("Every man keeps being the same one, through taking, castling and becoming a queen", () => {
  let game = newGame();
  for (const move of ["e2e4", "d7d5", "e4d5", "g8f6", "g1f3", "f6d5", "f1c4", "d5b6", "e1g1"]) { const next = play(game, move); assert.notEqual(next, game, move); game = next; }
  const walk = followMen(game.positions), end = walk.at(-1);
  assert.equal(end[62], 60); assert.equal(end[61], 63); // the king and the rook
  assert.equal(end[17], 6); // the knight that took
  assert.ok(!end.includes(52) && !end.includes(11), "what was taken is gone");
  for (const [i, { board }] of game.positions.entries()) { board.forEach((piece, square) => assert.equal(Boolean(piece), walk[i][square] !== null)); const ids = walk[i].filter((id) => id !== null); assert.equal(new Set(ids).size, ids.length); }
  const before = fromFen("8/P6k/8/8/8/8/8/K7 w - - 0 1");
  assert.equal(followMen([before, applyMove(before, { from: 8, to: 0, promotion: "q" })])[1][0], 8);
});
