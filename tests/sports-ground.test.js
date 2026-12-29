import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { courseMoment, courtMoment, fieldMoment, pitchMoment, trackMoment } from "../src/lib/game-sounds.js";
import { Light } from "../src/lib/night-drive-light.js";
import { cleanShare } from "../src/lib/bulletin.js";
import { PENALTIES_KEY, nextPlace, parseRecords } from "../src/lib/penalties-records.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";
import { savedWork } from "../src/lib/saved-work.js";
import { HOOP, jumping } from "../src/lib/sports-ground-basketball.js";
import * as course from "../src/lib/sports-ground-course.js";
import * as court from "../src/lib/sports-ground-court.js";
import * as field from "../src/lib/sports-ground-field.js";
import { callsFor, choosing, kickFrom, room } from "../src/lib/sports-ground-football.js";
import { comeBack, createGame, createPractice, keepGame, keptGame, lastSport, lessonNow, lessonsOf, play, playOn, shownIn } from "../src/lib/sports-ground-game.js";
import { FOX, HOLES, lightAt, plan, putting } from "../src/lib/sports-ground-golf.js";
import { PLACES, beside, createView, overlook, planFor, scaleFor } from "../src/lib/sports-ground-hill.js";
import { EVENINGS, HIGH, createScene, drawBoard, drawMatch, eveningOf, look } from "../src/lib/sports-ground-match.js";
import * as oval from "../src/lib/sports-ground-oval.js";
import { SPORTS_GROUND_KEY, addMatch, matchesPlayed, parseSports, resultLine, setLevel, sportsText } from "../src/lib/sports-ground-saved.js";
import { HOP, MARKS, RACES, SQUADS, ahead, handing, line, nextHurdle } from "../src/lib/sports-ground-track.js";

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

/** The same somebody at basketball: runs at the hoop, lets go near the top, and chases the ball. */
const courtHands = ({ match }) => {
  const { ball, me, tick } = match;
  if (ball.owner === me) {
    if (me.shooting) return { ...NOTHING, shoot: me.air < me.top / 9.8 };
    const away = Math.hypot(HOOP - me.x, me.z);
    return { x: (HOOP - me.x) / away, z: -me.z / away, pass: false, shoot: away < 4 && tick % 12 < 8, fast: true };
  }
  const [dx, dz] = [ball.x - me.x, ball.z - me.z];
  const away = Math.hypot(dx, dz) || 1;
  return { x: dx / away, z: dz / away, fast: away > 2, pass: away > 7 && tick % 40 < 3, shoot: (jumping(match) || away < 1.2) && tick % 45 < 3 };
};

test("basketball is two halves, every basket counts two or three, and nobody ends level", () => {
  for (const seed of [11, 222, 3333, 44, 5]) for (const level of ["gentle", "hard"]) {
    const game = createGame({ sport: "basketball", level, evening: "clear", random: seeded(seed) });
    const news = {};
    const moments = new Set();
    const counted = [0, 0];
    for (let i = 0; i < 60 * 600 && game.match.state !== "over"; i += 1) {
      const what = play(game, courtHands(game));
      if (what) news[what] = (news[what] ?? 0) + 1;
      if (what === "basket" || what === "against") {
        assert.ok([2, 3].includes(game.match.points));
        counted[what === "basket" ? 0 : 1] += game.match.points;
      }
      moments.add(courtMoment(game.heard));
      if (what === "half") playOn(game);
    }
    assert.equal(game.match.state, "over");
    assert.equal(news.half, 1);
    assert.deepEqual(counted, game.match.score);
    assert.notEqual(game.match.score[0], game.match.score[1]);
    assert.equal(game.film.length, 0, "nothing is shown again");
    for (const heard of ["bounce", "rim", "half", "end"]) assert.ok(moments.has(heard), heard);
  }
});

test("level at the end of basketball, the next basket wins", () => {
  const game = createGame({ sport: "basketball", level: "hard", evening: "clear", random: seeded(9) });
  Object.assign(game.match, { half: 2, clock: 0.05, score: [10, 10] });
  const news = [];
  for (let i = 0; i < 60 * 300 && game.match.state !== "over"; i += 1) news.push(play(game, courtHands(game)));
  assert.ok(news.includes("golden"));
  assert.equal(game.match.state, "over");
  assert.equal(news.filter((what) => what === "basket" || what === "against").length, 1);
});

