import test from "node:test";
import assert from "node:assert/strict";
import {
  boardOf, chooseOpponent, chooseSquare, computerToMove, evaluate, newGame, newRound, parseGame, play, resetScore, saveText, scoreOf, turnOf,
} from "../src/lib/ttt-logic.js";

const playAll = (game, squares) => squares.reduce(play, game);
const X_WINS = [0, 3, 1, 4, 2];
const DRAWN = [0, 1, 2, 4, 3, 5, 7, 6, 8];

// Repeatable "random" numbers.
function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
}

test("a finished round counts once; New round keeps the score; Reset score keeps the board", () => {
  let game = playAll(newGame("friend"), X_WINS);
  assert.equal(play(game, 5), game, "ignored: the round is over");
  assert.deepEqual(scoreOf(game), { X: 1, O: 0, draws: 0 });
  game = newRound(game);
  assert.deepEqual(boardOf(game), Array(9).fill(null));
  game = playAll(game, DRAWN);
  assert.deepEqual(scoreOf(game), { X: 1, O: 0, draws: 1 });
  game = resetScore(play(newRound(game), 4));
  assert.deepEqual(scoreOf(game), { X: 0, O: 0, draws: 0 });
  assert.equal(boardOf(game)[4], "X");
});

test("a taken square is ignored and the players take turns starting", () => {
  let game = play(newGame("friend"), 4);
  assert.equal(play(game, 4), game);
  assert.equal(turnOf(newRound(game)), "X", "an unfinished round doesn't change who starts");
  game = newRound(playAll(newGame("friend"), X_WINS));
  assert.equal(turnOf(game), "O");
  assert.equal(turnOf(newRound(playAll(game, DRAWN))), "X");
});

test("each opponent has its own score", () => {
  const friend = playAll(newGame("friend"), X_WINS);
  const easy = chooseOpponent(friend, "easy");
  assert.deepEqual(scoreOf(easy), { X: 0, O: 0, draws: 0 });
  assert.equal(scoreOf(chooseOpponent(easy, "friend")).X, 1);
});

test("Hard never loses, whatever you play and whoever starts", () => {
  let rounds = 0;
  const explore = (game) => {
    const { winner, draw } = evaluate(boardOf(game));
    if (winner || draw) {
      rounds += 1;
      assert.notEqual(winner, "X", saveText(game));
      return;
    }
    if (computerToMove(game)) explore(play(game, chooseSquare(game, () => 0.5)));
    else boardOf(game).forEach((mark, square) => mark || explore(play(game, square)));
  };
  explore(newGame("hard"));
  explore({ ...newGame("hard"), starter: "O" });
  assert.ok(rounds > 50);
});

test("Medium always takes a win and blocks yours; Easy is beatable and weaker than Medium", () => {
  const random = seeded(7);
  for (let i = 0; i < 40; i += 1) {
    assert.equal(chooseSquare(playAll(newGame("medium"), [0, 4, 1]), random), 2, "block");
    assert.equal(chooseSquare(playAll(newGame("medium"), [0, 3, 1, 4, 8]), random), 5, "win before block");
  }
  // X plays like Medium against each level.
  const wins = (level) => {
    let won = 0;
    for (let round = 0; round < 400; round += 1) {
      let game = { ...newGame(level), starter: round % 2 ? "O" : "X" };
      while (!evaluate(boardOf(game)).winner && !evaluate(boardOf(game)).draw) {
        game = play(game, chooseSquare(computerToMove(game) ? game : { ...game, opponent: "medium" }, random));
      }
      won += evaluate(boardOf(game)).winner === "X";
    }
    return won / 400;
  };
  const [easy, medium, hard] = ["easy", "medium", "hard"].map(wins);
  assert.ok(easy > medium + 0.1 && medium > hard && hard === 0, `${easy} ${medium} ${hard}`);
});

test("the game survives saving, and damaged saves start fresh", () => {
  const game = play(newRound(playAll(newGame("medium"), X_WINS)), 4);
  assert.deepEqual(parseGame(saveText(game)), game);
  for (const bad of [null, "", "{", "null", "[]", '{"version":2}', '{"version":1,"opponent":"toString"}']) assert.equal(parseGame(bad), null);
  const mended = parseGame(JSON.stringify({ version: 1, opponent: "hard", starter: "Z", moves: [0, 0, 99], scores: { hard: { X: -4, O: 2, draws: "9" }, other: {} } }));
  assert.deepEqual(mended, { opponent: "hard", starter: "X", moves: [], scores: { hard: { X: 0, O: 2, draws: 0 } } });
});
