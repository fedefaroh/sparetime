import test from "node:test";
import assert from "node:assert/strict";

const KEY = "sparetime.fieldhouse.v1";
const entry = (id, day = "2026-12-20", extra = {}) => ({ id, day, activity: "Running", minutes: 30, note: "", ...extra });
const log = (...entries) => JSON.stringify({ version: 1, entries });

function device(initial = {}) {
  const data = new Map(Object.entries(initial));
  const storage = {
    failRead: false,
    failWrite: false,
    getItem(key) {
      if (storage.failRead) throw new Error("SecurityError");
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      if (storage.failWrite) throw new Error("QuotaExceededError");
      data.set(key, value);
    },
  };
  return { data, storage };
}
let seq = 0;
async function tab(dev) {
  const listeners = {};
  globalThis.window = { localStorage: dev.storage, addEventListener: (type, fn) => { listeners[type] = fn; } };
  const mod = await import(`../src/lib/fieldhouse-store.js?tab=${seq++}`);
  mod.loadFieldhouse();
  return { mod, fire: (type, event) => listeners[type](event) };
}
const stored = (dev) => JSON.parse(dev.data.get(KEY)).entries;

test("Fieldhouse: entries save, change, delete and come back", async () => {
  const dev = device();
  const { mod } = await tab(dev);
  assert.equal(mod.saveEntry({ day: "2026-12-23", activity: "  Pickup   basketball ", minutes: 75, note: " Won 21–18 \n" }), true);
  assert.equal(mod.saveEntry({ day: "2026-12-24", activity: "Yoga" }), true);
  const [game, yoga] = mod.fieldhouseState().entries;
  assert.deepEqual([game.activity, game.note, yoga.minutes, yoga.note], ["Pickup basketball", "Won 21–18", null, ""]);
  mod.saveEntry({ ...game, minutes: 90 });
  mod.deleteEntry(yoga.id);
  assert.deepEqual((await tab(dev)).mod.fieldhouseState().entries, [{ ...game, minutes: 90 }]);
});

test("Fieldhouse: incomplete or impossible entries are refused", async () => {
  const dev = device({ [KEY]: log(entry("a")) });
  const { mod } = await tab(dev);
  for (const bad of [{ activity: "  " }, { day: "2026-02-30" }, { day: "" }, { minutes: 0 }, { minutes: 1441 }, { minutes: 2.5 }, { minutes: NaN }]) {
    assert.equal(mod.saveEntry({ ...entry("b"), ...bad }), false, JSON.stringify(bad));
  }
  assert.equal(dev.data.get(KEY), log(entry("a")));
});

test("Fieldhouse: typed lengths are read safely and shown plainly", async () => {
  const { mod } = await tab(device());
  assert.deepEqual(["", " 45 ", "1440"].map(mod.readMinutes), [null, 45, 1440]);
  for (const bad of ["0", "1441", "-5", "1.5", "an hour", "1e2"]) assert.equal(mod.readMinutes(bad), undefined, bad);
  assert.deepEqual([45, 60, 75].map(mod.minutesText), ["45 min", "1 hr", "1 hr 15 min"]);
});

test("Fieldhouse: the log runs newest first by month, latest added first within a day", async () => {
  const { mod } = await tab(device());
  const months = mod.byMonth([entry("a", "2026-12-01"), entry("b", "2026-11-30"), entry("c", "2026-12-24"), entry("d", "2026-12-01"), entry("e", "2025-12-24")]);
  assert.deepEqual(months.map(({ month, entries }) => [month, entries.map(({ id }) => id).join("")]), [["2026-12", "cda"], ["2026-11", "b"], ["2025-12", "e"]]);
  assert.deepEqual(mod.pastActivities([entry("a"), entry("b", undefined, { activity: "Yoga" }), entry("c", undefined, { activity: "running" })]), ["running", "Yoga"]);
});

test("Fieldhouse: a failed save changes nothing", async () => {
  const dev = device({ [KEY]: log(entry("a")) });
  const { mod } = await tab(dev);
  dev.storage.failWrite = true;
  assert.equal(mod.saveEntry(entry("b")), false);
  assert.equal(mod.deleteEntry("a"), false);
  assert.deepEqual(mod.fieldhouseState().entries, [entry("a")]);
});

test("Fieldhouse: unreadable, newer or blocked storage is never written over", async () => {
  for (const raw of ["{bad", "null", '{"version":2,"entries":[]}', log(entry("a"), entry("a")), log(entry("a", "2026-13-01"))]) {
    const dev = device({ [KEY]: raw });
    const { mod } = await tab(dev);
    assert.equal(mod.fieldhouseState().phase, "unreadable", raw);
    assert.equal(mod.saveEntry(entry("b")), false);
    assert.equal(dev.data.get(KEY), raw);
    assert.equal(mod.startNewFieldhouse(), true);
    assert.ok([...dev.data].some(([key, value]) => key.startsWith("sparetime.fieldhouse.backup.") && value === raw));
  }
  const dev = device({ [KEY]: log(entry("a")) });
  dev.storage.failRead = true;
  const { mod } = await tab(dev);
  dev.storage.failRead = false;
  assert.equal(mod.saveEntry(entry("b")), false);
  mod.retryFieldhouse();
  assert.equal(mod.fieldhouseState().entries.length, 1);
});

test("Fieldhouse: another tab's change is picked up before this one saves", async () => {
  const dev = device();
  const { mod, fire } = await tab(dev);
  fire("storage", { key: KEY, newValue: log(entry("a")) });
  mod.saveEntry(entry("b"));
  assert.deepEqual(stored(dev).map(({ id }) => id), ["a", "b"]);
});
