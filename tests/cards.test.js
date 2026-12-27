import test from "node:test";
import assert from "node:assert/strict";
import { isHollow, isWholeDeck, nameOf, newDeck, rankOf, suitOf } from "../src/lib/cards-deck.js";
import * as eights from "../src/lib/cards-eights.js";
import * as rummy from "../src/lib/cards-rummy.js";
import { emptyCards, isUnderWay, keepGame, parseCards } from "../src/lib/cards-saved.js";
import { dropPlace, eightsLayout, neighbour, rummyLayout, solitaireLayout } from "../src/lib/cards-layout.js";
import { RULES, applyMove, canMove, cardsLeft, dealGame, findWin, finishMoves, hintFor, isStuck, parseGame, placesFor, playMove, startOf, tableOf, undo } from "../src/lib/solitaire.js";

const [S, H, C, D] = [0, 1, 2, 3];
const card = (suit, rank) => suit * 13 + rank - 1;
const table = (piles, down = {}) => ({ piles: { s: [], w: [], f0: [], f1: [], f2: [], f3: [], t0: [], t1: [], t2: [], ...piles }, down });
/** The same luck every time. */
function luckFrom(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}
const pickFrom = (seed) => {
  const luck = luckFrom(seed);
  return (below) => Math.floor(luck() * below);
};
const onTable = ({ piles }) => Object.values(piles).flat();

test("deck: fifty-two cards, shuffled fairly, with their proper names", () => {
  assert.ok(isWholeDeck(newDeck()));
  assert.equal(nameOf(card(S, 1)), "ace of spades");
  assert.equal(nameOf(card(D, 13)), "king of diamonds");
  assert.deepEqual([S, H, C, D].map((suit) => isHollow(card(suit, 5))), [false, true, false, true]);
  const firsts = new Array(52).fill(0);
  for (let i = 0; i < 5200; i += 1) firsts[newDeck()[0]] += 1;
  assert.ok(Math.min(...firsts) > 50 && Math.max(...firsts) < 160, "no card is favored");
});

test("Klondike: seven columns, one more in each, only the last face up", () => {
  const { piles, down } = startOf("klondike", dealGame("klondike", { pick: pickFrom(1), tries: 0 }));
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => piles[`t${n}`].length), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((n) => down[`t${n}`]), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(piles.s.length, 24);
});

test("Klondike: down by one in the other color, kings to empty columns, aces up at home", () => {
  const now = table({ t0: [card(S, 9), card(H, 8), card(C, 7)], t1: [card(D, 9)], t2: [], w: [card(D, 8)], f0: [card(S, 1)], s: [3] }, { t0: 1 });
  assert.equal(canMove("klondike", now, { from: "t0", to: "t1", count: 2 }), false, "red on red");
  assert.equal(canMove("klondike", now, { from: "t0", to: "t2", count: 2 }), false, "only a king starts a column");
  assert.equal(canMove("klondike", now, { from: "t0", to: "t1", count: 3 }), false, "face-down cards stay");
  assert.equal(canMove("klondike", now, { from: "s", to: "t1", count: 1 }), false, "never straight from the stock");
  const [king, two] = [table({ w: [card(H, 13)] }), table({ w: [card(S, 2)], f0: [card(S, 1)] })];
  assert.deepEqual(placesFor("klondike", king, "w"), ["t0"], "empty columns are all one place");
  assert.deepEqual(applyMove("klondike", two, "w>f0").piles.f0, [card(S, 1), card(S, 2)]);
  const turned = applyMove("klondike", table({ t0: [5, card(H, 1)] }, { t0: 1 }), "t0>f1");
  assert.equal(turned.down.t0, 0, "the card underneath turns over");
});

test("Klondike: one or three at a time, and the stock goes round in the same order", () => {
  const start = table({ s: [1, 2, 3, 4, 5] });
  const three = applyMove("klondike", start, "draw", 3);
  assert.deepEqual([three.piles.s, three.piles.w], [[1, 2], [5, 4, 3]]);
  const round = ["draw", "draw"].reduce((now, move) => applyMove("klondike", now, move, 3), three);
  assert.deepEqual(round.piles.s, start.piles.s);
  assert.equal(applyMove("klondike", table({}), "draw"), null);
});

