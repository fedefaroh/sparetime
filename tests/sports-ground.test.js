import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pitchMoment } from "../src/lib/game-sounds.js";
import { Light } from "../src/lib/night-drive-light.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";
import { LESSONS, createGame, createPractice, keepGame, keptGame, play, playOn, shownIn } from "../src/lib/sports-ground-game.js";
import { HIGH as MAP_HIGH, WIDE as MAP_WIDE, drawGround, sportAt } from "../src/lib/sports-ground-map.js";
import { EVENINGS, HIGH, createScene, drawBoard, drawMatch, eveningOf, look } from "../src/lib/sports-ground-match.js";
import { SPORTS_GROUND_KEY, addMatch, matchesPlayed, parseSports, resultLine, sportsText } from "../src/lib/sports-ground-saved.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const seeded = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const NOTHING = { x: 0, z: 0, pass: false, shoot: false, fast: false };

/** Somebody simple: runs at the goal and shoots, or runs at the ball and tackles. */
function hands() {
  let hold = 0;
  return ({ match }) => {
    const { ball, me, players, tick } = match;
    if (ball.owner === me) {
      if (hold) hold -= 1;
      else if (22 - me.x < 11) hold = 26;
      return { x: 1, z: hold ? (players[5].z > 0 ? -1 : 1) : 0, pass: false, shoot: hold > 0, fast: true };
    }
    hold = 0;
    const [dx, dz] = [ball.x - 0.6 - me.x, ball.z - me.z];
    const away = Math.hypot(dx, dz) || 1;
    return { x: dx / away, z: dz / away, fast: away > 5, pass: away > 8 && tick % 40 < 3, shoot: away < 1.6 && tick % 30 < 3 };
  };
}
function playThrough(seed, calm = false) {
  const game = createGame({ level: "gentle", evening: "clear", random: seeded(seed) });
  const input = hands();
  const news = {};
  const moments = new Set();
  let showing = 0;
  for (let i = 0; i < 60 * 600 && game.match.state !== "over"; i += 1) {
    const what = play(game, input(game), { calm });
    if (what) news[what] = (news[what] ?? 0) + 1;
    moments.add(pitchMoment(game.heard));
    if (game.replay) {
      showing += 1;
      assert.notEqual(shownIn(game), game.match);
    }
    if (what === "half") playOn(game);
  }
  return { game, news, moments, showing };
}

test("a match is two halves and ends, with every goal counted", () => {
  let goals = 0;
  for (const seed of [11, 222, 3333]) {
    const { game, news, moments } = playThrough(seed);
    assert.equal(game.match.state, "over");
    assert.equal(news.half, 1);
    assert.equal(news.over, 1);
    assert.equal((news.goal ?? 0) + (news.against ?? 0), game.match.score[0] + game.match.score[1]);
    goals += game.match.score[0] + game.match.score[1];
    for (const heard of ["start", "half", "end", "kick"]) assert.ok(moments.has(heard), heard);
    assert.ok(game.said.length > 0);
  }
  assert.ok(goals > 0);
});

test("a goal is shown once more, but not with reduced motion", () => {
  const [moving, still] = [playThrough(222), playThrough(222, true)];
  assert.ok(moving.showing > 0 && moving.news.cut > 0);
  assert.equal(still.showing, 0);
  assert.equal(still.news.cut, undefined);
});

test("practice sets out six lessons in turn, and never breaks however it's played", () => {
  const random = seeded(7);
  const game = createPractice();
  const seen = new Set();
  for (let i = 0; i < 60 * 240; i += 1) {
    seen.add(game.match.lesson);
    play(game, i % 7 ? { x: random() * 2 - 1, z: random() * 2 - 1, pass: random() > 0.9, shoot: random() > 0.5, fast: random() > 0.5 } : NOTHING);
    assert.ok(Number.isFinite(game.match.ball.x + game.match.me.x));
  }
  assert.ok(seen.has(0));
  assert.equal(LESSONS.length, 6);
  for (const { says, phone } of LESSONS) assert.ok(says && phone);
});

