import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import {
  CAUSES, CUTS, DIAL, ENDING, FILTERS, MOST, PAPERS, PEOPLE, ROOMS, SIGNALS, SOLVED, STEPS, TIMES, UNTOUCHED,
  cluesAt, evidence, heardAt, judgeClean, judgeCut, judgeReport, judgeRoom, judgeTime, judgeTune, mixClean, mixTune,
} from "../src/lib/signal-case.js";
import { Light } from "../src/lib/night-drive-light.js";
import { EMPTY_LOG, logText, parseLog, withDone } from "../src/lib/signal-log.js";
import { drawSignalRoom, planCards, planClock, planFilters, planReport, planSignal, planTuning } from "../src/lib/signal-room.js";
import { SOUNDS, drawBuilding, drawFace, planBuilding } from "../src/lib/signal-things.js";
import { TAPES, startTape } from "../src/lib/signal-tapes.js";
import { getProgramAvailability, hasOpenAccess } from "../src/lib/availability.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/** Just enough of an audio context to set a tape out and note when each sound begins. */
function fakeContext() {
  const times = [];
  const param = () => new Proxy({ value: 0 }, { get: (target, key) => (key in target ? target[key] : (...args) => { args.forEach((value) => assert.ok(Number.isFinite(value), String(key))); }) });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), pan: param(), connect: (to) => to, start: (at = 0) => { assert.ok(at >= 0); times.push(at); }, stop: () => {} });
  const buffer = (channels, length) => { const data = Array.from({ length: channels }, () => new Float32Array(length)); return { getChannelData: (n) => data[n] }; };
  const make = Object.fromEntries(["Gain", "Oscillator", "BufferSource", "BiquadFilter", "StereoPanner", "Convolver"].map((name) => [`create${name}`, node]));
  return { ctx: { ...make, sampleRate: 200, currentTime: 0, createBuffer: buffer }, times };
}

test("signal room: open to everyone, whole, with nothing kept behind an account", () => {
  assert.equal(hasOpenAccess("signal-room"), true);
  assert.equal(getProgramAvailability("signal-room").opensUninstalled, true);
  const folder = "src/components/sparetime/signalroom/";
  const source = [...readdirSync(new URL(`../${folder}`, import.meta.url)).map((name) => folder + name), "src/components/sparetime/programs/SignalRoomProgram.jsx", "src/hooks/useSignalDesk.js"].map(read).join("\n");
  assert.ok(!/useAuth|useProgramAccess|canOpen|createServerFn|Date\.now|score/i.test(source));
  assert.ok(!existsSync(new URL("../src/lib/investigation.server.js", import.meta.url)));
});

test("signal room: only the clean quiet on the dial is the signal, and every place on it says something", () => {
  const right = Array.from({ length: DIAL + 1 }, (_, place) => place).filter((place) => judgeTune(place).right);
  assert.ok(right.length >= 4 && right.length <= 9);
  assert.ok(right.includes(SIGNALS.find(({ id }) => id === "quiet").at));
  for (let place = 0; place <= DIAL; place++) {
    const mix = mixTune(place);
    assert.ok(Object.values(mix).every((level) => level >= 0 && level <= 1));
    assert.ok(heardAt(place).length > 5);
    if (!judgeTune(place).right) assert.ok(judgeTune(place).text.length > 20);
  }
  assert.equal(mixTune(74).static, 0);
});

test("signal room: taking out nothing or everything never clears the tape", () => {
  const all = (value) => Object.fromEntries(FILTERS.map(({ id }) => [id, value]));
  assert.equal(judgeClean(UNTOUCHED).right, false);
  assert.equal(judgeClean(all(MOST)).right, false);
  const middle = Object.fromEntries(FILTERS.map(({ id, low, high }) => [id, (low + high) / 2]));
  assert.equal(judgeClean(middle).right, true);
  assert.deepEqual(mixClean(middle), { hum: 0, low: 1, hiss: 0, high: 1, voices: 0, piano: 1 });
  assert.deepEqual(Object.values(mixClean(all(MOST))).filter((level) => level !== 0), []);
  for (const { id, low, high } of FILTERS) {
    assert.match(judgeClean({ ...middle, [id]: low - 1 }).text, /still/);
    assert.match(judgeClean({ ...middle, [id]: high + 1 }).text, /taken out/);
  }
});

