import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { currentPosition, inCheck, newGame, outcome, play } from "../src/lib/chess-logic.js";
import { airBed, cricketBed } from "../src/lib/game-beds.js";
import { ballSound, bellSound, bumpSound, chessMoment, chessSound, fightSound, highStreetSound, kickMoment, kickSound, knockSound, lampSound, letterSound, lineSound, mothAir, nightSound, pencilSound, wipeSound, wordSound } from "../src/lib/game-sounds.js";
import { planShot } from "../src/lib/penalties-engine.js";
import { findChapter } from "../src/lib/penalties-chapters.js";
import { createRun, press } from "../src/lib/mothlight-engine.js";
import { NO_INPUT, createMatch, step } from "../src/lib/roundhouse-engine.js";
import { ALL_SOUNDS, SOUND_KINDS, VOLUMES, parseSounds } from "../src/lib/sound-settings.js";
import { isHeard, keySound, openSound, setRadioOn, setSounds } from "../src/lib/system-sounds.js";

const heard = (moves) => {
  const game = moves.split(" ").filter(Boolean).reduce(play, newGame());
  return chessMoment(game.positions, { check: inCheck(currentPosition(game)), over: Boolean(outcome(game)) });
};
const HIGH_STREET = ["dice", "step", "clock", "coin", "pay", "open", "paint", "dab", "bus", "shut", "end", "gates", "clack", "door", "rattle", "flap"];
const QUIET = { took: false, castled: false, check: false, over: false };

test("Chess: each move is heard for what it is", () => {
  assert.equal(heard(""), null);
  assert.deepEqual(heard("e2e4"), QUIET);
  assert.deepEqual(heard("e2e4 d7d5 e4d5"), { ...QUIET, took: true });
  assert.deepEqual(heard("e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1"), { ...QUIET, castled: true });
  assert.deepEqual(heard("e2e4 a7a6 e4e5 d7d5 e5d6"), { ...QUIET, took: true }, "en passant is a capture, not castling");
  assert.deepEqual(heard("e2e4 f7f6 d1h5"), { ...QUIET, check: true });
  assert.deepEqual(heard("f2f3 e7e5 g2g4 d8h4"), { ...QUIET, check: true, over: true });
});

/** Just enough of a browser's audio to see which kinds sound, and how loud each goes out. */
function listen(run) {
  const outs = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(to) { this.value = to; } });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), start() {}, stop() {}, connect(to) { if (to === "speaker") outs.push(this); return to; } });
  globalThis.window = { AudioContext: class { constructor() { Object.assign(this, { currentTime: 0, sampleRate: 8000, destination: "speaker", createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }) }); } } };
  try {
    run(outs);
  } finally {
    delete globalThis.window;
    setRadioOn(false);
    setSounds({ on: true, ...ALL_SOUNDS });
  }
}

test("Settings: each kind of sound can be turned off by itself, and one switch covers them all", () => {
  listen((outs) => {
    setSounds({ on: false });
    openSound(); keySound(); knockSound(1);
    assert.equal(outs.length, 0);
    assert.ok(SOUND_KINDS.every(({ id }) => !isHeard(id)));
    setSounds({ on: true, games: false });
    knockSound(1);
    assert.equal(outs.length, 0, "games are off");
    openSound(); keySound();
    assert.equal(outs.length, 2, "Sparetime and apps are not");
    setSounds({ games: true, volume: "quiet" });
    knockSound(1);
    const [system, , games] = outs;
    assert.equal(outs.length, 3);
    assert.deepEqual([system.gain.value, games.gain.value], [VOLUMES.quiet.gain, VOLUMES.quiet.gain]);
    setRadioOn(true);
    assert.ok(games.gain.value < VOLUMES.quiet.gain && system.gain.value === VOLUMES.quiet.gain, "only games drop under Radio");
    setRadioOn(false);
    assert.equal(games.gain.value, VOLUMES.quiet.gain);
  });
});

test("Settings: sound choices survive, and damage turns nothing off", () => {
  const mine = { system: false, games: true, apps: false, alarms: true, volume: "full" };
  assert.deepEqual(parseSounds(JSON.stringify(mine)), mine);
  for (const raw of [null, "", "{", "7", "[]", '{"games":"no","volume":"toString"}', '{"volume":9}']) assert.deepEqual(parseSounds(raw), ALL_SOUNDS, raw);
});

