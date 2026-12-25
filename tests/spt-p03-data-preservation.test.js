import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readStoredBool, writeStoredBool, writeStoredString } from "../src/lib/storage.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const NOTES = "sparetime.notes.v1";

// A browser stand-in: one shared localStorage (a "device") per test, and a
// window/document per tab so pagehide and storage events can be fired.
function device(initial = {}, { failRead = false, failWrite = false } = {}) {
  const data = new Map(Object.entries(initial));
  const writes = [];
  const storage = {
    failRead,
    failWrite,
    getItem(key) {
      if (storage.failRead) throw new Error("SecurityError");
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      writes.push(key);
      if (storage.failWrite) throw new Error("QuotaExceededError");
      data.set(key, String(value));
    },
    removeItem(key) {
      if (storage.failWrite) throw new Error("QuotaExceededError");
      data.delete(key);
    },
  };
  return { data, writes, storage };
}
let seq = 0;
async function tab(dev, module = "notes-store") {
  const listeners = {};
  const win = { localStorage: dev.storage, addEventListener: (type, fn) => ((listeners[type] ??= []).push(fn)) };
  globalThis.window = win;
  globalThis.document = { visibilityState: "visible", addEventListener: (type, fn) => ((listeners[`doc:${type}`] ??= []).push(fn)) };
  const mod = await import(`../src/lib/${module}.js?tab=${seq++}`);
  const fire = (type, event = {}) => {
    globalThis.window = win;
    (listeners[type] ?? []).forEach((fn) => fn(event));
  };
  return { mod, fire };
}
const note = (id, extra = {}) => ({ id, title: `T ${id}`, body: `B ${id}`, updatedAt: 1000, ...extra });
const stored = (dev) => JSON.parse(dev.data.get(NOTES));

test("Notes: valid and legacy notebooks restore exactly; missing storage opens empty", async () => {
  const legacy = { notes: [note("a"), note("b", { deletedAt: 5 })], selectedId: "a" }; // no version, as early saves
  const dev = device({ [NOTES]: JSON.stringify(legacy) });
  const { mod } = await tab(dev);
  mod.loadNotes();
  const parsed = mod.parseNotebook(dev.data.get(NOTES));
  assert.deepEqual(parsed.notes.map((n) => [n.id, n.deletedAt]), [["a", null], ["b", 5]]);
  assert.equal(dev.writes.length, 0, "loading never writes");
  const empty = device();
  const t2 = await tab(empty);
  t2.mod.loadNotes();
  t2.mod.createNote();
  assert.equal(stored(empty).notes.length, 1);
});

test("Notes: malformed, invalid and newer-version notebooks are kept untouched", async () => {
  for (const raw of ["{not json", JSON.stringify({ notes: [{ id: 1 }] }), JSON.stringify({ version: 2, notes: [] })]) {
    const dev = device({ [NOTES]: raw, "sparetime.pixeldraw.v1": "keep" });
    const { mod } = await tab(dev);
    mod.loadNotes();
    assert.equal(mod.parseNotebook(raw), null);
    mod.createNote();
    mod.updateNote("x", { body: "y" });
    assert.equal(dev.data.get(NOTES), raw, "never overwritten");
    assert.equal(dev.data.get("sparetime.pixeldraw.v1"), "keep");
    assert.equal(mod.startNewNotebook(), true);
    const backup = [...dev.data.keys()].find((k) => k.startsWith("sparetime.notes.backup."));
    assert.equal(dev.data.get(backup), raw, "explicit fresh start keeps a backup");
  }
});

test("Notes: a failed read never writes over the stored notebook", async () => {
  const original = JSON.stringify({ version: 1, notes: [note("a")], selectedId: "a" });
  const dev = device({ [NOTES]: original }, { failRead: true });
  const { mod, fire } = await tab(dev);
  mod.loadNotes();
  dev.storage.failRead = false; // storage comes back mid-session
  mod.createNote();
  fire("pagehide");
  assert.equal(dev.data.get(NOTES), original);
  assert.equal(dev.writes.length, 0);
});

test("Notes: a failed write keeps the draft in memory and reports failure; delete changes nothing", async () => {
  const dev = device({ [NOTES]: JSON.stringify({ version: 1, notes: [note("a")], selectedId: "a" }) });
  const { mod } = await tab(dev);
  mod.loadNotes();
  dev.storage.failWrite = true;
  mod.updateNote("a", { body: "unsaved" });
  assert.equal(mod.deleteNote("a"), false);
  dev.storage.failWrite = false;
  mod.updateNote("a", { title: "later" }); // the next successful write carries the earlier edit too
  const saved = stored(dev).notes[0];
  assert.equal(saved.body, "unsaved");
  assert.equal(saved.deletedAt, null);
});

test("Notes: rapid edits keep the latest text, and a reload restores it", async () => {
  const dev = device();
  const first = await tab(dev);
  first.mod.loadNotes();
  const id = first.mod.createNote();
  let text = "";
  for (const ch of "quick brown fox") first.mod.updateNote(id, { body: (text += ch) });
  assert.equal(stored(dev).notes[0].body, "quick brown fox");
  const reloaded = await tab(dev);
  reloaded.mod.loadNotes();
  reloaded.mod.updateNote(id, { body: "quick brown fox!" }); // editing right after reopening
  assert.equal(stored(dev).notes[0].body, "quick brown fox!");
  assert.equal(stored(dev).notes[0].id, id);
});