test("signal room: each question has one right answer, and every wrong one says why", () => {
  for (const [options, judge] of [[ROOMS, judgeRoom], [CUTS, judgeCut], [TIMES, judgeTime]]) {
    const verdicts = options.map(({ id }) => judge(id));
    assert.equal(verdicts.filter(({ right }) => right).length, 1);
    verdicts.filter(({ right }) => !right).forEach(({ text }) => assert.ok(text.length > 20));
  }
});

test("signal room: a report needs what, who and a pair that proves it, and names the part that doesn't fit", () => {
  const ids = evidence().map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  const accepted = [];
  for (const { id: cause } of CAUSES) for (const { id: person } of PEOPLE) for (const a of ids) for (const b of ids) {
    const verdict = judgeReport({ cause, person, proof: [a, b] });
    if (verdict.right) accepted.push([cause, person, ...[a, b].sort()].join());
    else assert.ok(verdict.text.length > 20 && !verdict.text.includes("undefined"));
  }
  assert.deepEqual([...new Set(accepted)].sort(), ["cord,operator,card,clicks", "cord,operator,clicks,room"]);
});

test("signal room: the papers and the tape agree about the time", () => {
  const paper = (id) => PAPERS.find((one) => one.id === id).rows.flat().join(" ");
  assert.match(paper("card"), /Four minutes fast/);
  assert.match(paper("card"), /Only the operator/);
  assert.match(paper("calls"), /11:58/); // a call before the log admits anything
  assert.match(paper("log"), /12:00 Sound lost/);
  assert.match(paper("sheet"), /Studio B empty and locked/);
  assert.ok(ENDING.entry.some(([time]) => time === "11:56"));
});

test("signal room: clues arrive one step at a time, and every step has a hint", () => {
  assert.equal(cluesAt(0).length, 0);
  assert.deepEqual(cluesAt(SOLVED).map(({ id }) => id), ["quiet", "piano", "room", "clicks", "time"]);
  STEPS.forEach((step) => assert.ok(step.task && step.hints.length > 0, step.id));
});

test("signal room: every tape plays inside its length, and is described for anyone who can't hear it", () => {
  const described = new Set([...ROOMS.map(({ id }) => id), "tune"]);
  ROOMS.forEach(({ id, heard }) => assert.ok(TAPES[id] && heard));
  for (const [id, tape] of Object.entries(TAPES)) {
    assert.ok(tape.words || described.has(id), id);
    const { ctx, times } = fakeContext();
    const run = startTape(ctx, {}, id, 1);
    for (let until = 2; until < tape.length + 3; until += 0.5) run.pump(until, until - 2);
    assert.ok(times.length > 0 && (tape.loop || times.every((at) => at <= 1 + tape.length)), id);
    run.setMix({ hum: 0 }, 2);
    run.end(5);
  }
});

test("signal room: the saved case survives damage, never goes backwards, and leaves the old broadcast behind", () => {
  assert.deepEqual(parseLog(logText({ step: 3, words: true })), { step: 3, words: true });
  for (const raw of [null, "", "{", "[]", "7", '{"version":2,"step":99}', '{"version":2,"step":"3"}', '{"version":1,"at":300,"lines":["one-1"]}']) assert.deepEqual(parseLog(raw), EMPTY_LOG);
  assert.equal(withDone({ step: 1, words: false }, 1).step, 2);
  const ahead = { step: 5, words: false };
  assert.equal(withDone(ahead, 1), ahead);
  assert.equal(withDone({ step: SOLVED - 1, words: false }, SOLVED - 1).step, SOLVED);
});

