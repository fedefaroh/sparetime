import test from "node:test";
import assert from "node:assert/strict";

const KEY = "sparetime.roundhouse";
const SHORT = { rounds: 2, work: 30, rest: 15, sound: true };

// A fresh copy of the timer with its own saved settings, a sound log and a mock clock.
let seq = 0;
async function timer(t, saved = SHORT) {
  t.mock.timers.enable({ apis: ["Date", "setInterval"] });
  const data = new Map(saved ? [[KEY, JSON.stringify(saved)]] : []);
  globalThis.window = { localStorage: { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) } };
  const mod = await import(`../src/lib/roundhouse-store.js?copy=${seq++}`);
  mod.loadRoundhouse();
  const at = () => {
    const { status, now } = mod.roundhouseState();
    return [status, now?.phase, now?.round, now?.seconds];
  };
  return { mod, data, at, wait: (seconds) => t.mock.timers.tick(seconds * 1000) };
}

test("Roundhouse: each moment of a session", async (t) => {
  const { mod } = await timer(t);
  const at = (seconds) => Object.values(mod.sessionAt(SHORT, seconds * 1000)).join(" ");
  assert.deepEqual([0, 0.5, 29.5, 30, 44.9, 45, 74.9, 75, 999].map(at), [
    "round 1 30", "round 1 30", "round 1 1", "rest 1 15", "rest 1 1", "round 2 30", "round 2 1", "done 2 0", "done 2 0",
  ]);
  assert.equal(mod.totalSeconds(SHORT), 75, "no rest after the last round");
  assert.equal(mod.sessionAt({ ...SHORT, rest: 0 }, 30000).round, 2, "no rest at all");
  assert.deepEqual([0, 65, 600].map(mod.clockText), ["0:00", "1:05", "10:00"]);
});

test("Roundhouse: a session runs through to the end by itself", async (t) => {
  const { mod, at, wait } = await timer(t);
  mod.start();
  assert.deepEqual(at(), ["running", "round", 1, 30]);
  wait(31);
  assert.deepEqual(at(), ["running", "rest", 1, 14]);
  wait(15);
  assert.deepEqual(at(), ["running", "round", 2, 29]);
  wait(60);
  assert.deepEqual(at(), ["done", "done", 2, 0]);
});

test("Roundhouse: a pause takes no time from the round; reset goes back to the settings", async (t) => {
  const { mod, at, wait } = await timer(t);
  mod.start();
  wait(10);
  mod.pause();
  wait(300);
  assert.deepEqual(at(), ["paused", "round", 1, 20]);
  mod.resume();
  wait(5);
  assert.deepEqual(at(), ["running", "round", 1, 15]);
  mod.reset();
  wait(60);
  assert.equal(mod.roundhouseState().status, "idle");
});

test("Roundhouse: settings step within limits, save, and hold still during a session", async (t) => {
  const { mod, data } = await timer(t);
  mod.adjust("rounds", 1);
  mod.adjust("rest", -1);
  mod.adjust("rest", -1);
  assert.deepEqual(JSON.parse(data.get(KEY)), { ...SHORT, rounds: 3, rest: 0 });
  mod.start();
  mod.adjust("work", 1);
  assert.equal(mod.roundhouseState().settings.work, 30);
  mod.setSound(false);
  assert.equal(JSON.parse(data.get(KEY)).sound, false);
});

test("Roundhouse: damaged settings fall back one by one", async (t) => {
  const { mod } = await timer(t, null);
  const start = { sound: true, rounds: 3, work: 180, rest: 60 };
  for (const raw of [null, "", "{bad", "null", "[]", '{"rounds":0,"work":7,"rest":"60"}']) assert.deepEqual(mod.parseSettings(raw), start, String(raw));
  assert.deepEqual(mod.parseSettings('{"rounds":5,"work":9999,"sound":false}'), { ...start, rounds: 5, sound: false });
});
