import test from "node:test";
import assert from "node:assert/strict";
import { newPoint } from "../src/lib/dice-point.js";
import { createSea } from "../src/lib/dice-sea.js";
import { HALF, isClear, isMoving, layOut, sidesUp, step, throwDie, traySpot } from "../src/lib/dice-table.js";
import { createWell, seenAt, under, wellFor } from "../src/lib/dice-well.js";
import { TABS, drawLookout, planLookout } from "../src/lib/lookout-room.js";
import { createPegs, pegPlan } from "../src/lib/peg-board.js";

const SIZES = [[320, 568], [375, 667], [391, 806], [600, 960], [768, 1024], [844, 390], [667, 375], [940, 600], [1024, 768], [1280, 700], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const LIDS = TABS.slice(1), MANY = { roll: 6, pig: 1, point: 2, box: 2, five: 5 };
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const named = (list, name) => Object.fromEntries(list.map((box, i) => [`${name} ${i}`, box]));
const each = (check) => { for (const [w, h] of SIZES) for (const id of TABS) for (const players of [1, 2]) if (id !== "roll" || players === 1) check(planLookout(w, h, { id, players }), `${id} for ${players} at ${w}×${h}`, id); };
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

test("The lookout: at every size everything has a place of its own, big enough to press", () => {
  const check = (plan, parts, quiet, name) => {
    for (const [id, box] of Object.entries(parts)) {
      assert.ok(box.x >= 0 && box.y >= 34 && box.x + box.w <= plan.w && box.y + box.h <= plan.h, `${name}: ${id} is off the table`);
      if (!quiet.includes(id)) assert.ok(Math.min(box.w, box.h) * plan.scale >= 40, `${name}: ${id} is too small to press: ${JSON.stringify(box)}`);
      for (const [other, its] of Object.entries(parts)) if (other !== id) assert.ok(apart(box, its), `${name}: ${id} is over ${other}`);
    }
  };
  each((plan, name) => check(plan, { well: plan.well, board: plan.board, says: plan.says, ...(plan.view ? { view: plan.view } : {}), ...(plan.lanes ? { lanes: plan.lanes } : {}), ...named(plan.tabs, "tab"), ...named(plan.keys, "key"), ...named(plan.tiles ?? [], "tile") }, ["says", "view", "lanes", "well"], name));
  for (const [w, h] of SIZES) for (const id of LIDS) {
    const plan = planLookout(w, h, { id, lid: true });
    check(plan, { rules: plan.rules, who: plan.who, level: plan.level, ...named(plan.tabs, "tab"), ...named(plan.keys, "key") }, [], `the lid of ${id} at ${w}×${h}`);
    assert.ok(plan.rules.h >= 40, `the lid of ${id} at ${w}×${h}: no room for the rules`);
  }
});

test("The well: dice settle apart and whole at every size, showing what was thrown", () => {
  const random = seeded(17);
  each((plan, name, id) => {
    const tray = id === "roll" || id === "five", table = wellFor(plan.well, tray ? Math.max(5, MANY[id]) : MANY[id], tray);
    for (let round = 0; round < 12; round += 1) {
      const dice = layOut(Array(MANY[id]).fill(null), tray, table);
      for (const die of dice) throwDie(die, 1 + Math.floor(random() * 6), { x: random() * 900 - 450, y: random() * 900 - 450 }, random);
      for (let frames = 0; dice.some(isMoving); frames += 1) { step(dice, 1 / 60, tray, table); assert.ok(frames < 120, `${name}: no longer than two seconds`); }
      assert.ok(isClear(dice), `${name}: dice on top of one another`);
      for (const die of dice) {
        const at = seenAt(table, die.x, die.y, HALF), reach = HALF * table.k;
        assert.ok(at.x - reach >= 0 && at.x + reach <= plan.well.w && at.y - reach >= 0 && at.y + reach <= plan.well.h, `${name}: a die is cut off`);
        assert.deepEqual(sidesUp(die).map(({ side }) => side), [die.face]);
        const back = under(table, seenAt(table, die.x, die.y).x, seenAt(table, die.x, die.y).y);
        assert.ok(Math.abs(back.x - die.x) < 0.01 && Math.abs(back.y - die.y) < 0.01);
      }
    }
    if (tray) for (let i = 1; i < MANY[id]; i += 1) assert.ok(traySpot(i, MANY[id], table).x - traySpot(i - 1, MANY[id], table).x >= HALF * 2, `${name}: no room on the ledge`);
  });
});

const changed = (a, b) => a.reduce((many, value, i) => many + (value !== b[i] ? 1 : 0), 0);
test("The well: every face looks like itself, and a die lifts to meet a hand", () => {
  const table = wellFor({ w: 178, h: 116 }, 2, false), well = createWell(178, 116, table, false, "day");
  const draw = (face, near) => { const t = new Uint32Array(178 * 116); well.paint(t, layOut([face], false, table), near); return t; };
  const faces = [1, 2, 3, 4, 5, 6].map((face) => draw(face));
  faces.forEach((one, i) => faces.slice(i + 1).forEach((other) => assert.ok(changed(one, other) > 12)));
  assert.ok(changed(draw(3), draw(3, 0)) > 100);
});

test("The peg board: a hundred holes in a line there and back, all on the board", () => {
  for (const [w, h] of SIZES) for (const players of [1, 2]) {
    const { board } = planLookout(w, h, { id: "pig", players }), plan = pegPlan(board.w, board.h, players);
    for (let player = 0; player < players; player += 1) {
      const holes = Array.from({ length: 101 }, (_, n) => plan.hole(player, n));
      assert.equal(new Set(holes.map(({ x, y }) => `${x},${y}`)).size, 101, `${w}×${h}: two holes in one place`);
      for (const { x, y } of holes) assert.ok(x >= 2 && x + 2 <= board.w && y > plan.track(player).y + 6 && y + 2 <= (player + 1) * plan.each, `${w}×${h}: ${x},${y} on ${board.w}×${board.h}`);
      for (let n = 1; n <= 100; n += 1) assert.ok(Math.hypot(holes[n].x - holes[n - 1].x, holes[n].y - holes[n - 1].y) <= 26, "a peg never jumps across");
    }
  }
  const pegs = createPegs(188, 66, 2, "night"), at = (n) => { const t = new Uint32Array(188 * 66); pegs.paint(t, [{ player: 0, at: n, up: 0 }]); return t; };
  assert.ok(changed(at(10), at(20)) > 20);
});

test("The sea: boats wait on their numbers, and the fog comes and goes", () => {
  for (const part of ["morning", "day", "evening", "night"]) {
    const sea = createSea(196, 60, part), draw = (game, since) => { const t = new Uint32Array(196 * 60); sea.paint(t, game, since, 9); return t; }, calm = { ...newPoint("friend"), out: [], last: null };
    const waiting = { ...calm, out: [4, 8] };
    assert.ok(changed(draw(calm, null), draw(waiting, null)) > 100, part);
    const lost = { ...calm, dice: [3, 4], last: { seat: 0, out: [4, 8], sent: false, flare: false } };
    assert.ok(changed(draw(lost, 800), draw(lost, null)) > 196 * 10, `${part}: fog`);
    assert.equal(changed(draw(lost, 5000), draw(lost, null)), 0, "and it's gone");
  }
});

test("The lookout is there at every hour, for every game", () => {
  for (const part of ["morning", "day", "evening", "night"]) for (const id of TABS) {
    const plan = planLookout(391, 806, { id }), room = drawLookout(plan, part), target = new Uint32Array(plan.w * plan.h);
    room.frame(target, 3, { still: true });
    assert.ok(target.every((value) => value >>> 24 === 255), `${id}, ${part}`);
  }
});
