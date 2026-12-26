import assert from "node:assert/strict";
import test from "node:test";
import { BOXES, BOX_IDS, GAMES, PIG_GOAL, TILES, bonusOf, boxNext, boxShut, boxThrow, cardTotal, computerMove, computersTurn, emptyGames, fiveKeep, fiveScore, fiveThrow, mayThrowFive, moveOn, newBox, newFive, newPig, parseGames, pigKeep, pigThrow, playAgain, resultOf, startGame, waysToShut } from "../src/lib/dice-games.js";
import { FLEET, maySend, mustSend, newPoint, pointThrow, whatHappens } from "../src/lib/dice-point.js";
import { areaOf, freeSpot, isClear, isMoving, layOut, sidesUp, slideTo, step, throwDie, traySpot } from "../src/lib/dice-table.js";

const bytes = (...faces) => () => faces.shift() - 1;
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const byteFrom = (random) => () => Math.floor(random() * 252);

test("Pig: throws add up until they're kept, and a one loses them", () => {
  let game = pigThrow(pigThrow(newPig("friend"), bytes(4)), bytes(6));
  assert.equal(game.pot, 10);
  game = pigKeep(game);
  assert.deepEqual([game.scores, game.turn, game.pot], [[10, 0], 1, 0]);
  game = pigThrow(pigThrow(game, bytes(5)), bytes(1));
  assert.deepEqual([game.scores, game.turn, game.pot, game.lost], [[10, 0], 0, 0, true]);
  assert.equal(pigKeep(game), game, "there is nothing to keep yet");
  const won = pigKeep({ ...game, scores: [95, 40], pot: 6 });
  assert.deepEqual([won.over, won.turn, resultOf("pig", won).winner], [true, 0, 0]);
  assert.equal(pigThrow(won), won);
});

test("The Point: the first throw brings a boat in, loses it, or says where it waits", () => {
  const first = (a, b) => { const { scores, out, turn, fleets } = pointThrow(newPoint("friend"), {}, bytes(a, b)); return [scores, out, turn, fleets[0]]; };
  for (const [a, b] of [[3, 4], [5, 6]]) assert.deepEqual(first(a, b), [[1, 0], [], 0, FLEET - 1], "7 or 11 comes straight in, and the same player goes on");
  for (const [a, b] of [[1, 1], [1, 2], [6, 6]]) assert.deepEqual(first(a, b), [[0, 1], [], 0, FLEET - 1], "2, 3 or 12 is lost to the other side");
  for (const [a, b] of [[1, 3], [2, 3], [2, 4], [3, 5], [4, 5], [4, 6]]) assert.deepEqual(first(a, b), [[0, 0], [a + b], 0, FLEET - 1]);
});

test("The Point: the number again is home, a pair doubles it, and a 7 first is fog", () => {
  const waiting = { ...newPoint("friend"), out: [4, 8], fleets: [6, 8] };
  assert.equal(pointThrow(waiting, {}, bytes(5, 4)).scores[0], 0, "any other number changes nothing");
  const home = pointThrow(waiting, {}, bytes(3, 5));
  assert.deepEqual([home.scores, home.out, home.turn], [[2, 0], [4], 0]);
  assert.equal(pointThrow(waiting, {}, bytes(4, 4)).scores[0], 4);
  const fog = pointThrow(waiting, {}, bytes(3, 4));
  assert.deepEqual([fog.scores, fog.out, fog.turn, fog.fleets], [[0, 2], [], 1, [6, 8]]);
  const warned = pointThrow(waiting, { flare: true }, bytes(3, 4));
  assert.deepEqual([warned.scores, warned.fleets, warned.flares, warned.turn], [[0, 0], [8, 8], [2, 3], 1], "a flare turns them back safe");
  const second = pointThrow(waiting, { send: true }, bytes(6, 1));
  assert.deepEqual([second.scores, second.fleets[0]], [[1, 2], 5], "a boat just sent slips in on a 7 as the rest are lost");
  assert.deepEqual(whatHappens({ out: [6], sent: true, flare: false }, [1, 5]).left, [6], "one comes home as the next takes its place");
});

