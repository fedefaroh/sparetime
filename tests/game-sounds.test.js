import assert from "node:assert/strict";
import test from "node:test";
import { currentPosition, inCheck, newGame, outcome, play } from "../src/lib/chess-logic.js";
import { isQuiet, parseQuiet, setQuiet } from "../src/lib/game-quiet.js";
import { airBed, cricketBed } from "../src/lib/game-beds.js";
import { bumpSound, chessMoment, chessSound, gapSound, lampSound, lineSound, mothAir, nightSound, pencilSound, windAt, wingSound, wipeSound } from "../src/lib/game-sounds.js";
import { createRun, press } from "../src/lib/mothlight-engine.js";

const heard = (moves) => {
  const game = moves.split(" ").filter(Boolean).reduce(play, newGame());
  return chessMoment(game.positions, { check: inCheck(currentPosition(game)), over: Boolean(outcome(game)) });
};
const QUIET = { took: false, castled: false, check: false, over: false };

test("Chess: each move is heard for what it is", () => {
  assert.equal(heard(""), null);
  assert.deepEqual(heard("e2e4"), QUIET);
  assert.deepEqual(heard("e2e4 d7d5 e4d5"), { ...QUIET, took: true });
  assert.deepEqual(heard("e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1"), { ...QUIET, castled: true });
  assert.deepEqual(heard("e2e4 a7a6 e4e5 d7d5 e5d6"), { ...QUIET, took: true }, "en passant is a capture, not castling");
  assert.deepEqual(heard("e2e4 f7f6 d1h5"), { ...QUIET, check: true });
  assert.deepEqual(heard("f2f3 e7e5 g2g4 d8h4"), { ...QUIET, check: true, over: true });
});

test("a game can be quieted by itself, even where nothing can be saved", () => {
  assert.equal(isQuiet("chess"), false);
  setQuiet("chess", true);
  setQuiet("chess", true);
  assert.deepEqual([isQuiet("chess"), isQuiet("tic-tac-toe")], [true, false]);
  setQuiet("chess", false);
  assert.equal(isQuiet("chess"), false);
  for (const [raw, list] of [[null, []], ["{", []], ["{}", []], ['["a",3,"a"]', ["a"]]]) assert.deepEqual(parseQuiet(raw), list);
});

test("sounds never get in the way where there is no audio", () => {
  chessSound({ took: true, castled: true, check: true, over: true });
  chessSound(null);
  pencilSound("X");
  pencilSound("O");
  lineSound();
  wipeSound();
  wingSound();
  gapSound();
  bumpSound();
  lampSound(1, true);
  nightSound();
  for (const bed of [airBed({ pitch: 400 }), airBed({ pitch: 400, flutter: 12 }), cricketBed()]) {
    bed.set({ level: 1, pitch: 2 });
    bed.stop();
  }
});

test("Falcon: the wind rises with speed and in a dive, and never runs away", () => {
  const at = (score, velocity) => windAt({ score, bird: { velocity } });
  assert.ok(at(30, 0).level > at(0, 0).level && at(30, 0).pitch > at(0, 0).pitch);
  assert.ok(at(0, 8).level > at(0, 0).level);
  assert.deepEqual(at(0, -6.9), at(0, 0), "climbing is no louder than gliding");
  assert.deepEqual(at(1000, 100), at(60, 12));
});

test("Mothlight: wings are heard in the air, and a breeze only inside it", () => {
  const run = createRun("breeze");
  assert.deepEqual([mothAir(run).wings.level, mothAir(run).breeze.level], [0, 0], "resting");
  press(run);
  const held = mothAir(run).wings.level;
  run.held = false;
  assert.ok(held > mothAir(run).wings.level && mothAir(run).wings.level > 0);
  const [up, down] = run.route.breezes;
  run.x = up.x + 1;
  const lifting = mothAir(run).breeze;
  run.x = down.x + 1;
  const pressing = mothAir(run).breeze;
  assert.ok(lifting.level > 0 && pressing.level > 0 && lifting.pitch > pressing.pitch);
  run.x = up.x + up.w + 2;
  assert.equal(mothAir(run).breeze.level, 0);
});