test("a match you leave is kept, and one that's finished, unstarted or practice isn't", () => {
  const game = createGame({ level: "fair", evening: "mist", random: seeded(5) });
  keepGame(game);
  assert.equal(keptGame(), null, "not begun");
  play(game, NOTHING);
  keepGame(game);
  assert.equal(keptGame(), game);
  SAVED_DATA["sports-ground"].forget();
  assert.equal(keptGame(), null, "a reset forgets it");
  game.match.state = "over";
  keepGame(game);
  assert.equal(keptGame(), null, "finished");
  keepGame(createPractice());
  assert.equal(keptGame(), null, "practice");
});

test("results are saved against each level, and damage is put right", () => {
  let sports = parseSports(null);
  assert.equal(sports.level, "gentle");
  assert.equal(resultLine(sports, "gentle"), "");
  sports = addMatch(addMatch(addMatch(sports, "gentle", [2, 1]), "gentle", [0, 0]), "hard", [0, 3]);
  assert.equal(resultLine(sports, "gentle"), "Won 1, drawn 1.");
  assert.equal(resultLine(sports, "hard"), "Lost 1.");
  assert.equal(matchesPlayed(sports), 3);
  assert.deepEqual(parseSports(sportsText(sports)), sports);
  for (const raw of ["", "{", "[]", "null", '{"version":1,"level":"toString","soccer":{"gentle":{"won":-3,"lost":"x"}}}', '{"version":9,"level":"hard"}']) assert.deepEqual(parseSports(raw), parseSports(null), raw);
  assert.deepEqual(SAVED_DATA["sports-ground"].keys, [SPORTS_GROUND_KEY]);
});

test("the picture is the menu: the pitch and its goal can be pressed, and nothing dark can", () => {
  const found = {};
  for (let y = 0; y < MAP_HIGH; y += 2) for (let x = 0; x < MAP_WIDE; x += 2) {
    const id = sportAt(x, y);
    found[id] = (found[id] ?? 0) + 1;
  }
  assert.deepEqual(Object.keys(found).sort(), ["null", "penalties", "soccer"]);
  assert.ok(found.penalties > 60, "big enough to press");
  const shots = ["soccer", "penalties", null].map((chosen) => {
    const p = new Light(MAP_WIDE, MAP_HIGH);
    drawGround(p, chosen, 60);
    assert.ok(p.level.every(Number.isFinite));
    return p.level.slice();
  });
  assert.notDeepEqual(shots[0], shots[1]);
  assert.notDeepEqual(shots[0], shots[2]);
});

test("the match draws on every evening, wide and narrow, with the time on the board", () => {
  for (const evening of EVENINGS) for (const width of [800, 450]) {
    const { match } = createGame({ level: "fair", evening, random: seeded(3) });
    const p = new Light(width, HIGH);
    drawMatch(p, match, look(match, width), createScene(evening), { still: true });
    const before = p.level.slice();
    drawBoard(p, match);
    assert.ok(p.level.every(Number.isFinite));
    assert.notDeepEqual(before, p.level);
  }
  assert.deepEqual([0, 0.6, 0.9].map(eveningOf), EVENINGS);
});

test("each moment makes one sound, the most important", () => {
  const who = {};
  assert.equal(pitchMoment([]), null);
  assert.equal(pitchMoment([{ what: "kick" }, { what: "shot", who }]), "shot");
  assert.equal(pitchMoment([{ what: "shot", who }, { what: "goal", who }]), "goal");
  assert.equal(pitchMoment([{ what: "over", who }]), null, "over the bar isn't the end of the match");
  assert.equal(pitchMoment([{ what: "over", who: null }]), "end");
});

test("penalties are Last Kick's, sharing what's been done, with the ground's keys", () => {
  const places = read("src/components/sparetime/lastkick/Places.jsx");
  assert.match(places, /LASTKICK_RECORDS_KEY/);
  for (const program of ["LastKickProgram", "SportsGroundProgram"]) assert.match(read(`src/components/sparetime/programs/${program}.jsx`), /<Places \/>/);
  const match = read("src/components/sparetime/lastkick/Match.jsx");
  assert.match(match, /"Space", "KeyS"/);
  assert.match(match, /"KeyP"/);
});
