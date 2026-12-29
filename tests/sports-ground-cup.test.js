import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { kick, setAim, startCharge } from "../src/lib/penalties-engine.js";
import { Light } from "../src/lib/night-drive-light.js";
import { HIGH, chalkingAt, coat, drawRoom, radioFace, small } from "../src/lib/sports-ground-clubhouse.js";
import { NIGHTS, TEAMS, chances, createCup, createWeek, cupLine, finish, leaders, marks, nightOf, putAway, scoreOf, settle, startWeek, waitingFor } from "../src/lib/sports-ground-cup.js";
import { after, before, drawn, end, tied } from "../src/lib/sports-ground-cup-words.js";
import { LOOKS } from "../src/lib/sports-ground-athletes.js";
import { matchesPlayed, parseSports, setCup, sportsText } from "../src/lib/sports-ground-saved.js";
import { EACH, createShootout, goalsOf, stepShootout } from "../src/lib/sports-ground-shootout.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const seeded = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
/** A whole week, `wins` being how each of Harbour's evenings goes. `seen` is told about it at every step. */
function play(wins, random, seen = () => {}) {
  let week = createWeek();
  while (nightOf(week)) {
    const { sport } = nightOf(week);
    const score = scoreOf(sport, random);
    seen(week);
    week = finish(week, wins[week.evenings.length] ? score : score.reverse(), "rain", null, random);
  }
  return week;
}
const wins = (week, id) => marks(week)[id].filter(Boolean).length;

test("everybody plays everybody once in the week, and every evening somebody wins", () => {
  const pairs = NIGHTS.flatMap(({ foe, others }) => [["harbour", foe], ...others]).map((pair) => pair.toSorted().join());
  assert.equal(new Set(pairs).size, 15);
  const random = seeded(4);
  for (let i = 0; i < 200; i += 1) {
    const week = play([0, 1, 2, 3, 4].map(() => random() < 0.5), random);
    const all = marks(week);
    assert.equal(Object.values(all).flat().filter(Boolean).length, 15);
    assert.ok(Object.values(all).every((list) => list.length === 5));
    assert.ok(week.winner ? leaders(week).includes(week.winner) : leaders(week).length > 1 && leaders(week).includes("harbour"));
    assert.equal(waitingFor(week), week.winner ? "end" : "decider");
  }
});

test("winning every evening is the mug, losing never puts you out, and the last evening says what it means", () => {
  const random = seeded(9);
  assert.equal(play([1, 1, 1, 1, 1], random).winner, "harbour");
  for (let i = 0; i < 300; i += 1) {
    let said = null;
    const week = play([0, 1, 2, 3, 4].map(() => random() < 0.65), random, (now) => { if (now.evenings.length === 4) said = chances(now); });
    if (said === "ours") assert.equal(week.winner, "harbour");
    if (said === "win" && week.evenings[4].won) assert.equal(week.winner, "harbour");
    if (said === "gone") assert.ok(!leaders(week).includes("harbour"));
  }
  const lost = play([0, 0, 0, 0, 0], random);
  assert.equal(lost.evenings.length, 5);
  assert.notEqual(lost.winner, "harbour");
});

test("a level match waits for penalties, and they decide it", () => {
  const held = finish(createWeek(), [2, 2], "mist");
  assert.equal(waitingFor(held), "penalties");
  assert.equal(held.evenings.length, 0);
  assert.match(drawn(held)[0][1], /level at 2 – 2/);
  for (const won of [true, false]) {
    const week = finish(held, held.held.score, held.held.weather, won, seeded(1));
    assert.deepEqual([week.evenings[0].won, week.evenings[0].weather, week.held], [won, "mist", null]);
    assert.equal(marks(week).farms[0], !won);
  }
});

test("the week is saved after every evening, a finished one is a line on the board, and damage never loses the mug", () => {
  const random = seeded(12);
  let sports = setCup(parseSports(null), startWeek);
  const same = () => assert.deepEqual(parseSports(sportsText(sports)), sports);
  const step = (change) => { sports = setCup(sports, (cup) => ({ ...cup, week: change(cup.week) })); same(); };
  same();
  step((week) => finish(week, [1, 1], "clear"));
  step((week) => finish(week, [1, 1], "clear", true, random));
  while (nightOf(sports.cup.week)) step((week) => finish(week, scoreOf(nightOf(week).sport, random), "rain", null, random));
  sports = setCup(sports, putAway);
  same();
  assert.deepEqual([sports.cup.holder, sports.cup.week, sports.cup.turn, sports.cup.past], ["harbour", null, 1, [{ week: 1, winner: "harbour", wins: 5 }]]);
  assert.equal(matchesPlayed(sports), 0);
  const good = JSON.parse(sportsText(setCup(sports, (cup) => ({ ...cup, week: finish(createWeek(), [3, 1], "rain", null, random) }))));
  for (const spoil of [(week) => { week.evenings[0].won = false; }, (week) => { week.evenings[0].others[0].won = "forest"; }, (week) => { week.evenings[0].score = [-1, 2]; }, (week) => { week.evenings = "x"; }, (week) => { week.evenings = Array(6).fill(week.evenings[0]); }]) {
    const bad = structuredClone(good);
    spoil(bad.cup.week);
    const { cup } = parseSports(JSON.stringify(bad));
    assert.equal(cup.week, null);
    assert.equal(cup.holder, "harbour");
  }
  for (const cup of [7, [], { level: "toString", turn: -1, holder: "constructor", past: [{ winner: "x" }, 3] }]) assert.deepEqual(parseSports(JSON.stringify({ version: 1, cup })).cup, createCup());
  let cup = createCup();
  for (let i = 0; i < 12; i += 1) cup = putAway({ ...cup, week: play([1, 1, 1, 1, 1], random) });
  assert.deepEqual([cup.past.length, cup.past.at(-1).week], [8, 12]);
});