test("FreeCell: a run is as long as the empty places allow", () => {
  const run = [card(S, 9), card(H, 8), card(C, 7)];
  const cells = { c0: [], c1: [1], c2: [2], c3: [3], s: undefined, w: undefined };
  const now = (more) => ({ piles: { ...Object.fromEntries(Array.from({ length: 8 }, (_, n) => [`t${n}`, [50 - n]])), ...Object.fromEntries(Object.entries(cells).filter(([, pile]) => pile)), f0: [], f1: [], f2: [], f3: [], t0: run, t1: [card(D, 10)], ...more }, down: {} });
  assert.equal(canMove("freecell", now(), { from: "t0", to: "t1", count: 3 }), false, "one empty cell moves two");
  assert.ok(canMove("freecell", now({ c1: [] }), { from: "t0", to: "t1", count: 3 }));
  assert.ok(canMove("freecell", now({ t5: [] }), { from: "t0", to: "t1", count: 3 }), "an empty column doubles it");
  assert.equal(canMove("freecell", now({ t5: [] }), { from: "t0", to: "t5", count: 3 }), false, "but not the one it moves to");
  assert.equal(canMove("freecell", now(), { from: "t0", to: "c0", count: 2 }), false);
});

test("Golf: one up or one down, whatever the suit, and nothing between king and ace", () => {
  const at = (top, waste) => canMove("golf", { piles: { t0: [top], w: [waste], s: [] }, down: {} }, { from: "t0", to: "w" });
  assert.ok(at(card(S, 5), card(S, 6)) && at(card(S, 7), card(H, 6)));
  assert.equal(at(card(S, 13), card(H, 1)), false);
  assert.equal(at(card(S, 6), card(H, 6)), false);
});

test("solitaire: Klondike and Golf only deal games that can be won, and every winning move is legal", () => {
  for (const [kind, turn] of [["klondike", 1], ["klondike", 3], ["golf", 1]]) {
    const luck = luckFrom(7);
    const game = dealGame(kind, { turn, pick: pickFrom(turn + 4), luck });
    const win = findWin(kind, startOf(kind, game), turn, 3000, luck);
    assert.ok(win, kind);
    const done = win.reduce((now, move) => playMove(kind, now, move), game);
    assert.equal(done.moves.length, win.length, "each one was allowed");
    assert.ok(RULES[kind].isWon(tableOf(kind, done)));
    assert.ok(isWholeDeck(onTable(tableOf(kind, done))), "no card is lost or made");
  }
  const free = dealGame("freecell", { pick: pickFrom(3) });
  const hint = hintFor("freecell", startOf("freecell", free));
  assert.ok(hint.sure && playMove("freecell", free, hint.move) !== free);
});

test("solitaire: undo goes back exactly, and a damaged game is never loaded", () => {
  const game = dealGame("klondike", { pick: pickFrom(9), tries: 0 });
  const two = playMove("klondike", playMove("klondike", game, "draw"), "draw");
  assert.deepEqual(tableOf("klondike", undo(undo(two))), startOf("klondike", game));
  assert.equal(undo(game), game);
  assert.equal(playMove("klondike", game, "s>f0"), game);
  assert.deepEqual(parseGame("klondike", JSON.parse(JSON.stringify(two))), two);
  for (const bad of [null, {}, { ...game, deck: game.deck.slice(1) }, { ...game, deck: game.deck.map(() => 4) }, { ...game, moves: ["s>f0"] }, { ...game, moves: [4] }, { ...game, moves: "draw" }]) assert.equal(parseGame("klondike", bad), null);
});

test("solitaire: it knows when nothing is left, and when only tidying is", () => {
  const runs = (suit, from) => Array.from({ length: 14 - from }, (_, n) => card(suit, 13 - n));
  const home = (suit, to) => Array.from({ length: to }, (_, n) => card(suit, n + 1));
  const nearly = table({ f0: home(S, 11), f1: home(H, 13), f2: home(C, 13), f3: home(D, 13), t0: runs(S, 12) });
  assert.deepEqual(finishMoves("klondike", nearly), ["t0>f0", "t0>f0"]);
  assert.equal(finishMoves("klondike", { ...nearly, down: { t0: 1 } }), null);
  assert.ok(isStuck("klondike", table({ t0: [card(S, 5), card(S, 9)], t1: [card(C, 9)], t2: [card(S, 7)], s: [card(C, 3)] }, { t0: 1 })));
  assert.equal(isStuck("klondike", table({ t0: [card(S, 4)], t1: [card(C, 9)], t2: [card(S, 7)], s: [card(D, 3), card(C, 3)] })), false, "a card in the stock still fits");
  const golf = { piles: { t0: [card(S, 5)], w: [card(S, 9)], s: [] }, down: {} };
  assert.ok(isStuck("golf", golf) && cardsLeft(golf) === 1);
});

