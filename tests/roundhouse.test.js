import { frameFor } from "../src/lib/roundhouse-draw.js";
import { wideOf } from "../src/lib/high-street-letters.js";
import { ARRIVE, DOORS, NAME, arriving, createFront, frontPlan } from "../src/lib/roundhouse-front.js";
import { MODES } from "../src/lib/roundhouse-records.js";
import { POSES, paintFigure } from "../src/lib/roundhouse-figure.js";
import { ARENA, hallPlan } from "../src/lib/roundhouse-shed.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createComputer, LEVELS } from "../src/lib/roundhouse-computer.js";
import { FIGHTERS, NO_INPUT, RING, createMatch, findFighter, step } from "../src/lib/roundhouse-engine.js";
import { addResult, ladderFor, parseRecords, recordsText } from "../src/lib/roundhouse-records.js";

const press = (...actions) => ({ ...NO_INPUT, ...Object.fromEntries(actions.map((action) => [action, true])) });
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A match already in its first round, with the two fighters `gap` apart and specials ready. */
function ring(first, second, gap = 50) {
  const match = createMatch(first, second);
  while (match.phase === "intro") step(match, [NO_INPUT, NO_INPUT]);
  match.fighters[0].x = 300;
  match.fighters[1].x = 300 + gap;
  for (const fighter of match.fighters) fighter.charge = findFighter(fighter.id).special.wait;
  return match;
}

/** Runs `steps` steps. Each side is an input to press at a step, as { step: input }, held for `hold` steps. */
function run(match, steps, first = {}, second = {}, hold = 2) {
  const events = [];
  const at = (plan, now) => (plan.always ? plan.always : Object.entries(plan).find(([start]) => now >= start && now < Number(start) + hold)?.[1] ?? NO_INPUT);
  for (let now = 0; now < steps; now += 1) events.push(...step(match, [at(first, now), at(second, now)]));
  return events;
}
const lost = (match, side) => findFighter(match.fighters[side].id).health - match.fighters[side].health;

test("Roundhouse: six fighters, each a different type with a different special", () => {
  assert.equal(FIGHTERS.length, 6);
  for (const key of ["id", "name", "type"]) assert.equal(new Set(FIGHTERS.map((fighter) => fighter[key])).size, 6, key);
  assert.equal(new Set(FIGHTERS.map(({ special }) => special.name)).size, 6);
});

test("Roundhouse: a strike lands, a block stops it, and a throw beats the block", () => {
  for (const { id, strike, throw: grab } of FIGHTERS) {
    const open = ring(id, "ash", 45);
    run(open, 40, { 0: press("strike") });
    assert.equal(lost(open, 1), strike.damage, `${id} strike`);

    const blocked = ring(id, "ash", 45);
    run(blocked, 40, { 0: press("strike") }, { always: press("down") });
    assert.equal(lost(blocked, 1), 0, `${id} blocked`);

    const thrown = ring(id, "ash", 40);
    run(thrown, 40, { 0: press("throw") }, { always: press("down") });
    assert.equal(lost(thrown, 1), grab.damage, `${id} throw`);
  }
});

test("Roundhouse: a strike beats a throw started at the same time", () => {
  for (const { id } of FIGHTERS) {
    const match = ring(id, "ash", 42);
    run(match, 40, { 0: press("strike") }, { 0: press("throw") });
    assert.equal(lost(match, 0), 0, id);
    assert.ok(lost(match, 1) > 0, id);
  }
});

test("Roundhouse: one press is one strike, and nobody can be hit again before they recover", () => {
  for (const { id, strike } of FIGHTERS) {
    const held = ring(id, "ash", 40);
    run(held, 100, { always: press("strike") });
    assert.equal(lost(held, 1), strike.damage, id);
    assert.ok(strike.active + strike.recovery >= 13, id);
  }
});

test("Roundhouse: Ash's kick reaches where a strike does not, and floors", () => {
  const match = ring("ash", "juno", 95);
  run(match, 30, { 0: press("special") });
  assert.equal(lost(match, 1), findFighter("ash").special.damage);
  assert.equal(match.fighters[1].state, "down");
});

test("Roundhouse: Bram swings through one strike", () => {
  const match = ring("bram", "wren", 50);
  const events = run(match, 40, { 0: press("special") }, { 4: press("strike") });
  assert.ok(events.some(({ type }) => type === "armor"));
  assert.equal(lost(match, 0), Math.ceil(findFighter("wren").strike.damage / 2));
  assert.equal(lost(match, 1), findFighter("bram").special.damage);
});

test("Roundhouse: Wren dashes through and gets past a block from behind", () => {
  const match = ring("wren", "bram", 110);
  run(match, 40, { 0: press("special") }, { always: press("down") });
  assert.ok(match.fighters[0].x > match.fighters[1].x - 80);
  assert.equal(lost(match, 1), findFighter("wren").special.damage);
});

