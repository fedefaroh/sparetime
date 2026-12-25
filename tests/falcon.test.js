import test from "node:test";
import assert from "node:assert/strict";
import { GROUND, flap, newGame, step } from "../src/lib/falcon-engine.js";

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
