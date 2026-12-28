import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DARK, GUNS, HARD, NIGHT, again, createMorning, createNight, held, lightAt, step } from "../src/lib/blackout-rules.js";
import { LEVELS, READY, SPEEDS, blackoutText, parseBlackout, withLights, withMorning } from "../src/lib/blackout-saved.js";
import { blackoutSound, quietBlackout } from "../src/lib/blackout-sound.js";
import { LAMPS, SWITCH } from "../src/lib/blackout-street.js";
import { HIGH, PLACES, WIDE, drawValley, placeAt } from "../src/lib/blackout-valley.js";
import { LESSONS, clockOf, gunsOf, nearOf, stoppedWords, taskOf } from "../src/lib/blackout-words.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const STILL = { mx: 0, my: 0, dyaw: 0, dpitch: 0, fire: 0, aim: false, run: 0, use: 0 };
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const run = (w, seconds, doing = {}, once = {}) => {
  const heard = [];
  for (let i = 0; i < seconds * 120; i += 1) {
    step(w, { ...STILL, ...doing, ...(i ? {} : once) }, 1 / 120);
    heard.push(...w.events.splice(0));
  }
  return heard;
};
const alone = (w) => {
  w.crew = [];
  return w;
};
const atSwitch = (w) => Object.assign(w, { x: SWITCH.x, z: SWITCH.z + 1.1, yaw: 0, pitch: 0 });

test("walking, jumping, changing guns and shooting", () => {
  const w = alone(createNight({ random: seeded(1) }));
  const from = w.z;
  run(w, 1, { my: 1 });
  assert.ok(w.z < from - 3, "forwards is up the street");
  assert.ok(run(w, 1.5, {}, { jump: true }).some(({ type }) => type === "land"));
  const { kind } = held(w);
  run(w, 1, {}, { swap: true });
  assert.notEqual(held(w).kind, kind);
  const { ammo } = held(w);
  assert.ok(run(w, 0.5, {}, { tap: true }).some(({ type }) => type === "shot"));
  assert.equal(held(w).ammo, ammo - 1);
  run(w, 3, {}, { reload: true });
  assert.equal(held(w).ammo, GUNS[held(w).kind].mag);
});

test("the same night twice is the same, and nothing in it goes wrong", () => {
  const play = () => {
    const w = createNight({ random: seeded(7), hard: "hard" });
    for (let i = 0; i < 40; i += 1) {
      run(w, 0.5, { my: i % 3 ? 1 : 0, dyaw: Math.sin(i) / 200, fire: i % 4 === 0 });
      assert.ok([w.x, w.y, w.z, w.yaw, w.hp, ...w.crew.flatMap((e) => [e.x, e.z])].every(Number.isFinite));
    }
    return [w.x, w.z, w.hp, w.state, w.fired];
  };
  assert.deepEqual(play(), play());
});

test("a lamp makes you easy to see, until it's shot out", () => {
  const w = alone(createNight({ random: seeded(3) }));
  const [lamp] = LAMPS;
  const at = [lamp.x, 1.2, lamp.z + 1];
  const lit = lightAt(w, ...at);
  w.lamps[0].on = false;
  assert.ok(lightAt(w, ...at) < lit * 0.5);
});

test("The Night: holding the switch puts the power back, and being knocked down doesn't start it over", () => {
  const w = atSwitch(alone(createNight({ random: seeded(4) })));
  run(w, 0.1);
  assert.equal(nearOf(w, false), "Hold E to throw the switch");
  assert.equal(nearOf(w, true), "Hold Use to throw the switch");
  assert.ok(run(w, 4, { use: 1 }).some(({ type }) => type === "power"));
  assert.equal(w.state, "done");
  assert.equal(taskOf(w), "");

  const down = createNight({ random: seeded(5) });
  down.crew[0].dead = true;
  Object.assign(down, { hp: 0, state: "down" });
  again(down);
  assert.deepEqual([down.state, down.hp, down.crew[0].dead], ["play", 100, true]);
});