test("Roundhouse: Sable returns a strike but not a throw", () => {
  const struck = ring("sable", "ash", 50);
  run(struck, 40, { 0: press("special") }, { 2: press("strike") });
  assert.deepEqual([lost(struck, 0), lost(struck, 1) > 0], [0, true]);
  const grabbed = ring("sable", "ash", 40);
  run(grabbed, 40, { 0: press("special") }, { 2: press("throw") });
  assert.equal(lost(grabbed, 0), findFighter("ash").throw.damage);
});

test("Roundhouse: Odile's slam goes through a block", () => {
  const match = ring("odile", "ash", 60);
  run(match, 40, { 0: press("special") }, { always: press("down") });
  assert.equal(lost(match, 1), findFighter("odile").special.damage);
});

test("Roundhouse: Juno's spark crosses the ring, can be blocked, jumped, or sent back by Sable", () => {
  const spark = findFighter("juno").special.damage;
  const hit = ring("juno", "ash", 250);
  run(hit, 90, { 0: press("special") });
  assert.equal(lost(hit, 1), spark);
  const blocked = ring("juno", "ash", 250);
  run(blocked, 90, { 0: press("special") }, { always: press("down") });
  assert.equal(lost(blocked, 1), 0);
  const jumped = ring("juno", "ash", 200);
  run(jumped, 90, { 0: press("special") }, { 34: press("up") });
  assert.equal(lost(jumped, 1), 0);
  const returned = ring("juno", "sable", 200);
  run(returned, 120, { 0: press("special") }, { 36: press("special") });
  assert.deepEqual([lost(returned, 0), lost(returned, 1)], [spark, 0]);
});

test("Roundhouse: a special needs a full bar", () => {
  const match = ring("ash", "juno", 95);
  match.fighters[0].charge = 0;
  run(match, 30, { 0: press("special") });
  assert.equal(lost(match, 1), 0);
});

test("Roundhouse: two rounds win the match; a level round at time is drawn and replayed", () => {
  const match = ring("ash", "bram");
  for (let round = 1; round <= 2; round += 1) {
    while (match.phase !== "fight") step(match, [NO_INPUT, NO_INPUT]);
    match.fighters[1].health = 1;
    match.fighters[0].x = 300;
    match.fighters[1].x = 345;
    run(match, 20, { 0: press("strike") });
    assert.equal(match.wins[0], round);
  }
  run(match, 400);
  assert.deepEqual([match.phase, match.winner], ["over", 0]);

  const level = ring("ash", "ash", 200);
  level.clock = 1;
  run(level, 1);
  assert.deepEqual([level.phase, level.roundWinner, level.wins], ["outro", null, [0, 0]]);
  run(level, 260);
  assert.equal(level.round, 2);
  level.fighters[0].health -= 10;
  level.clock = 1;
  run(level, 1);
  assert.equal(level.roundWinner, 1, "more health left wins at time");
});

test("Roundhouse: computer matches always finish, inside the ring, at every level", () => {
  let seed = 1;
  for (const level of Object.keys(LEVELS)) {
    for (const { id } of FIGHTERS) {
      for (const other of ladderFor(id).slice(0, 2)) {
        const random = seeded((seed += 1));
        const match = createMatch(id, other);
        const players = [createComputer(level, random), createComputer(level, random)];
        let steps = 0;
        while (match.phase !== "over") {
          step(match, players.map((player, side) => player(match, side)));
          for (const { x, y, health } of match.fighters) assert.ok(x >= RING.left - 0.01 && x <= RING.right + 0.01 && y >= 0 && health >= 0 && Number.isFinite(x + y));
          assert.ok((steps += 1) < 30000, `${id} against ${other} on ${level}`);
        }
      }
    }
  }
});

test("Roundhouse: each level beats the one below it most of the time", () => {
  for (const [better, worse] of [["medium", "easy"], ["hard", "medium"]]) {
    const random = seeded(99);
    let wins = 0;
    for (let i = 0; i < 24; i += 1) {
      const { id } = FIGHTERS[i % 6];
      const match = createMatch(id, id);
      const players = [createComputer(better, random), createComputer(worse, random)];
      while (match.phase !== "over") step(match, players.map((player, side) => player(match, side)));
      wins += match.winner === 0;
    }
    assert.ok(wins >= 18, `${better} won ${wins} of 24 against ${worse}`);
  }
});