const SIZES = [[320, 568], [360, 640], [375, 667], [391, 806], [414, 896], [667, 375], [768, 1024], [844, 390], [932, 430], [940, 600], [1024, 700], [1280, 720], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const named = (word, list) => Object.fromEntries(list.map((box, i) => [`${word} ${i + 1}`, box]));
function clear(name, parts) { for (const [part, box] of Object.entries(parts)) for (const [other, its] of Object.entries(parts)) if (other !== part) assert.ok(apart(box, its), `${name}: ${part} is over ${other}`); }
const press = (name, scale, parts, least = 40) => { for (const [part, box] of Object.entries(parts)) assert.ok(Math.min(box.w, box.h) * scale >= least, `${name}: ${part} is too small to press ${JSON.stringify(box)}`); };

test("signal room: the machine, the work, the keys and the papers each have their own place at every size", () => {
  for (const [w, h] of SIZES) {
    const plan = planSignal(w, h), name = `${w}×${h}`, keys = { play: plan.play, ...named("key", plan.keys), ...named("tab", plan.tabs) }, parts = { ...keys, strip: plan.strip, inside: plan.inside, sheet: plan.sheet };
    for (const [part, box] of Object.entries(parts)) assert.ok(within(box, { x: 0, y: 34, w: plan.w, h: plan.h - 34 }), `${name}: ${part} is off the edge ${JSON.stringify(box)}`);
    assert.ok(within(plan.says, plan.sheet), `${name}: the words leave the paper`); clear(name, parts); press(name, plan.scale, keys);
  }
});

test("signal room: whatever is being worked with fits in the front of the desk, and can be pressed", () => {
  for (const [w, h] of SIZES) {
    const { inside, scale } = planSignal(w, h), tuning = planTuning(inside), clock = planClock(inside), report = [CAUSES, PEOPLE, evidence()].map(({ length }) => planReport(inside, length));
    const benches = {
      dial: { knob: tuning.knob, ...named("key", tuning.keys) }, filters: named("knob", planFilters(inside).map(({ knob }) => knob)), cards: named("card", planCards(inside)), clock: { face: clock.face, ...named("time", clock.keys) },
      ...Object.fromEntries(report.map(({ asks, answers }, i) => [`report ${i + 1}`, { ...named("question", asks), ...named("answer", answers) }])),
    };
    for (const [bench, parts] of Object.entries(benches)) {
      const name = `${bench} at ${w}×${h}`; clear(name, parts); press(name, scale, parts, bench.startsWith("report") ? 24 : 40);
      for (const [part, box] of Object.entries(parts)) assert.ok(within(box, inside), `${name}: ${part} leaves the desk ${JSON.stringify(box)}`);
    }
  }
});

test("signal room: the room is drawn at every shape, and its reels turn only while a tape runs and motion is welcome", () => {
  for (const [w, h] of [[391, 806], [844, 390], [1280, 800]]) {
    const plan = planSignal(w, h), reel = plan.reels[0], shot = (room, options) => { const target = new Uint32Array(room.width * room.height); room.frame(target, 0, options); return Array.from({ length: reel.r }, (_, i) => target[(reel.y + (i >> 1)) * room.width + reel.x + i]).join(); };
    const still = drawSignalRoom(plan); assert.equal(shot(still), shot(still));
    const running = drawSignalRoom(plan, { on: true, live: () => 0.5 }); assert.equal(shot(running, { still: true }), shot(running, { still: true }));
    assert.ok(new Set(Array.from({ length: 6 }, () => shot(running))).size > 1);
  }
});

test("signal room: a chosen room is lit, the clock shows its time, and every cut has its own picture", () => {
  const inked = (w, h, draw) => { const p = new Light(w, h); p.level.fill(-1); draw(p); return Array.from(p.level).join(); }, plan = planBuilding(180, 90);
  assert.equal(new Set([-1, 0, 1, 2, 3].map((chosen) => inked(180, 90, (p) => drawBuilding(p, plan, { chosen, still: true })))).size, 5);
  assert.equal(new Set([716, 720, 731].map((minutes) => inked(60, 60, (p) => drawFace(p, 60, minutes)))).size, 3);
  CUTS.forEach(({ id }) => assert.ok(SOUNDS[id], id));
});