/** The same somebody at football: picks each play in turn, throws once there's room, runs for the line, and tackles. */
function fieldHands() {
  let turn = 0;
  return ({ match }) => {
    const { ball, me, tick, since } = match;
    if (choosing(match)) {
      if (match.called || since < 0.5) return NOTHING;
      const plays = callsFor(match);
      const want = plays.includes("kick") && match.down === 4 ? "kick" : plays[turn % 3];
      if (match.pick !== want) return { ...NOTHING, x: tick % 8 < 4 ? 1 : 0 };
      turn += tick % 8 === 0 ? 1 : 0;
      return { ...NOTHING, shoot: tick % 8 === 0 };
    }
    if (match.state === "aim" && match.side === 0) return { ...NOTHING, shoot: match.charge === null ? tick % 8 < 4 : match.charge < (match.long - 8) / 44 + 0.12 };
    if (ball.owner === me) {
      if (me.i === 0 && !match.open) return { ...NOTHING, pass: Boolean(match.target) && (room(match, match.target) > 2 || since > 3) && tick % 12 < 4 };
      return { x: 1, z: 0, pass: false, shoot: tick % 40 < 3, fast: true };
    }
    const at = ball.flight ? { x: ball.flight.tx, z: ball.flight.tz } : ball;
    const [dx, dz] = [at.x - me.x, at.z - me.z];
    const away = Math.hypot(dx, dz) || 1;
    return { x: dx / away, z: dz / away, fast: away > 2, pass: away > 8 && tick % 40 < 3, shoot: away < 1.7 && tick % 16 < 4 };
  };
}
test("football is two halves, every score counts one, three or six, and nobody ends level", () => {
  const plays = new Set();
  const all = new Set();
  for (const seed of [11, 222, 3333, 44]) for (const level of ["gentle", "hard"]) {
    const game = createGame({ sport: "football", level, evening: "clear", random: seeded(seed) });
    const input = fieldHands();
    const news = {};
    const counted = [0, 0];
    let mail = 0;
    for (let i = 0; i < 60 * 1200 && game.match.state !== "over"; i += 1) {
      const what = play(game, input(game));
      if (what) news[what] = (news[what] ?? 0) + 1;
      if (what === "score" || what === "against") {
        assert.ok([1, 3, 6].includes(game.match.points));
        counted[what === "score" ? 0 : 1] += game.match.points;
      }
      if (game.match.play && game.match.side === 0) plays.add(game.match.play);
      mail += game.heard.filter((one) => one.what === "mail").length;
      all.add(fieldMoment(game.heard));
      if (what === "half") playOn(game);
    }
    assert.equal(game.match.state, "over");
    assert.equal(news.half, 1);
    assert.equal(mail, 1, "the mail comes over once");
    assert.deepEqual(counted, game.match.score);
    assert.notEqual(game.match.score[0], game.match.score[1]);
  }
  assert.deepEqual([...plays].sort(), ["kick", "long", "run", "short"]);
  for (const heard of ["snap", "tackle", "catch", "kick", "half", "end", "mail"]) assert.ok(all.has(heard), heard);
});

test("choosing a play: the arrows go round, a key still held from the last play doesn't snap it, and Kick is only offered in range", () => {
  const game = createGame({ sport: "football", level: "fair", evening: "clear", random: seeded(4) });
  const { match } = game;
  assert.deepEqual(callsFor(match), ["run", "short", "long"]);
  for (let i = 0; i < 40; i += 1) play(game, { ...NOTHING, shoot: true });
  assert.equal(match.called, false, "S was held all along");
  play(game, NOTHING);
  play(game, { ...NOTHING, x: 1 });
  play(game, { ...NOTHING, x: 1 });
  assert.equal(match.pick, "long", "one press, one play along");
  play(game, NOTHING);
  play(game, { ...NOTHING, x: 1 });
  assert.equal(match.pick, "run");
  const clock = match.clock;
  for (let i = 0; i < 600; i += 1) play(game, NOTHING);
  assert.equal(match.state, "choose", "take as long as you like");
  assert.equal(match.clock, clock);
  play(game, { ...NOTHING, shoot: true });
  assert.equal(match.called, true);
  match.line = 10;
  assert.ok(kickFrom(match) <= 40 && callsFor(match).includes("kick"));
});

