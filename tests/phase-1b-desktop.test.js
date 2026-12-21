import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DRAW_MS,
  EXTRA_GROUP,
  EXTRA_WAIT_MS,
  GROUPS,
  WAITS_MS,
  createDesktopLoading,
  loadingDuration,
  loadingPlan,
} from "../src/lib/desktop-loading.js";

test("1B loading: 12 icons arrive in groups of 3, 2, 3, 2, 2 after 300, 500, 550, 450, 550 ms", () => {
  assert.deepEqual(GROUPS, [3, 2, 3, 2, 2]);
  assert.deepEqual(WAITS_MS, [300, 500, 550, 450, 550]);
  assert.equal(DRAW_MS, 320);
  assert.deepEqual(loadingPlan(12), [
    { at: 300, shown: 3 },
    { at: 800, shown: 5 },
    { at: 1350, shown: 8 },
    { at: 1800, shown: 10 },
    { at: 2350, shown: 12 },
  ]);
  assert.equal(loadingDuration(12), 2350 + 320);
});

test("1B loading: extra icons follow in groups of 2, every 500 ms", () => {
  assert.equal(EXTRA_GROUP, 2);
  assert.equal(EXTRA_WAIT_MS, 500);
  assert.deepEqual(loadingPlan(15).slice(5), [
    { at: 2850, shown: 14 },
    { at: 3350, shown: 15 },
  ]);
  assert.equal(loadingDuration(15), 3350 + 320);
});

test("1B loading: fewer icons end early, with the last group cut short", () => {
  assert.deepEqual(loadingPlan(4), [
    { at: 300, shown: 3 },
    { at: 800, shown: 4 },
  ]);
  assert.deepEqual(loadingPlan(0), []);
  assert.equal(loadingDuration(0), 0);
});

function fakeTimers() {
  let id = 0;
  let timers = [];
  return {
    pending: () => timers.length,
    schedule: (fn, ms) => {
      timers.push({ id: ++id, at: ms, fn });
      return id;
    },
    cancelTimer: (cancelled) => {
      timers = timers.filter((timer) => timer.id !== cancelled);
    },
    runAll() {
      timers.sort((a, b) => a.at - b.at || a.id - b.id).forEach((timer) => timer.fn());
      timers = [];
    },
    times: () => timers.map((timer) => timer.at).sort((a, b) => a - b),
  };
}

test("1B loading: runs after the delay; finish shows everything once; cancel never finishes", () => {
  const t = fakeTimers();
  const shown = [];
  let done = 0;
  const loader = createDesktopLoading({ count: 12, delay: 150, onShow: (n) => shown.push(n), onDone: () => (done += 1), schedule: t.schedule, cancelTimer: t.cancelTimer });
  loader.start();
  assert.deepEqual(t.times(), [450, 950, 1500, 1950, 2500, 2820]);
  t.runAll();
  assert.deepEqual(shown, [3, 5, 8, 10, 12, 12]);
  assert.equal(done, 1);

  const early = fakeTimers();
  let earlyDone = 0;
  const skip = createDesktopLoading({ count: 12, onShow: () => {}, onDone: () => (earlyDone += 1), schedule: early.schedule, cancelTimer: early.cancelTimer });
  skip.start();
  skip.finish();
  skip.finish();
  assert.equal(earlyDone, 1);
  assert.equal(early.pending(), 0);

  const stopped = fakeTimers();
  let stoppedDone = 0;
  const cancel = createDesktopLoading({ count: 12, onShow: () => {}, onDone: () => (stoppedDone += 1), schedule: stopped.schedule, cancelTimer: stopped.cancelTimer });
  cancel.start();
  cancel.cancel();
  cancel.finish();
  assert.equal(stoppedDone, 0);
  assert.equal(stopped.pending(), 0);
});

test("1B text: no text-[10px] or text-[11px] remains in Sparetime components", () => {
  const root = fileURLToPath(new URL("../src/components/sparetime", import.meta.url));
  const offenders = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/text-\[1[01]px\]/.test(readFileSync(path, "utf8"))) offenders.push(path);
    }
  };
  walk(root);
  assert.deepEqual(offenders, []);
});