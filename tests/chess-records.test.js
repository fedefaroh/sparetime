import test from "node:test";
import assert from "node:assert/strict";
import { captures, currentPosition, fromFen, legalMoves, moveName, moveNames, moveText, newGame, outcome, parseChess, play, resign, saveText, undo } from "../src/lib/chess-logic.js";
import { addResult, parseRecords, recordLine, recordsText } from "../src/lib/chess-records.js";

const playAll = (text, game = newGame()) => text.split(" ").reduce((g, move) => {
  const next = play(g, move);
  assert.notEqual(next, g, `${move} should be legal`);
  return next;
}, game);
const nameIn = (fen, text) => {
  const position = fromFen(fen);
  return moveName(position, legalMoves(position).find((move) => moveText(move) === text));
};

test("Chess notation: a real game reads the way it is printed", () => {
  // Morphy's "Opera game", 1858: captures, checks, castling and mate.
  const game = playAll("e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8");
  assert.equal(
    moveNames(game).join(" "),
    "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#",
  );
});

test("Chess notation: en passant, promotion, and telling two pieces apart", () => {
  assert.equal(moveNames(playAll("e2e4 a7a6 e4e5 d7d5 e5d6")).at(-1), "exd6");
  assert.equal(nameIn("7k/P7/8/8/8/8/8/K7 w - - 0 1", "a7a8q"), "a8=Q+");
  assert.equal(nameIn("7k/8/8/8/8/8/8/R4RK1 w - - 0 1", "a1d1"), "Rad1", "by file");
  assert.equal(nameIn("7k/R7/8/8/8/R7/8/6K1 w - - 0 1", "a3a5"), "R3a5", "by rank");
  assert.equal(nameIn("8/6k1/8/8/Q6Q/8/8/K6Q w - - 0 1", "h4e1"), "Q4e1", "by rank when the file is shared");
});

test("Chess captures: what each side took, strongest first, and who is ahead", () => {
  const game = playAll("e2e4 d7d5 e4d5 d8d5 b1c3 d5e6 f1e2 e6e2 d1e2");
  assert.deepEqual(captures(game), { taken: { w: ["q", "p"], b: ["b", "p"] }, lead: 6 });
  assert.deepEqual(captures(game, 3), { taken: { w: ["p"], b: [] }, lead: 1 }, "part way through");
  assert.deepEqual(captures(playAll("e2e4 a7a6 e4e5 d7d5 e5d6")).taken.w, ["p"], "en passant");
  assert.deepEqual(captures(newGame()), { taken: { w: [], b: [] }, lead: 0 });
});

test("Chess resigning: ends the game, survives saving, and only a friend can take it back", () => {
  const friends = resign(playAll("e2e4 e7e5"), "w");
  assert.deepEqual(outcome(friends), { reason: "resigned", winner: "b" });
  assert.equal(play(friends, "g1f3"), friends);
  assert.deepEqual(parseChess(saveText(friends)), friends);
  assert.equal(outcome(undo(friends)), null);
  const computer = resign(playAll("e2e4 e7e5", newGame({ side: "b", level: "easy" })), "w");
  assert.equal(undo(computer), computer);
  const mated = playAll("f2f3 e7e5 g2g4 d8h4");
  assert.equal(resign(mated, "b"), mated, "a finished game keeps its result");
});

test("Chess records: each finished game against the computer counts for its level", () => {
  const none = parseRecords(null);
  const lost = playAll("f2f3 e7e5 g2g4 d8h4", newGame({ side: "b", level: "hard" }));
  const won = { ...lost, opponent: { side: "w", level: "hard" } };
  const drawn = { ...newGame({ side: "b", level: "easy" }), positions: [fromFen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")] };
  assert.equal(currentPosition(drawn).turn, "b");
  let records = [lost, won, won, drawn].reduce(addResult, none);
  assert.deepEqual(records.hard, { wins: 2, losses: 1, draws: 0 });
  assert.deepEqual(records.easy, { wins: 0, losses: 0, draws: 1 });
  assert.equal(addResult(records, { ...lost, opponent: null }), records, "not with a friend");
  assert.equal(addResult(records, newGame({ side: "b", level: "easy" })), records, "not before the end");
  assert.deepEqual(parseRecords(recordsText(records)), records);
  assert.equal(recordLine(records, "hard"), "Hard: 2 wins, 1 loss, 0 draws");
  for (const bad of ["{", "[]", '{"version":2}', '{"version":1,"levels":{"easy":{"wins":-3,"losses":"4"}}}']) assert.deepEqual(parseRecords(bad), none, bad);
});