test("Notes: an idle tab closing never puts its old copy over another tab's edits", async () => {
  const dev = device({ [NOTES]: JSON.stringify({ version: 1, notes: [note("a")], selectedId: "a" }) });
  const stale = await tab(dev);
  stale.mod.loadNotes();
  const active = await tab(dev);
  active.mod.loadNotes();
  active.mod.updateNote("a", { body: "newer" });
  const newer = dev.data.get(NOTES);
  stale.fire("pagehide");
  assert.equal(dev.data.get(NOTES), newer);
  stale.fire("storage", { key: NOTES, newValue: newer }); // the old tab adopts the newer copy
  stale.mod.updateNote("a", { title: "both" });
  const saved = stored(dev).notes[0];
  assert.equal(saved.body, "newer");
  assert.equal(saved.title, "both");
});

test("Notes: delete, restore and purge touch only the chosen note", async () => {
  const dev = device({ [NOTES]: JSON.stringify({ version: 1, notes: [note("a"), note("b"), note("c")], selectedId: "b" }) });
  const { mod } = await tab(dev);
  mod.loadNotes();
  assert.equal(mod.deleteNote("b"), true);
  assert.deepEqual(stored(dev).notes.map((n) => [n.id, Boolean(n.deletedAt)]), [["a", false], ["b", true], ["c", false]]);
  assert.equal(mod.purgeNote("a"), false, "active notes cannot be purged");
  assert.equal(mod.restoreNote("b"), true);
  assert.equal(mod.deleteNote("b"), true);
  assert.equal(mod.purgeNote("b"), true);
  assert.deepEqual(stored(dev).notes.map((n) => n.id), ["a", "c"]);
});

test("Drafts: a failed read never lets Pixel Draw or Pattern Maker overwrite the stored draft", async () => {
  for (const [module, key, value] of [["pixel-draw-store", "sparetime.pixeldraw.v1", "1".repeat(1024)], ["pattern-store", "sparetime.patternmaker.v1", "x"]]) {
    const dev = device({ [key]: value }, { failRead: true });
    const { mod } = await tab(dev, module);
    mod.loadDraft();
    dev.storage.failRead = false;
    mod.beginStroke();
    mod.paintCells([{ x: 0, y: 0 }], 1);
    mod.endStroke();
    assert.equal(dev.data.get(key), value, module);
    assert.equal(dev.writes.length, 0, module);
  }
});

test("Drafts: an older Pixel Draw or Pattern Maker tab adopts newer saved work before drawing", async () => {
  for (const [module, key] of [["pixel-draw-store", "sparetime.pixeldraw.v1"], ["pattern-store", "sparetime.patternmaker.v1"]]) {
    const dev = device();
    const stale = await tab(dev, module);
    stale.mod.loadDraft();
    const active = await tab(dev, module);
    active.mod.loadDraft();
    active.mod.beginStroke();
    active.mod.paintCells([{ x: 0, y: 0 }], 1);
    active.mod.endStroke();
    stale.fire("storage", { key, newValue: dev.data.get(key) });
    stale.fire("storage", { key, newValue: "garbage" }); // invalid values are ignored
    stale.mod.beginStroke();
    stale.mod.paintCells([{ x: 1, y: 0 }], 1);
    stale.mod.endStroke();
    const saved = dev.data.get(key);
    const bits = module === "pattern-store" ? JSON.parse(saved).cells : saved;
    assert.equal(bits.slice(0, 2), "11", `${module} keeps both tabs' marks`);
  }
});

test("Preferences: stored values are validated and writes report failure", () => {
  const dev = device({ a: "1", b: "0", c: "yes", d: "" });
  globalThis.window = { localStorage: dev.storage };
  assert.deepEqual(["a", "b", "c", "d", "missing"].map(readStoredBool), [true, false, null, null, null]);
  assert.equal(writeStoredBool("t", true), true);
  dev.storage.failWrite = true;
  assert.equal(writeStoredBool("t", false), false);
  assert.equal(writeStoredString("t", null), false);
  assert.equal(dev.data.get("t"), "1");
  dev.storage.failRead = true;
  assert.equal(readStoredBool("t"), null);
});

test("Settings: invalid cursor ids are refused, reset clears only the two preference keys, failure is shown", () => {
  const provider = read("src/components/sparetime/PreferencesProvider.jsx");
  assert.ok(/if \(!CURSOR_IDS\.includes\(id\)\) return;/.test(provider));
  assert.ok(/if \(CURSOR_IDS\.includes\(stored\)\) setCursorState\(stored\)/.test(provider));
  const reset = provider.match(/const restoreDefaults = useCallback\(\(\) => \{([\s\S]*?)\}, \[\]\);/)[1];
  const keys = [...reset.matchAll(/writeStored\w+\((\w+)/g)].map((m) => m[1]);
  assert.deepEqual(keys.sort(), ["KEY_CURSOR", "KEY_TRAIL"]);
  assert.ok(!/localStorage|notes|pixeldraw|patternmaker/i.test(reset));
  const settings = read("src/components/sparetime/programs/SettingsProgram.jsx");
  // Your work says it in its own words (canStore), so the shared line stays out of that section.
  assert.match(read("src/components/sparetime/settings/WorkSettings.jsx"), /isn’t keeping anything new/);
  assert.ok(/saveFailed && section\.id !== "work" \?/.test(settings) && /Couldn’t be saved in this browser/.test(settings));
});

test("Account boundary: local work is device-local and never sent to the server or keyed by account", () => {
  for (const file of ["src/lib/notes-store.js", "src/lib/pixel-draw-store.js", "src/lib/pattern-store.js", "src/components/sparetime/PreferencesProvider.jsx"]) {
    const source = read(file);
    assert.ok(!/base44|createServerFn|fetch\(|useAuth|user\.id/.test(source), file);
  }
});