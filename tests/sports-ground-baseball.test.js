import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { diamondMoment } from "../src/lib/game-sounds.js";
import { Light } from "../src/lib/night-drive-light.js";
import { LOOKS } from "../src/lib/sports-ground-athletes.js";
import { SQUADS } from "../src/lib/sports-ground-baseball.js";
import * as diamond from "../src/lib/sports-ground-diamond.js";
import { createGame, createPractice, keepGame, keptGame, lessonNow, lessonsOf, play } from "../src/lib/sports-ground-game.js";
import { addMatch, matchesPlayed, parseSports, sportsText } from "../src/lib/sports-ground-saved.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const seeded = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const NOTHING = { x: 0, z: 0, pass: false, shoot: false, fast: false };
const S = { ...NOTHING, shoot: true };

/** Somebody who swings about when they should, throws strikes, and throws to first. Only presses S between innings when `ready`. */
function hands(random, ready = true) {
  let tick = 0;
  let swing = null;
  return ({ match: m }) => {
    tick += 1;
    if (m.turning) return ready && tick % 2 ? S : NOTHING;
    if (!m.top) {
      if (m.state !== "pitch") { swing = null; return NOTHING; }
      swing ??= Math.round(m.pitch.time - 7 + (random() - 0.5) * 9);
      return m.pitch.at >= swing ? S : NOTHING;
    }
    if (m.state === "ready" && m.wait <= 0) return tick % 40 === 0 ? S : NOTHING;
    if (m.ball?.owner) return tick % 14 === 0 ? { ...S, x: 1 } : NOTHING;
    return NOTHING;
  };
}
function playThrough(seed, level, each = () => {}) {
  const random = seeded(seed);
  const game = createGame({ sport: "baseball", level, evening: "clear", random });
  const input = hands(random);
  const news = [];
  const moments = new Set();
  for (let i = 0; i < 60 * 60 * 25 && game.match.state !== "over"; i += 1) {
    const what = play(game, input(game));
    if (what) news.push(what);
    moments.add(diamondMoment(game.heard));
    each(game, i);
  }
  return { game, news, moments };
}

test("baseball is three innings, every run is on the slate, and nobody ends level", () => {
  const heard = new Set();
  for (const [i, level] of ["gentle", "fair", "hard", "gentle", "fair", "hard"].entries()) {
    const { game: { match, said }, news, moments } = playThrough(40 + i, level);
    assert.equal(match.state, "over", `${level} never finished`);
    assert.equal(news.at(-1), "over");
    assert.ok(news.filter((what) => what === "change").length >= 4, "the sides change round");
    assert.ok(match.inning >= 3);
    assert.notEqual(match.score[0], match.score[1]);
    for (const team of [0, 1]) assert.equal(match.lines[team].reduce((sum, n) => sum + n, 0), match.score[team]);
    assert.match(said, /cows/);
    for (const one of moments) heard.add(one);
  }
  for (const one of [null, "crack", "mitt", "scoop", "throw", "run", "mug"]) assert.ok(heard.has(one), `${one} is never heard`);
});

test("between one side batting and the other it waits, for as long as you like, and a key still held doesn't start it", () => {
  const random = seeded(3);
  const game = createGame({ sport: "baseball", level: "gentle", evening: "clear", random });
  const input = hands(random, false);
  for (let i = 0; i < 90000 && !game.match.turning; i += 1) play(game, input(game));
  const { match } = game;
  assert.ok(match.turning);
  assert.deepEqual(match.says, ["Harbour to bat", ""]);
  match.pressed = { shoot: true };
  for (let i = 0; i < 600; i += 1) play(game, S);
  assert.ok(match.turning, "still waiting");
  assert.equal(match.state, "ready");
  play(game, NOTHING);
  play(game, S);
  assert.equal(match.turning, false);
  assert.equal(match.says, null);
});

test("no picture ever stops the game: nobody's drawn while the camera's on top of them", () => {
  const sizes = [];
  const fill = Float32Array.prototype.fill;
  Float32Array.prototype.fill = function measured(...args) { sizes.push(this.length); return fill.apply(this, args); };
  try {
    const p = new Light(800, diamond.HIGH);
    const scene = diamond.createScene("clear");
    let cam = null;
    playThrough(41, "gentle", ({ match }, i) => {
      cam = diamond.look(match, 800, cam);
      if (!cam.up && cam.y > 2.3 && i % 3 === 0) diamond.drawGame(p, match, cam, scene);
    });
    assert.ok(p.level.every(Number.isFinite));
  } finally {
    Float32Array.prototype.fill = fill;
  }
  assert.ok(sizes.length > 100, "somebody was drawn");
  assert.ok(Math.max(...sizes) < 2.2e6, `somebody was drawn ${Math.max(...sizes)} dots big`);
});

