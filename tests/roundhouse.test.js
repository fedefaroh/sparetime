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