test("the football field draws on every evening, wide and narrow, before dark and after, and so do the team pictures", () => {
  for (const evening of EVENINGS) {
    const scene = field.createScene(evening);
    for (const width of [900, 800, 620, 450]) {
      const { match } = createGame({ sport: "football", level: "fair", evening, random: seeded(3) });
      const p = new Light(width, field.HIGH);
      for (const change of [{}, { state: "play", play: "short" }, { half: 2, mail: 1, tick: 150 }, { state: "dead", how: "touchdown", by: match.players[3], gain: 5 }, { state: "dead", how: "tackle", by: match.players[8], tackler: match.players[1], wait: 1 }, { state: "aim", charge: 0.4, long: 30 }]) {
        Object.assign(match, change);
        field.drawField(p, match, field.look(match, width), scene);
        field.drawBoard(p, match);
        assert.ok(p.level.every(Number.isFinite));
      }
      for (const kind of ["before", "tea", "after"]) {
        field.drawPhoto(p, scene, kind, 0);
        assert.ok(p.level.every(Number.isFinite));
      }
    }
  }
  const slate = new Light(132, 72);
  const cards = ["run", "short", "long", "kick"].map((id) => {
    field.drawPlay(slate, id);
    return slate.level.slice();
  });
  for (let i = 1; i < 4; i += 1) assert.notDeepEqual(cards[i], cards[i - 1]);
});

test("on the field, nothing is heard while a throw's in the air, and a score is the most important thing", () => {
  const [ours, theirs] = [{ team: 0 }, { team: 1 }];
  assert.equal(fieldMoment([{ what: "throw", who: ours }]), null);
  assert.equal(fieldMoment([{ what: "catch", who: ours }, { what: "touchdown", who: ours }]), "ours");
  assert.equal(fieldMoment([{ what: "touchdown", who: theirs }]), "theirs");
  assert.equal(fieldMoment([{ what: "stolen", who: theirs }]), "catch");
});

for (const sport of ["soccer", "basketball", "football"]) test(`${sport} practice sets out six lessons in turn, and never breaks however it's played`, () => {
  const random = seeded(7);
  const game = createPractice(sport);
  const seen = new Set();
  for (let i = 0; i < 60 * 240; i += 1) {
    seen.add(game.match.lesson);
    play(game, i % 7 ? { x: random() * 2 - 1, z: random() * 2 - 1, pass: random() > 0.9, shoot: random() > 0.5, fast: random() > 0.5 } : NOTHING);
    assert.ok(Number.isFinite(game.match.ball.x + game.match.me.x));
    assert.ok(lessonNow(game).says);
  }
  assert.ok(seen.has(0));
  assert.equal(lessonsOf(sport).length, 6);
  for (const { says, phone } of lessonsOf(sport)) assert.ok(says && phone);
});

/** The same somebody at golf: sees the best shot, turns to it, and lets go when the light gets there. */
function courseHands(hurry = true) {
  let want = null;
  return ({ match }) => {
    if (match.state !== "aim" || match.side === 1) return { ...NOTHING, fast: hurry };
    if (want?.ball !== match.ball || want.shots !== match.ball.shots) want = { ...plan(match), ball: match.ball, shots: match.ball.shots };
    if (match.held) return NOTHING;
    if (match.who !== want.who) return { ...NOTHING, pass: match.tick % 8 < 4 };
    const off = Math.atan2(Math.sin(want.a - match.turn), Math.cos(want.a - match.turn));
    if (match.charge === null && Math.abs(off) > 0.02) return { ...NOTHING, x: Math.sign(off) };
    return { ...NOTHING, shoot: match.charge === null || match.charge < 0.12 || lightAt(match) < want.far - 0.6 };
  };
}
test("golf is six holes, the most holes wins, nobody ends level, and the fox changes nothing", () => {
  const all = new Set();
  let foxes = 0;
  for (const seed of [11, 222, 3333]) for (const level of ["gentle", "hard"]) {
    const game = createGame({ sport: "golf", level, evening: "clear", random: seeded(seed) });
    const input = courseHands();
    const news = {};
    let mine = 0;
    for (let i = 0; i < 60 * 900 && game.match.state !== "over"; i += 1) {
      const what = play(game, input(game));
      if (what) news[what] = (news[what] ?? 0) + 1;
      if (game.heard.some((one) => one.what === "fox")) mine += 1;
      const { guest } = game.match;
      if (guest && game.match.at === guest.hole && game.match.tick - guest.at === FOX) assert.ok(guest.ball.shots > 0);
      all.add(courseMoment(game.heard));
    }
    const { score, card, state } = game.match;
    assert.equal(state, "over");
    assert.ok(mine <= 1, "once at most");
    foxes += mine;
    assert.ok(card.length >= HOLES.length);
    assert.equal(news.hole, card.length - 1);
    assert.deepEqual(score, [0, 1].map((side) => card.filter(({ won }) => won === side).length));
    assert.notEqual(score[0], score[1]);
    assert.equal(game.said, "And that’s that. The lanterns are coming in, one at a time.");
  }
  assert.ok(foxes > 0, "it does come");
  for (const heard of ["hit", "putt", "land", "hum", "given"]) assert.ok(all.has(heard), heard);
});

