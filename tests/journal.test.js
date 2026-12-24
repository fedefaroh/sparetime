import test from "node:test";
import assert from "node:assert/strict";

const KEY = "sparetime.journal.v1";
const page = (body, updatedAt = 1000) => ({ body, updatedAt });
const journal = (entries) => JSON.stringify({ version: 1, entries });

// One stored "device", opened by one or more tabs (each a fresh module copy).
function device(initial = {}) {
  const data = new Map(Object.entries(initial));
  const storage = {
    failRead: false,
    failWrite: false,
    writes: 0,
    getItem(key) {
      if (storage.failRead) throw new Error("SecurityError");
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      if (storage.failWrite) throw new Error("QuotaExceededError");
      storage.writes += 1;
      data.set(key, value);
    },
  };
  return { data, storage };
}
let seq = 0;
async function tab(dev) {
  const listeners = {};
  globalThis.window = { localStorage: dev.storage, addEventListener: (type, fn) => { listeners[type] = fn; } };
  globalThis.document = { visibilityState: "visible", addEventListener() {} };
  const mod = await import(`../src/lib/journal-store.js?tab=${seq++}`);
  mod.loadJournal();
  return { mod, fire: (type, event) => listeners[type](event) };
}
const stored = (dev) => JSON.parse(dev.data.get(KEY)).entries;

test("Journal: days are local, real calendar days", async () => {
  const { mod } = await tab(device());
  assert.equal(mod.dayKey(new Date(2026, 11, 24, 23, 59)), "2026-12-24");
  assert.equal(mod.dayKey(new Date(2026, 0, 5, 0, 0)), "2026-01-05");
  assert.equal(mod.dayKey(mod.dayDate("2024-02-29")), "2024-02-29");
  for (const bad of ["2026-02-29", "2026-13-01", "2026-1-1", "", null, "__proto__"]) assert.equal(mod.dayDate(bad), null, String(bad));
});

test("Journal: writing saves at once, comes back later, and lists newest first", async () => {
  const dev = device();
  const { mod } = await tab(dev);
  assert.equal(dev.storage.writes, 0, "opening never writes");
  mod.writeEntry("2026-12-23", "Rain.");
  mod.writeEntry("2026-12-24", "Sun.");
  mod.writeEntry("2026-12-23", "Rain all day.");
  mod.writeEntry("not-a-day", "x");
  assert.deepEqual(mod.journalDays(stored(dev)), ["2026-12-24", "2026-12-23"]);
  const later = await tab(dev);
  assert.equal(later.mod.journalState().entries["2026-12-23"].body, "Rain all day.");
});

test("Journal: deleting or clearing a page removes only that day", async () => {
  const dev = device({ [KEY]: journal({ "2026-12-22": page("a"), "2026-12-23": page("b"), "2026-12-24": page("c") }) });
  const { mod } = await tab(dev);
  assert.equal(mod.deleteEntry("2026-12-23"), true);
  assert.equal(mod.deleteEntry("2026-12-23"), false);
  mod.writeEntry("2026-12-22", "");
  assert.deepEqual(Object.keys(stored(dev)), ["2026-12-24"]);
});

test("Journal: a failed save keeps the writing and retries; a failed delete changes nothing", async () => {
  const dev = device({ [KEY]: journal({ "2026-12-23": page("kept") }) });
  const { mod, fire } = await tab(dev);
  dev.storage.failWrite = true;
  assert.equal(mod.deleteEntry("2026-12-23"), false);
  assert.equal(mod.journalState().entries["2026-12-23"].body, "kept");
  mod.writeEntry("2026-12-24", "draft");
  assert.equal(mod.journalState().saveStatus, "failed");
  assert.equal(mod.journalState().entries["2026-12-24"].body, "draft");
  dev.storage.failWrite = false;
  fire("pagehide");
  assert.equal(stored(dev)["2026-12-24"].body, "draft");
});

test("Journal: unreadable or newer data is never overwritten; a fresh start keeps a backup", async () => {
  for (const raw of ["{bad", "[]", '{"version":2,"entries":{}}', '{"version":1,"entries":{"2026-02-31":{"body":"x","updatedAt":1}}}']) {
    const dev = device({ [KEY]: raw });
    const { mod } = await tab(dev);
    assert.equal(mod.journalState().phase, "unreadable", raw);
    mod.writeEntry("2026-12-24", "x");
    assert.equal(dev.data.get(KEY), raw);
    assert.equal(mod.startNewJournal(), true);
    assert.ok([...dev.data].some(([key, value]) => key.startsWith("sparetime.journal.backup.") && value === raw));
  }
});

test("Journal: storage that could not be read is never written over", async () => {
  const original = journal({ "2026-12-23": page("safe") });
  const dev = device({ [KEY]: original });
  dev.storage.failRead = true;
  const { mod, fire } = await tab(dev);
  dev.storage.failRead = false;
  mod.writeEntry("2026-12-24", "x");
  fire("pagehide");
  assert.equal(dev.data.get(KEY), original);
});

test("Journal: another tab's save is picked up, unless this tab has unsaved writing", async () => {
  const dev = device();
  const { mod, fire } = await tab(dev);
  fire("storage", { key: KEY, newValue: journal({ "2026-12-24": page("from the other tab") }) });
  assert.equal(mod.journalState().entries["2026-12-24"].body, "from the other tab");
  dev.storage.failWrite = true;
  mod.writeEntry("2026-12-24", "mine");
  fire("storage", { key: KEY, newValue: journal({}) });
  assert.equal(mod.journalState().entries["2026-12-24"].body, "mine");
});