test("Crazy Eights: follow the suit or the number, and an eight calls a suit", () => {
  const game = { ...eights.dealEights({ pick: pickFrom(2) }), pile: [card(H, 6)], hands: [[card(H, 2), card(S, 6), card(S, 8), card(C, 3)], [card(D, 4)]], turn: 0 };
  assert.deepEqual(game.hands[0].map((one) => eights.canPlay(game, one)), [true, true, true, false]);
  assert.equal(eights.playCard(game, card(S, 8)), game, "an eight must name its suit");
  const called = eights.playCard(game, card(S, 8), D);
  assert.deepEqual([called.suit, called.turn], [D, 1]);
  assert.ok(eights.canPlay(called, card(D, 4)) && !eights.canPlay(called, card(S, 4)));
  const out = eights.playCard(called, card(D, 4));
  assert.deepEqual(out.result, { winner: 1, points: 11, blocked: false, match: false });
  assert.deepEqual(out.scores, [0, 11]);
});

test("Crazy Eights: up to three draws, then a pass, and two passes end a hand nobody can finish", () => {
  let game = { ...eights.dealEights({ pick: pickFrom(5) }), turn: 0 };
  assert.equal(eights.pass(game), game, "not before drawing");
  for (let i = 0; i < 5; i += 1) game = eights.drawCard(game);
  assert.equal(game.hands[0].length, 10);
  assert.equal(eights.pass(game).turn, 1);
  const stuck = { ...game, stock: [], pile: [card(H, 6)], hands: [[card(S, 2)], [card(S, 9)]], drawn: 0 };
  const blocked = eights.pass(eights.pass(stuck));
  assert.deepEqual(blocked.result, { winner: 0, points: 7, blocked: true, match: false });
});

test("Rummy: sets and runs, aces low, and a hand found at its best", () => {
  assert.ok(rummy.isMeld([card(S, 4), card(H, 4), card(D, 4)]) && rummy.isMeld([card(S, 3), card(S, 1), card(S, 2)]));
  for (const no of [[card(S, 4), card(H, 4)], [card(S, 12), card(S, 13), card(S, 1)], [card(S, 3), card(H, 4), card(S, 5)], [card(S, 3), card(S, 4), card(S, 6)]]) assert.equal(rummy.isMeld(no), false);
  const hand = [card(S, 5), card(S, 6), card(S, 7), card(H, 7), card(D, 7), card(C, 7), card(H, 2)];
  assert.equal(rummy.bestMelds(hand).flat().length, 6, "the seven of spades goes where it helps most");
});

test("Rummy: take one, throw one, and a taken card can't go straight back", () => {
  const start = rummy.dealRummy({ pick: pickFrom(8) });
  assert.equal(rummy.throwAway(start, start.hands[0][0]), start, "take a card first");
  const took = rummy.take(start, "pile");
  assert.equal(took.hands[0].length, 11);
  assert.equal(rummy.throwAway(took, took.took), took);
  const next = rummy.throwAway(took, took.hands[0][0]);
  assert.deepEqual([next.turn, next.phase, next.hands[0].length], [1, "draw", 10]);
  const set = [card(S, 4), card(H, 4), card(D, 4)];
  const ending = { ...took, hands: [[...set, card(C, 4)], [card(S, 13), card(S, 1)]], melds: [], took: null };
  const laid = rummy.layDown(ending, set);
  assert.equal(laid.result, null);
  assert.deepEqual(rummy.addTo(laid, card(C, 4), 0).result, { winner: 0, points: 11, blocked: false, match: false });
  assert.equal(rummy.take({ ...start, stock: [], again: true }, "stock").result.blocked, true, "the cards go round once");
});

test("the computer plays by the rules to the end of a match, and gets better by level", () => {
  const play = (kind, level, seed) => {
    const luck = luckFrom(seed);
    const pick = pickFrom(seed + 50);
    const lib = { eights: { ...eights, deal: eights.dealEights, step: eights.computerEights }, rummy: { ...rummy, deal: rummy.dealRummy, step: rummy.computerRummy } }[kind];
    // The person's side is played by the Easy computer, with the table turned round.
    const turnRound = (game) => ({ ...game, hands: [...game.hands].reverse(), turn: 1 - game.turn, scores: [...game.scores].reverse(), result: game.result && { ...game.result, winner: game.result.winner === null ? null : 1 - game.result.winner } });
    let game = lib.deal({ level, pick });
    for (let step = 0; step < 6000; step += 1) {
      if (game.result?.match) return game.result.winner;
      if (game.result) game = lib.nextHand(game, pick);
      else if (game.turn === 1) game = lib.step(game, luck);
      else game = { ...turnRound(lib.step({ ...turnRound(game), level: "easy" }, luck)), level };
      const cards = [...game.hands.flat(), ...game.stock, ...game.pile, ...(game.melds ?? []).flat()];
      if (!isWholeDeck(cards)) assert.fail("cards went missing");
    }
    return assert.fail(`${kind} never ended`);
  };
  for (const kind of ["eights", "rummy"]) {
    const wins = (level) => Array.from({ length: 40 }, (_, seed) => play(kind, level, seed + 1)).filter((winner) => winner === 1).length;
    const [easy, hard] = [wins("easy"), wins("hard")];
    assert.ok(hard >= 26 && hard > easy, `${kind}: hard won ${hard} of 40, easy ${easy}`);
  }
});

