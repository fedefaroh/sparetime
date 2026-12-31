import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_STORE_ID_SET, BUILT_IN_ID_SET } from "../src/lib/app-catalog.js";
import { libraryPrograms } from "../src/lib/machine.js";
import { SAVED_DATA, deleteSavedData, hasSavedData } from "../src/lib/saved-data.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ids = (list) => list.map((program) => program.id);

function fakeStorage(entries, { locked = false } = {}) {
  const map = new Map(Object.entries(entries));
  return {
    get length() { return map.size; },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => { if (!locked) map.delete(key); },
    keys: () => [...map.keys()].sort(),
  };
}

beforeEach(() => {
  globalThis.window = { localStorage: fakeStorage({}), addEventListener() {} };
  globalThis.document = { addEventListener() {} };
});

test("built-ins show until uninstalled; the App Store and Settings always stay", () => {
  assert.equal(ids(libraryPrograms()).length, 10);
  assert.deepEqual(ids(libraryPrograms({ removed: new Set(["notes", "radio"]) })).filter((id) => id === "notes" || id === "radio"), []);
  assert.deepEqual(ids(libraryPrograms({ installed: new Set(), removed: BUILT_IN_ID_SET })), ["more-programs", "settings"]);
  for (const id of ["more-programs", "settings"]) assert.ok(!APP_STORE_ID_SET.has(id), id);
});

test("an uninstalled built-in is locked wherever it is opened from", () => {
  const resolver = read("src/hooks/useProgramResolver.js");
  assert.match(resolver, /&& !removed\.has\(id\)/);
  assert.match(resolver, /requiresInstallation\(id\) \|\| removed\.has\(id\)/);
});

test("saved data belongs to store apps, and its keys match the ones the apps use", () => {
  const source = ["src/lib/exchange-floor-saved.js", "src/lib/exchange-account-saved.js", "src/lib/pixel-draw-store.js", "src/lib/night-drive-attempts.js", "src/lib/night-drive-bench.js", "src/lib/night-drive-table.js", "src/lib/night-drive-nights.js", "src/lib/night-drive-shift.js", "src/lib/night-drive-prints.js", "src/lib/pattern-store.js", "src/lib/dice-logic.js", "src/lib/calculator-desk.js", "src/lib/dice-games.js", "src/lib/cards-saved.js", "src/lib/lamplight-saved.js", "src/lib/night-post-saved.js", "src/lib/music-box-saved.js", "src/lib/windowsill.js", "src/lib/chat-saved.js", "src/lib/night-drive-saved.js", "src/lib/night-drive-garage.js", "src/lib/high-street-saved.js", "src/lib/blackout-saved.js", "src/lib/plot-saved.js", "src/lib/sports-ground-saved.js", "src/lib/chess-logic.js", "src/lib/chess-records.js", "src/lib/mothlight-records.js", "src/lib/penalties-records.js", "src/lib/signal-log.js", "src/lib/roundhouse-records.js", "src/lib/ttt-logic.js", "src/lib/notes-store.js", "src/lib/calendar-store.js", "src/lib/clock-core.js", "src/lib/internet-store.js", "src/lib/exchange-simulation.js", "src/lib/hangman-logic.js", "src/lib/bulletin-guest.js", "src/lib/bulletin-draft.js", "src/components/sparetime/bulletin/Welcome.jsx",
    ...["Falcon"].map((name) => `src/components/sparetime/programs/${name}Program.jsx`)].map(read).join("\n");
  for (const [id, { keys }] of Object.entries(SAVED_DATA)) {
    assert.ok(APP_STORE_ID_SET.has(id), id);
    for (const key of keys) assert.ok(source.includes(`"${key}"`), key);
  }
  assert.ok(source.includes('"sparetime.notes.backup."'));
});

test("deleting saved data takes one app's data and its backups, and nothing else", () => {
  const storage = fakeStorage({
    "sparetime.notes.v1": "{}",
    "sparetime.notes.backup.123": "old",
    "sparetime.dice": "{}",
    "sparetime.pixeldraw.v1": "0",
    "sparetime.pixeldraw.v1.backup.9": "x",
    "sparetime.installed-programs": "[]",
  });
  globalThis.window.localStorage = storage;
  assert.equal(hasSavedData("notes"), true);
  assert.equal(hasSavedData("calculator"), false);
  assert.equal(deleteSavedData("notes"), true);
  assert.equal(hasSavedData("notes"), false);
  assert.deepEqual(storage.keys(), ["sparetime.dice", "sparetime.installed-programs", "sparetime.pixeldraw.v1", "sparetime.pixeldraw.v1.backup.9"]);
  assert.equal(deleteSavedData("pixel-draw"), true);
  assert.deepEqual(storage.keys(), ["sparetime.dice", "sparetime.installed-programs"]);
});

test("a failed or blocked deletion is reported, never assumed", () => {
  globalThis.window.localStorage = fakeStorage({ "sparetime.dice": "{}" }, { locked: true });
  assert.equal(deleteSavedData("dice"), false);
  Object.defineProperty(globalThis.window, "localStorage", { get() { throw new Error("blocked"); } });
  assert.equal(hasSavedData("dice"), false);
  assert.equal(deleteSavedData("dice"), false);
});

test("deleting an app asks first and keeps what was saved; deleting that is its own question", () => {
  const store = read("src/components/sparetime/programs/MoreProgramsProgram.jsx");
  const remove = store.slice(store.indexOf("const remove ="), store.indexOf("const erase ="));
  assert.ok(remove.includes("uninstall(program.id)") && !remove.includes("deleteSavedData"));
  assert.match(read("src/components/sparetime/more/StoreAppPage.jsx"), /Permanently delete everything you saved/);
  assert.match(read("src/components/sparetime/more/StoreConfirm.jsx"), /autoFocus onClick=\{onCancel\}/);
});
