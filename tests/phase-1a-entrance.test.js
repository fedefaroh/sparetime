import test from "node:test";
import { setImmediate } from "node:timers";
import assert from "node:assert/strict";
import { BLUR_MS, BUFFER_MS, GLITCH_MS, STEP_MS, createEntranceTransition } from "../src/lib/entrance-transition.js";

const flush = () => new Promise((resolve) => setImmediate(resolve));

// A fake clock: timers run in time order; promises settle between them.
function clock() {
  let now = 0;
  let id = 0;
  let timers = [];
  return {
    get now() {
      return now;
    },
    pending: () => timers.length,
    schedule: (fn, ms) => {
      timers.push({ id: ++id, at: now + ms, fn });
      return id;
    },
    cancelTimer: (cancelled) => {
      timers = timers.filter((timer) => timer.id !== cancelled);
    },
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        await flush();
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        const next = timers[0];
        if (!next || next.at > end) break;
        timers.shift();
        now = next.at;
        next.fn();
      }
      now = end;
    },
  };
}

function setup({ reduceMotion = false, preload = () => Promise.resolve() } = {}) {
  const c = clock();
  const log = [];
  let preloads = 0;
  const transition = createEntranceTransition({
    reduceMotion,
    preload: () => {
      preloads += 1;
      return preload();
    },
    onPhase: (phase) => log.push([phase, c.now]),
    onStep: (head) => log.push(["step", c.now, head]),
    onEnter: () => log.push(["enter", c.now]),
    schedule: c.schedule,
    cancelTimer: c.cancelTimer,
  });
  return { c, log, transition, enters: () => log.filter(([kind]) => kind === "enter"), preloads: () => preloads };
}

const run = (from, count) => Array.from({ length: count }, (_, i) => from + STEP_MS * (i + 1));
const STEP_TIMES = [...run(400, 8), ...run(1500, 5), ...run(2500, 10)];

test("1A entrance: blur, then the buffering pattern, then one entry at 3400 ms", async () => {
  assert.equal(BLUR_MS, 400);
  assert.equal(STEP_MS, 90);
  assert.equal(BUFFER_MS, 3000);
  assert.equal(GLITCH_MS, 150);
  const { c, log, transition, preloads } = setup();
  transition.start();
  await c.advance(5000);
  assert.deepEqual(log[0], ["blur", 0]);
  assert.deepEqual(log[1], ["buffer", 400]);
  const steps = log.filter(([kind]) => kind === "step");
  assert.deepEqual(steps.map(([, at]) => at), STEP_TIMES);
  assert.deepEqual(steps.slice(0, 9).map(([, , head]) => head), [1, 2, 3, 4, 5, 6, 7, 0, 1], "one dot per step");
  assert.deepEqual(log.at(-1), ["enter", 3400]);
  assert.equal(preloads(), 1, "the desktop preloads from the press");
  assert.equal(c.pending(), 0);
});

test("1A entrance: repeated presses give one sequence and one entry", async () => {
  const { c, transition, enters, preloads } = setup();
  transition.start();
  transition.start();
  await c.advance(1000);
  transition.start();
  await c.advance(5000);
  assert.equal(enters().length, 1);
  assert.equal(preloads(), 1);
});

test("1A entrance: reduced motion enters immediately with no blur, ring or preload wait", async () => {
  const { c, log, transition, preloads } = setup({ reduceMotion: true });
  transition.start();
  assert.deepEqual(log, [["enter", 0]]);
  assert.equal(c.pending(), 0);
  assert.equal(preloads(), 0);
});

test("1A entrance: cancel never enters", async () => {
  const mid = setup();
  mid.transition.start();
  await mid.c.advance(1000);
  mid.transition.cancel();
  await mid.c.advance(10000);
  assert.equal(mid.enters().length, 0);
  assert.equal(mid.c.pending(), 0);

  const early = setup();
  early.transition.cancel();
  early.transition.start();
  await early.c.advance(10000);
  assert.equal(early.enters().length, 0);
});

test("1A entrance: a slow preload repeats the ring pattern until it is ready", async () => {
  let ready;
  const { c, log, transition, enters } = setup({ preload: () => new Promise((resolve) => (ready = resolve)) });
  transition.start();
  await c.advance(5000);
  assert.equal(enters().length, 0, "not ready at 3400 ms: keep buffering");
  assert.ok(log.some(([kind, at]) => kind === "step" && at === 3400 + STEP_MS), "the pattern starts again");
  ready();
  await c.advance(5000);
  assert.deepEqual(enters(), [["enter", 3400 + BUFFER_MS]], "enters at the end of the pattern it was ready in");
});

test("1A entrance: a failed preload still enters", async () => {
  for (const preload of [() => Promise.reject(new Error("offline")), () => {
    throw new Error("sync");
  }]) {
    const { c, transition, enters } = setup({ preload });
    transition.start();
    await c.advance(5000);
    assert.deepEqual(enters(), [["enter", 3400]]);
  }
});