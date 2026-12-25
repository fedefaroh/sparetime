import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import {
  CAUSES, CUTS, DIAL, ENDING, FILTERS, MOST, PAPERS, PEOPLE, ROOMS, SIGNALS, SOLVED, STEPS, TIMES, UNTOUCHED,
  cluesAt, evidence, heardAt, judgeClean, judgeCut, judgeReport, judgeRoom, judgeTime, judgeTune, mixClean, mixTune,
} from "../src/lib/signal-case.js";
import { CANVAS, drawDesk } from "../src/lib/signal-draw.js";
import { EMPTY_LOG, logText, parseLog, withDone } from "../src/lib/signal-log.js";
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

test("signal room: the desk draws inside its picture in the fixed artwork palette", () => {
  const palette = { ink: "#1", soft: "#2", faint: "#3", paper: "#4", surface: "#5" };
  const colors = new Set();
  const ctx = {
    fillRect: (x, y, w, h) => {
      assert.ok([x, y, w, h].every(Number.isInteger));
      assert.ok(x >= 0 && y >= 0 && x + w <= CANVAS.width && y + h <= CANVAS.height, `${x},${y},${w},${h}`);
      colors.add(ctx.fillStyle);
    },
  };
  for (const on of [true, false]) for (let frame = 0; frame < 40; frame += 3) {
    drawDesk(ctx, palette, { channel: 3, speaker: on, headphones: !on, playing: true, piano: on, cords: on, turned: on, night: on, entries: 5, minutes: 720, level: frame / 40 }, frame);
  }
  assert.deepEqual([...colors].sort(), Object.values(palette));
});