for (const evening of ["clear", "rain", "mist"]) test(`the baseball field draws, wide and narrow: ${evening}`, () => {
  diamond.prepare(evening);
  for (const width of [900, 800, 620, 450]) {
    const p = new Light(width, diamond.HIGH);
    const scene = diamond.createScene(evening);
    for (const kind of ["before", "after"]) {
      diamond.drawPhoto(p, scene, kind, kind === "after" ? 0 : null, 3);
      assert.ok(p.level.every(Number.isFinite));
    }
    for (const still of [false, true]) {
      let cam = null;
      const seen = new Set();
      playThrough(44, "fair", ({ match }) => {
        if (seen.size > 5) return;
        cam = diamond.look(match, width, cam, { still });
        const now = match.turning ? "turning" : match.state;
        if (seen.has(now)) return;
        seen.add(now);
        diamond.drawGame(p, match, cam, scene, { still, touching: still });
        assert.ok(p.level.every(Number.isFinite), `${now} at ${width}`);
      });
      assert.ok(seen.has("live") && seen.has("turning"));
    }
  }
});

test("baseball practice has six lessons, and says why before one is set out again", () => {
  assert.equal(lessonsOf("baseball").length, 6);
  for (const { says, phone } of lessonsOf("baseball")) assert.ok(says && phone);
  const game = createPractice("baseball");
  for (let i = 0; i < 2000 && !game.why; i += 1) play(game, NOTHING);
  assert.equal(game.match.lesson, 0);
  assert.equal(lessonNow(game).says, `That was a good one to hit. ${lessonsOf("baseball")[0].says}`);
  // Swinging when it's there is all the first one asks for.
  for (let i = 0; i < 20000 && !game.praise; i += 1) play(game, game.match.state === "pitch" && game.match.pitch.at >= game.match.pitch.time - 7 ? S : NOTHING);
  assert.ok(lessonNow(game).praise);
  for (let i = 0; i < 400 && game.match.lesson === 0; i += 1) play(game, NOTHING);
  assert.equal(game.match.lesson, 1);
  assert.equal(game.why, null);
});

test("everybody who plays baseball is somebody, and looks like themselves", () => {
  for (const side of SQUADS) {
    assert.equal(side.length, 7);
    for (const { name, about } of side) assert.ok(LOOKS[name] && about, name);
  }
});

test("a baseball game you leave is kept, its results are saved, and nothing saved before it is lost", () => {
  const game = createGame({ sport: "baseball", level: "gentle", evening: "mist", random: seeded(5) });
  play(game, NOTHING);
  keepGame("baseball", game);
  assert.equal(keptGame("baseball"), game);
  keepGame("baseball", null);
  const old = '{"version":1,"levels":{"track":"hard"},"track":{"hard":{"won":2,"level":0,"lost":1}}}';
  const sports = addMatch(parseSports(old), "baseball", "gentle", [4, 2]);
  assert.equal(sports.track.hard.won, 2);
  assert.equal(sports.levels.track, "hard");
  assert.equal(sports.baseball.gentle.won, 1);
  assert.equal(matchesPlayed(parseSports(sportsText(sports))), 4);
});

test("a home run is one cheer, a clean hit isn't the edge of the bat, and a pitch on its way in is silent", () => {
  assert.equal(diamondMoment([{ what: "run", homer: true }]), null);
  assert.equal(diamondMoment([{ what: "homer" }]), "homer");
  assert.equal(diamondMoment([{ what: "hit", good: 0.9 }, { what: "steal" }]), "crack");
  assert.equal(diamondMoment([{ what: "hit", good: 0.1 }]), "tick");
  assert.equal(diamondMoment([]), null);
  const sports = read("src/components/sparetime/sportsground/sports.js");
  assert.match(sports, /baseball: \{\s+name: "Baseball", foe: "Hill Farms"/);
  assert.match(read("src/components/sparetime/programs/SportsGroundProgram.jsx"), /id: "baseball"/);
});