test("The Point: it ends when every boat is accounted for", () => {
  assert.equal(mustSend(newPoint("alone")), true);
  const lastOut = { ...newPoint("friend"), fleets: [0, 0], out: [5] };
  assert.equal(maySend(lastOut), false);
  assert.equal(pointThrow(lastOut, {}, bytes(2, 2)).over, false);
  assert.equal(pointThrow(lastOut, {}, bytes(2, 3)).over, true);
  const waits = pointThrow({ ...newPoint("friend"), fleets: [0, 3], out: [5] }, {}, bytes(2, 3));
  assert.deepEqual([waits.over, waits.turn], [false, 1], "the other player finishes theirs");
  const alone = pointThrow({ ...newPoint("friend"), fleets: [3, 0], out: [5] }, {}, bytes(3, 4));
  assert.deepEqual([alone.over, alone.turn], [false, 0]);
});

test("Shut the Box: only tiles that add up to the throw can be shut", () => {
  assert.deepEqual(waysToShut([1, 2, 3, 4], 5), [[1, 4], [2, 3]]);
  let game = boxThrow(newBox("friend"), 2, bytes(3, 5));
  for (const wrong of [[9], [4, 4], [8, 1], []]) assert.equal(boxShut(game, wrong), game);
  assert.equal(boxThrow(game, 2), game, "a throw is used before the next one");
  game = boxShut(game, [1, 7]);
  assert.deepEqual(game.open, [2, 3, 4, 5, 6, 8, 9]);
  assert.equal(boxThrow(game, 1, bytes(2, 2)).dice.length, 2, "one die only once 7, 8 and 9 are shut");
  const stuck = boxThrow({ ...game, open: [1, 9] }, 2, bytes(2, 3));
  assert.deepEqual([stuck.done, stuck.scores], [true, [10, null]]);
  const second = boxNext(stuck);
  assert.deepEqual([second.turn, second.open, second.done, second.over], [1, TILES, false, false]);
  const shut = boxShut(boxThrow({ ...second, open: [2] }, 1, bytes(2)), [2]);
  assert.deepEqual([shut.done, shut.scores], [true, [10, 0]]);
  assert.equal(resultOf("box", boxNext(shut)).winner, 1, "the lowest wins");
});

test("Five Dice: every box scores what it says", () => {
  const scores = (dice) => Object.fromEntries(BOX_IDS.map((id) => [id, BOXES[id].score(dice)]).filter(([, score]) => score));
  assert.deepEqual(scores([6, 6, 6, 6, 6]), { sixes: 30, three: 30, four: 30, five: 50, any: 30 });
  assert.deepEqual(scores([2, 3, 2, 3, 3]), { twos: 4, threes: 9, three: 13, house: 25, any: 13 });
  assert.deepEqual(scores([5, 3, 4, 2, 6]), { twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6, small: 30, large: 40, any: 20 });
  assert.deepEqual(scores([1, 2, 3, 4, 4]), { ones: 1, twos: 2, threes: 3, fours: 8, small: 30, any: 14 });
  const card = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 };
  assert.deepEqual([bonusOf(card), cardTotal(card), bonusOf({ ...card, ones: 2 })], [35, 98, 0]);
});

test("Five Dice: three throws, kept dice stay, and a box is used once", () => {
  let game = fiveThrow(newFive("friend"), bytes(6, 6, 1, 2, 3));
  game = fiveKeep(fiveKeep(game, 0), 1);
  game = fiveThrow(game, bytes(6, 4, 5));
  assert.deepEqual(game.dice, [6, 6, 6, 4, 5]);
  game = fiveThrow(game, bytes(1, 1, 1));
  assert.equal(mayThrowFive(game), false);
  assert.equal(fiveThrow(game), game);
  game = fiveScore(game, "sixes");
  assert.deepEqual([game.cards, game.turn, game.dice, game.thrown], [[{ sixes: 12 }, {}], 1, null, 0]);
  const back = { ...fiveThrow({ ...game, turn: 0 }) };
  assert.equal(fiveScore(back, "sixes"), back);
});

/** Plays a whole game with the computer in every seat. */
function finish(id, levels, random) {
  const next = byteFrom(random);
  let game = { pig: newPig, point: newPoint, box: newBox, five: newFive }[id]("hard", random() < 0.5 ? 0 : 1);
  for (let moves = 0; !game.over; moves += 1) {
    assert.ok(moves < 2000, `${id} ends`);
    const seat = { ...game, who: levels[game.turn] };
    const after = { ...(id === "box" && game.done ? boxNext(game) : computerMove(id, seat, next).game), who: "hard" };
    assert.notDeepEqual({ ...after, die: null }, { ...game, die: 0 }, `${id} always moves on`);
    assert.deepEqual(parseGames(JSON.stringify({ playing: { [id]: after } })).playing[id], after, `${id} can be saved at any point`);
    game = after;
  }
  return resultOf(id, game);
}