test("Until Morning: with nobody at the switch it's lost, and left alone it's six in the end", () => {
  const w = createMorning({ random: seeded(6) });
  assert.equal(clockOf(w), "12:00");
  for (let i = 0; i < NIGHT + DARK && w.state !== "lost"; i += 1) run(w, 1);
  assert.equal(w.state, "lost");
  assert.match(stoppedWords(w, "lost").text, /^They held the switch at \d+:\d\d, /);

  const quiet = createMorning({ random: seeded(6) });
  for (let i = 0; i < NIGHT + 5 && quiet.state === "play"; i += 1) {
    alone(quiet);
    run(quiet, 1);
  }
  assert.equal(quiet.state, "done");
  assert.equal(stoppedWords(quiet, "done").text, "The lights never went out.");
});

test("what's saved survives, and damage never does harm", () => {
  const fresh = { hard: "fair", speed: 1, lit: [], mornings: 0 };
  for (const raw of [null, "", "{", "7", "null", "[]", '{"version":2,"mornings":9}', '{"version":1,"hard":"toString","speed":"x","lit":"street","mornings":-1}', '{"version":1,"lit":["mast","nowhere"],"mornings":1.5}']) assert.deepEqual(parseBlackout(raw), fresh, raw);
  const mine = withMorning(withLights({ ...fresh, hard: "hard", speed: 1.5 }, "street"));
  assert.deepEqual(parseBlackout(blackoutText(mine)), { hard: "hard", speed: 1.5, lit: ["street"], mornings: 1 });
  assert.deepEqual(withLights(mine, "street").lit, ["street"]);
  assert.equal(parseBlackout('{"version":1,"speed":99}').speed, SPEEDS.most);
  assert.deepEqual(SAVED_DATA.blackout.keys, ["sparetime.blackout"]);
});

test("the places and how hard it is are the same everywhere", () => {
  assert.deepEqual(PLACES.filter((place) => place.ready).map((place) => place.id), READY);
  assert.deepEqual(LEVELS.map(([id]) => id), Object.keys(HARD));
  assert.equal(PLACES.length, 6);
  for (const { id, at } of PLACES) assert.equal(placeAt(at[0], at[1])?.id, id);
});

test("the valley draws inside its picture, in greys", () => {
  const tones = new Set();
  const pen = { set fillStyle(tone) { tones.add(tone); }, fillRect(...box) { assert.ok(box.every(Number.isFinite)); } };
  drawValley(pen, { lit: new Set(READY), at: "mast", time: 3, calm: true });
  assert.ok(tones.size > 10);
  for (const tone of tones) assert.match(tone, /^rgb\((\d+),\1,\1\)$/);
  assert.ok(WIDE / HIGH > 1.7);
});

test("what's written says how to do it with keys and with thumbs", () => {
  const w = alone(createNight({ random: seeded(8) }));
  for (const { keys, thumbs, done } of LESSONS) {
    assert.ok(keys && thumbs);
    assert.equal(Boolean(done(w, new Set())), false);
  }
  const { name, ammo, mag, other } = gunsOf(w);
  assert.ok(name && ammo === mag && other.includes(","));
});

test("the game isn't fetched with the rest of Sparetime, and has no sound button", () => {
  for (const file of ["saved-data", "saved-work", "blackout-saved"]) assert.doesNotMatch(readFileSync(`src/lib/${file}.js`, "utf8"), /from ".\/blackout-(rules|view|valley)/);
  for (const file of ["blackout/Night.jsx", "blackout/Front.jsx", "programs/BlackoutProgram.jsx"]) {
    const source = readFileSync(`src/components/sparetime/${file}`, "utf8");
    assert.doesNotMatch(source, /from "(three|@\/lib\/blackout-view)"/);
    assert.doesNotMatch(source, /sound (on|off)/i);
  }
});

test("sounds never get in the way where there is no audio", () => {
  const w = createNight();
  for (const type of ["shot", "theirs", "hit", "down", "power", "cut", "dawn", "nothing"]) blackoutSound({ type, gun: "rifle", e: w.crew[0] }, w);
  quietBlackout();
});
