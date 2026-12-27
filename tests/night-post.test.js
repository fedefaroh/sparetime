import test from "node:test";
import assert from "node:assert/strict";
import { NIGHTS } from "../src/lib/night-post-letters.js";
import { HOLES, aboutHole, holeOf } from "../src/lib/night-post-people.js";
import { comesBack, fitting, hintFor, holesOf, nextLetter, piecesOf, reads } from "../src/lib/night-post.js";
import { SHAPES, drawSorting, pathOf, smudgePath } from "../src/lib/night-post-draw.js";
import { doneCount, emptyPost, isSorted, isStarted, keepNight, newNight, nextNight, nightOf, parsePost, putLetter, sendRound } from "../src/lib/night-post-saved.js";

test("people: thirty houses, nobody listed twice, and every fact known by one set of words", () => {
  assert.equal(HOLES.length, 30);
  assert.equal(new Set(HOLES.map(({ who }) => who)).size, 30);
  const words = new Map();
  for (const { facts } of HOLES) for (const [tag, text] of facts) words.set(tag, (words.get(tag) ?? new Set()).add(text));
  for (const [tag, texts] of words) if (!["sings", "dance"].includes(tag)) assert.equal(texts.size, 1, tag);
});

test("people: what a letter changes stays changed on later nights, and no clue uses the old fact after that", () => {
  assert.match(aboutHole(holeOf("cottages-4"), 6), /Isn’t speaking to a brother/);
  assert.match(aboutHole(holeOf("cottages-4"), 9), /Has a chair at a brother’s table/);
  for (const night of NIGHTS) for (const { to, says = [], holds = [] } of night.letters) for (const [tag, , until] of holeOf(to).facts) if (until) assert.ok(Number(night.id) <= until || ![...says, ...holds].includes(tag));
});

test("smudges: what shows must fit, and a smudge gives away only its width", () => {
  assert.ok(reads("[Miss Ada] Perr[y]", "Mr Tom Perrin") && reads("[x]Tull[och]", "Mrs Vera Tull"));
  assert.equal(reads("Dr [Ida] Ames", "Reverend Ruth Ames"), false);
  assert.deepEqual(piecesOf("The [Mill]"), [{ text: "The " }, { length: 4 }]);
});

test("letters: each fits the house it's for, and its clues are true of that house", () => {
  for (const night of NIGHTS) for (const [index, letter] of night.letters.entries()) {
    const holes = holesOf(night);
    assert.ok(fitting(letter, holes).some(({ id }) => id === letter.to), `night ${night.id}, letter ${index + 1}`);
    assert.ok(letter.back && letter.after && letter.lamp.length === 2 && (letter.name || letter.line));
  }
});

test("nights: each has exactly one answer, counted by trying every way of sorting it", () => {
  for (const night of NIGHTS) {
    const could = night.letters.map((letter) => fitting(letter, holesOf(night)).map(({ id }) => id));
    const count = (index, taken) => (index === could.length ? 1 : could[index].reduce((sum, id) => (taken.includes(id) ? sum : sum + count(index + 1, [...taken, id])), 0));
    assert.equal(count(0, []), 1, `night ${night.id}: ${could.map((ids, at) => `${at + 1}→${ids.map((id) => holeOf(id).name).join("/")}`).join("; ")}`);
    assert.equal(new Set(night.letters.map(({ to }) => to)).size, night.letters.length);
    assert.ok(could.some((ids) => ids.length > 1), `night ${night.id} has a letter that waits for another`);
  }
});

test("hints: each is true and gives a reason, and following them sorts every night", () => {
  for (const night of NIGHTS) {
    const placed = {};
    while (comesBack(night, placed).length) {
      const { letter, hole } = nextLetter(night, placed);
      const hint = hintFor(night, placed);
      assert.equal(hint.letter, letter);
      assert.equal(hole.id, night.letters[letter].to);
      assert.match(hint.words, /^Letter \d is for .+\. .+\.$/);
      placed[letter] = hole.id;
    }
    const [first, second] = night.letters;
    assert.equal(hintFor(night, { 0: second.to }).words, `Letter 1 isn’t for ${holeOf(second.to).name}.`);
    assert.ok(comesBack(night, { 0: first.to }).length === night.letters.length - 1);
  }
});

test("sending the round: right letters are delivered, wrong ones come back marked", () => {
  const night = NIGHTS[0];
  const [a, b, c, d] = night.letters.map(({ to }) => to);
  let saved = [b, a, c, d].reduce((kept, hole, index) => putLetter(kept, index, hole), newNight());
  const round = sendRound(night, saved);
  assert.deepEqual(round.wrong, [0, 1]);
  assert.deepEqual(round.night, { placed: { 2: c, 3: d }, back: { 0: [b], 1: [a] }, sent: [2, 3], done: false });
  saved = putLetter(putLetter(round.night, 0, a), 1, b);
  const last = sendRound(night, saved);
  assert.ok(!last.wrong.length && last.night.done && isSorted(night, last.night));
});

test("saving: a night comes back as it was, and nonsense is left out", () => {
  const night = NIGHTS[0];
  const [a, b] = night.letters.map(({ to }) => to);
  const { night: sent } = sendRound(night, putLetter(putLetter(newNight(), 0, a), 1, holesOf(night).find(({ id }) => id !== a && id !== b).id));
  const post = keepNight(emptyPost(), "1", sent);
  assert.deepEqual(parsePost(JSON.stringify(post)).nights["1"].sent, [0]);
  assert.ok(isStarted(nightOf(parsePost(JSON.stringify(post)), "1")));
  const full = keepNight(emptyPost(), "1", { placed: Object.fromEntries(night.letters.map(({ to }, index) => [index, to])), back: { 0: [b] }, sent: [0, 1, 2, 3], done: true });
  assert.deepEqual(parsePost(JSON.stringify(full)), full);
  assert.equal(doneCount(full), 1);
  assert.equal(nextNight(full).id, "2");
  for (const raw of [null, "", "{", "7", "[]", '{"at":"x","nights":7}', '{"at":null,"nights":{"1":{"placed":{"0":"nowhere","9":"cottages-1"},"back":{"0":"x"},"sent":[0]},"99":{"done":true}}}']) assert.deepEqual(parsePost(raw), emptyPost(), String(raw));
});

test("pictures: every shape is drawn, and a card goes up for each night", () => {
  for (const { letters } of NIGHTS) for (const { lamp } of letters) assert.ok(pathOf(SHAPES[lamp[0]]), lamp[0]);
  assert.match(smudgePath(3, 1), /^M0 /);
  const seen = new Set(Array.from({ length: 11 }, (_, done) => drawSorting(done).pixels.join("")));
  assert.equal(seen.size, 11);
});
