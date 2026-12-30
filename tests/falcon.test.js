import test from "node:test";
import assert from "node:assert/strict";
import { BIRD_X, GROUND, flap, lookAhead, newGame, step } from "../src/lib/falcon-engine.js";
import { createSky, flightPlan, lightAt, perchPlan } from "../src/lib/falcon-sky.js";

const middle = () => 0.5;

/** Flaps whenever Falcon sinks below the middle of the next gap. */
function fly(game, steps, random) {
  for (let i = 0; i < steps; i += 1) {
    const next = game.pipes.find((pipe) => !pipe.passed);
    const target = next ? (next.gapTop + next.gapBottom) / 2 + 25 : 320;
    if (game.bird.y > target && game.bird.velocity > 0) flap(game);
    if (step(game, random)) return i;
  }
  return steps;
}

test("Falcon falls to the ground without a flap, and a flap lifts it", () => {
  const falling = newGame(middle);
  let steps = 1;
  while (!step(falling, middle)) steps += 1;
  assert.ok(falling.bird.y + 12 > GROUND);
  assert.ok(steps > 30 && steps < 60, `${steps} steps: time to react`);
  const lifted = newGame(middle);
  flap(lifted);
  step(lifted, middle);
  assert.ok(lifted.bird.y < 320);
});

test("each opening counts once, and the gaps narrow to a limit", () => {
  const game = newGame(middle);
  assert.equal(fly(game, 60 * 60, middle), 60 * 60, "a steady flight lasts a minute");
  assert.ok(game.score > 20, String(game.score));
  const { gapTop, gapBottom } = game.pipes.at(-1);
  assert.ok(gapBottom - gapTop < 190 && gapBottom - gapTop >= 112);
  assert.ok(game.pipes.length < 5, "passed pipes are dropped");
});

test("flying into a pipe ends the flight", () => {
  const game = newGame(() => 0); // the first gap is at the very top
  let hit = false;
  for (let i = 0; i < 400 && !hit; i += 1) {
    if (game.bird.y > 400 && game.bird.velocity > 0) flap(game);
    hit = step(game, () => 0);
  }
  assert.ok(hit);
  assert.equal(game.score, 0);
  assert.ok(game.bird.y + 12 < GROUND, "it was the pipe, not the ground");
});

const PICTURES = [[640, 352], [960, 480], [422, 156], [196, 330], [160, 220], [384, 440], [240, 127]];

test("a wider picture shows more of the way without changing it", () => {
  const numbers = () => { let n = 1; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; };
  const [near, wide] = [newGame(numbers()), newGame(numbers())];
  const [a, b] = [numbers(), numbers()];
  const seen = [new Map(), new Map()];
  for (let i = 0; i < 3000; i += 1) {
    [near, wide].forEach((game, k) => {
      game.bird.y = 320;
      step(game, k ? b : a, k ? { from: -400, to: 1300 } : undefined);
      for (const { n, gapTop, gapBottom } of game.pipes) seen[k].set(n, [gapTop, gapBottom]);
    });
  }
  assert.ok(near.score > 20);
  assert.equal(near.score, wide.score);
  for (const [n, gap] of seen[0]) assert.deepEqual(seen[1].get(n), gap, `gap ${n}`);
});

test("there's as much to see ahead in any picture, and the falcon starts on the glove with room for its name", () => {
  for (const [w, h] of PICTURES) {
    const plan = flightPlan(w, h), { name, fist, k } = perchPlan(w, h);
    assert.ok((w - plan.birdX) / plan.s >= 343, `${w} by ${h} ahead`);
    assert.ok(Math.abs(plan.x(BIRD_X) - plan.birdX) < 0.01 && plan.ground <= h);
    assert.ok(name.x >= 0 && name.x + name.w <= w && name.y >= 0, `${w} by ${h} name`);
    const head = fist.y - 98 * k;
    assert.ok(head > 0, `${w} by ${h} head`);
    assert.ok(name.y + name.h < head || name.x > fist.x + 27 * k, `${w} by ${h}: the name's clear of its beak`);
    const game = newGame(middle);
    lookAhead(game, middle, plan.view);
    assert.ok(createSky(w, h).paint("flight", { game, hour: 1 }).level.every(Number.isFinite));
  }
});

test("the day goes round: light at noon, dark at night, and no jump anywhere", () => {
  assert.ok(lightAt(1).top > lightAt(0).top && lightAt(3).top < lightAt(2).top);
  assert.deepEqual(lightAt(4), lightAt(0));
  for (let hour = 0; hour < 4; hour += 0.01) assert.ok(Math.abs(lightAt(hour).low - lightAt(hour + 0.01).low) < 0.02);
});
