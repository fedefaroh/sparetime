import test from "node:test";
import assert from "node:assert/strict";
import { chooseMove, computerToMove, evaluate, personSide } from "../src/lib/chess-computer.js";
import { LEVELS, currentPosition, fromFen, legalMoves, moveText, newGame, outcome, parseChess, play, saveText, undo } from "../src/lib/chess-logic.js";

// A clock that moves 5 ms each time it is read keeps Hard quick and repeatable here.
const steady = () => {
  let time = 0;
  let seed = 7;
  return {
    now: () => (time += 5),
    random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  };
};
const best = (fen, level) => chooseMove([fromFen(fen)], level, steady());

test("Chess computer: every level plays only legal moves, on either side, to the end or 60 moves", () => {
  for (const level of LEVELS) {
    let game = newGame();
    const tools = steady();
    while (!outcome(game) && game.moves.length < 60) {
      const next = play(game, chooseMove(game.positions, level, tools));
      assert.notEqual(next, game, level);
      game = next;
    }
  }
});

test("Chess computer: it takes a checkmate, and Hard finds one two moves ahead", () => {
  for (const level of LEVELS) assert.equal(best("6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1", level), "a1a8", level);
  assert.equal(best("kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1", "hard"), "a1a6");
});

test("Chess computer: Medium and Hard keep a queen that Easy might lose", () => {
  // The pawn on d5 is guarded, so taking it with the queen loses her.
  const fen = "4k3/8/4p3/3p4/8/8/3Q4/4K3 w - - 0 1";
  for (const level of ["medium", "hard"]) assert.notEqual(best(fen, level), "d2d5", level);
});

test("Chess computer: no move once the game is over, and the only move when there is one", () => {
  assert.equal(best("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", "hard"), null);
  const forced = fromFen("rnbqkbnr/ppppp1pp/5p2/7Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2");
  assert.equal(chooseMove([forced], "easy", steady()), moveText(legalMoves(forced)[0]));
});

test("Chess computer: the starting position is even, and a position scores the same for both colors", () => {
  assert.equal(evaluate(currentPosition(newGame())), 0);
  assert.equal(evaluate(fromFen("4k3/8/8/8/8/8/4P3/4K3 w - - 0 1")), evaluate(fromFen("4k3/4p3/8/8/8/8/8/4K3 b - - 0 1")));
});

test("Chess computer: undo goes back to your own turn", () => {
  const moves = (game, list) => list.reduce(play, game);
  const asWhite = moves(newGame({ side: "b", level: "easy" }), ["e2e4", "e7e5", "g1f3"]);
  assert.equal(computerToMove(asWhite), true);
  assert.deepEqual(undo(asWhite).moves, ["e2e4", "e7e5"], "while it is thinking, only your move");
  assert.deepEqual(undo(undo(asWhite)).moves, []);
  const asBlack = moves(newGame({ side: "w", level: "easy" }), ["e2e4"]);
  assert.equal(personSide(asBlack), "b");
  assert.equal(undo(asBlack), asBlack, "its first move is not yours to take back");
});

test("Chess computer: the opponent is saved with the game; older saves are still two-player", () => {
  const game = play(newGame({ side: "w", level: "hard" }), "d2d4");
  assert.deepEqual(parseChess(saveText(game)), game);
  assert.equal(parseChess('{"version":1,"moves":["e2e4"]}').opponent, null);
  assert.equal(parseChess('{"version":1,"moves":["e2e4"],"opponent":{"side":"x","level":"easy"}}').opponent, null);
  assert.ok(!saveText(newGame()).includes("opponent"));
});