test("while the fox has a ball, nothing about the match moves on its account", () => {
  const game = createGame({ sport: "golf", level: "fair", evening: "clear", random: seeded(11) });
  const input = courseHands();
  let before = null;
  for (let i = 0; i < 60 * 900 && game.match.state !== "over"; i += 1) {
    const { guest } = game.match;
    play(game, guest ? NOTHING : input(game));
    if (!game.match.guest) continue;
    const { ball, x, z, at } = game.match.guest;
    before ??= { shots: ball.shots };
    if (game.match.ball === ball) break;
    assert.deepEqual([ball.x, ball.z, ball.shots], [x, z, before.shots]);
    if (game.match.tick - at > FOX) break;
  }
  assert.ok(before);
});

test("golf waits for you, and a swing you paused isn't hit when you come back", () => {
  const game = createGame({ sport: "golf", level: "fair", evening: "clear", random: seeded(5) });
  const { match } = game;
  for (let i = 0; i < 60; i += 1) play(game, { ...NOTHING, shoot: true });
  assert.equal(match.charge, null, "S was held all along");
  for (let i = 0; i < 3600; i += 1) play(game, NOTHING);
  assert.equal(match.state, "aim", "take as long as you like");
  for (let i = 0; i < 40; i += 1) play(game, { ...NOTHING, shoot: true });
  assert.ok(match.charge > 0.5);
  comeBack(game);
  for (let i = 0; i < 30; i += 1) play(game, NOTHING);
  assert.equal(match.ball.shots, 0);
  const { who } = match;
  play(game, { ...NOTHING, pass: true });
  assert.notEqual(match.who, who);
});

test("every golf hole draws, on every evening, near and far, and so do the team pictures", () => {
  for (const [n, evening] of ["clear", "rain", "mist", "clear", "rain", "mist"].entries()) {
    const width = n % 2 ? 450 : 800;
    const { match } = createGame({ sport: "golf", level: "fair", evening, random: seeded(3) });
    const scene = course.createScene(evening);
    const p = new Light(width, course.HIGH);
    Object.assign(match, { at: n, hole: HOLES[n], pin: { x: HOLES[n].pin[0], z: HOLES[n].pin[1] }, golden: false });
    for (const change of [{}, { charge: 0.6 }, { ahead: true }, { guest: { at: match.tick - 170, hole: n, ball: match.balls[1], x: 40, z: 3 } }, { state: "rest", missed: match.tick, from: { x: 0, z: 0 }, sent: { turn: 0, far: 60, flat: false } }]) {
      Object.assign(match, change);
      course.drawGolf(p, match, course.look(match, width, null), scene, { still: n > 3 });
      course.drawBoard(p, match);
      assert.ok(p.level.every(Number.isFinite), `${HOLES[n].name}, far`);
    }
    Object.assign(match.ball, { x: match.pin.x - 6, z: match.pin.z + 1 });
    Object.assign(match, { state: "aim", charge: 0.3, guest: null });
    const view = course.look(match, width, null);
    assert.ok(view.near && putting(match.hole, match.ball));
    course.drawGolf(p, match, view, scene);
    assert.ok(p.level.every(Number.isFinite), `${HOLES[n].name}, near`);
    for (const kind of ["before", "after"]) {
      course.drawPhoto(p, scene, kind, 0);
      assert.ok(p.level.every(Number.isFinite));
    }
  }
});