test("Roundhouse: records add up, come back, and survive damage", () => {
  let records = parseRecords(null);
  assert.deepEqual(records.choices, { mode: "computer", level: "easy", fighter: "ash", opponent: "bram" });
  records = addResult(records, "wren", 0);
  records = addResult(records, "wren", 0, true);
  records = addResult(records, "wren", 1);
  records = addResult(records, "wren", null);
  assert.deepEqual(records.fighters.wren, { wins: 2, losses: 1, runs: 1 });
  assert.deepEqual(parseRecords(recordsText(records)), records);
  const damaged = parseRecords('{"version":1,"fighters":{"ash":{"wins":-4,"losses":"x"},"bram":null},"choices":{"mode":"toString","fighter":"constructor","level":7}}');
  assert.deepEqual(damaged, parseRecords(null));
  for (const raw of ["", "{bad", "null", "[]", '{"version":2}', '{"version":1,"fighters":null,"choices":null}']) assert.deepEqual(parseRecords(raw), parseRecords(null), raw);
});

test("Roundhouse: five in a row meets each of the other five once", () => {
  for (const { id } of FIGHTERS) {
    const order = ladderFor(id);
    assert.equal(new Set(order).size, 5);
    assert.ok(!order.includes(id));
  }
});

test("Roundhouse: whatever shape the screen is, both fighters are always in the picture", () => {
  for (const aspect of [0.55, 0.8, 1.25, 1.6, 1.78, 2.4]) for (let a = RING.left; a <= RING.right; a += 26) for (let b = RING.left; b <= RING.right; b += 26) {
    const { x, w, h, y } = frameFor([{ x: a }, { x: b }], aspect);
    assert.ok(x >= 0 && x + w <= ARENA.width + 0.01, "never past the end of the shed");
    assert.ok(Math.min(a, b) - x >= 20 && x + w - Math.max(a, b) >= 20, `${aspect}: ${a} and ${b}`);
    assert.ok(ARENA.floor > y && ARENA.floor < y + h && Math.abs(w / h - aspect) < 0.001);
  }
});

test("Roundhouse: there's a bay for each fighter, and none of them overlap", () => {
  for (const [w, h, tall] of [[640, 310, false], [960, 450, false], [422, 132, false], [195, 250, true], [160, 168, true], [384, 350, true]]) {
    const { bays } = hallPlan(w, h, tall);
    assert.deepEqual(bays.map(({ id }) => id), FIGHTERS.map(({ id }) => id));
    bays.forEach(({ arch: a }, i) => {
      assert.ok(a.x >= 0 && a.x + a.w <= w && a.y > 0 && a.h > 30, `${w} by ${h}`);
      for (const { arch: b } of bays.slice(i + 1)) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    });
  }
});

test("Roundhouse: everybody can be drawn doing everything, either way round, inside their own picture", () => {
  for (const { id } of FIGHTERS) for (const shape of Object.values(POSES)) for (const tilt of [0, 1]) {
    const { light } = paintFigure(id, shape, { side: tilt, face: tilt ? -1 : 1, tilt, scale: 1 });
    const { width: w, height: h, level } = light;
    assert.ok(level.some((v) => v >= 0));
    for (let y = 0; y < h; y += 1) assert.ok(level[y * w] < 0 && level[y * w + w - 1] < 0, `${id} is cut off`);
  }
});

test("Roundhouse: outside there's a door for each way to fight, with room for its words and the name above", () => {
  assert.deepEqual(DOORS.map(([id]) => id), Object.keys(MODES));
  for (const [w, h, tall] of [[640, 342, false], [960, 482, false], [422, 157, false], [512, 326, false], [320, 222, false], [240, 127, false], [196, 317, true], [160, 198, true], [384, 425, true]]) {
    const { doors, name, big, wall, ground } = frontPlan(w, h, tall);
    assert.ok(name.y >= 0 && name.x >= 0 && name.x + wideOf(NAME, big) <= w && name.y + 7 * big < wall, `${w} by ${h}`);
    doors.forEach(({ arch, sign, words, hit }, i) => {
      const s = frontPlan(w, h, tall).s;
      for (const one of words) assert.ok(wideOf(one, s) <= sign.w - 2, `${one} at ${w}`);
      assert.ok(sign.x >= 0 && sign.x + sign.w <= w && sign.y > wall && sign.y + sign.h <= arch.y && arch.y + arch.h === ground && ground < h);
      if (i) assert.ok(doors[i - 1].sign.x + doors[i - 1].sign.w <= sign.x && doors[i - 1].hit.x + doors[i - 1].hit.w <= hit.x + 1);
    });
  }
});

test("Roundhouse: it's dark as you arrive, then the lamps and the letters come on, and a door opens on the light", () => {
  assert.deepEqual(arriving(0), { lamps: [0, 0, 0], letters: 0 });
  assert.deepEqual(arriving(ARRIVE.done), { lamps: [1, 1, 1], letters: NAME.length });
  const { paint } = createFront(320, 180, false);
  const light = (state) => paint(state, 0).level.reduce((sum, v) => sum + v, 0);
  const [dark, lit, open] = [light({ ...arriving(0), open: [0, 0, 0] }), light({ ...arriving(9), open: [0, 0, 0] }), light({ ...arriving(9), open: [0, 1, 0] })];
  assert.ok(dark < lit && lit < open);
});
