import test from "node:test";
import { setImmediate } from "node:timers";
import assert from "node:assert/strict";
import { PANES, PANE_START_MS, SLOW_MS, STEP_MS, createEntranceTransition, paneTimes } from "../src/lib/entrance-transition.js";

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

test("entrance: with the desktop ready, it enters at once, and the lamp never blinks", async () => {
  const { c, log, transition, preloads } = setup();
  transition.start();
  await c.advance(5000);
  assert.deepEqual(log, [["waking", 0], ["enter", 0]]);
  assert.equal(preloads(), 1, "the desktop preloads from the press");
  assert.equal(c.pending(), 0);
});

test("entrance: the four panes clear in order, and faster for someone returning", () => {
  const first = paneTimes(false);
  const again = paneTimes(true);
  assert.equal(first.length, PANES);
  assert.equal(first[0], PANE_START_MS);
  assert.ok(first.at(-1) < 1000 && again.at(-1) < 400, `${first} ${again}`);
  for (const times of [first, again]) assert.deepEqual(times, [...times].sort((a, b) => a - b));
});

test("entrance: repeated presses give one entry", async () => {
  const { c, transition, enters, preloads } = setup();
  transition.start();
  transition.start();
  await c.advance(1000);
  transition.start();
  await c.advance(1000);
  assert.equal(enters().length, 1);
  assert.equal(preloads(), 1);
});

test("entrance: reduced motion enters immediately with nothing in between", () => {
  const { c, log, transition, preloads } = setup({ reduceMotion: true });
  transition.start();
  assert.deepEqual(log, [["enter", 0]]);
  assert.equal(c.pending(), 0);
  assert.equal(preloads(), 0);
});

test("entrance: a slow desktop blinks the lamp until it is ready, then stops it", async () => {
  let ready;
  const { c, log, transition, enters } = setup({ preload: () => new Promise((resolve) => (ready = resolve)) });
  transition.start();
  await c.advance(SLOW_MS + STEP_MS * 9);
  assert.equal(enters().length, 0);
  assert.deepEqual(log[1], ["buffer", SLOW_MS]);
  assert.deepEqual(log.filter(([kind]) => kind === "step").map(([, , head]) => head), [1, 2, 3, 4, 5, 6, 7, 0, 1]);
  ready();
  await c.advance(5000);
  assert.equal(enters().length, 1);
  assert.equal(log.at(-1)[0], "enter", "nothing moves after entering");
  assert.equal(c.pending(), 0);
});

test("entrance: cancel never enters", async () => {
  let ready;
  const mid = setup({ preload: () => new Promise((resolve) => (ready = resolve)) });
  mid.transition.start();
  await mid.c.advance(1000);
  mid.transition.cancel();
  ready();
  await mid.c.advance(5000);
  assert.equal(mid.enters().length, 0);
  assert.equal(mid.c.pending(), 0);

  const early = setup();
  early.transition.cancel();
  early.transition.start();
  await early.c.advance(5000);
  assert.equal(early.enters().length, 0);
});

test("entrance: a failed preload still enters", async () => {
  for (const preload of [() => Promise.reject(new Error("offline")), () => {
    throw new Error("sync");
  }]) {
    const { c, transition, enters } = setup({ preload });
    transition.start();
    await c.advance(1000);
    assert.equal(enters().length, 1);
  }
});