test("everybody has something to say on every evening, and a second week isn't the same", () => {
  const random = seeded(30);
  const people = new Set();
  const check = (lines) => lines.forEach(([who, words]) => {
    people.add(who);
    assert.ok(who === "Radio" || LOOKS[who], who);
    assert.ok(words.length > 3 && !/undefined|null/.test(words) && /[.?!]$/.test(words), words);
  });
  for (let i = 0; i < 120; i += 1) {
    const holder = [null, ...Object.keys(TEAMS)][i % 7];
    const week = play([0, 1, 2, 3, 4].map(() => random() < 0.5), random, (now) => {
      check(before(now, i, holder));
      if (now.evenings.length) check(after(now));
      assert.notDeepEqual(before(now, i, holder), before(now, i + 1, holder));
    });
    check(after(week));
    if (week.winner) check(end(week));
    else { check(tied(week)); check(end(settle(week, leaders(week)[1]))); }
  }
  assert.ok(people.size >= 18, "most of the valley looks in");
  assert.match(cupLine(createCup()), /one mug/);
  assert.match(cupLine({ ...createCup(), week: createWeek() }), /Evening 1 of 5, soccer/);
});

/** Somebody who aims away from the keeper, or sends it over the bar. */
function takeAll(shootout, good, seen = () => {}) {
  for (let i = 0; i < 60 * 900 && !shootout.winner; i += 1) {
    const { run, theirs } = shootout;
    if (!theirs && run.phase === "aim") {
      if (!run.charging) { setAim(run, 0.65); startCharge(run); } else if (run.charge > (good ? 0.75 : 0.99)) kick(run);
    }
    seen(stepShootout(shootout));
  }
  return shootout.winner;
}

test("penalties are three each and then one each, both sides really take them, and they always end", () => {
  for (const level of ["gentle", "fair", "hard"]) for (let seed = 1; seed < 40; seed += 1) {
    const shootout = createShootout({ sides: ["harbour", "farms"], level, random: seeded(seed * 77) });
    let kicks = 0;
    let results = 0;
    const winner = takeAll(shootout, seed % 2, (what) => { kicks += what === "kick"; results += what === "result"; });
    assert.ok(winner);
    assert.equal(results, shootout.taken.harbour.length + shootout.taken.farms.length);
    assert.ok(kicks > 0);
    assert.deepEqual([shootout.run.phase, typeof shootout.run.shot.label], ["over", "string"], "the last kick stays in the picture");
    const loser = shootout.sides.find((id) => id !== winner);
    assert.ok(goalsOf(shootout, winner) > goalsOf(shootout, loser));
    if (!(seed % 2)) assert.equal(winner, "farms"); // every one of ours went over
    assert.ok(shootout.taken[loser].length >= EACH - 1);
  }
});

test("for the mug it's one each until there's one team left, and the others finish it themselves", () => {
  const ends = new Set();
  for (let seed = 1; seed < 60; seed += 1) {
    const sides = ["harbour", "town", "mast"].slice(0, 2 + (seed % 2));
    const shootout = createShootout({ sides, mug: true, random: seeded(seed * 131) });
    const winner = takeAll(shootout, seed % 3);
    assert.ok(sides.includes(winner));
    if (winner === "harbour") assert.ok(shootout.taken.harbour.at(-1));
    ends.add(winner);
  }
  assert.equal(ends.size, 3);
});

test("the clubhouse draws on every evening, wide and narrow, with its pictures, the mug and everybody in it", () => {
  const random = seeded(5);
  const week = play([1, 0, 1, 1, 1], random);
  const picture = small(new Light(450, HIGH));
  for (const width of [800, 450]) for (const evening of ["clear", "rain", "mist"]) {
    const p = new Light(width, HIGH);
    const draw = (scene, time = 0) => {
      drawRoom(p, { week, evening, night: 4, people: ["Ines", "Peg"], holder: null, pictures: [], ...scene }, time);
      assert.ok(p.level.every(Number.isFinite));
      return p.level.slice();
    };
    const plain = draw({ week: createWeek(), night: 0 });
    assert.notDeepEqual(draw({ week: createWeek(), night: 0, holder: "harbour" }), plain, "the mug's on its shelf");
    assert.deepEqual(draw({ week: createWeek(), night: 0, holder: "town" }), plain, "or the ring in the dust is");
    draw({ pictures: Array(5).fill(picture), speaking: "Radio", fresh: 0.5, hung: 6 }, 90);
    draw({ people: ["Ines", "Eli", "Joan", "Finlay", "Wen", "Peg", "Otto", "Bea", "Edie", "Dot"], carrying: "Otto", speaking: "Otto" }, 200);
  }
  radioFace(new Light(72, 72));
  assert.equal(coat("Ines"), coat("Ines"));
  let strokes = 0;
  for (let i = 1; i < 150; i += 1) strokes += chalkingAt(i / 150, 1 / 150);
  assert.ok(strokes >= 5 && strokes <= 6, "one stroke of chalk for each team");
});

test("The Cup plays the real matches, can't take an evening back, and has no sound button", () => {
  const match = read("src/components/sparetime/sportsground/Match.jsx");
  assert.match(match, /cup && !game\.practice \? \[\]/);
  assert.match(match, /cup \? \[cup\.next\]/);
  assert.match(read("src/components/sparetime/sportsground/Cup.jsx"), /<Match\n/);
  for (const file of ["Cup", "Clubhouse", "Shootout"]) assert.doesNotMatch(read(`src/components/sparetime/sportsground/${file}.jsx`), /mute|streak|countdown|volume/i);
});
