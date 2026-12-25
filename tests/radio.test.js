import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { SETTINGS_KEYS } from "../src/lib/backup.js";
import { drawRadio } from "../src/lib/radio-draw.js";
import { LEVELS, startStation } from "../src/lib/radio-sounds.js";
import { DIAL_END, DIAL_GAP, RADIO_KEY, START, STATIONS, parseRadio, radioText, readDial } from "../src/lib/radio-stations.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ids = STATIONS.map((station) => station.id);

/** Just enough of an audio context to set a station out and count what it asks for. */
function fakeContext() {
  const times = [];
  const param = () => new Proxy({ value: 0 }, { get: (target, key) => (key in target ? target[key] : (...args) => { args.forEach((value) => assert.ok(Number.isFinite(value), String(key))); }) });
  const node = () => ({
    gain: param(), frequency: param(), Q: param(), pan: param(),
    connect: (to) => to,
    start: (at = 0) => { assert.ok(at >= 0); times.push(at); },
    stop: () => {},
  });
  const buffer = (channels, length) => { const data = Array.from({ length: channels }, () => new Float32Array(length)); return { getChannelData: (n) => data[n] }; };
  const make = Object.fromEntries(["Gain", "Oscillator", "BufferSource", "BiquadFilter", "StereoPanner", "Convolver"].map((name) => [`create${name}`, node]));
  return { ctx: { ...make, sampleRate: 200, currentTime: 0, createBuffer: buffer }, times };
}

test("radio: ten stations, each with its own sound, level, picture and words", () => {
  assert.equal(new Set(ids).size, 10);
  assert.deepEqual(ids.slice(0, 3), ["rain-window", "late-sun", "after-hours"]);
  assert.deepEqual(Object.keys(LEVELS).sort(), [...ids].sort());
  const ctx = { fillRect() {} };
  const palette = { ink: "#1", soft: "#2", faint: "#3", paper: "#4", surface: "#5" };
  for (const { id, name, about, use } of STATIONS) {
    assert.ok(name && about && use, id);
    drawRadio(ctx, palette, { station: id, on: true, between: true, position: 0.5, level: 0.5, moment: "x" }, 30);
  }
});

test("radio: every station plays for ten minutes with valid times, and only quiet Even Air has no moments", () => {
  for (const id of ids) {
    const { ctx, times } = fakeContext();
    const station = startStation(ctx, {}, id, 0);
    const moments = [];
    for (let until = 4; until <= 600; until += 4) moments.push(...station.pump(until, until - 4));
    assert.ok(times.length > 0, id);
    assert.equal(moments.length > 0, id !== "even-air", id);
    for (const { at, line } of moments) assert.ok(at >= 5 && line.length > 3, `${id}: ${line}`);
    station.end(600);
  }
});

test("radio: a page that slept carries on from now instead of playing everything it missed", () => {
  const { ctx, times } = fakeContext();
  const station = startStation(ctx, {}, "hearth", 0);
  station.pump(4, 0);
  const before = times.length;
  station.pump(604, 600);
  assert.ok(times.length - before < 400);
  assert.ok(times.slice(before).every((at) => at >= 600));
});

test("radio: the dial comes in clearly at a station and is static between", () => {
  ids.forEach((_, index) => assert.deepEqual(readDial(index * DIAL_GAP), { index, clear: true }));
  assert.equal(readDial(5).clear, false);
  assert.deepEqual(readDial(8), { index: 1, clear: true });
  assert.equal(readDial(-20).index, 0);
  assert.equal(readDial(DIAL_END + 50).index, 9);
});

test("radio: remembers the station and volume, ignores damage, and goes into a backup as a setting", () => {
  assert.deepEqual(parseRadio(radioText({ station: "hearth", volume: 0.35 })), { station: "hearth", volume: 0.35 });
  for (const raw of [null, "", "{", "[]", "null", '{"station":"gone","volume":"loud"}']) assert.deepEqual(parseRadio(raw), START);
  assert.equal(parseRadio('{"volume":9}').volume, 1);
  assert.ok(SETTINGS_KEYS.includes(RADIO_KEY));
});

test("radio: the placeholder tracks are gone, and it stays on the one playback coordinator", () => {
  for (const name of ["rain-window", "late-sun", "after-hours"]) assert.ok(!existsSync(new URL(`../public/test-media/audio/${name}.wav`, import.meta.url)));
  const playback = read("src/lib/playback.js");
  assert.match(playback, /if \(playing\) stopped\(null\);/);
  assert.match(playback, /holds\.size > 0 \|\| !resumeOnRelease/);
});
