import test from "node:test";
import assert from "node:assert/strict";
import { guess, HANGMAN_DIFFICULTIES, maskedWord, newRound, wordLibrary } from "../src/lib/hangman-logic.js";

test("Hangman supplies the three approved difficulty bands", () => {
  assert.deepEqual(Object.keys(HANGMAN_DIFFICULTIES), ["easy", "medium", "hard"]);
  for (const [id, range] of Object.entries(HANGMAN_DIFFICULTIES)) {
    for (const word of wordLibrary(id)) assert.ok(word.length >= range.min && word.length <= range.max, `${id}: ${word}`);
  }
});

test("Hangman guesses reveal letters and duplicate guesses do not cost attempts", () => {
  const round = { ...newRound("easy", () => 0), word: "apple" };
  const correct = guess(round, "p");
  assert.equal(maskedWord(correct), "_ p p _ _");
  const wrong = guess(correct, "z");
  assert.equal(wrong.attempts, 5);
  assert.equal(guess(wrong, "z").attempts, 5);
});

test("Hangman ends cleanly on a solved word or exhausted attempts", () => {
  let round = { ...newRound("easy", () => 0), word: "a" };
  round = guess(round, "a");
  assert.equal(round.status, "won");
  round = { ...newRound("easy", () => 0), word: "apple" };
  for (const letter of ["z", "x", "q", "j", "v", "k"]) round = guess(round, letter);
  assert.equal(round.status, "lost");
});