test("on the golf course nothing is heard while a ball's in the air, and going in is the most important thing", () => {
  assert.equal(courseMoment([]), null);
  assert.equal(courseMoment([{ what: "turn" }, { what: "fox" }]), null);
  assert.equal(courseMoment([{ what: "land" }, { what: "holed" }]), "holed");
  assert.equal(courseMoment([{ what: "land" }, { what: "wall" }]), "wall");
});

test("golf practice sets out six lessons in turn, and never breaks however it's played", () => {
  const random = seeded(7);
  const game = createPractice("golf");
  let done = 0;
  for (let i = 0; i < 60 * 240; i += 1) {
    if (play(game, i % 7 ? { x: random() * 2 - 1, z: random() * 2 - 1, pass: random() > 0.97, shoot: random() > 0.1, fast: random() > 0.5 } : NOTHING) === "learnt") done += 1;
    assert.ok(Number.isFinite(game.match.ball.x + game.match.turn));
    assert.ok(lessonNow(game).says);
  }
  assert.equal(done, 0, "nobody learns golf by accident");
  assert.equal(lessonsOf("golf").length, 6);
  for (const { says, phone } of lessonsOf("golf")) assert.ok(says && phone);
});

/** The same somebody on the track: spends their breath in bursts, jumps in time, and hands over late along the chalk. */
function trackHands() {
  let burst = false;
  return ({ match }) => {
    const { me, state, race, tick, leg, next } = match;
    if (state === "ready") return { ...NOTHING, shoot: tick % 40 > 30 };
    if (state !== "run") return NOTHING;
    const left = race.to - me.d;
    const hurdle = nextHurdle(match, me);
    burst = me.b > (burst ? 0.65 : 0.95);
    const [front, gap] = ahead(match, me);
    return {
      x: 0, z: front && gap < 4 && front.v < 6 ? 1 : 0,
      fast: burst || left < 70,
      shoot: hurdle === null ? left < 1.8 : (hurdle - me.d) / Math.max(1, me.v) < HOP / 2,
      pass: handing(match, me) === "yes" && next[0].d > MARKS[leg[0]] + 2,
    };
  };
}
test("track is three races, everybody finishes, nobody ends level, and it waits until you're ready", () => {
  const heard = new Set();
  for (const seed of [4, 55, 666]) for (const level of ["gentle", "hard"]) {
    const game = createGame({ sport: "track", level, evening: "clear", random: seeded(seed) });
    const { match } = game;
    for (let i = 0; i < 1200; i += 1) play(game, NOTHING);
    assert.equal(match.state, "ready", "take as long as you like");
    const input = trackHands();
    const news = {};
    for (let i = 0; i < 60 * 600 && match.state !== "over"; i += 1) {
      const what = play(game, input(game));
      if (what) news[what] = (news[what] ?? 0) + 1;
      heard.add(trackMoment(game.heard));
      for (const { d, o, b } of match.runners) assert.ok(Number.isFinite(d + o) && b >= 0 && b <= 1);
    }
    assert.equal(match.state, "over");
    assert.deepEqual(news, { go: 3, race: 3, line: 2, over: 1 });
    assert.deepEqual(match.card.map(({ race }) => race.id), RACES.map(({ id }) => id));
    for (const { race, home, got } of match.card) {
      assert.equal(home.length, race.id === "relay" ? 2 : 4, "nobody's out");
      assert.equal(got[0] + got[1], race.id === "relay" ? 5 : 6);
    }
    assert.notEqual(match.score[0], match.score[1]);
    assert.equal(game.said, "That’s everybody home. I’ll leave the lamp on.");
  }
  for (const what of ["foot", "land", "breath", "ding", "baton", "set", "go", "tape"]) assert.ok(heard.has(what), what);
});