test("no program shows a sound button of its own, and Falcon is silent", () => {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]));
  const found = walk("src/components").filter((file) => /Turn (Clock’s )?sound o/i.test(readFileSync(file, "utf8")));
  assert.deepEqual(found, []);
  assert.doesNotMatch(readFileSync("src/components/sparetime/programs/FalconProgram.jsx", "utf8"), /sound/i);
});

test("High Street: every sound the game asks for is one there is", () => {
  const made = new Set([...readFileSync("src/lib/game-sounds.js", "utf8").split("function highStreetSound")[1].split("\n}")[0].matchAll(/what === "(\w+)"/g)].map(([, what]) => what));
  assert.deepEqual([...made].sort(), HIGH_STREET.toSorted());
  const source = ["src/hooks/useHighStreet.js", "src/components/sparetime/highstreet/Dice.jsx", "src/components/sparetime/highstreet/Town.jsx", "src/lib/street-life.js"].map((file) => readFileSync(file, "utf8")).join("\n");
  for (const what of HIGH_STREET) assert.ok(source.includes(`"${what}"`), what);
});

test("sounds never get in the way where there is no audio", () => {
  chessSound({ took: true, castled: true, check: true, over: true });
  chessSound(null);
  pencilSound("X");
  pencilSound("O");
  lineSound();
  wipeSound();
  bellSound();
  knockSound(1);
  letterSound(true);
  wordSound(true);
  kickSound();
  ballSound({ post: true, net: true, stop: true, crowd: true });
  fightSound(["fight", "round", "hit", "block", "floor", "match"].map((type) => ({ type, damage: 9 })));
  bumpSound();
  lampSound(1, true);
  HIGH_STREET.forEach(highStreetSound);
  nightSound();
  for (const bed of [airBed({ pitch: 400 }), airBed({ pitch: 400, flutter: 12 }), cricketBed()]) {
    bed.set({ level: 1, pitch: 2 });
    bed.stop();
  }
});

test("penalties: the ball is heard meeting what it met", () => {
  const shot = (place, kick) => kickMoment(planShot(findChapter(place), { aim: 0, bend: 0, power: 0.6, clock: 0, ...kick }), place);
  const NOTHING = { post: false, net: false, stop: false, crowd: false };
  assert.deepEqual(shot("yard", {}), { ...NOTHING, net: true });
  assert.deepEqual(shot("yard", { power: 1 }), NOTHING, "over the bar");
  assert.deepEqual(shot("yard", { power: 0.1 }), NOTHING, "short");
  assert.deepEqual(shot("ground", { power: 0.45 }), { ...NOTHING, stop: true }, "into the wall");
  assert.deepEqual(kickMoment({ label: "Off the post", goal: false }, "snow"), { ...NOTHING, post: true });
  assert.deepEqual(kickMoment({ label: "In off the post", goal: true }, "snow"), { post: true, net: true, stop: false, crowd: true });
  assert.equal(kickMoment({ label: "Goal", goal: true }, "lights").crowd, false, "for a second there is no sound at all");
});

test("Roundhouse: a fighter knocked down is heard landing once", () => {
  const match = createMatch("odile", "ash");
  const events = [];
  match.fighters[1].x = match.fighters[0].x + 40;
  for (let i = 0; i < 240; i += 1) events.push(...step(match, [{ ...NO_INPUT, throw: i === 90 }, NO_INPUT]));
  assert.deepEqual(events.map(({ type }) => type), ["fight", "hit", "floor"]);
});

test("Mothlight: wings are heard in the air, and a breeze only inside it", () => {
  const run = createRun("breeze");
  assert.deepEqual([mothAir(run).wings.level, mothAir(run).breeze.level], [0, 0], "resting");
  press(run);
  const held = mothAir(run).wings.level;
  run.held = false;
  assert.ok(held > mothAir(run).wings.level && mothAir(run).wings.level > 0);
  const [up, down] = run.route.breezes;
  run.x = up.x + 1;
  const lifting = mothAir(run).breeze;
  run.x = down.x + 1;
  const pressing = mothAir(run).breeze;
  assert.ok(lifting.level > 0 && pressing.level > 0 && lifting.pitch > pressing.pitch);
  run.x = up.x + up.w + 2;
  assert.equal(mothAir(run).breeze.level, 0);
});
