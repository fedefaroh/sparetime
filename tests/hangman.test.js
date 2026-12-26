import test from "node:test";
import assert from "node:assert/strict";
import { drawField } from "../src/lib/hangman-draw.js";
import { BOXES, LEVELS, LONGEST_WORD, WORDS, anotherWord, askClue, boxesDone, canAsk, choose, clueOf, guessLetter, hardness, isUnderWay, newGame, nextRound, parseHangman, setWord, standing } from "../src/lib/hangman-logic.js";

const first = () => 0;
const on = (word, more = {}) => ({ ...newGame(first), round: { word, guessed: [], hinted: false, ...more } });
const letters = (game, text) => [...text].reduce(guessLetter, game);

test("hangman: eight boxes of twenty-four words, each once, with a clue that doesn't give it away", () => {
  assert.equal(BOXES.length, 8);
  assert.equal(new Set(WORDS.map(({ word }) => word)).size, 192);
  for (const { words } of BOXES) assert.equal(words.length, 24);
  for (const { word, clue } of WORDS) {
    assert.match(word, /^[a-z]+( [a-z]+)*$/);
    assert.ok(word.length <= LONGEST_WORD && clue.length > 5 && clue.length <= 80 && /[.?!]$/.test(clue) && !/['"]/.test(clue), word);
    for (const part of word.split(" ")) assert.ok(!clue.toLowerCase().split(/[^a-z]+/).some((one) => one === part || one === `${part}s`), `${word}: ${clue}`);
  }
});

test("hangman: hard means hard to guess, not long, and every box has eight words at each level", () => {
  assert.ok(hardness("kayak") > hardness("constellation"));
  const level = (word) => WORDS.find((entry) => entry.word === word).level;
  assert.deepEqual(["constellation", "teaspoon", "ivy", "waltz"].map(level), ["easy", "easy", "hard", "hard"]);
  for (const { id } of BOXES) for (const one of Object.keys(LEVELS)) assert.equal(WORDS.filter((entry) => entry.box === id && entry.level === one).length, 8, id + one);
});

test("hangman: a letter shows everywhere it is, a wrong one costs a miss, and the same one twice costs nothing", () => {
  const game = letters(on("butter"), "tz");
  assert.deepEqual([standing(game.round).right, standing(game.round).wrong, standing(game.round).left], [["t"], ["z"], 5]);
  for (const again of ["t", "z", "Z", "1", "", null, "ab", "é"]) assert.equal(guessLetter(game, again), game);
});

test("hangman: found on the last letter, lost on the sixth miss, and each counts once", () => {
  const won = letters(on("butter"), "buter");
  assert.deepEqual([standing(won.round).status, won.wins, won.losses, won.found], ["won", 1, 0, ["butter"]]);
  assert.equal(guessLetter(won, "z"), won);
  const lost = letters(on("butter"), "zxqjvk");
  assert.deepEqual([standing(lost.round).status, lost.wins, lost.losses, lost.found], ["lost", 0, 1, []]);
  assert.equal(letters({ ...on("butter"), found: ["butter"] }, "buter").found.length, 1);
});

test("hangman: a clue costs one miss, once, and never the round", () => {
  const asked = askClue(on("butter"));
  assert.deepEqual([standing(asked.round).left, clueOf(asked.round).length > 0], [5, true]);
  assert.equal(askClue(asked), asked);
  assert.equal(canAsk(letters(on("butter"), "zxqjv").round), false);
  assert.equal(canAsk(on("tea", { friend: true, clue: "" }).round), false);
  assert.equal(standing(letters(asked, "zxqjv").round).status, "lost");
});

test("hangman: words not found yet come first, never the same one twice running, and a finished box still plays", () => {
  let game = { ...newGame(first), box: "garden", level: "hard" };
  const seen = new Set();
  for (let i = 0; i < 8; i += 1) {
    game = anotherWord(game, Math.random);
    seen.add(game.round.word);
    game = letters(game, new Set(game.round.word));
  }
  assert.equal(seen.size, 8);
  for (let i = 0; i < 40; i += 1) {
    const { word } = nextRound(game);
    assert.notEqual(word, game.round.word);
    assert.ok(seen.has(word));
  }
  assert.ok(nextRound(game, () => 1).word);
  const all = BOXES[1].words.map(({ word }) => word);
  assert.deepEqual(boxesDone({ found: all }).map(({ id }) => id), ["garden"]);
});

test("hangman: another box or level deals a new word uncounted; choosing the same one changes nothing", () => {
  const game = letters(on("butter"), "z");
  assert.equal(choose(game, { level: "easy" }), game);
  const other = choose(game, { box: "creatures" });
  assert.equal(WORDS.find(({ word }) => word === other.round.word).box, "creatures");
  assert.deepEqual([other.wins, other.losses, other.round.guessed], [0, 0, []]);
});

test("hangman: a word set for someone takes names and phrases, says what is wrong, and isn't counted", () => {
  assert.equal(setWord("  Café   au LAIT ").round.word, "cafe au lait");
  assert.equal(setWord("O’Brien-Smith").round.word, "o'brien-smith");
  for (const [text, why] of [["", /Write/], ["   ", /Write/], ["route 66", /Only/], ["aaa", /different/], ["a".repeat(20) + "bcdefg", /long/], ["日本", /Only/]]) assert.match(setWord(text).error, why, text);
  const { round } = setWord("o'neil", " Two doors down. ");
  assert.equal(clueOf(round), "Two doors down.");
  const won = letters({ ...newGame(first), round }, "oneil");
  assert.deepEqual([standing(won.round).status, won.wins, won.found], ["won", 0, []]);
  assert.equal(anotherWord(won).round.friend, undefined);
});

test("hangman: the word you're on is kept; damage is left out; older scores carry on", () => {
  const game = askClue(letters({ ...on("butter"), wins: 3, found: ["ivy"] }, "tz"));
  assert.deepEqual(parseHangman(JSON.stringify(game)), game);
  const set = { ...game, round: { ...setWord("Mr Finch", "Clocks.").round, guessed: ["m"] } };
  assert.deepEqual(parseHangman(JSON.stringify(set)), set);
  const old = parseHangman(JSON.stringify({ wins: 7, losses: 2, streak: 3, best: 4 }), first);
  assert.deepEqual([old.wins, old.losses, old.found, old.round.guessed], [7, 2, [], []]);
  for (const raw of [null, "", "{broken", "4", "[]", "null", JSON.stringify({ wins: -2, losses: "x", found: ["nope", 4], box: "attic", level: "toString", round: { word: "nope", guessed: 3 } })]) assert.deepEqual(parseHangman(raw, first), newGame(first), String(raw));
  assert.equal(isUnderWay(newGame(first)), false);
  assert.equal(isUnderWay(game), true);
  assert.equal(isUnderWay(letters(on("butter"), "buter")), false);
});

test("hangman: every state of the field draws, inside its frame, and each miss changes the picture", () => {
  const palette = { ink: "#000", soft: "#444", faint: "#888", surface: "#fff" };
  const picture = (state, t = 0) => {
    const drawn = [];
    const ctx = { fillStyle: "", fillRect: (...box) => { assert.ok(box.every(Number.isFinite)); drawn.push(ctx.fillStyle + box); } };
    drawField(ctx, palette, state, t);
    return drawn.join();
  };
  const pieces = [0, 1, 2, 3, 4, 5, 6].map((misses) => picture({ misses, crows: 0, status: "playing" }));
  assert.equal(new Set(pieces).size, 7);
  for (const status of ["playing", "won", "lost"]) for (const t of [0, 7, 99]) picture({ misses: 3, crows: 26, status }, t);
});