test("on the track your breath runs out and comes back, and A changes who you are only before a race", () => {
  const game = createGame({ sport: "track", level: "fair", evening: "clear", random: seeded(8) });
  const { match } = game;
  line(match, 1);
  const { who } = match.me;
  play(game, { ...NOTHING, pass: true });
  assert.notEqual(match.me.who, who);
  play(game, { ...NOTHING, shoot: true });
  for (let i = 0; i < 60 * 14; i += 1) play(game, { ...NOTHING, fast: true });
  assert.ok(match.me.spent || match.me.b < 0.3);
  const least = match.me.b;
  const mine = match.me;
  for (let i = 0; i < 60 * 8; i += 1) play(game, { ...NOTHING, pass: i % 8 < 4 });
  assert.equal(match.me, mine);
  assert.ok(mine.b > least + 0.2 && !mine.spent);
});

test("the track draws in every race, on every evening, wide and narrow, and so do the team pictures", () => {
  for (const [n, evening] of ["clear", "rain", "mist"].entries()) for (const width of [900, 800, 620, 450]) {
    const game = createGame({ sport: "track", level: "fair", evening, random: seeded(3) });
    const { match } = game;
    const scene = oval.createScene(evening);
    const p = new Light(width, oval.HIGH);
    const input = trackHands();
    line(match, n);
    let camera = null;
    for (let i = 0; i < 60 * 200 && match.at === n && match.state !== "over"; i += 1) {
      play(game, input(game));
      if (i % 90) continue;
      camera = oval.look(match, width, camera, { still: n === 2 });
      oval.drawTrack(p, match, camera, scene, { still: n === 2 });
      oval.drawBoard(p, match);
      assert.ok(p.level.every(Number.isFinite), `${match.race.name}, ${evening}`);
    }
    for (const kind of ["before", "after"]) for (const won of [0, 1]) {
      oval.drawPhoto(p, scene, kind, won, n);
      assert.ok(p.level.every(Number.isFinite));
    }
  }
});

test("on the track there's one thing to hear at a time, and your breath only once it's short", () => {
  assert.equal(trackMoment([]), null);
  assert.equal(trackMoment([{ what: "breath", left: 0.9 }]), null);
  assert.equal(trackMoment([{ what: "breath", left: 0.2 }, { what: "foot" }]), "breath");
  assert.equal(trackMoment([{ what: "home", first: false }]), null);
  assert.equal(trackMoment([{ what: "home", first: true }, { what: "ding" }]), "tape");
});

test("track practice has five lessons, and says why before one is set out again", () => {
  const game = createPractice("track");
  assert.equal(lessonsOf("track").length, 5);
  for (const { says, phone } of lessonsOf("track")) assert.ok(says && phone);
  // Catching Clement is only a matter of running harder.
  let done = false;
  for (let i = 0; i < 60 * 30 && game.match.lesson === 0; i += 1) {
    play(game, { ...NOTHING, fast: game.match.me.b > 0.2 });
    done ||= Boolean(lessonNow(game).praise);
  }
  assert.ok(done);
  assert.equal(game.match.lesson, 1);
  // Letting Ivo go, and the same lesson again.
  const before = game.match;
  let why = null;
  for (let i = 0; i < 60 * 40 && game.match === before; i += 1) {
    play(game, { ...NOTHING, fast: true });
    why = lessonNow(game).praise ?? why;
  }
  assert.equal(why, "They got away. Once more.");
  assert.equal(game.match.lesson, 1);
  assert.equal(lessonNow(game).praise, null);
});

test("everybody on the track is somebody with something about them", () => {
  assert.deepEqual(SQUADS.map((squad) => squad.length), [4, 4]);
  for (const { name, about } of SQUADS.flat()) assert.ok(name && about);
});

test("a match you leave is kept in each sport, and one that's finished, unstarted or practice isn't", () => {
  const game = createGame({ level: "fair", evening: "mist", random: seeded(5) });
  keepGame("soccer", game);
  assert.equal(keptGame("soccer"), null, "not begun");
  play(game, NOTHING);
  keepGame("soccer", game);
  const other = createGame({ sport: "basketball", level: "fair", evening: "mist", random: seeded(5) });
  play(other, NOTHING);
  keepGame("basketball", other);
  assert.equal(keptGame("soccer"), game);
  assert.equal(keptGame("basketball"), other);
  assert.equal(lastSport(), "basketball");
  SAVED_DATA["sports-ground"].forget();
  assert.equal(lastSport(), null, "a reset forgets them");
  game.match.state = "over";
  keepGame("soccer", game);
  assert.equal(keptGame("soccer"), null, "finished");
  keepGame("soccer", createPractice());
  assert.equal(keptGame("soccer"), null, "practice");
});