test("saving: everything comes back, results are counted once, and nonsense is left out", () => {
  let all = emptyCards();
  assert.deepEqual(parseCards(null), all);
  all = keepGame(all, "eights", eights.dealEights({ level: "hard", pick: pickFrom(1) }));
  all = keepGame(all, "rummy", rummy.take(rummy.dealRummy({ pick: pickFrom(2) }), "pile"));
  all = { ...keepGame(all, "klondike", { ...playMove("klondike", dealGame("klondike", { tries: 0 }), "draw"), counted: false }), back: "tide", sort: "rank" };
  assert.deepEqual(parseCards(JSON.stringify(all)), all);
  assert.ok(isUnderWay("klondike", all.games.klondike) && isUnderWay("rummy", all.games.rummy) && !isUnderWay("golf", null));
  const luck = luckFrom(2);
  const deal = dealGame("golf", { pick: pickFrom(6), luck });
  const won = findWin("golf", startOf("golf", deal), 1, 4000, luck).reduce((game, move) => playMove("golf", game, move), deal);
  const once = keepGame(all, "golf", won);
  assert.deepEqual(once.records.golf, { won: 1, best: 0 });
  assert.equal(keepGame(once, "golf", once.games.golf).records.golf.won, 1);
  for (const raw of ["", "{", "7", "[]", "null", '{"games":7,"records":null,"back":"toString","view":4}', '{"games":{"eights":{"hands":[[1],[1]]},"rummy":{"melds":[[1,2]]}},"records":{"golf":{"best":-1,"won":"x"}}}']) assert.deepEqual(parseCards(raw), emptyCards(), raw);
});

test("table: every card has one place, inside the edges, however long a column or a hand gets", () => {
  const inside = ({ wide, tall, cards }) => {
    assert.ok(isWholeDeck(cards.map(({ card: one }) => one)));
    for (const { x, y } of cards) assert.ok(x > -0.001 && x + 1 < wide + 0.001 && y > -0.001 && y + 62 / 44 < tall + 0.001, `${x}, ${y}`);
  };
  for (const kind of ["klondike", "freecell", "golf"]) inside(solitaireLayout(kind, startOf(kind, dealGame(kind, { pick: pickFrom(4), tries: 0 })), 3));
  const deck = Array.from({ length: 52 }, (_, n) => n);
  const long = { piles: { s: deck.slice(13), w: [], f0: [], f1: [], f2: [], f3: [], ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((n) => [`t${n}`, n === 6 ? deck.slice(0, 13) : []])) }, down: { t6: 0 } };
  inside(solitaireLayout("klondike", long));
  inside(eightsLayout({ hands: [deck.slice(0, 30), deck.slice(30, 45)], stock: deck.slice(45, 50), pile: deck.slice(50), result: null }));
  inside(rummyLayout({ hands: [deck.slice(0, 11), deck.slice(39, 49)], stock: [49], pile: [50, 51], melds: Array.from({ length: 7 }, (_, n) => deck.slice(11 + n * 4, 15 + n * 4)), result: null }));
});

test("table: a card drops on the nearest place it may go, and the arrow keys go the way they point", () => {
  const layout = solitaireLayout("klondike", table({ t0: [1], t1: [2], t2: [], t3: [], t4: [], t5: [], t6: [] }));
  const at = (pile) => layout.slots.find((slot) => slot.pile === pile);
  assert.equal(dropPlace(layout, ["t1", "t2"], at("t1").x + 0.3, at("t1").y + 0.2), "t1");
  assert.equal(dropPlace(layout, ["t2"], at("t0").x, at("t0").y), null, "too far to have been meant");
  const spots = [at("t0"), at("t1"), at("f0")];
  assert.equal(neighbour(spots, at("t0"), "ArrowRight").pile, "t1");
  assert.equal(neighbour(spots, at("t0"), "ArrowLeft"), null);
});
