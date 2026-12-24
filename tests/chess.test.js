import test from "node:test";
import assert from "node:assert/strict";
import {
  applyMove, currentPosition, fromFen, inCheck, legalMoves, moveText, newGame, outcome, parseChess, play, saveText, undo,
} from "../src/lib/chess-logic.js";

const count = (position, depth) => {
  const moves = legalMoves(position);
  return depth === 1 ? moves.length : moves.reduce((sum, move) => sum + count(applyMove(position, move), depth - 1), 0);
};
const at = (fen) => ({ moves: [], positions: [fromFen(fen)] });
const playAll = (text, game = newGame()) => text.split(" ").reduce((g, move) => {
  const next = play(g, move);
  assert.notEqual(next, g, `${move} should be legal`);
  return next;
}, game);
const texts = (fen) => legalMoves(fromFen(fen)).map(moveText);

// Published move counts ("perft") for the usual test positions. Together they
// cover castling, en passant, promotion, pins, checks and discovered checks.
test("Chess: move counts match the published ones", () => {
  for (const [fen, depth, expected] of [
    ["rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", 3, 8902],
    ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", 3, 97862],
    ["8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", 4, 43238],
    ["r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", 3, 9467],
    ["rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", 3, 62379],
  ]) assert.equal(count(fromFen(fen), depth), expected, fen);
});

test("Chess: checkmate ends the game and names the winner", () => {
  const mate = playAll("f2f3 e7e5 g2g4 d8h4");
  assert.deepEqual(outcome(mate), { reason: "checkmate", winner: "b" });
  assert.equal(play(mate, "a2a3"), mate, "no moves after the end");
  assert.equal(outcome(undo(mate)), null);
});

test("Chess: a check must be answered, and a pinned piece cannot leave", () => {
  const check = currentPosition(playAll("e2e4 f7f6 d1h5"));
  assert.equal(inCheck(check), true);
  assert.deepEqual(legalMoves(check).map(moveText), ["g7g6"]);
  assert.ok(!texts("4r2k/8/8/8/8/8/4N3/4K3 w - - 0 1").some((move) => move.startsWith("e2")));
});

test("Chess: castling moves both pieces, and not through an attacked square", () => {
  const { board } = currentPosition(playAll("e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1"));
  assert.deepEqual([board[60], board[61], board[62], board[63]], ["", "R", "K", ""]);
  const blocked = texts("4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1");
  assert.ok(!blocked.includes("e1g1"));
  assert.ok(blocked.includes("e1c1"));
});

test("Chess: en passant takes the passed pawn, only right away", () => {
  const ready = playAll("e2e4 a7a6 e4e5 d7d5");
  const { board } = currentPosition(play(ready, "e5d6"));
  assert.equal(board[27], "", "the d5 pawn is gone");
  assert.equal(board[19], "P");
  const late = playAll("a2a3 a6a5", ready);
  assert.equal(play(late, "e5d6"), late);
});

test("Chess: a pawn reaching the end must become a chosen piece", () => {
  const game = at("7k/P7/8/8/8/8/8/K7 w - - 0 1");
  assert.equal(play(game, "a7a8"), game);
  assert.equal(currentPosition(play(game, "a7a8n")).board[0], "N");
});

test("Chess: every kind of draw", () => {
  const reason = (game) => outcome(game)?.reason ?? null;
  assert.equal(reason(at("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")), "stalemate");
  assert.equal(reason(at("7k/8/8/8/8/8/8/KB6 w - - 0 1")), "material");
  assert.equal(reason(at("7k/8/8/8/8/8/8/KR6 w - - 0 1")), null);
  assert.equal(reason(at("7k/8/8/8/8/8/8/KNN5 w - - 0 1")), null);
  assert.equal(reason(at("7k/8/8/8/8/8/8/KR6 w - - 100 90")), "fifty");
  const twice = playAll("g1f3 g8f6 f3g1 f6g8");
  assert.equal(reason(twice), null);
  assert.equal(reason(playAll("g1f3 g8f6 f3g1 f6g8", twice)), "repetition");
});

test("Chess: a saved game comes back; damaged saves start a new one", () => {
  const game = playAll("e2e4 c7c5 g1f3");
  assert.deepEqual(parseChess(saveText(game)), game);
  for (const raw of [null, "", "{bad", "[]", '{"version":2,"moves":[]}', '{"version":1,"moves":["e2e5"]}', '{"version":1,"moves":[7]}']) {
    assert.deepEqual(parseChess(raw), newGame(), String(raw));
  }
});