test("results are saved for each sport and level, and damage is put right", () => {
  let sports = parseSports(null);
  assert.deepEqual(sports.levels, { soccer: "gentle", basketball: "gentle", football: "gentle", golf: "gentle", track: "gentle", baseball: "gentle" });
  assert.equal(resultLine(sports, "soccer", "gentle"), "");
  sports = addMatch(addMatch(addMatch(sports, "soccer", "gentle", [2, 1]), "soccer", "gentle", [0, 0]), "soccer", "hard", [0, 3]);
  sports = setLevel(addMatch(sports, "basketball", "fair", [31, 28]), "basketball", "hard");
  assert.equal(resultLine(sports, "soccer", "gentle"), "Won 1, drawn 1.");
  assert.equal(resultLine(sports, "soccer", "hard"), "Lost 1.");
  assert.equal(resultLine(sports, "basketball", "fair"), "Won 1.");
  assert.deepEqual(sports.levels, { soccer: "gentle", basketball: "hard", football: "gentle", golf: "gentle", track: "gentle", baseball: "gentle" });
  assert.equal(matchesPlayed(sports), 4);
  assert.deepEqual(parseSports(sportsText(sports)), sports);
  // What soccer saved before there was basketball.
  const before = parseSports('{"version":1,"level":"hard","soccer":{"hard":{"won":2,"level":0,"lost":1}}}');
  assert.equal(before.levels.soccer, "hard");
  assert.equal(resultLine(before, "soccer", "hard"), "Won 2, lost 1.");
  for (const raw of ["", "{", "[]", "null", '{"version":1,"level":"toString","levels":{"basketball":7},"soccer":{"gentle":{"won":-3,"lost":"x"}}}', '{"version":9,"level":"hard"}']) assert.deepEqual(parseSports(raw), parseSports(null), raw);
  assert.deepEqual(SAVED_DATA["sports-ground"].keys, [SPORTS_GROUND_KEY, PENALTIES_KEY]);
});

test("the picture is the menu: all eight places are on the ground, in sight and big enough to press, wide and tall, and each has its own lamps", () => {
  const was = globalThis.document;
  // Letters are cut with a canvas, which there isn't one of here: these are solid blocks.
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {}, measureText: () => ({ width: 400 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(255) }) }) }) };
  try {
    for (const [w, h] of [[1440, 789], [844, 390], [390, 844], [320, 568]]) {
      const scale = scaleFor(w, h);
      const [W, H] = [Math.ceil(w / scale), Math.ceil(h / scale)];
      const plan = planFor(W, H);
      const foot = Math.round(88 / scale);
      const view = createView(plan, W, H, overlook(plan, W, H, foot), foot);
      const boxes = view.boxes();
      assert.deepEqual(Object.keys(boxes).sort(), [...PLACES].sort());
      assert.equal(PLACES.length, 8);
      for (const id of PLACES) {
        const [l, t, r, b] = boxes[id][0];
        assert.ok(l > -8 && r < W + 8 && t > 0 && b < H - foot + 8, `${id} is in sight at ${w} by ${h}`);
        assert.ok((r - l) * scale >= 44, `${id} is wide enough to press at ${w} by ${h}`);
      }
      const shots = [{}, ...PLACES.map((id) => ({ [id]: 1 }))].map((on) => {
        view.draw(on, 60);
        assert.ok(view.p.level.every(Number.isFinite));
        return view.p.level.slice();
      });
      for (const shot of shots.slice(1)) assert.notDeepEqual(shot, shots[0]);
      if (w === 390) for (const id of PLACES) {
        const down = createView(plan, 200, 260, beside(plan, id, 200, 260));
        down.draw({ [id]: 1 }, 60);
        assert.ok(down.p.level.every(Number.isFinite), `${id}, from halfway down the hill`);
      }
    }
  } finally {
    globalThis.document = was;
  }
});