test("the computer: every level finishes every game, and harder ones are better", () => {
  const random = seeded(11);
  const share = (id, levels, games) => {
    let wins = 0;
    for (let index = 0; index < games; index += 1) { const { winner } = finish(id, levels, random); wins += winner === 0 ? 1 : winner === null ? 0.5 : 0; }
    return wins / games;
  };
  assert.ok(share("pig", ["hard", "easy"], 400) > 0.55);
  assert.ok(share("point", ["hard", "easy"], 800) > 0.53);
  assert.ok(share("point", ["medium", "easy"], 500) > 0.5);
  assert.ok(share("box", ["hard", "easy"], 400) > 0.6);
  assert.ok(share("five", ["hard", "easy"], 24) > 0.7);
  assert.ok(share("five", ["medium", "easy"], 24) > 0.5);
});

test("the games: saved, damaged, played again and written down", () => {
  assert.deepEqual(parseGames(null), emptyGames());
  assert.deepEqual(parseGames("{"), emptyGames());
  let all = startGame(emptyGames(), "pig", "easy");
  assert.equal(computersTurn(all.playing.pig), false);
  all = moveOn(all, "pig", pigKeep({ ...all.playing.pig, scores: [PIG_GOAL - 2, 0], pot: 2 }));
  assert.deepEqual(all.records.pig, { best: null, wins: 1, losses: 0 });
  assert.equal(moveOn(all, "pig", { ...all.playing.pig }).records.pig.wins, 1, "a finished game counts once");
  all = playAgain(all, "pig");
  assert.equal(computersTurn(all.playing.pig), true, "whoever went second goes first");
  for (const [id, scores, best] of [["box", 12, 12], ["box", 20, 12], ["box", 3, 3]]) {
    all = startGame(all, id, "alone");
    all = moveOn(all, id, boxNext({ ...all.playing[id], done: true, scores: [scores] }));
    assert.equal(all.records[id].best, best);
  }
  assert.deepEqual(parseGames(JSON.stringify(all)), all);
  const bad = parseGames(JSON.stringify({ sound: false, playing: { pig: { ...newPig("easy"), scores: [1] }, box: { ...newBox("alone"), open: [3, 2] }, five: { ...newFive("nobody") } }, records: { pig: { best: -1, wins: "4" } } }));
  assert.deepEqual(bad, { ...emptyGames(), sound: false });
  assert.deepEqual(Object.keys(GAMES), Object.keys(bad.playing));
});

test("the table: thrown dice settle apart, inside the edge, showing what was rolled", () => {
  const random = seeded(5);
  for (let round = 0; round < 300; round += 1) {
    const count = 1 + (round % 6);
    const tray = round % 2 === 0;
    const area = areaOf(tray);
    const dice = layOut(Array(count).fill(null), tray);
    dice.forEach((die) => throwDie(die, 1 + Math.floor(random() * 6), { x: random() * 900 - 450, y: random() * 900 - 450 }, random));
    let frames = 0;
    while (dice.some(isMoving)) { step(dice, 1 / 60, tray); frames += 1; assert.ok(frames < 120, "no longer than two seconds"); }
    assert.ok(isClear(dice), `round ${round}`);
    for (const die of dice) {
      assert.ok(die.x >= area.left - 0.01 && die.x <= area.right + 0.01 && die.y >= area.top - 0.01 && die.y <= area.bottom + 0.01);
      const up = sidesUp(die);
      assert.deepEqual(up.map(({ side }) => side), [die.face]);
    }
  }
});

test("the table: a kept die goes to the tray, and comes back to an empty place", () => {
  const dice = layOut([1, 2, 3, 4, 5, 6], true);
  const spot = traySpot(2, 6);
  slideTo(dice[2], spot);
  for (let frame = 0; dice.some(isMoving); frame += 1) { step(dice, 1 / 60, true); assert.ok(frame < 90); }
  assert.deepEqual([dice[2].x, dice[2].y], [spot.x, spot.y]);
  slideTo(dice[2], freeSpot(dice, 2, true));
  while (dice.some(isMoving)) step(dice, 1 / 60, true);
  assert.ok(isClear(dice));
});