test("everything there is to press is on the scoreboard, and Escape is always one step back", () => {
  const at = (file) => read(`src/components/sparetime/${file}.jsx`);
  for (const file of ["sportsground/Match", "sportsground/Clubhouse", "sportsground/KickYard", "penalties/ChapterList"]) {
    assert.match(at(file), /<Board/, file);
    assert.match(at(file), /useEscape\(/, file);
  }
  assert.match(at("sportsground/Ground"), /useEscape\(onLeave\)/);
  assert.match(at("sportsground/Match"), /<Squads /, "who's playing is still there to read");
  assert.match(at("sportsground/Board"), /isn’t letting Sparetime save/);
  assert.match(at("sportsground/Yard"), /data-sparetime-program-window/);
  assert.doesNotMatch(at("programs/SportsGroundProgram"), /ProgramWindow/);
});

test("the match draws on every evening, wide and narrow, with the time on the board", () => {
  for (const evening of EVENINGS) for (const width of [900, 800, 620, 450]) {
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

test("the court draws on every evening, wide and narrow, and at the start, the break and the end", () => {
  for (const evening of EVENINGS) for (const width of [900, 800, 620, 450]) {
    const { match } = createGame({ sport: "basketball", level: "fair", evening, random: seeded(3) });
    const p = new Light(width, court.HIGH);
    const scene = court.createScene(evening);
    for (const state of ["ready", "scored", "over"]) {
      Object.assign(match, { state, by: match.players[0], points: 2 });
      court.drawCourt(p, match, court.look(match, width), scene, { still: true });
      court.drawBoard(p, match);
      assert.ok(p.level.every(Number.isFinite));
    }
    for (const kind of ["before", "tea", "after"]) {
      court.drawPhoto(p, scene, kind, 1);
      assert.ok(p.level.every(Number.isFinite));
    }
  }
});

test("on the court, each hoop has its own net to hear", () => {
  const [ours, theirs] = [{ team: 0 }, { team: 1 }];
  assert.equal(courtMoment([]), null);
  assert.equal(courtMoment([{ what: "bounce" }, { what: "basket", who: ours }]), "chain");
  assert.equal(courtMoment([{ what: "basket", who: theirs }]), "string");
  assert.equal(courtMoment([{ what: "shot", who: ours }]), null, "it's quiet while a shot's in the air");
  assert.equal(courtMoment([{ what: "bounce" }, { what: "steal", who: ours }]), "steal");
});

test("each moment makes one sound, the most important", () => {
  const who = {};
  assert.equal(pitchMoment([]), null);
  assert.equal(pitchMoment([{ what: "kick" }, { what: "shot", who }]), "shot");
  assert.equal(pitchMoment([{ what: "shot", who }, { what: "goal", who }]), "goal");
  assert.equal(pitchMoment([{ what: "over", who }]), null, "over the bar isn't the end of the match");
  assert.equal(pitchMoment([{ what: "over", who: null }]), "end");
});

test("penalties keep what was done when they were an app of their own, and use the ground's keys", () => {
  const places = read("src/components/sparetime/penalties/Places.jsx");
  assert.match(places, /PENALTIES_KEY/);
  assert.equal(PENALTIES_KEY, "sparetime.lastkick.records");
  assert.match(read("src/components/sparetime/programs/SportsGroundProgram.jsx"), /<Places onLeave=/);
  const keys = read("src/components/sparetime/penalties/useKickKeys.js");
  for (const file of ["penalties/Match", "sportsground/Shootout"]) assert.match(read(`src/components/sparetime/${file}.jsx`), /useKickKeys\(/);
  assert.match(keys, /"Space", "KeyS"/);
  assert.match(keys, /"KeyP"/);
});

test("everything done in Last Kick is still there, in The Sports Ground", () => {
  const done = JSON.stringify({ version: 1, balls: { yard: 3, field: 2 }, scored: 0, missed: 0, extra: 4 });
  const work = savedWork((key) => (key === PENALTIES_KEY ? done : null));
  assert.deepEqual(work.map(({ program, line: said }) => [program.id, said]), [["sports-ground", "2 places finished in penalties"]]);
  assert.ok(SAVED_DATA["sports-ground"].keys.includes(PENALTIES_KEY), "backed up and reset with it");
  assert.equal(nextPlace(parseRecords(done)).name, "The pickup court");
  assert.equal(nextPlace(parseRecords(null)), null);
  assert.equal(cleanShare({ kind: "result", id: "last-kick", title: "Finished The back yard" }).id, "sports-ground", "an old pin still says where it came from");
});
